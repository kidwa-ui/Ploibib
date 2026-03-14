import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase-server'
import EventPageClient from './EventPageClient'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function resolveEventId(supabase: Awaited<ReturnType<typeof createClient>>, slugOrId: string): Promise<string> {
  if (UUID_RE.test(slugOrId)) return slugOrId
  const { data } = await supabase.from('events').select('id').eq('slug', slugOrId).single()
  return data?.id ?? slugOrId
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const eventId = await resolveEventId(supabase, id)
  const { data: event } = await supabase.from('events')
    .select('name, province, event_date')
    .eq('id', eventId)
    .single()

  if (!event) return {}

  const date = new Date(event.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })

  return {
    title: `${event.name} | PloiBib`,
    description: `📤 ปล่อยบิบ 🔍 ตั้งรับ — ${event.name} ${event.province} ${date}`,
    openGraph: {
      title: `บิบ ${event.name} | PloiBib`,
      description: `📤 ปล่อยบิบ 🔍 ตั้งรับ — ${event.province} ${date}`,
    },
  }
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const eventId = await resolveEventId(supabase, id)
  return <EventPageClient eventId={eventId} />
}
