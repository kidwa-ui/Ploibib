import webpush from 'web-push'
import { createClient } from '@/lib/supabase-server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

let vapidInitialized = false

function initVapid() {
  if (vapidInitialized) return
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return
  webpush.setVapidDetails('mailto:ploibib@example.com', publicKey, privateKey)
  vapidInitialized = true
}

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) return null
  return createAdminClient(url, serviceKey)
}

export async function POST(req: Request) {
  initVapid()
  if (!vapidInitialized) {
    return Response.json({ error: 'VAPID keys not configured' }, { status: 500 })
  }

  const { userId, title, body, url } = await req.json()
  if (!userId) return Response.json({ error: 'Missing userId' }, { status: 400 })

  // Caller must be logged in — this endpoint used to be callable by anyone
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  if (userId === user.id) return Response.json({ error: 'Cannot notify yourself' }, { status: 400 })

  // Caller must actually share an offer with the target user (all in-app
  // notifications are offer-related), otherwise this is a spam vector.
  const { data: sharedOffer } = await supabase
    .from('offers')
    .select('id')
    .or(`and(buyer_id.eq.${user.id},seller_id.eq.${userId}),and(buyer_id.eq.${userId},seller_id.eq.${user.id})`)
    .limit(1)
    .maybeSingle()
  if (!sharedOffer) return Response.json({ error: 'Forbidden' }, { status: 403 })

  // push_subscriptions RLS only allows reading your own row, so the
  // counterparty's subscription must be read with the service role
  const adminSupabase = getAdminSupabase()
  const db = adminSupabase || supabase
  const { data } = await db
    .from('push_subscriptions')
    .select('subscription')
    .eq('user_id', userId)
    .maybeSingle()

  if (!data) return Response.json({ error: 'No subscription' }, { status: 404 })

  try {
    await webpush.sendNotification(
      JSON.parse(data.subscription),
      JSON.stringify({ title, body, url })
    )
  } catch (err: any) {
    if (err.statusCode === 410) {
      await db.from('push_subscriptions').delete().eq('user_id', userId)
    }
    return Response.json({ error: 'Push failed' }, { status: 500 })
  }

  return Response.json({ ok: true })
}
