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
  rowKey, price, items, side, isHidden, expandedKey, setExpandedKey,
}: {
  rowKey: string; price?: number; items: any[]; side: 'buy' | 'sell'
  isHidden?: boolean; expandedKey: string | null; setExpandedKey: (k: string | null) => void
}) {
  const open = expandedKey === rowKey
  const isBuy = side === 'buy'
  return (
    <div className="rounded-xl overflow-hidden border border-gray-100 bg-white">
      <button onClick={() => setExpandedKey(open ? null : rowKey)}
        className={`w-full px-3 py-2 flex items-center justify-between text-left transition
          ${isBuy ? 'bg-blue-50 hover:bg-blue-100' : 'bg-emerald-50 hover:bg-emerald-100'}`}>
        <span className={`font-bold text-sm ${isBuy ? 'text-blue-700' : 'text-emerald-700'}`}>
          {isHidden ? '🔒 ราคาซ่อน' : `฿${price?.toLocaleString()}`}
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white ${isBuy ? 'bg-blue-500' : 'bg-emerald-500'}`}>
            {items.length}
          </span>
          <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''} ${isBuy ? 'text-blue-400' : 'text-emerald-400'}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      {open && <div>{items.map(item => <UserRow key={item.id} listing={item} />)}</div>}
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
      supabase.from('offers').select('listing_id').eq('status', 'pending'),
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
        .from('offers')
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

  // Separate hotel listings (no distance) from bib listings
  const hotelListings = listings.filter((l: any) => l.category === 'hotel')
  const bibListings = listings.filter((l: any) => l.category !== 'hotel')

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

  return (
    <div className="pb-24">
      <Header title={event.name} showBack />
      <div className="p-4 space-y-4">

        {/* Event Info Card */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-gray-800">{event.name}</h2>
              {event.name_en && <p className="text-xs text-gray-400">{event.name_en}</p>}
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{thaiDate}</span><span>•</span><span>{event.province}</span>
              </div>
              {event.venue && <div className="text-xs text-gray-300 mt-0.5">{event.venue}</div>}
            </div>
            {/* Bib Alert Subscribe Button */}
            <button
              onClick={handleSubscribeToggle}
              disabled={subscribing}
              className={`shrink-0 flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-xs font-semibold transition border
                ${subscribed
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                } disabled:opacity-50`}
            >
              <span className="text-base">{subscribed ? '🔔' : '🔕'}</span>
              <span className="text-[9px] leading-tight text-center">
                {subscribing ? '...' : subscribed ? 'แจ้งเตือน\nอยู่แล้ว' : 'แจ้งเตือน\nบิบใหม่'}
              </span>
            </button>
          </div>

          {lastRefresh && (
            <div className="text-[10px] text-gray-300 mt-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              live · อัปเดต {lastRefresh.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
          )}
        </div>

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
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-blue-600 text-white rounded-xl p-2.5 text-center">
                <div className="font-bold text-sm">ตั้งรับ</div>
                <div className="text-[10px] text-blue-200">BID · {buys.length} รายการ</div>
              </div>
              <div className="bg-emerald-600 text-white rounded-xl p-2.5 text-center">
                <div className="font-bold text-sm">ปล่อยบิบ</div>
                <div className="text-[10px] text-emerald-200">OFFER · {sells.length} รายการ</div>
              </div>
            </div>

            {sells.length === 0 && pendingSellCount > 0 && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="text-xl shrink-0">💬</span>
                  <div>
                    <div className="text-sm font-semibold text-amber-800 mb-1">มีบิบอยู่นะ แต่กำลังมีคนยื่นข้อเสนออยู่!</div>
                    <div className="text-xs text-amber-700 leading-relaxed">
                      ขณะนี้มีผู้สนใจกำลังเจรจากับผู้ขายอยู่ {pendingSellCount} รายการ
                    </div>
                  </div>
                </div>
              </div>
            )}

            {buys.length === 0 && sells.length === 0 && pendingSellCount === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">📭</div>
                <div className="text-gray-500 text-sm">ยังไม่มีประกาศสำหรับระยะ {activeDistance}</div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 items-start">
                <div className="space-y-1.5">
                  {buyHidden.length > 0 && <OrderRow isHidden side="buy" items={buyHidden} rowKey="buy-hidden" expandedKey={expandedKey} setExpandedKey={setExpandedKey} />}
                  {buyRows.map(({ price, items }) => <OrderRow key={`buy-${price}`} price={price} side="buy" items={items} rowKey={`buy-${price}`} expandedKey={expandedKey} setExpandedKey={setExpandedKey} />)}
                  {buys.length === 0 && <div className="text-center py-8 text-xs text-gray-300">ยังไม่มีคนซื้อ</div>}
                </div>
                <div className="space-y-1.5">
                  {sellHidden.length > 0 && <OrderRow isHidden side="sell" items={sellHidden} rowKey="sell-hidden" expandedKey={expandedKey} setExpandedKey={setExpandedKey} />}
                  {sellRows.map(({ price, items }) => <OrderRow key={`sell-${price}`} price={price} side="sell" items={items} rowKey={`sell-${price}`} expandedKey={expandedKey} setExpandedKey={setExpandedKey} />)}
                  {sells.length === 0 && <div className="text-center py-8 text-xs text-gray-300">ยังไม่มีคนขาย</div>}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400 text-sm">เลือกระยะทางเพื่อดู Order Book</div>
        )}

        {/* Price History Chart */}
        {priceHistory.length >= 3 && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-gray-600 mb-1">
              📈 ประวัติราคา {activeDistance}
            </div>
            <PriceChart data={priceHistory} />
            <div className="text-[10px] text-gray-300 mt-2">
              อิงจาก {priceHistory.length} ดีลที่สำเร็จ
            </div>
          </div>
        )}

        {/* Hotel listings section */}
        {hotelListings.length > 0 && (
          <div className="space-y-2">
            <div className="bg-purple-600 text-white rounded-xl p-2.5 text-center">
              <div className="font-bold text-sm">🏨 โรงแรม</div>
              <div className="text-[10px] text-purple-200">{hotelListings.length} รายการ</div>
            </div>
            <div className="space-y-2">
              {hotelListings.map((l: any) => {
                const user = l.users
                const level = repLevel(l._stats)
                const rep = repLabel[level]
                return (
                  <div key={l.id} className="bg-white rounded-xl border border-gray-100 p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-lg shrink-0">🏨</div>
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
                          className="shrink-0 px-3 py-2 bg-purple-600 text-white text-[10px] font-bold rounded-lg hover:bg-purple-700 transition self-center">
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
