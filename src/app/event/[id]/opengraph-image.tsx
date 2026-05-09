import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'

export const alt = 'PloiBib event'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id: slugOrId } = await params
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key',
  )

  const eventQuery = supabase.from('events').select('name, province, event_date, id')
  const { data: event } = UUID_RE.test(slugOrId)
    ? await eventQuery.eq('id', slugOrId).single()
    : await eventQuery.eq('slug', slugOrId).single()

  let listingCount = 0
  if (event?.id) {
    const { count } = await supabase
      .from('listings')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', event.id)
      .eq('status', 'waiting')
    listingCount = count ?? 0
  }

  const dateLabel = event
    ? new Date(event.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })
    : ''

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
          color: 'white',
          padding: 80,
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 56 }}>🏃</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>PloiBib</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.1, letterSpacing: -2 }}>
            {event?.name ?? 'ตลาดบิบนักวิ่ง'}
          </div>
          {event && (
            <div style={{ fontSize: 36, opacity: 0.9, display: 'flex', gap: 24 }}>
              <span>📍 {event.province}</span>
              <span>📅 {dateLabel}</span>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            fontSize: 28,
          }}
        >
          <div style={{ display: 'flex', gap: 32 }}>
            <span>📤 ปล่อยบิบ</span>
            <span>🔍 ตั้งรับ</span>
          </div>
          {listingCount > 0 && (
            <div
              style={{
                background: 'rgba(255,255,255,0.2)',
                padding: '12px 24px',
                borderRadius: 999,
                fontWeight: 700,
              }}
            >
              {listingCount} ประกาศ
            </div>
          )}
        </div>
      </div>
    ),
    { ...size },
  )
}
