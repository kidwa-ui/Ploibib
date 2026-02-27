'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'

export default function SearchPage() {
  const supabase = createClient()

  const [events, setEvents] = useState<any[]>([])
  const [listingCounts, setListingCounts] = useState<Record<string, { sell: number; buy: number }>>({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => { fetchEvents() }, [])

  async function fetchEvents() {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]

    const [evRes, listRes] = await Promise.all([
      supabase
        .from('events')
        .select('*')
        .eq('is_active', true)
        .gte('event_date', today)
        .order('event_date', { ascending: true }),
      supabase
        .from('listings')
        .select('event_id, type')
        .eq('status', 'waiting'),
    ])

    const countMap: Record<string, { sell: number; buy: number }> = {}
    listRes.data?.forEach((l: any) => {
      if (!countMap[l.event_id]) countMap[l.event_id] = { sell: 0, buy: 0 }
      countMap[l.event_id][l.type as 'sell' | 'buy']++
    })

    setEvents(evRes.data || [])
    setListingCounts(countMap)
    setLoading(false)
  }

  const filteredEvents = events.filter(ev => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      ev.name?.toLowerCase().includes(q) ||
      ev.name_en?.toLowerCase().includes(q) ||
      ev.province?.toLowerCase().includes(q) ||
      ev.venue?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="pb-24">
      <Header title="หาบิบ" showBack />
      <div className="p-4 space-y-4">

        {/* Search */}
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ค้นหางานวิ่ง, จังหวัด, สถานที่..."
            className="w-full pl-11 pr-10 py-3 bg-white rounded-2xl border border-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 shadow-sm"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="text-xs text-gray-400">
          {loading ? 'กำลังโหลด...' : `${filteredEvents.length} งานวิ่ง`}
          {searchQuery && ` สำหรับ "${searchQuery}"`}
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">{searchQuery ? '🔍' : '📭'}</div>
            <div className="text-gray-500 font-medium">
              {searchQuery ? `ไม่พบงานวิ่งสำหรับ "${searchQuery}"` : 'ยังไม่มีงานวิ่งในระบบ'}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((ev: any) => {
              const counts = listingCounts[ev.id] || { sell: 0, buy: 0 }
              const total = counts.sell + counts.buy
              const eventDate = new Date(ev.event_date).toLocaleDateString('th-TH', {
                day: 'numeric', month: 'short', year: 'numeric',
              })

              return (
                <Link key={ev.id} href={`/event?id=${ev.id}`}
                  className="block w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-50 text-left hover:shadow-md hover:border-blue-100 transition-all group">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 group-hover:text-blue-700 transition-colors">{ev.name}</h3>
                      {ev.name_en && <p className="text-xs text-gray-400 mt-0.5 truncate">{ev.name_en}</p>}
                      <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
                        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{eventDate}</span>
                        <span>•</span>
                        <span>{ev.province}</span>
                      </div>
                      {ev.venue && <div className="text-xs text-gray-300 mt-0.5 truncate">{ev.venue}</div>}
                    </div>
                    <div className="ml-3 text-right shrink-0">
                      {total > 0 ? (
                        <>
                          <div className="text-blue-600 font-extrabold text-lg">{total}</div>
                          <div className="text-[10px] text-gray-400">ประกาศ</div>
                        </>
                      ) : (
                        <div className="text-[10px] text-gray-300 mt-1">ยังไม่มีประกาศ</div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3 items-center flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                      ขาย {counts.sell}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                      ซื้อ {counts.buy}
                    </span>
                    {ev.available_distances && ev.available_distances.length > 0 && (
                      <span className="text-[10px] text-gray-300">{ev.available_distances.join(' • ')}</span>
                    )}
                    <span className="ml-auto text-xs text-gray-300 group-hover:text-blue-400 transition">
                      ดู bid-offer →
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
