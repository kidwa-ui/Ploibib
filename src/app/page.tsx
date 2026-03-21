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
      {/* ── Sky Header ──────────────────────────────────────────────────────── */}
      <div
        className="sticky top-0 z-20 overflow-hidden text-white"
        style={{
          background: 'linear-gradient(175deg, #88CCFF 0%, #5BAFFF 32%, #4498F5 68%, #3685E8 100%)',
          paddingBottom: '16px',
        }}
      >
        {/* Sun glow — radial at top center */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse at 50% -25%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 45%, transparent 65%)',
        }} />
        {/* Light diffusion layer */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'linear-gradient(to bottom, rgba(255,255,255,0.18) 0%, transparent 55%)',
        }} />

        {/* Cloud layer 1 — drifts right slowly */}
        <div className="cloud-drift-1 absolute inset-0 pointer-events-none">
          <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 375 88" preserveAspectRatio="xMidYMid slice">
            <ellipse cx="52" cy="30" rx="68" ry="23" fill="white" opacity="0.28"/>
            <ellipse cx="86" cy="24" rx="46" ry="17" fill="white" opacity="0.22"/>
            <ellipse cx="30" cy="40" rx="38" ry="15" fill="white" opacity="0.20"/>
            <ellipse cx="312" cy="52" rx="55" ry="19" fill="white" opacity="0.23"/>
            <ellipse cx="348" cy="45" rx="37" ry="14" fill="white" opacity="0.18"/>
            <ellipse cx="288" cy="60" rx="32" ry="12" fill="white" opacity="0.15"/>
          </svg>
        </div>
        {/* Cloud layer 2 — drifts left, different rhythm */}
        <div className="cloud-drift-2 absolute inset-0 pointer-events-none">
          <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 375 88" preserveAspectRatio="xMidYMid slice">
            <ellipse cx="200" cy="22" rx="72" ry="20" fill="white" opacity="0.20"/>
            <ellipse cx="238" cy="16" rx="48" ry="15" fill="white" opacity="0.16"/>
            <ellipse cx="172" cy="30" rx="42" ry="15" fill="white" opacity="0.15"/>
            <ellipse cx="120" cy="64" rx="44" ry="16" fill="white" opacity="0.15"/>
            <ellipse cx="158" cy="57" rx="36" ry="13" fill="white" opacity="0.12"/>
          </svg>
        </div>

        {/* Header content */}
        <div className="relative px-4 py-3.5 flex items-center justify-between">
          <div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.72)', letterSpacing: '0.13em', textTransform: 'uppercase', fontWeight: 600 }}>
              ยินดีต้อนรับสู่
            </div>
            <h1 style={{ fontSize: '21px', fontWeight: 800, letterSpacing: '-0.3px', lineHeight: 1.2, textShadow: '0 1px 10px rgba(20,70,180,0.25)' }}>
              PloiBib
            </h1>
          </div>
          <Link href="/profile" className="active:scale-90 transition-transform" style={{
            width: '38px', height: '38px', borderRadius: '13px',
            background: 'rgba(255,255,255,0.22)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </Link>
        </div>

        {/* Bottom fade — blends into dark space hero below */}
        <div className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none" style={{
          background: 'linear-gradient(to bottom, transparent, rgba(4,12,50,0.45))',
        }} />
      </div>

      <div className="p-4 space-y-5 pb-4">

        {/* ── Space Hero Banner ────────────────────────────────────────────── */}
        <div
          className="relative overflow-hidden text-white"
          style={{
            borderRadius: '22px',
            background: 'linear-gradient(140deg, #06091E 0%, #0C1640 42%, #130828 76%, #060C28 100%)',
            boxShadow: '0 0 0 1px rgba(100,150,255,0.13), 0 20px 50px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
            minHeight: '158px',
          }}
        >
          {/* Stars field */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 360 158" preserveAspectRatio="xMidYMid slice">
            <circle cx="10" cy="12" r="0.9" fill="white" opacity="0.85"/>
            <circle cx="33" cy="24" r="0.55" fill="white" opacity="0.65"/>
            <circle cx="60" cy="9" r="1.1" fill="white" opacity="0.75"/>
            <circle cx="85" cy="20" r="0.6" fill="white" opacity="0.55"/>
            <circle cx="112" cy="6" r="0.85" fill="white" opacity="0.80"/>
            <circle cx="138" cy="26" r="0.55" fill="white" opacity="0.62"/>
            <circle cx="165" cy="13" r="0.75" fill="white" opacity="0.90"/>
            <circle cx="192" cy="22" r="0.5" fill="white" opacity="0.50"/>
            <circle cx="16" cy="48" r="0.65" fill="white" opacity="0.55"/>
            <circle cx="48" cy="58" r="0.85" fill="white" opacity="0.70"/>
            <circle cx="76" cy="40" r="0.55" fill="white" opacity="0.60"/>
            <circle cx="104" cy="50" r="0.7" fill="white" opacity="0.58"/>
            <circle cx="128" cy="37" r="1.0" fill="white" opacity="0.55"/>
            <circle cx="153" cy="54" r="0.55" fill="white" opacity="0.52"/>
            <circle cx="178" cy="40" r="0.8" fill="white" opacity="0.62"/>
            <circle cx="20" cy="82" r="0.55" fill="white" opacity="0.50"/>
            <circle cx="46" cy="90" r="0.75" fill="white" opacity="0.60"/>
            <circle cx="72" cy="74" r="0.55" fill="white" opacity="0.58"/>
            <circle cx="98" cy="84" r="0.65" fill="white" opacity="0.52"/>
            <circle cx="126" cy="70" r="0.85" fill="white" opacity="0.65"/>
            <circle cx="150" cy="80" r="0.55" fill="white" opacity="0.52"/>
            <circle cx="25" cy="118" r="0.65" fill="white" opacity="0.42"/>
            <circle cx="55" cy="110" r="0.55" fill="white" opacity="0.50"/>
            <circle cx="82" cy="128" r="0.75" fill="white" opacity="0.45"/>
            <circle cx="108" cy="112" r="0.55" fill="white" opacity="0.42"/>
            <circle cx="136" cy="132" r="0.65" fill="white" opacity="0.50"/>
            <circle cx="160" cy="120" r="0.85" fill="white" opacity="0.42"/>
            {/* Bright accent stars */}
            <circle cx="75" cy="15" r="1.4" fill="white" opacity="0.92"/>
            <circle cx="143" cy="62" r="1.1" fill="white" opacity="0.82"/>
            <circle cx="30" cy="135" r="1.0" fill="white" opacity="0.72"/>
            {/* Sparkle cross */}
            <g opacity="0.75" transform="translate(42 142)">
              <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="white" strokeWidth="0.6"/>
              <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="white" strokeWidth="0.6"/>
            </g>
            <g opacity="0.55" transform="translate(168 30)">
              <line x1="0" y1="-2.5" x2="0" y2="2.5" stroke="white" strokeWidth="0.5"/>
              <line x1="-2.5" y1="0" x2="2.5" y2="0" stroke="white" strokeWidth="0.5"/>
            </g>
          </svg>

          {/* Nebula glows */}
          <div className="absolute inset-0 pointer-events-none" style={{
            background: [
              'radial-gradient(ellipse at 42% 75%, rgba(120,55,220,0.20) 0%, transparent 50%)',
              'radial-gradient(ellipse at 12% 28%, rgba(38,80,220,0.16) 0%, transparent 48%)',
              'radial-gradient(ellipse at 78% 25%, rgba(28,115,255,0.10) 0%, transparent 42%)',
            ].join(', '),
          }} />

          {/* Card inner edge highlight */}
          <div className="absolute inset-0 pointer-events-none rounded-[22px]" style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.07) 0%, transparent 40%)',
          }} />

          {/* Planet + Runner SVG — right side, overflows slightly */}
          <div className="absolute right-0 top-0 bottom-0 pointer-events-none select-none" style={{ width: '175px' }}>
            <svg width="175" height="158" viewBox="0 0 175 158" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <radialGradient id="earthG" cx="33%" cy="28%" r="70%">
                  <stop offset="0%" stopColor="#93C5FD"/>
                  <stop offset="26%" stopColor="#3B82F6"/>
                  <stop offset="56%" stopColor="#1D4ED8"/>
                  <stop offset="100%" stopColor="#04102A"/>
                </radialGradient>
                <radialGradient id="glowRingG" cx="50%" cy="50%" r="50%">
                  <stop offset="52%" stopColor="rgba(59,130,246,0)"/>
                  <stop offset="76%" stopColor="rgba(99,160,255,0.22)"/>
                  <stop offset="90%" stopColor="rgba(59,130,246,0.32)"/>
                  <stop offset="100%" stopColor="rgba(30,100,255,0)"/>
                </radialGradient>
                <clipPath id="pclip">
                  <circle cx="114" cy="84" r="50"/>
                </clipPath>
                <filter id="pblur" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="6"/>
                </filter>
              </defs>

              {/* Translucent glassmorphism bubble */}
              <circle cx="114" cy="82" r="75" fill="rgba(30,60,180,0.04)" stroke="rgba(120,170,255,0.09)" strokeWidth="1"/>
              <circle cx="114" cy="82" r="66" fill="rgba(20,50,160,0.03)"/>
              {/* Bubble inner highlight */}
              <ellipse cx="96" cy="50" rx="28" ry="16" fill="rgba(255,255,255,0.04)" transform="rotate(-20 96 50)"/>

              {/* Planet glow (blurred backdrop) */}
              <circle cx="114" cy="84" r="54" fill="rgba(59,130,246,0.25)" filter="url(#pblur)"/>
              {/* Planet outer glow ring */}
              <circle cx="114" cy="84" r="58" fill="url(#glowRingG)"/>
              {/* Secondary aura */}
              <circle cx="114" cy="84" r="62" fill="none" stroke="rgba(99,160,255,0.12)" strokeWidth="1.5"/>

              {/* Planet body */}
              <circle cx="114" cy="84" r="50" fill="url(#earthG)"/>

              {/* Continent shapes (land masses) */}
              <g clipPath="url(#pclip)" opacity="0.62">
                <ellipse cx="100" cy="71" rx="14" ry="9" fill="rgba(16,185,129,0.52)" transform="rotate(-22 100 71)"/>
                <ellipse cx="120" cy="61" rx="10" ry="6.5" fill="rgba(16,185,129,0.48)" transform="rotate(14 120 61)"/>
                <ellipse cx="132" cy="90" rx="12" ry="7.5" fill="rgba(16,185,129,0.44)" transform="rotate(-9 132 90)"/>
                <ellipse cx="104" cy="105" rx="9" ry="5.5" fill="rgba(16,185,129,0.40)" transform="rotate(28 104 105)"/>
                <ellipse cx="122" cy="80" rx="6" ry="4" fill="rgba(16,185,129,0.38)" transform="rotate(-4 122 80)"/>
              </g>

              {/* Atmosphere — bright top-right highlight */}
              <ellipse cx="98" cy="66" rx="20" ry="14" fill="rgba(255,255,255,0.16)" transform="rotate(-32 98 66)" clipPath="url(#pclip)"/>
              <ellipse cx="94" cy="62" rx="11" ry="7" fill="rgba(255,255,255,0.12)" transform="rotate(-32 94 62)" clipPath="url(#pclip)"/>

              {/* Terminator (dark side, left half) */}
              <circle cx="96" cy="84" r="50" fill="rgba(0,0,20,0.30)" clipPath="url(#pclip)"/>

              {/* Atmosphere edge glow */}
              <circle cx="114" cy="84" r="50" fill="none" stroke="rgba(130,190,255,0.38)" strokeWidth="2.5" clipPath="url(#pclip)"/>

              {/* Orbit arc — subtle dashed path around the planet */}
              <ellipse cx="114" cy="84" r="60" ry="56" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4 6"/>

              {/* Runner motion trail (behind runner, toward 9 o'clock arc) */}
              <circle cx="74" cy="66" r="2.8" fill="rgba(252,211,77,0.38)"/>
              <circle cx="82" cy="73" r="2.1" fill="rgba(252,211,77,0.24)"/>
              <circle cx="90" cy="80" r="1.5" fill="rgba(252,211,77,0.13)"/>

              {/* Runner at 10 o'clock position on planet surface */}
              {/* Planet center (114,84), 10 o'clock dir (-0.866,-0.5), radius 56 → position (65,56) */}
              {/* Running CCW toward 12 o'clock: tilt runner 30° CW so head faces upper-right */}
              <g transform="translate(65, 56) rotate(30)">
                {/* Head */}
                <circle cx="0" cy="-11" r="5.5" fill="#FCD34D"/>
                {/* Cap arc */}
                <path d="M-4 -14 Q0 -18 4 -14" stroke="#F59E0B" strokeWidth="1.5" fill="none"/>
                {/* Torso (leaning forward) */}
                <path d="M0 -6 L-1 8" stroke="#F97316" strokeWidth="3.5" strokeLinecap="round"/>
                {/* Right arm — forward/up (toward direction of motion) */}
                <path d="M-0.5 -1 L7 -9" stroke="#FCD34D" strokeWidth="2.5" strokeLinecap="round"/>
                <path d="M7 -9 L10 -13" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round"/>
                {/* Left arm — swinging back */}
                <path d="M-0.5 -1 L-8 3" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round"/>
                <path d="M-8 3 L-11 0" stroke="#FB923C" strokeWidth="2" strokeLinecap="round"/>
                {/* Right leg — stride forward */}
                <path d="M-1 8 L-7 18" stroke="#F97316" strokeWidth="3" strokeLinecap="round"/>
                <path d="M-7 18 L-11 21" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round"/>
                {/* Left leg — stride back */}
                <path d="M-1 8 L6 16" stroke="#FDBA74" strokeWidth="3" strokeLinecap="round"/>
                <path d="M6 16 L10 19" stroke="#FDBA74" strokeWidth="2.5" strokeLinecap="round"/>
              </g>

              {/* Runner aura glow */}
              <circle cx="65" cy="47" r="14" fill="rgba(252,211,77,0.10)"/>
            </svg>
          </div>

          {/* Text + CTA (left side) */}
          <div className="relative px-5 pt-5 pb-5" style={{ maxWidth: '54%' }}>
            <div style={{ fontSize: '10px', color: 'rgba(160,190,255,0.72)', letterSpacing: '0.16em', textTransform: 'uppercase', fontWeight: 600, marginBottom: '5px' }}>
              Marketplace
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 800, lineHeight: 1.15, marginBottom: '5px', textShadow: '0 2px 16px rgba(0,0,50,0.6)' }}>
              ตลาดนักวิ่ง
            </h2>
            <p style={{ fontSize: '11.5px', color: 'rgba(170,200,255,0.78)', lineHeight: 1.55, marginBottom: '18px' }}>
              ซื้อ ขาย อุปกรณ์ รองเท้า<br/>อย่างปลอดภัย
            </p>

            {/* CTA Buttons */}
            <div className="flex gap-2.5">
              {/* Primary: white button, blue text */}
              <Link href="/create" className="active:scale-95 transition-transform" style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '9px 16px', borderRadius: '50px',
                background: 'white', color: '#1D4ED8',
                fontSize: '13px', fontWeight: 700,
                boxShadow: '0 4px 18px rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.20)',
                letterSpacing: '-0.1px',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
                  <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
                </svg>
                ลงขาย
              </Link>
              {/* Secondary: blue gradient button */}
              <Link href="/search" className="active:scale-95 transition-transform" style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '9px 16px', borderRadius: '50px',
                background: 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 45%, #2563EB 100%)',
                color: 'white',
                fontSize: '13px', fontWeight: 700,
                boxShadow: '0 4px 18px rgba(37,99,235,0.55), 0 2px 6px rgba(0,0,0,0.20)',
                letterSpacing: '-0.1px',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
                  <path d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"/>
                </svg>
                เข้าตลาด
              </Link>
            </div>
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
