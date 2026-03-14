import { createClient } from '@/lib/supabase-server'

export async function GET(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ subscribed: false })

  const { searchParams } = new URL(req.url)
  const eventId = searchParams.get('eventId')
  if (!eventId) return Response.json({ error: 'Missing eventId' }, { status: 400 })

  const { data } = await supabase
    .from('event_subscriptions')
    .select('id')
    .eq('user_id', user.id)
    .eq('event_id', eventId)
    .single()

  return Response.json({ subscribed: !!data })
}

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { eventId } = await req.json()
  if (!eventId) return Response.json({ error: 'Missing eventId' }, { status: 400 })

  const { error } = await supabase
    .from('event_subscriptions')
    .upsert({ user_id: user.id, event_id: eventId }, { onConflict: 'user_id,event_id' })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}

export async function DELETE(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { eventId } = await req.json()
  if (!eventId) return Response.json({ error: 'Missing eventId' }, { status: 400 })

  await supabase
    .from('event_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('event_id', eventId)

  return Response.json({ ok: true })
}
