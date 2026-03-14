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

  const { eventId, eventName, distance, type, price, priceMode, posterUserId } = await req.json()
  if (!eventId) return Response.json({ error: 'Missing eventId' }, { status: 400 })

  const supabase = await createClient()

  // Get all subscribers for this event except the person who just posted
  const query = supabase
    .from('event_subscriptions')
    .select('user_id')
    .eq('event_id', eventId)

  if (posterUserId) query.neq('user_id', posterUserId)

  const { data: subs } = await query
  if (!subs || subs.length === 0) return Response.json({ ok: true, sent: 0 })

  const userIds = subs.map((s: any) => s.user_id)

  // Get push subscriptions for those users
  const { data: pushSubs } = await supabase
    .from('push_subscriptions')
    .select('user_id, subscription')
    .in('user_id', userIds)

  if (!pushSubs || pushSubs.length === 0) return Response.json({ ok: true, sent: 0 })

  if (!vapidInitialized) return Response.json({ ok: true, sent: 0 })

  const isSell = type === 'sell'
  const title = isSell ? '🔥 บิบใหม่!' : '🔍 มีคนหาบิบ!'
  const priceText = priceMode === 'hidden' ? 'ราคาซ่อน' : `฿${Number(price).toLocaleString()}`
  const body = `${eventName}${distance ? ` ${distance}` : ''} — ${priceText}`
  const url = `/event/${eventId}`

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
          await supabase.from('push_subscriptions').delete().eq('user_id', user_id)
        }
      }
    })
  )

  return Response.json({ ok: true, sent })
}
