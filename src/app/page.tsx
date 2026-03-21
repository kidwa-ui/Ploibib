import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'
export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()

  try { await supabase.rpc('expire_old_listings') } catch {}

  const today = new Date().toISOString().split('T')[0]
  const next7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

  const { data: allEvents } = await supabase
    .from('events')
    .select('*')
    .eq('is_active', true)
    .gte('event_date', today)
    .order('event_date', { ascending: true })

  const urgentEvents = (allEvents || []).filter((ev: any) => ev.event_date <= next7Days)

  const { count: completedDealsCount } = await supabase
    .from('offers')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'accepted')

  const { data: listingCounts } = await supabase
    .from('listings')
    .select('event_id, type')
    .eq('status', 'waiting')

  const countMap: Record<string, { sell: number; buy: number }> = {}
  listingCounts?.forEach(l => {
    if (!l.event_id) return
    if (!countMap[l.event_id]) countMap[l.event_id] = { sell: 0, buy: 0 }
    countMap[l.event_id][l.type as 'sell' | 'buy']++
  })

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
    <div>
      {/* Custom home header */}
      <div className="sticky top-0 z-20 bg-gradient-to-r from-blue-600 to-blue-500 text-white px-4 py-3.5 flex items-center justify-between shadow-lg shadow-blue-600/20">
        <div>
          <div className="text-[11px] text-blue-200 font-medium tracking-widest uppercase">ยินดีต้อนรับสู่</div>
          <h1 className="text-[19px] font-extrabold tracking-tight leading-tight">PloiBib</h1>
        </div>
        <Link href="/profile" className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-95">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          </svg>
        </Link>
      </div>

      <div className="p-4 space-y-5 pb-4">

        {/* Hero Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 rounded-3xl p-5 text-white min-h-[148px] flex flex-col justify-between">
          {/* Decorative circles */}
          <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-white/5 rounded-full" />
          <div className="absolute top-4 right-0 w-28 h-28 bg-blue-400/10 rounded-full" />

          {/* Runner SVG illustration */}
          <div className="absolute right-3 bottom-0 opacity-90 pointer-events-none select-none">
            <svg width="110" height="110" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Body glow */}
              <ellipse cx="72" cy="95" rx="22" ry="5" fill="rgba(255,255,255,0.12)" />
              {/* Head */}
              <circle cx="72" cy="28" r="11" fill="#FCD34D" />
              {/* Torso leaning forward */}
              <path d="M72 39 C68 52 62 60 58 68" stroke="#F9FAFB" strokeWidth="5.5" strokeLinecap="round"/>
              {/* Left arm back */}
              <path d="M68 46 C60 42 56 40 52 38" stroke="#BFDBFE" strokeWidth="4" strokeLinecap="round"/>
              {/* Right arm forward */}
              <path d="M70 50 C76 44 82 41 88 40" stroke="#BFDBFE" strokeWidth="4" strokeLinecap="round"/>
              {/* Left leg forward */}
              <path d="M58 68 C54 78 52 86 53 94" stroke="#F9FAFB" strokeWidth="5" strokeLinecap="round"/>
              <path d="M53 94 C51 99 48 101 44 101" stroke="#F9FAFB" strokeWidth="4.5" strokeLinecap="round"/>
              {/* Right leg back */}
              <path d="M60 66 C64 76 68 84 70 92" stroke="#BFDBFE" strokeWidth="5" strokeLinecap="round"/>
              <path d="M70 92 C72 97 76 99 80 98" stroke="#BFDBFE" strokeWidth="4.5" strokeLinecap="round"/>
              {/* Bib number */}
              <rect x="61" y="46" width="14" height="12" rx="2" fill="white" opacity="0.9"/>
              <text x="68" y="56" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#2563EB">BIB</text>
              {/* Motion lines */}
              <path d="M38 55 L30 55" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.4"/>
              <path d="M36 63 L26 63" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.3"/>
              <path d="M37 71 L29 71" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.2"/>
            </svg>
          </div>

          <div className="relative">
            <div className="text-[11px] text-blue-200 font-semibold tracking-wider uppercase mb-1">Marketplace</div>
            <h2 className="text-[22px] font-extrabold leading-tight mb-1">ตลาดนักวิ่ง</h2>
            <p className="text-[12px] text-blue-100 leading-relaxed max-w-[55%]">บิบ โรงแรม อุปกรณ์ รองเท้า<br/>ซื้อขายอย่างปลอดภัย</p>
          </div>

          <div className="flex gap-2.5 relative mt-4">
            <Link href="/create"
              className="bg-white text-blue-700 px-4 py-2.5 rounded-2xl font-bold text-[13px] flex items-center gap-1.5 shadow-lg shadow-blue-900/20 hover:bg-blue-50 transition active:scale-95">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              ลงขาย
            </Link>
            <Link href="/search"
              className="bg-yellow-400 text-yellow-900 px-4 py-2.5 rounded-2xl font-bold text-[13px] flex items-center gap-1.5 shadow-lg shadow-yellow-600/20 hover:bg-yellow-300 transition active:scale-95">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
              </svg>
              เข้าตลาด
            </Link>
          </div>
        </div>

        {/* Category Quick Links */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-gray-800 text-[15px]">หมวดหมู่</h2>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {[
              { label: 'ใกล้ฉัน', href: '/search?nearby=true', bg: 'bg-cyan-50', iconColor: 'text-cyan-600', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
              )},
              { label: 'บิบถนน', href: '/search?cat=bib_road', bg: 'bg-blue-50', iconColor: 'text-blue-600', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                </svg>
              )},
              { label: 'บิบเทรล', href: '/search?cat=bib_trail', bg: 'bg-emerald-50', iconColor: 'text-emerald-600', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l4.5 9L12 7.5l4.5 4.5L21 3M3 21h18M3 15l4.5-3L12 15l4.5-3L21 15" />
                </svg>
              )},
              { label: 'โรงแรม', href: '/search?cat=hotel', bg: 'bg-purple-50', iconColor: 'text-purple-600', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
                </svg>
              )},
              { label: 'อุปกรณ์', href: '/search?cat=gear', bg: 'bg-orange-50', iconColor: 'text-orange-500', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
                </svg>
              )},
              { label: 'รองเท้า', href: '/search?cat=shoes', bg: 'bg-rose-50', iconColor: 'text-rose-500', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2 17l2-2.5c1-1.25 2.5-2 4-2h3l2-3c.5-.75 1.5-1.5 2.5-1.5h1c1.5 0 3 .75 3.5 2L22 14c.5 1 .5 2-.5 3H2z" />
                </svg>
              )},
            ].map(c => (
              <Link key={c.href} href={c.href}
                className="flex flex-col items-center gap-1.5 py-2 group">
                <div className={`w-11 h-11 rounded-2xl ${c.bg} flex items-center justify-center ${c.iconColor} group-hover:scale-110 transition-transform`}>
                  {c.icon}
                </div>
                <span className="text-[10px] font-medium text-gray-500 group-hover:text-gray-800 transition-colors text-center leading-tight">{c.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Social proof */}
        {completedDealsCount != null && completedDealsCount > 0 && (
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100/80 rounded-2xl px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-emerald-700 text-xl">{completedDealsCount}</span>
                <span className="text-emerald-600 text-sm font-semibold">ดีลสำเร็จแล้ว</span>
              </div>
              <div className="text-[11px] text-emerald-500 mt-0.5">ผู้ใช้งานไว้วางใจปล่อยบิบผ่านแพลตฟอร์มนี้</div>
            </div>
          </div>
        )}

        {/* Trending Events */}
        {trendingEvents.length > 0 && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-gray-800 text-[15px]">งานฮอตตอนนี้ 🔥</h2>
              <Link href="/search" className="text-xs text-blue-600 font-semibold">ดูทั้งหมด →</Link>
            </div>
            <div className="space-y-2.5">
              {trendingEvents.map((ev: any, idx: number) => {
                const counts = countMap[ev.id] || { sell: 0, buy: 0 }
                const total = counts.sell + counts.buy
                const eventDate = new Date(ev.event_date).toLocaleDateString('th-TH', {
                  day: 'numeric', month: 'short',
                })
                const rankStyles = [
                  { num: 'text-amber-500', bg: 'bg-white border-amber-100', badge: 'bg-amber-50 text-amber-600' },
                  { num: 'text-slate-400', bg: 'bg-white border-gray-100', badge: 'bg-gray-50 text-gray-500' },
                  { num: 'text-orange-400', bg: 'bg-white border-orange-100', badge: 'bg-orange-50 text-orange-500' },
                ]
                const s = rankStyles[idx]
                return (
                  <Link key={ev.id} href={`/event/${ev.slug || ev.id}`}
                    className={`flex items-center gap-3 ${s.bg} rounded-2xl px-3.5 py-3 shadow-sm border hover:shadow-md hover:border-blue-100 transition-all group`}>
                    <div className={`text-2xl font-black w-7 text-center shrink-0 ${s.num}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 text-[13px] group-hover:text-blue-700 transition truncate">{ev.name}</h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-0.5">
                        <span>{eventDate}</span>
                        <span>·</span>
                        <span>{ev.province}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${s.badge}`}>{total} ประกาศ</div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Upcoming in 7 days */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h2 className="font-bold text-gray-800 text-[15px]">งานไฟลนก้น 🏃</h2>
              <p className="text-[11px] text-gray-400 mt-0.5">งานที่จะมาถึงใน 7 วันนี้</p>
            </div>
            <Link href="/search" className="text-xs text-blue-600 font-semibold">งานทั้งหมด →</Link>
          </div>

          {(!urgentEvents || urgentEvents.length === 0) ? (
            <div className="text-center text-gray-400 py-10 text-sm bg-gray-50 rounded-2xl">
              <div className="text-4xl mb-2">📅</div>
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
                  <Link key={ev.id} href={`/event/${ev.slug || ev.id}`}
                    className="block w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-left hover:shadow-md hover:border-blue-100 transition-all group">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-800 text-[14px] group-hover:text-blue-700 transition-colors">{ev.name}</h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${daysLeft <= 2 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                            {daysLeft <= 0 ? 'วันนี้!' : `อีก ${daysLeft} วัน`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-1.5">
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{thaiDate}</span>
                          <span>·</span>
                          <span>{ev.province}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-blue-600 font-extrabold text-xl">{counts.sell}</div>
                        <div className="text-[10px] text-gray-400">บิบ</div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3 items-center flex-wrap">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">ขาย {counts.sell}</span>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700">ซื้อ {counts.buy}</span>
                      {ev.available_distances && (
                        <span className="text-[10px] text-gray-300 ml-auto">{ev.available_distances.join(' · ')}</span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-2xl p-5">
          <h2 className="font-bold text-gray-800 mb-4 text-[15px]">วิธีใช้งาน</h2>
          <div className="space-y-4">
            {[
              { n: '1', t: 'เลือกหมวดแล้วลงประกาศ', d: 'บิบ โรงแรม อุปกรณ์ หรือรองเท้า', color: 'bg-blue-600' },
              { n: '2', t: 'ระบบจับคู่อัตโนมัติ', d: 'เสนอราคากลางที่ยุติธรรมทั้งสองฝ่าย', color: 'bg-indigo-500' },
              { n: '3', t: 'ตกลงราคา นัดเจอ ยืนยันดีล', d: 'ให้คะแนนสร้างความน่าเชื่อถือ', color: 'bg-violet-500' },
            ].map(s => (
              <div key={s.n} className="flex gap-3.5 items-start">
                <div className={`w-8 h-8 rounded-full ${s.color} text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-md`}>{s.n}</div>
                <div>
                  <div className="font-semibold text-sm text-gray-800">{s.t}</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">{s.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-center text-gray-300 pb-2">แพลตฟอร์มนี้เป็นเพียงตัวกลางในการจับคู่เท่านั้น ไม่รับรองสิทธิ์การแข่งขัน</p>
      </div>
    </div>
  )
}
