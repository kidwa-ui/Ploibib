'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'
import { CATEGORIES, CATEGORY_KEYS, CategoryKey, listingTitle, listingSubtitle } from '@/lib/categories'
import dynamic from 'next/dynamic'

const MarketplaceMap = dynamic(() => import('@/components/MarketplaceMap'), { ssr: false })

export default function SearchPageWrapper() {
  return (
    <Suspense fallback={<div><Header title="ตลาด" showBack /><div className="p-4 text-center py-16 text-gray-400">กำลังโหลด...</div></div>}>
      <SearchPage />
    </Suspense>
  )
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function SearchPage() {
  const supabase = createClient()
  const searchParams = useSearchParams()

  const [events, setEvents] = useState<any[]>([])
  const [listings, setListings] = useState<any[]>([])
  const [listingCounts, setListingCounts] = useState<Record<string, { sell: number; buy: number }>>({})
  const [categoryEventCounts, setCategoryEventCounts] = useState<Record<string, Record<string, { sell: number; buy: number }>>>({})
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const paramCat = searchParams.get('cat') as CategoryKey | null
  const paramNearby = searchParams.get('nearby') === 'true'
  const [activeCategory, setActiveCategory] = useState<CategoryKey | 'all'>(
    paramCat && CATEGORY_KEYS.includes(paramCat) ? paramCat : 'all'
  )
  const [gearFilter, setGearFilter] = useState<'all' | 'sell' | 'rent'>('all')
  const [dateSortAsc, setDateSortAsc] = useState(true)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [nearbyMode, setNearbyMode] = useState(paramNearby)
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsRequested, setGpsRequested] = useState(false)
  const [nearbyListings, setNearbyListings] = useState<any[]>([])

  useEffect(() => { fetchData() }, [])

  useEffect(() => {
    if (!nearbyMode || gpsRequested) return
    setGpsRequested(true)
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [nearbyMode, gpsRequested])

  useEffect(() => {
    if (!userPos || !listings.length) return
    const withDist = listings
      .filter(l => l.latitude && l.longitude)
      .map(l => ({ ...l, _distance: haversine(userPos.lat, userPos.lng, l.latitude, l.longitude) }))
      .sort((a, b) => a._distance - b._distance)
    setNearbyListings(withDist)
  }, [userPos, listings])

  async function fetchData() {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]

    const [evRes, listRes] = await Promise.all([
      supabase.from('events').select('*').eq('is_active', true).gte('event_date', today).order('event_date', { ascending: true }),
      supabase.from('listings').select('*, users ( id, display_name, avatar_url ), events ( name, event_date, province )').eq('status', 'waiting'),
    ])

    const countMap: Record<string, { sell: number; buy: number }> = {}
    const catEvCounts: Record<string, Record<string, { sell: number; buy: number }>> = {}
    const catCounts: Record<string, number> = {}

    const allListings = listRes.data || []
    allListings.forEach((l: any) => {
      const cat = l.category || 'bib_road'
      if (l.event_id) {
        if (!countMap[l.event_id]) countMap[l.event_id] = { sell: 0, buy: 0 }
        countMap[l.event_id][l.type as 'sell' | 'buy']++
        if (!catEvCounts[cat]) catEvCounts[cat] = {}
        if (!catEvCounts[cat][l.event_id]) catEvCounts[cat][l.event_id] = { sell: 0, buy: 0 }
        catEvCounts[cat][l.event_id][l.type as 'sell' | 'buy']++
      }
      catCounts[cat] = (catCounts[cat] || 0) + 1
    })

    setEvents(evRes.data || [])
    setListings(allListings)
    setListingCounts(countMap)
    setCategoryEventCounts(catEvCounts)
    setCategoryCounts(catCounts)
    setLoading(false)
  }

  const isEventBased = activeCategory === 'all' || activeCategory === 'bib_road' || activeCategory === 'bib_trail' || activeCategory === 'hotel'

  const filteredEvents = events.filter(ev => {
    if (activeCategory !== 'all') {
      const catEventCounts = categoryEventCounts[activeCategory]
      if (!catEventCounts || !catEventCounts[ev.id]) return false
      if ((catEventCounts[ev.id].sell + catEventCounts[ev.id].buy) === 0) return false
    }
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return ev.name?.toLowerCase().includes(q) || ev.name_en?.toLowerCase().includes(q) ||
      ev.province?.toLowerCase().includes(q) || ev.venue?.toLowerCase().includes(q)
  }).sort((a, b) => {
    const dateA = new Date(a.event_date).getTime()
    const dateB = new Date(b.event_date).getTime()
    return dateSortAsc ? dateA - dateB : dateB - dateA
  })

  const filteredListings = listings.filter(l => {
    const cat = l.category || 'bib_road'
    if (activeCategory !== 'all' && cat !== activeCategory) return false
    if (activeCategory === 'all' && (cat === 'bib_road' || cat === 'bib_trail' || cat === 'hotel')) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const match = l.gear_type?.toLowerCase().includes(q) || l.shoe_brand?.toLowerCase().includes(q) ||
        l.shoe_model?.toLowerCase().includes(q) || l.note?.toLowerCase().includes(q) || l.events?.name?.toLowerCase().includes(q)
      if (!match) return false
    }
    if (activeCategory === 'gear' && gearFilter !== 'all' && l.listing_mode !== gearFilter) return false
    return true
  }).sort((a, b) => {
    const dateA = new Date(a.created_at).getTime()
    const dateB = new Date(b.created_at).getTime()
    return dateSortAsc ? dateA - dateB : dateB - dateA
  })

  const totalCount = Object.values(categoryCounts).reduce((a, b) => a + b, 0)

  // Category tab config with colors
  const tabDotColors: Record<string, string> = {
    bib_road: 'bg-blue-500',
    bib_trail: 'bg-emerald-500',
    hotel: 'bg-purple-500',
    gear: 'bg-orange-500',
    shoes: 'bg-rose-500',
  }

  return (
    <div>
      <Header title="ตลาด" showBack />

      <div className="p-4 space-y-3.5">

        {/* Search bar — always on top */}
        {viewMode === 'list' && (
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-4.5 h-4.5 w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isEventBased ? 'ค้นหางานวิ่ง, จังหวัด, สถานที่...' : 'ค้นหาสินค้า, แบรนด์, รุ่น...'}
              className="w-full pl-10 pr-10 py-3 bg-gray-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white focus:border focus:border-blue-200 transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 w-5 h-5 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
          <button onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-2xl text-[12px] font-semibold whitespace-nowrap transition flex items-center gap-1.5 shrink-0
              ${activeCategory === 'all' ? 'bg-gray-800 text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-100 shadow-sm'}`}>
            ทั้งหมด
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400'}`}>{totalCount}</span>
          </button>
          {CATEGORY_KEYS.map(k => {
            const c = CATEGORIES[k]
            const count = categoryCounts[k] || 0
            const isActive = activeCategory === k
            return (
              <button key={k} onClick={() => setActiveCategory(k)}
                className={`px-3.5 py-2 rounded-2xl text-[12px] font-semibold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 shadow-sm
                  ${isActive ? `${c.color} text-white` : 'bg-white text-gray-600 border border-gray-100'}`}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${isActive ? 'bg-white/60' : tabDotColors[k]}`} />
                <span>{c.labelShort}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400'}`}>{count}</span>
              </button>
            )
          })}
        </div>

        {/* View mode toggle + Nearby + Sort */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-gray-100 rounded-xl p-0.5">
            <button onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${viewMode === 'map' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
              🗺️ แผนที่
            </button>
            <button onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
              📋 รายการ
            </button>
          </div>
          {viewMode === 'list' && (
            <>
              <button onClick={() => setNearbyMode(!nearbyMode)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1
                  ${nearbyMode ? 'bg-cyan-500 text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-100 shadow-sm'}`}>
                📍 {nearbyMode ? 'ใกล้ฉัน' : 'ใกล้ฉัน'}
              </button>
              <button onClick={() => setDateSortAsc(!dateSortAsc)}
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold transition bg-white text-gray-500 border border-gray-100 shadow-sm flex items-center gap-1">
                📅 {dateSortAsc ? 'ใกล้สุด ↑' : 'ไกลสุด ↓'}
              </button>
            </>
          )}
        </div>

        {/* Map view */}
        {viewMode === 'map' && !loading && (
          <MarketplaceMap listings={listings} activeCategory={activeCategory} />
        )}

        {/* Nearby results */}
        {viewMode === 'list' && nearbyMode && userPos && nearbyListings.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-gray-500 font-semibold">📍 รอบตัวคุณ ({nearbyListings.length} รายการ)</div>
            {nearbyListings.slice(0, 10).map((l: any) => {
              const catDef = CATEGORIES[(l.category || 'bib_road') as CategoryKey]
              const distText = l._distance < 1 ? `${Math.round(l._distance * 1000)} ม.` : `${l._distance.toFixed(1)} กม.`
              return (
                <Link key={l.id} href={l.type === 'sell' ? `/offer/${l.id}` : `/sell-offer/${l.id}`}
                  className="block bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ backgroundColor: catDef.colorHex + '15' }}>
                      {catDef.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-gray-800 truncate">
                        {listingTitle(l) || catDef.label}
                      </div>
                      <div className="text-xs text-gray-400 truncate">
                        {[listingSubtitle(l), l.type === 'sell' ? 'ขาย' : 'หาซื้อ'].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-blue-600">
                        {l.price_mode === 'hidden' ? '🔒 ราคาซ่อน' : `฿${l.asking_price?.toLocaleString()}`}
                      </div>
                      <div className="text-[10px] text-cyan-600 font-semibold">📍 {distText}</div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {viewMode === 'list' && nearbyMode && !userPos && gpsRequested && (
          <div className="bg-gray-50 rounded-2xl p-5 text-center">
            <div className="text-3xl mb-2">📍</div>
            <p className="text-sm text-gray-500">อนุญาตให้เข้าถึงตำแหน่ง เพื่อแสดงบิบที่อยู่ใกล้คุณ</p>
          </div>
        )}

        {/* Gear: Sell/Rent filter */}
        {viewMode === 'list' && activeCategory === 'gear' && (
          <div className="flex gap-2">
            {([
              { v: 'all' as const, l: 'ทั้งหมด' },
              { v: 'sell' as const, l: '🏷️ ขาย' },
              { v: 'rent' as const, l: '🔄 เช่า' },
            ]).map(t => (
              <button key={t.v} onClick={() => setGearFilter(t.v)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition
                  ${gearFilter === t.v ? 'bg-orange-500 text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-100'}`}>
                {t.l}
              </button>
            ))}
          </div>
        )}

        {viewMode === 'list' && (
          <div className="text-[11px] text-gray-400 font-medium">
            {loading ? 'กำลังโหลด...' : isEventBased
              ? `${filteredEvents.length} งานวิ่ง`
              : `${filteredListings.length} รายการ`}
            {searchQuery && ` · "${searchQuery}"`}
          </div>
        )}

        {/* Loading */}
        {viewMode === 'list' && loading && (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-400">กำลังโหลด...</p>
          </div>
        )}

        {viewMode === 'list' && !loading && (
          <>
            {/* EVENT-BASED VIEW */}
            {isEventBased && (
              filteredEvents.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-5xl mb-4">{searchQuery ? '🔍' : '📭'}</div>
                  <div className="text-gray-500 font-medium text-sm">
                    {searchQuery ? `ไม่พบงานวิ่งสำหรับ "${searchQuery}"` : 'ยังไม่มีงานวิ่งในระบบ'}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredEvents.map((ev: any, idx: number) => {
                    const counts = activeCategory !== 'all' && categoryEventCounts[activeCategory]?.[ev.id]
                      ? categoryEventCounts[activeCategory][ev.id]
                      : (listingCounts[ev.id] || { sell: 0, buy: 0 })
                    const total = counts.sell + counts.buy
                    const eventDate = new Date(ev.event_date).toLocaleDateString('th-TH', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })

                    return (
                      <Link key={ev.id} href={`/event/${ev.slug || ev.id}`}
                        className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-100 transition-all group">
                        {/* Rank number */}
                        <div className="text-[15px] font-black text-gray-300 w-6 text-center shrink-0 group-hover:text-blue-400 transition">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-800 text-[13px] group-hover:text-blue-700 transition truncate">{ev.name}</h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-0.5 flex-wrap">
                            <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>{eventDate}</span>
                            <span>·</span>
                            <span>{ev.province}</span>
                            {ev.available_distances && ev.available_distances.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-gray-300">{ev.available_distances.join(' · ')}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="ml-2 text-right shrink-0">
                          {total > 0 ? (
                            <>
                              <div className="text-blue-600 font-extrabold text-lg leading-none">{total}</div>
                              <div className="text-[10px] text-gray-400 mt-0.5">ประกาศ</div>
                            </>
                          ) : (
                            <div className="text-[10px] text-gray-300">ยังไม่มีประกาศ</div>
                          )}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )
            )}

            {/* Non-event listings in "all" view */}
            {activeCategory === 'all' && filteredListings.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-700 text-sm mb-3">อุปกรณ์ & รองเท้า</h3>
                <ListingCards listings={filteredListings} />
              </div>
            )}

            {/* LISTING-BASED VIEW (gear, shoes) */}
            {!isEventBased && (
              filteredListings.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-5xl mb-4">{searchQuery ? '🔍' : '📭'}</div>
                  <div className="text-gray-500 font-medium text-sm">
                    {searchQuery ? `ไม่พบสินค้าสำหรับ "${searchQuery}"` : 'ยังไม่มีรายการในหมวดนี้'}
                  </div>
                  <Link href={`/create?category=${activeCategory}`}
                    className="inline-block mt-4 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">
                    + ลงขายเลย
                  </Link>
                </div>
              ) : (
                <ListingCards listings={filteredListings} />
              )
            )}
          </>
        )}
      </div>
    </div>
  )
}

function ListingCards({ listings }: { listings: any[] }) {
  return (
    <div className="space-y-3">
      {listings.map((l: any) => {
        const cat = l.category || 'bib_road'
        const catDef = CATEGORIES[cat as CategoryKey]
        const user = l.users
        const isRent = l.listing_mode === 'rent'

        let title = ''
        let subtitle = ''
        if (cat === 'gear') {
          title = l.gear_type || 'อุปกรณ์วิ่ง'
          subtitle = l.events?.name || ''
        } else if (cat === 'shoes') {
          title = `${l.shoe_brand || ''} ${l.shoe_model || ''}`
          subtitle = l.shoe_size ? `ไซส์ ${l.shoe_size}` : ''
        }

        return (
          <div key={l.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-all">
            <div className="flex items-start gap-3">
              {l.bib_image_url ? (
                <Image src={l.bib_image_url} alt="" width={64} height={64} loading="lazy" sizes="64px" className="w-16 h-16 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-xl flex items-center justify-center text-2xl shrink-0"
                  style={{ backgroundColor: catDef.colorHex + '15' }}>
                  {catDef.icon}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-800 text-sm truncate">{title}</h3>
                  {isRent && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-600 shrink-0">เช่า</span>
                  )}
                </div>
                {subtitle && <p className="text-xs text-gray-400 mt-0.5 truncate">{subtitle}</p>}

                <div className="flex items-center gap-2 mt-2">
                  <span className={`font-extrabold text-sm ${catDef.colorText}`}>
                    ฿{l.asking_price?.toLocaleString()}
                    {isRent && <span className="text-[10px] font-normal text-gray-400">/ครั้ง</span>}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${l.type === 'sell' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                    {l.type === 'sell' ? 'ขาย' : 'หา'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 mt-2">
                  {user?.avatar_url
                    ? <img src={user.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                    : <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                  }
                  <span className="text-[11px] text-gray-400 truncate">{user?.display_name}</span>
                </div>
              </div>

              {l.type === 'sell' ? (
                <Link href={`/offer/${l.id}`}
                  className="shrink-0 px-3 py-2 bg-blue-600 text-white text-[11px] font-bold rounded-xl hover:bg-blue-700 transition self-center">
                  สนใจ →
                </Link>
              ) : (
                <Link href={`/sell-offer/${l.id}`}
                  className="shrink-0 px-3 py-2 bg-emerald-600 text-white text-[11px] font-bold rounded-xl hover:bg-emerald-700 transition self-center">
                  เสนอ →
                </Link>
              )}
            </div>

            {cat === 'shoes' && l.sell_reason && (
              <p className="text-[11px] text-gray-400 mt-2 line-clamp-2">เหตุผล: {l.sell_reason}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
