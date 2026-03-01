import webpush from 'web-push'
import { createClient } from '@/lib/supabase-server'

let vapidInitialized = false

function initVapid() {
  if (vapidInitialized) return
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return
  webpush.setVapidDetails('mailto:ploibib@example.com', publicKey, privateKey)
  vapidInitialized = true
}

export async function POST(req: Request) {
  initVapid()
  if (!vapidInitialized) {
    return Response.json({ error: 'VAPID keys not configured' }, { status: 500 })
  }

  const { userId, title, body, url } = await req.json()
  if (!userId) return Response.json({ error: 'Missing userId' }, { status: 400 })

  const supabase = await createClient()
  const { data } = await supabase
    .from('push_subscriptions')
    .select('subscription')
    .eq('user_id', userId)
    .single()

  if (!data) return Response.json({ error: 'No subscription' }, { status: 404 })

  try {
    await webpush.sendNotification(
      JSON.parse(data.subscription),
      JSON.stringify({ title, body, url })
    )
  } catch (err: any) {
    if (err.statusCode === 410) {
      await supabase.from('push_subscriptions').delete().eq('user_id', userId)
    }
    return Response.json({ error: 'Push failed' }, { status: 500 })
  }

  return Response.json({ ok: true })
}
