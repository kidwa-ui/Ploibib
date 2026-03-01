import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase-server'
import EventPageClient from './EventPageClient'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: event } = await supabase.from('events')
    .select('name, province, event_date')
    .eq('id', id)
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
  return <EventPageClient eventId={id} />
}
