import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'
export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()

  // Auto-expire old listings
  try { await supabase.rpc('expire_old_listings') } catch {}

  const today = new Date().toISOString().split('T')[0]
  const next7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

  // Fetch ALL upcoming events (for trending calculation)
  const { data: allEvents } = await supabase
    .from('events')
    .select('*')
    .eq('is_active', true)
    .gte('event_date', today)
    .order('event_date', { ascending: true })

  // Filter events in next 7 days
  const urgentEvents = (allEvents || []).filter((ev: any) => ev.event_date <= next7Days)

  // Fetch total accepted deals for social proof banner
  const { count: completedDealsCount } = await supabase
    .from('offers')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'accepted')

  // Fetch listing counts per event
  const { data: listingCounts } = await supabase
    .from('listings')
    .select('event_id, type')
    .eq('status', 'waiting')

  // Build count map
  const countMap: Record<string, { sell: number; buy: number }> = {}
  listingCounts?.forEach(l => {
    if (!l.event_id) return
    if (!countMap[l.event_id]) countMap[l.event_id] = { sell: 0, buy: 0 }
    countMap[l.event_id][l.type as 'sell' | 'buy']++
  })

  // Top 3 trending events by total listing activity
  const trendingEvents = [...(allEvents || [])]
    .filter(ev => {
      const c = countMap[ev.id]
      return c && (c.sell + c.buy) > 0
    })
    .sort((a, b) => {
      const totalA = (countMap[a.id]?.sell || 0) + (countMap[a.id]?.buy || 0)
      const totalB = (countMap[b.id]?.sell || 0) + (countMap[b.id]?.buy || 0)
      return totalB - totalA
    })
    .slice(0, 3)

  return (
    <div className="pb-24">
      <Header title="PloiBib | ปล่อยบิบ" />
      <div className="p-4 space-y-6">

        {/* Hero */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl p-6 text-white">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-white/5 rounded-full" />
          <h2 className="text-xl font-bold mb-1.5 relative">ตลาดนักวิ่ง</h2>
          <p className="text-sm text-blue-100 mb-5 relative">บิบ โรงแรม อุปกรณ์ รองเท้า — ซื้อขายอย่างปลอดภัย</p>
          <div className="flex gap-3 relative">
            <Link href="/create" className="bg-white text-blue-700 px-4 py-2.5 rounded-xl font-semibold text-sm flex-1 text-center shadow-lg shadow-blue-900/20 hover:bg-blue-50 transition">
              📤 ลงขาย
            </Link>
            <Link href="/search" className="bg-white/15 backdrop-blur text-white px-4 py-2.5 rounded-xl font-semibold text-sm flex-1 text-center hover:bg-white/25 transition border border-white/20">
              🔍 เข้าตลาด
            </Link>
          </div>
        </div>

        {/* Category Quick Links */}
        <div className="grid grid-cols-6 gap-1.5">
          {[
            { icon: '🏃', label: 'บิบถนน', href: '/search?cat=bib_road', bg: 'bg-blue-50', text: 'text-blue-700' },
            { icon: '🥾', label: 'บิบเทรล', href: '/search?cat=bib_trail', bg: 'bg-green-50', text: 'text-green-700' },
            { icon: '🏨', label: 'โรงแรม', href: '/search?cat=hotel', bg: 'bg-purple-50', text: 'text-purple-700' },
            { icon: '🎽', label: 'อุปกรณ์', href: '/search?cat=gear', bg: 'bg-orange-50', text: 'text-orange-700' },
            { icon: '👟', label: 'รองเท้า', href: '/search?cat=shoes', bg: 'bg-rose-50', text: 'text-rose-700' },
            { icon: '📍', label: 'ใกล้ฉัน', href: '/search?nearby=true', bg: 'bg-cyan-50', text: 'text-cyan-700' },
          ].map(c => (
            <Link key={c.href} href={c.href}
              className={`flex flex-col items-center gap-1 py-3 rounded-xl ${c.bg} hover:shadow-sm transition`}>
              <span className="text-xl">{c.icon}</span>
              <span className={`text-[10px] font-semibold ${c.text}`}>{c.label}</span>
            </Link>
          ))}
        </div>

        {/* Completed deals social proof */}
        {completedDealsCount != null && completedDealsCount > 0 && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3 flex items-center gap-3">
            <span className="text-2xl">🎉</span>
            <div>
              <span className="font-extrabold text-emerald-700 text-xl">{completedDealsCount}</span>
              <span className="text-emerald-600 text-sm font-medium"> ดีลสำเร็จแล้ว</span>
              <div className="text-[11px] text-emerald-500 mt-0.5">ผู้ใช้งานไว้วางใจปล่อยบิบผ่านแพลตฟอร์มนี้</div>
            </div>
          </div>
        )}

        {/* Trending Events */}
        {trendingEvents.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-gray-800">🔥 งานฮอตตอนนี้</h2>
              <Link href="/search" className="text-xs text-blue-600 font-medium">ดูทั้งหมด →</Link>
            </div>
            <div className="space-y-2">
              {trendingEvents.map((ev: any, idx: number) => {
                const counts = countMap[ev.id] || { sell: 0, buy: 0 }
                const total = counts.sell + counts.buy
                const eventDate = new Date(ev.event_date).toLocaleDateString('th-TH', {
                  day: 'numeric', month: 'short',
                })
                const rankColors = ['text-amber-500', 'text-gray-400', 'text-orange-400']
                const rankBg = ['bg-amber-50 border-amber-100', 'bg-gray-50 border-gray-100', 'bg-orange-50 border-orange-100']
                return (
                  <Link key={ev.id} href={`/event/${ev.id}`}
                    className={`flex items-center gap-3 bg-white rounded-2xl p-3.5 shadow-sm border ${rankBg[idx]} hover:shadow-md transition-all group`}>
                    <div className={`text-2xl font-black w-8 text-center shrink-0 ${rankColors[idx]}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm group-hover:text-blue-700 transition truncate">{ev.name}</h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-0.5">
                        <span>{eventDate}</span>
                        <span>•</span>
                        <span>{ev.province}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-base font-extrabold text-blue-600">{total}</div>
                      <div className="text-[10px] text-gray-400">ประกาศ</div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Upcoming Events in 7 days */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h2 className="font-bold text-gray-800">งานไฟลนก้น 🏃</h2>
              <p className="text-[11px] text-gray-400 mt-0.5">งานที่จะมาถึงใน 7 วันนี้</p>
            </div>
            <Link href="/search" className="text-xs text-blue-600 font-medium">งานทั้งหมด →</Link>
          </div>

          {(!urgentEvents || urgentEvents.length === 0) ? (
            <div className="text-center text-gray-400 py-8 text-sm bg-gray-50 rounded-2xl">
              <div className="text-3xl mb-2">📅</div>
              ไม่มีงานในอีก 7 วันข้างหน้า
            </div>
          ) : (
            <div className="space-y-3">
              {urgentEvents.map((ev: any) => {
                const counts = countMap[ev.id] || { sell: 0, buy: 0 }
                const eventDate = new Date(ev.event_date)
                const thaiDate = eventDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
                const daysLeft = Math.ceil((eventDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))

                return (
                  <Link key={ev.id} href={`/event/${ev.id}`}
                    className="block w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-50 text-left hover:shadow-md hover:border-blue-100 transition-all group">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-800 group-hover:text-blue-700 transition-colors">{ev.name}</h3>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${daysLeft <= 2 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                            {daysLeft <= 0 ? 'วันนี้!' : `อีก ${daysLeft} วัน`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{thaiDate}</span>
                          <span>•</span>
                          <span>{ev.province}</span>
                        </div>
                        {ev.venue && <div className="text-xs text-gray-300 mt-0.5">{ev.venue}</div>}
                      </div>
                      <div className="text-right ml-3">
                        <div className="text-blue-600 font-extrabold text-lg">{counts.sell}</div>
                        <div className="text-[10px] text-gray-400">บิบพร้อมส่งต่อ</div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3 items-center">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">ขาย {counts.sell}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">ซื้อ {counts.buy}</span>
                      {ev.available_distances && (
                        <span className="text-[10px] text-gray-300 ml-auto">{ev.available_distances.join(' • ')}</span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="bg-gray-50 rounded-2xl p-5">
          <h2 className="font-bold text-gray-800 mb-4">วิธีใช้งาน</h2>
          <div className="space-y-4">
            {[
              { n: '1', t: 'เลือกหมวดแล้วลงประกาศ', d: 'บิบ โรงแรม อุปกรณ์ หรือรองเท้า' },
              { n: '2', t: 'ระบบจับคู่อัตโนมัติ', d: 'เสนอราคากลางที่ยุติธรรมทั้งสองฝ่าย' },
              { n: '3', t: 'ตกลงราคา นัดเจอ ยืนยันดีล', d: 'ให้คะแนนสร้างความน่าเชื่อถือ' },
            ].map(s => (
              <div key={s.n} className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0">{s.n}</div>
                <div><div className="font-semibold text-sm text-gray-800">{s.t}</div><div className="text-xs text-gray-400 mt-0.5">{s.d}</div></div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-center text-gray-300 pt-2">แพลตฟอร์มนี้เป็นเพียงตัวกลางในการจับคู่เท่านั้น ไม่รับรองสิทธิ์การแข่งขัน</p>
      </div>
    </div>
  )
}
