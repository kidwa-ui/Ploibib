'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'

export default function MatchesPage() {
  const router = useRouter()
  const supabase = createClient()
  const loaded = useRef(false)

  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'incoming' | 'outgoing' | 'listings'>('incoming')
  const [incomingOffers, setIncomingOffers] = useState<any[]>([])
  const [outgoingOffers, setOutgoingOffers] = useState<any[]>([])
  const [listings, setListings] = useState<any[]>([])
  const [processing, setProcessing] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (loaded.current) return
    loaded.current = true

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login?redirect=/matches'); return }
    setUser(user)

    // Fetch all in parallel
    const [inRes, outRes, listRes] = await Promise.all([
      supabase.from('offers')
        .select('*, listings ( *, events ( name, event_date, province ) ), users:buyer_id ( display_name, avatar_url, email, phone )')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('offers')
        .select('*, listings ( *, events ( name, event_date, province ) ), users:seller_id ( display_name, avatar_url, email, phone )')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('listings')
        .select('*, events ( name, event_date, province )')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
    ])

    setIncomingOffers(inRes.data || [])
    setOutgoingOffers(outRes.data || [])
    setListings(listRes.data || [])

    // Auto-select tab
    if ((inRes.data || []).some(o => o.status === 'pending')) {
      setTab('incoming')
    } else if ((outRes.data || []).length > 0) {
      setTab('outgoing')
    } else {
      setTab('listings')
    }

    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const handleOffer = async (offerId: string, action: 'accepted' | 'rejected') => {
    setProcessing(offerId)
    await supabase.from('offers').update({
      status: action,
      seller_response_at: new Date().toISOString()
    }).eq('id', offerId)

    // Refresh
    loaded.current = false
    load()
    setProcessing(null)
  }

  const pendingCount = incomingOffers.filter(o => o.status === 'pending').length

  if (loading) return (
    <div className="pb-24"><Header title="แมทช์" />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  const statusColors: Record<string, { bg: string; text: string; label: string }> = {
    pending: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'รอตอบรับ' },
    accepted: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'ตอบรับแล้ว' },
    rejected: { bg: 'bg-red-50', text: 'text-red-700', label: 'ปฏิเสธ' },
    cancelled: { bg: 'bg-gray-50', text: 'text-gray-500', label: 'ยกเลิก' },
    waiting: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'เปิดอยู่' },
    matched: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'จับคู่แล้ว' },
    completed: { bg: 'bg-gray-50', text: 'text-gray-700', label: 'เสร็จสิ้น' },
  }

  return (
    <div className="pb-24">
      <Header title="แมทช์" />
      <div className="p-4 space-y-4">
        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-xl p-1">
          <button onClick={() => setTab('incoming')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition relative ${tab === 'incoming' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
            📩 เสนอเข้ามา
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">{pendingCount}</span>
            )}
          </button>
          <button onClick={() => setTab('outgoing')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${tab === 'outgoing' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
            📤 เสนอไป
          </button>
          <button onClick={() => setTab('listings')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${tab === 'listings' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
            📋 ประกาศ
          </button>
        </div>

        {/* INCOMING OFFERS */}
        {tab === 'incoming' && (
          <div className="space-y-3">
            {incomingOffers.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📩</div>
                <div className="text-gray-500">ยังไม่มีข้อเสนอ</div>
                <div className="text-gray-400 text-sm mt-1">เมื่อมีคนสนใจบิบของคุณ จะแสดงที่นี่</div>
              </div>
            ) : incomingOffers.map(offer => {
              const listing = offer.listings
              const ev = listing?.events
              const buyer = offer.users
              const s = statusColors[offer.status] || statusColors.pending
              const timeAgo = getTimeAgo(offer.created_at)

              return (
                <div key={offer.id} className={`bg-white rounded-2xl p-4 shadow-sm border ${offer.status === 'pending' ? 'border-amber-200' : 'border-gray-50'}`}>
                  {/* Pending badge */}
                  {offer.status === 'pending' && (
                    <div className="bg-amber-50 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-lg mb-3 flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                      ข้อเสนอใหม่! • {timeAgo}
                    </div>
                  )}

                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-sm text-gray-800">{ev?.name} • {listing?.distance}</h3>
                      <Link href={`/profile/${offer.buyer_id}`} className="flex items-center gap-1.5 mt-1.5 group">
                        {buyer?.avatar_url ? (
                          <img src={buyer.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                        )}
                        <span className="text-xs text-gray-500 group-hover:text-blue-600">{buyer?.display_name} ต้องการซื้อ</span>
                      </Link>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>{s.label}</span>
                  </div>

                  <div className="bg-blue-50 rounded-xl p-3 text-center mb-3">
                    <div className="text-xs text-gray-500">ราคาที่เสนอ</div>
                    <div className="text-2xl font-extrabold text-blue-600">฿{offer.offer_price?.toLocaleString()}</div>
                  </div>

                  {offer.message && (
                    <div className="text-xs text-gray-400 italic mb-3">&quot;{offer.message}&quot;</div>
                  )}

                  {/* Accept / Reject buttons */}
                  {offer.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleOffer(offer.id, 'rejected')}
                        disabled={processing === offer.id}
                        className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition disabled:opacity-50">
                        ปฏิเสธ
                      </button>
                      <button onClick={() => handleOffer(offer.id, 'accepted')}
                        disabled={processing === offer.id}
                        className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition shadow-sm disabled:opacity-50">
                        {processing === offer.id ? 'กำลังดำเนินการ...' : 'ตอบรับ ✓'}
                      </button>
                    </div>
                  )}

                  {offer.status === 'accepted' && (
                    <div className="bg-emerald-50 rounded-xl p-3 text-sm text-emerald-700 space-y-1.5">
                      <div className="font-semibold text-center">✅ ตอบรับแล้ว — ติดต่อผู้ซื้อได้เลย</div>
                      {buyer?.email && (
                        <div className="flex items-center gap-2 text-xs">
                          <span>📧</span>
                          <a href={`mailto:${buyer.email}`} className="underline underline-offset-2">{buyer.email}</a>
                        </div>
                      )}
                      {buyer?.phone && (
                        <div className="flex items-center gap-2 text-xs">
                          <span>📞</span>
                          <a href={`tel:${buyer.phone}`} className="underline underline-offset-2">{buyer.phone}</a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* OUTGOING OFFERS */}
        {tab === 'outgoing' && (
          <div className="space-y-3">
            {outgoingOffers.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📤</div>
                <div className="text-gray-500">ยังไม่มีข้อเสนอที่ส่งไป</div>
                <Link href="/search" className="inline-block mt-4 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">🔍 หาบิบ</Link>
              </div>
            ) : outgoingOffers.map(offer => {
              const listing = offer.listings
              const ev = listing?.events
              const seller = offer.users
              const s = statusColors[offer.status] || statusColors.pending

              return (
                <div key={offer.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-sm text-gray-800">{ev?.name} • {listing?.distance}</h3>
                      <Link href={`/profile/${offer.seller_id}`} className="flex items-center gap-1.5 mt-1.5 group">
                        {seller?.avatar_url ? (
                          <img src={seller.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                        )}
                        <span className="text-xs text-gray-500 group-hover:text-blue-600">ผู้ขาย: {seller?.display_name}</span>
                      </Link>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>{s.label}</span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-gray-500">ราคาที่เสนอ</div>
                    <div className="text-2xl font-extrabold text-blue-600">฿{offer.offer_price?.toLocaleString()}</div>
                  </div>

                  {offer.status === 'accepted' && (
                    <div className="bg-emerald-50 rounded-xl p-3 text-sm text-emerald-700 mt-3 space-y-1.5">
                      <div className="font-semibold text-center">🎉 ผู้ขายตอบรับแล้ว! ติดต่อนัดรับได้เลย</div>
                      {seller?.email && (
                        <div className="flex items-center gap-2 text-xs">
                          <span>📧</span>
                          <a href={`mailto:${seller.email}`} className="underline underline-offset-2">{seller.email}</a>
                        </div>
                      )}
                      {seller?.phone && (
                        <div className="flex items-center gap-2 text-xs">
                          <span>📞</span>
                          <a href={`tel:${seller.phone}`} className="underline underline-offset-2">{seller.phone}</a>
                        </div>
                      )}
                    </div>
                  )}
                  {offer.status === 'rejected' && (
                    <div className="bg-red-50 rounded-xl p-3 text-center text-sm text-red-600 mt-3">
                      ผู้ขายปฏิเสธข้อเสนอ
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* MY LISTINGS */}
        {tab === 'listings' && (
          <div className="space-y-3">
            {listings.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📋</div>
                <div className="text-gray-500">ยังไม่มีประกาศ</div>
                <Link href="/create" className="inline-block mt-4 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">📤 ลงบิบ</Link>
              </div>
            ) : listings.map(l => {
              const ev = l.events
              const s = statusColors[l.status] || statusColors.waiting
              const includes: string[] = []
              if (l.includes_bib) includes.push('บิบ')
              if (l.includes_shirt) includes.push('เสื้อ')
              if (l.includes_medal) includes.push('เหรียญ')

              return (
                <div key={l.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-sm text-gray-800">{ev?.name} • {l.distance}</h3>
                      <div className="flex gap-1 mt-1">
                        {includes.map(inc => <span key={inc} className="text-[10px] bg-gray-50 text-gray-500 px-1.5 py-0.5 rounded">{inc}</span>)}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${l.type === 'sell' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                        {l.type === 'sell' ? 'ปล่อยบิบ' : 'ตั้งรับ'}
                      </span>
                      <div className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>{s.label}</div>
                    </div>
                  </div>
                  {l.price_mode === 'open' && (
                    <div className="text-lg font-extrabold text-blue-600 mt-2">฿{l.asking_price?.toLocaleString()}</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function getTimeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'เมื่อสักครู่'
  if (mins < 60) return `${mins} นาทีที่แล้ว`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ชม.ที่แล้ว`
  const days = Math.floor(hours / 24)
  return `${days} วันที่แล้ว`
}
