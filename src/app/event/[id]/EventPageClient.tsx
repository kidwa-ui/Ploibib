'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'

function repLevel(stats: any): 'new' | 'trusted' | 'highly_trusted' {
  if (!stats) return 'new'
  const score = 50 + (stats.completed_deals * 5) - (stats.cancelled_deals * 15) - (stats.no_response_count * 10)
  return score >= 81 ? 'highly_trusted' : score >= 56 ? 'trusted' : 'new'
}
const repLabel: Record<string, { text: string; dot: string }> = {
  new: { text: 'ใหม่', dot: 'bg-gray-300' },
  trusted: { text: 'Trusted', dot: 'bg-blue-500' },
  highly_trusted: { text: 'Highly Trusted', dot: 'bg-emerald-500' },
}

function PriceChart({ data }: { data: { price: number; date: string }[] }) {
  if (data.length < 3) return null

  const prices = data.map(d => d.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const range = max - min || 1
  const W = 300, H = 72, PAD = 10
  const pts = data.map((d, i) => ({
    x: PAD + (i / (data.length - 1)) * (W - PAD * 2),
    y: PAD + (1 - (d.price - min) / range) * (H - PAD * 2),
    price: d.price,
    label: new Date(d.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }),
  }))
  const polyPoints = pts.map(p => `${p.x},${p.y}`).join(' ')
  const last = pts[pts.length - 1]
  const first = pts[0]
  const isUp = last.price >= first.price
  const color = isUp ? '#10b981' : '#ef4444'

  return (
    <div className="mt-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 72 }}>
        <polyline points={polyPoints} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill={color} />)}
      </svg>
      <div className="flex justify-between text-[10px] text-gray-400 px-1 mt-0.5">
        <span>{first.label}</span>
        <span className={`font-bold ${isUp ? 'text-emerald-600' : 'text-red-500'}`}>
          ฿{last.price.toLocaleString()} {isUp ? '▲' : '▼'}
        </span>
        <span>{last.label}</span>
      </div>
    </div>
  )
}

function UserRow({ listing }: { listing: any }) {
  const user = listing.users
  const level = repLevel(listing._stats)
  const rep = repLabel[level]
  return (
    <div className="flex items-center gap-2 px-3 py-2 border-t border-gray-50 first:border-0">
      <Link href={`/profile/${listing.user_id}`} className="shrink-0">
        {user?.avatar_url
          ? <img src={user.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
          : <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[10px]">🏃</div>
        }
      </Link>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <Link href={`/profile/${listing.user_id}`}
            className="text-[11px] font-semibold text-gray-800 truncate hover:text-blue-600">
            {user?.display_name}
          </Link>
          {listing.bib_number && (
            <span className="shrink-0 px-1.5 py-0.5 bg-amber-50 text-amber-700 text-[9px] font-bold rounded-full border border-amber-200">
              #{listing.bib_number}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 mt-0.5">
          {level !== 'new' && <span className={`w-1.5 h-1.5 rounded-full ${rep.dot}`} />}
          <span className="text-[9px] text-gray-400">{rep.text}</span>
          {listing.meetup_location && (
            <span className="text-[9px] text-gray-300 truncate">• 📍{listing.meetup_location}</span>
          )}
        </div>
      </div>
      {listing.type === 'sell' && (
        <Link href={`/offer/${listing.id}`}
          className="shrink-0 px-2.5 py-1.5 bg-blue-600 text-white text-[10px] font-bold rounded-lg hover:bg-blue-700 transition">
          สนใจ →
        </Link>
      )}
      {listing.type === 'buy' && (
        <Link href={`/sell-offer/${listing.id}`}
          className="shrink-0 px-2.5 py-1.5 bg-emerald-600 text-white text-[10px] font-bold rounded-lg hover:bg-emerald-700 transition">
          เสนอขาย →
        </Link>
      )}
    </div>
  )
}

function OrderRow({
  rowKey, price, items, side, isHidden, expandedKey, setExpandedKey, maxCount,
}: {
  rowKey: string; price?: number; items: any[]; side: 'buy' | 'sell'
  isHidden?: boolean; expandedKey: string | null; setExpandedKey: (k: string | null) => void
  maxCount: number
}) {
  const open = expandedKey === rowKey
  const isBuy = side === 'buy'
  const barWidth = maxCount > 0 ? Math.max(8, Math.round((items.length / maxCount) * 100)) : 8

  return (
    <div className="overflow-hidden border-b border-gray-50 last:border-0">
      <button
        onClick={() => setExpandedKey(open ? null : rowKey)}
        className={`w-full px-2 py-2 flex items-center gap-1.5 text-left transition
          ${open ? (isBuy ? 'bg-blue-50' : 'bg-emerald-50') : 'bg-white hover:bg-gray-50'}`}
      >
        {/* Depth bar */}
        <div className="w-6 h-1 bg-gray-100 rounded-full overflow-hidden shrink-0">
          <div
            className={`h-full rounded-full ${isBuy ? 'bg-blue-400' : 'bg-emerald-500'}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>
        <span className={`font-bold text-xs flex-1 truncate ${isBuy ? 'text-blue-700' : 'text-emerald-700'}`}>
          {isHidden ? '🔒 ซ่อน' : `฿${price?.toLocaleString()}`}
        </span>
        <span className={`text-[10px] font-semibold tabular-nums shrink-0 ${isBuy ? 'text-blue-400' : 'text-emerald-500'}`}>
          ×{items.length}
        </span>
        <svg
          className={`w-2.5 h-2.5 transition-transform shrink-0 ${open ? 'rotate-180' : ''} text-gray-300`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="bg-gray-50">
          {items.map(item => <UserRow key={item.id} listing={item} />)}
        </div>
      )}
    </div>
  )
}

export default function EventPageClient({ eventId }: { eventId: string }) {
  const supabase = createClient()

  const [event, setEvent] = useState<any>(null)
  const [listings, setListings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeDistance, setActiveDistance] = useState('')
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [pendingSellCount, setPendingSellCount] = useState(0)

  // Bib Alert
  const [subscribed, setSubscribed] = useState(false)
  const [subscribing, setSubscribing] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Price Chart
  const [priceHistory, setPriceHistory] = useState<{ price: number; date: string }[]>([])

  const fetchData = useCallback(async () => {
    const [evRes, listRes, pendingRes] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).single(),
      supabase.from('listings')
        .select('*, users ( id, display_name, avatar_url )')
        .eq('event_id', eventId).eq('status', 'waiting')
        .order('created_at', { ascending: false }),
      // offers are readable only by their parties (v12) — the order book
      // reads the safe public projection instead
      supabase.from('offer_market_info').select('listing_id').eq('status', 'pending'),
    ])

    if (evRes.data) setEvent(evRes.data)
    const pendingIds = new Set((pendingRes.data || []).map((o: any) => o.listing_id))
    const rawListings = listRes.data || []

    const userIds = [...new Set(rawListings.map((l: any) => l.user_id))]
    let statsMap: Record<string, any> = {}
    if (userIds.length > 0) {
      const { data: statsData } = await supabase.from('user_stats').select('*').in('user_id', userIds)
      statsData?.forEach((s: any) => { statsMap[s.user_id] = s })
    }

    setPendingSellCount(rawListings.filter((l: any) => l.type === 'sell' && pendingIds.has(l.id)).length)
    setListings(rawListings
      .filter((l: any) => !(l.type === 'sell' && pendingIds.has(l.id)))
      .map((l: any) => ({ ...l, _stats: statsMap[l.user_id] || null })))
    setLastRefresh(new Date())
    setLoading(false)
  }, [eventId])

  // Init user + check subscription
  useEffect(() => {
    async function initUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setCurrentUserId(user.id)
      const res = await fetch(`/api/event-subscribe?eventId=${eventId}`)
      if (res.ok) {
        const json = await res.json()
        setSubscribed(json.subscribed)
      }
    }
    initUser()
  }, [eventId])

  // Fetch price history when distance changes
  useEffect(() => {
    if (!activeDistance) return
    async function fetchPriceHistory() {
      const { data: listingIds } = await supabase
        .from('listings')
        .select('id')
        .eq('event_id', eventId)
        .eq('distance', activeDistance)
        .in('category', ['bib_road', 'bib_trail'])

      if (!listingIds || listingIds.length === 0) { setPriceHistory([]); return }

      const ids = listingIds.map((l: any) => l.id)
      const { data: offersData } = await supabase
        .from('offer_market_info')
        .select('offer_price, updated_at')
        .eq('status', 'completed')
        .in('listing_id', ids)
        .order('updated_at', { ascending: true })
        .limit(30)

      setPriceHistory((offersData || []).map((o: any) => ({
        price: o.offer_price,
        date: o.updated_at,
      })))
    }
    fetchPriceHistory()
  }, [eventId, activeDistance])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 15000)
    return () => clearInterval(interval)
  }, [fetchData])

  useEffect(() => {
    if (activeDistance) return
    const distancesWithData = new Set(listings.map((l: any) => l.distance).filter(Boolean))
    const distances: string[] = event?.available_distances?.length > 0
      ? event.available_distances.filter((d: string) => distancesWithData.has(d))
      : ([...distancesWithData].sort() as string[])
    if (distances.length > 0) setActiveDistance(distances[0])
  }, [event, listings, activeDistance])

  const handleSubscribeToggle = async () => {
    if (!currentUserId) {
      window.location.href = `/login?redirect=/event/${eventId}`
      return
    }
    setSubscribing(true)
    const method = subscribed ? 'DELETE' : 'POST'
    const res = await fetch('/api/event-subscribe', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId }),
    })
    if (res.ok) setSubscribed(!subscribed)
    setSubscribing(false)
  }

  if (loading) return (
    <div className="pb-24"><Header title="Order Book" showBack />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  if (!event) return (
    <div className="pb-24"><Header title="ไม่พบงานวิ่ง" showBack />
      <div className="p-8 text-center text-gray-400">ไม่พบงานวิ่ง</div>
    </div>
  )

  // Separate listings by category
  const hotelListings = listings.filter((l: any) => l.category === 'hotel')
  const gearListings = listings.filter((l: any) => l.category === 'gear')
  const shoesListings = listings.filter((l: any) => l.category === 'shoes')
  const bibListings = listings.filter((l: any) => l.category === 'bib_road' || l.category === 'bib_trail')

  const distancesWithListings = new Set(bibListings.map((l: any) => l.distance).filter(Boolean))
  const allDistances: string[] = event.available_distances?.length > 0
    ? event.available_distances.filter((d: string) => distancesWithListings.has(d))
    : ([...distancesWithListings].sort() as string[])

  const dist = bibListings.filter((l: any) => l.distance === activeDistance)
  const sells = dist.filter((l: any) => l.type === 'sell')
  const buys = dist.filter((l: any) => l.type === 'buy')

  const sellHidden = sells.filter((l: any) => l.price_mode === 'hidden')
  const sellGroups: Record<number, any[]> = {}
  sells.filter((l: any) => l.price_mode === 'open').forEach((l: any) => {
    const p = l.asking_price; if (!sellGroups[p]) sellGroups[p] = []; sellGroups[p].push(l)
  })
  const sellRows = Object.entries(sellGroups).sort(([a], [b]) => Number(a) - Number(b)).map(([price, items]) => ({ price: Number(price), items }))

  const buyHidden = buys.filter((l: any) => l.price_mode === 'hidden')
  const buyGroups: Record<number, any[]> = {}
  buys.filter((l: any) => l.price_mode === 'open').forEach((l: any) => {
    const p = l.asking_price; if (!buyGroups[p]) buyGroups[p] = []; buyGroups[p].push(l)
  })
  const buyRows = Object.entries(buyGroups).sort(([a], [b]) => Number(b) - Number(a)).map(([price, items]) => ({ price: Number(price), items }))

  const thaiDate = new Date(event.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })
  const allEventDistances: string[] = event.available_distances || []

  const buyMaxCount = Math.max(1, ...buyRows.map(r => r.items.length), buyHidden.length > 0 ? buyHidden.length : 0)
  const sellMaxCount = Math.max(1, ...sellRows.map(r => r.items.length), sellHidden.length > 0 ? sellHidden.length : 0)

  return (
    <div className="pb-24">
      <Header title={event.name} showBack />
      <div className="p-4 space-y-3">

        {/* Compact Race Header */}
        <div className="bg-white rounded-2xl p-3.5 shadow-sm">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-gray-900 text-base leading-tight">{event.name}</h2>
              {event.name_en && <p className="text-[11px] text-gray-400 mt-0.5">{event.name_en}</p>}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5">
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {thaiDate}
                </span>
                <span className="text-gray-200">·</span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {event.province}
                </span>
                {allEventDistances.length > 0 && (
                  <>
                    <span className="text-gray-200">·</span>
                    <span className="text-[11px] text-gray-400">{allEventDistances.join(' · ')}</span>
                  </>
                )}
              </div>
            </div>
            {/* Bib Alert — compact inline button */}
            <button
              onClick={handleSubscribeToggle}
              disabled={subscribing}
              className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition border
                ${subscribed
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                } disabled:opacity-50`}
            >
              <span className="text-sm">{subscribed ? '🔔' : '🔕'}</span>
              <span>{subscribing ? '...' : 'แจ้งเตือน'}</span>
            </button>
          </div>
          {lastRefresh && (
            <div className="text-[10px] text-gray-300 mt-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              live · {lastRefresh.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
          )}
        </div>

        {/* Distance Tabs */}
        {allDistances.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {allDistances.map((d: string) => (
              <button key={d} onClick={() => { setActiveDistance(d); setExpandedKey(null) }}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition
                  ${activeDistance === d ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-100'}`}>
                {d}
              </button>
            ))}
          </div>
        )}

        {activeDistance ? (
          <div className="space-y-3">

            {/* Pending negotiation notice */}
            {sells.length === 0 && pendingSellCount > 0 && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="text-xl shrink-0">💬</span>
                  <div>
                    <div className="text-sm font-semibold text-amber-800 mb-1">มีบิบอยู่นะ แต่กำลังมีคนยื่นข้อเสนออยู่!</div>
                    <div className="text-xs text-amber-700">ขณะนี้มีผู้สนใจกำลังเจรจากับผู้ขายอยู่ {pendingSellCount} รายการ</div>
                  </div>
                </div>
              </div>
            )}

            {/* Order Book — 2-column side by side */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              {/* Column headers */}
              <div className="grid grid-cols-2 divide-x divide-gray-100 border-b border-gray-100">
                <div className="px-3 py-2.5 text-center">
                  <div className="text-xs font-bold text-blue-600">ตั้งรับ (ซื้อ)</div>
                  <div className="text-[10px] text-blue-400 mt-0.5">BID · {buys.length} รายการ</div>
                </div>
                <div className="px-3 py-2.5 text-center">
                  <div className="text-xs font-bold text-emerald-600">ปล่อยบิบ (ขาย)</div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">OFFER · {sells.length} รายการ</div>
                </div>
              </div>

              {buys.length === 0 && sells.length === 0 && pendingSellCount === 0 ? (
                <div className="text-center py-10">
                  <div className="text-3xl mb-2">📭</div>
                  <div className="text-gray-400 text-sm">ยังไม่มีประกาศสำหรับระยะ {activeDistance}</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 divide-x divide-gray-50 items-start">
                  {/* Buy column */}
                  <div>
                    {buyHidden.length > 0 && (
                      <OrderRow isHidden side="buy" items={buyHidden} rowKey="buy-hidden"
                        expandedKey={expandedKey} setExpandedKey={setExpandedKey} maxCount={buyMaxCount} />
                    )}
                    {buyRows.map(({ price, items }) => (
                      <OrderRow key={`buy-${price}`} price={price} side="buy" items={items}
                        rowKey={`buy-${price}`} expandedKey={expandedKey} setExpandedKey={setExpandedKey} maxCount={buyMaxCount} />
                    ))}
                    {buys.length === 0 && (
                      <div className="text-center py-8 text-xs text-gray-300">ยังไม่มีคนซื้อ</div>
                    )}
                  </div>
                  {/* Sell column */}
                  <div>
                    {sellHidden.length > 0 && (
                      <OrderRow isHidden side="sell" items={sellHidden} rowKey="sell-hidden"
                        expandedKey={expandedKey} setExpandedKey={setExpandedKey} maxCount={sellMaxCount} />
                    )}
                    {sellRows.map(({ price, items }) => (
                      <OrderRow key={`sell-${price}`} price={price} side="sell" items={items}
                        rowKey={`sell-${price}`} expandedKey={expandedKey} setExpandedKey={setExpandedKey} maxCount={sellMaxCount} />
                    ))}
                    {sells.length === 0 && (
                      <div className="text-center py-8 text-xs text-gray-300">ยังไม่มีคนขาย</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Price History Chart */}
            {priceHistory.length >= 3 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="text-xs font-semibold text-gray-500 mb-1">📈 ประวัติราคา {activeDistance}</div>
                <PriceChart data={priceHistory} />
                <div className="text-[10px] text-gray-300 mt-2">อิงจาก {priceHistory.length} ดีลที่สำเร็จ</div>
              </div>
            )}

          </div>
        ) : (
          <div className="text-center py-8 text-gray-400 text-sm">เลือกระยะทางเพื่อดู Order Book</div>
        )}

        {/* Hotel listings — muted section below order book */}
        {hotelListings.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1 pt-1">
              <span className="text-sm font-semibold text-gray-400">🏨 โรงแรม</span>
              <span className="text-xs text-gray-300">{hotelListings.length} รายการ</span>
            </div>
            <div className="space-y-2">
              {hotelListings.map((l: any) => {
                const user = l.users
                const level = repLevel(l._stats)
                const rep = repLabel[level]
                return (
                  <div key={l.id} className="bg-white rounded-xl border border-gray-100 p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center text-base shrink-0">🏨</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-800 truncate">{l.hotel_name || 'โรงแรม'}</div>
                        {l.room_type && <div className="text-xs text-gray-400">ห้อง: {l.room_type}</div>}
                        {l.max_guests && <div className="text-xs text-gray-400">รองรับ {l.max_guests} คน</div>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-extrabold text-sm text-purple-600">
                            {l.price_mode === 'hidden' ? '🔒 ราคาซ่อน' : `฿${l.asking_price?.toLocaleString()}`}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${l.type === 'sell' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                            {l.type === 'sell' ? 'ขาย' : 'หา'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Link href={`/profile/${l.user_id}`} className="shrink-0">
                            {user?.avatar_url
                              ? <img src={user.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                              : <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                            }
                          </Link>
                          <span className="text-[11px] text-gray-400 truncate">{user?.display_name}</span>
                          {level !== 'new' && <span className={`w-1.5 h-1.5 rounded-full ${rep.dot}`} />}
                        </div>
                      </div>
                      {l.type === 'sell' ? (
                        <Link href={`/offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-purple-500 text-white text-[10px] font-bold rounded-lg hover:bg-purple-600 transition self-center">
                          สนใจ →
                        </Link>
                      ) : (
                        <Link href={`/sell-offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-emerald-600 text-white text-[10px] font-bold rounded-lg hover:bg-emerald-700 transition self-center">
                          เสนอ →
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Gear listings */}
        {gearListings.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1 pt-1">
              <span className="text-sm font-semibold text-gray-400">🎽 อุปกรณ์วิ่ง</span>
              <span className="text-xs text-gray-300">{gearListings.length} รายการ</span>
            </div>
            <div className="space-y-2">
              {gearListings.map((l: any) => {
                const user = l.users
                const level = repLevel(l._stats)
                const rep = repLabel[level]
                return (
                  <div key={l.id} className="bg-white rounded-xl border border-gray-100 p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center text-base shrink-0">🎽</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-800 truncate">{l.gear_type || 'อุปกรณ์วิ่ง'}</div>
                        {l.note && <div className="text-xs text-gray-400 truncate">{l.note}</div>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-extrabold text-sm text-orange-600">
                            {l.price_mode === 'hidden' ? '🔒 ราคาซ่อน' : `฿${l.asking_price?.toLocaleString()}`}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            l.listing_mode === 'rent' ? 'bg-amber-50 text-amber-600' :
                            l.type === 'sell' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
                          }`}>
                            {l.listing_mode === 'rent' ? '🔄 ให้เช่า' : l.type === 'sell' ? 'ขาย' : 'หา'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Link href={`/profile/${l.user_id}`} className="shrink-0">
                            {user?.avatar_url
                              ? <img src={user.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                              : <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                            }
                          </Link>
                          <span className="text-[11px] text-gray-400 truncate">{user?.display_name}</span>
                          {level !== 'new' && <span className={`w-1.5 h-1.5 rounded-full ${rep.dot}`} />}
                        </div>
                      </div>
                      {l.type === 'sell' ? (
                        <Link href={`/offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-orange-500 text-white text-[10px] font-bold rounded-lg hover:bg-orange-600 transition self-center">
                          {l.listing_mode === 'rent' ? 'เช่า →' : 'สนใจ →'}
                        </Link>
                      ) : (
                        <Link href={`/sell-offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-emerald-600 text-white text-[10px] font-bold rounded-lg hover:bg-emerald-700 transition self-center">
                          เสนอ →
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Shoes listings */}
        {shoesListings.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1 pt-1">
              <span className="text-sm font-semibold text-gray-400">👟 รองเท้าวิ่ง</span>
              <span className="text-xs text-gray-300">{shoesListings.length} รายการ</span>
            </div>
            <div className="space-y-2">
              {shoesListings.map((l: any) => {
                const user = l.users
                const level = repLevel(l._stats)
                const rep = repLabel[level]
                return (
                  <div key={l.id} className="bg-white rounded-xl border border-gray-100 p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center text-base shrink-0">👟</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-800 truncate">
                          {[l.shoe_brand, l.shoe_model].filter(Boolean).join(' ') || 'รองเท้าวิ่ง'}
                        </div>
                        {l.shoe_size && <div className="text-xs text-gray-400">Size {l.shoe_size}</div>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-extrabold text-sm text-rose-600">
                            {l.price_mode === 'hidden' ? '🔒 ราคาซ่อน' : `฿${l.asking_price?.toLocaleString()}`}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${l.type === 'sell' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                            {l.type === 'sell' ? 'ขาย' : 'หา'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Link href={`/profile/${l.user_id}`} className="shrink-0">
                            {user?.avatar_url
                              ? <img src={user.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                              : <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                            }
                          </Link>
                          <span className="text-[11px] text-gray-400 truncate">{user?.display_name}</span>
                          {level !== 'new' && <span className={`w-1.5 h-1.5 rounded-full ${rep.dot}`} />}
                        </div>
                      </div>
                      {l.type === 'sell' ? (
                        <Link href={`/offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-rose-500 text-white text-[10px] font-bold rounded-lg hover:bg-rose-600 transition self-center">
                          สนใจ →
                        </Link>
                      ) : (
                        <Link href={`/sell-offer/${l.id}`}
                          className="shrink-0 px-3 py-2 bg-emerald-600 text-white text-[10px] font-bold rounded-lg hover:bg-emerald-700 transition self-center">
                          เสนอ →
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <Link href={`/create?event=${eventId}${activeDistance ? `&distance=${activeDistance}` : ''}`}
          className="block w-full py-3 text-center bg-blue-600 text-white rounded-xl font-semibold text-sm shadow-sm hover:bg-blue-700 transition">
          + ลงประกาศสำหรับงานนี้
        </Link>
      </div>
    </div>
  )
}
