import webpush from 'web-push'
import { createClient } from '@/lib/supabase-server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { LISTING_DISPLAY_FIELDS, listingLabel } from '@/lib/categories'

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
  if (!vapidInitialized) return Response.json({ ok: true, sent: 0 })

  const { listingId } = await req.json()
  if (!listingId) return Response.json({ error: 'Missing listingId' }, { status: 400 })

  // Caller must be logged in and must own the listing — the notification
  // content is built from the listing row so callers can't spoof it.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: listing } = await supabase
    .from('listings')
    .select(`id, user_id, event_id, type, price_mode, asking_price, status, ${LISTING_DISPLAY_FIELDS}, events ( name )`)
    .eq('id', listingId)
    .maybeSingle()

  if (!listing || listing.user_id !== user.id) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!listing.event_id || listing.status !== 'waiting') {
    return Response.json({ ok: true, sent: 0 })
  }

  // Subscription rows of other users are RLS-protected → read via service role
  const adminSupabase = getAdminSupabase()
  const db = adminSupabase || supabase

  const { data: subs } = await db
    .from('event_subscriptions')
    .select('user_id')
    .eq('event_id', listing.event_id)
    .neq('user_id', user.id)

  if (!subs || subs.length === 0) return Response.json({ ok: true, sent: 0 })

  const userIds = subs.map((s: any) => s.user_id)

  const { data: pushSubs } = await db
    .from('push_subscriptions')
    .select('user_id, subscription')
    .in('user_id', userIds)

  if (!pushSubs || pushSubs.length === 0) return Response.json({ ok: true, sent: 0 })

  const l: any = listing
  const isSell = l.type === 'sell'
  const NOUNS: Record<string, string> = { hotel: 'ห้องพัก', gear: 'อุปกรณ์วิ่ง', shoes: 'รองเท้าวิ่ง' }
  const noun = NOUNS[l.category] || 'บิบ'
  const title = isSell ? `🔥 ${noun}ใหม่!` : `🔍 มีคนหา${noun}!`
  const priceText = l.price_mode === 'hidden'
    ? 'ราคาซ่อน'
    : `฿${Number(l.asking_price).toLocaleString()}`
  const body = `${listingLabel(l)} — ${priceText}`
  const url = `/event/${listing.event_id}`

  let sent = 0
  await Promise.all(
    pushSubs.map(async ({ user_id, subscription }: any) => {
      try {
        await webpush.sendNotification(
          JSON.parse(subscription),
          JSON.stringify({ title, body, url })
        )
        sent++
      } catch (err: any) {
        if (err.statusCode === 410) {
          await db.from('push_subscriptions').delete().eq('user_id', user_id)
        }
      }
    })
  )

  return Response.json({ ok: true, sent })
}
