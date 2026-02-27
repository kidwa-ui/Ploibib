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

  // Review modal state
  const [reviewingOffer, setReviewingOffer] = useState<any>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  // Track which offers already have reviews from this user
  const [myReviews, setMyReviews] = useState<Set<string>>(new Set())

  const load = useCallback(async () => {
    if (loaded.current) return
    loaded.current = true

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login?redirect=/matches'); return }
    setUser(user)

    // Fetch all in parallel:
    // asSellerRes: I am seller_id (I own sell listing OR I made sell-offer on buy listing)
    // asBuyerRes:  I am buyer_id (I made offer on sell listing OR I own buy listing)
    const [asSellerRes, asBuyerRes, listRes, reviewRes] = await Promise.all([
      supabase.from('offers')
        .select('*, listings ( id, type, distance, events ( name, event_date, province ) ), counterparty:buyer_id ( display_name, avatar_url, email, phone )')
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('offers')
        .select('*, listings ( id, type, distance, events ( name, event_date, province ) ), counterparty:seller_id ( display_name, avatar_url, email, phone )')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('listings')
        .select('*, events ( name, event_date, province )')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('reviews')
        .select('offer_id')
        .eq('reviewer_id', user.id),
    ])

    // Categorize:
    // incoming = offers that need MY action (I'm the listing owner who must accept/reject)
    //   → asSeller + listing.type='sell'  (buyers offered on MY sell listing)
    //   → asBuyer  + listing.type='buy'   (sellers offered on MY buy listing)
    // outgoing = offers I INITIATED (I'm the one who made the offer)
    //   → asBuyer  + listing.type='sell'  (I offered to buy their sell listing)
    //   → asSeller + listing.type='buy'   (I offered to sell to their buy listing)
    const incoming = [
      ...(asSellerRes.data || [])
        .filter(o => o.listings?.type === 'sell')
        .map(o => ({ ...o, _context: 'sell-listing-owner', _myConfirmField: 'seller' as const })),
      ...(asBuyerRes.data || [])
        .filter(o => o.listings?.type === 'buy')
        .map(o => ({ ...o, _context: 'buy-listing-owner', _myConfirmField: 'buyer' as const })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    const outgoing = [
      ...(asBuyerRes.data || [])
        .filter(o => o.listings?.type === 'sell')
        .map(o => ({ ...o, _context: 'buyer', _myConfirmField: 'buyer' as const })),
      ...(asSellerRes.data || [])
        .filter(o => o.listings?.type === 'buy')
        .map(o => ({ ...o, _context: 'seller', _myConfirmField: 'seller' as const })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    setIncomingOffers(incoming)
    setOutgoingOffers(outgoing)
    setListings(listRes.data || [])
    setMyReviews(new Set((reviewRes.data || []).map((r: any) => r.offer_id)))

    // Auto-select tab
    if (incoming.some(o => o.status === 'pending')) {
      setTab('incoming')
    } else if (outgoing.length > 0) {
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
      seller_response_at: new Date().toISOString(),
    }).eq('id', offerId)
    loaded.current = false
    load()
    setProcessing(null)
  }

  const handleConfirm = async (offerId: string, myConfirmField: 'buyer' | 'seller') => {
    setProcessing(offerId)
    const field = myConfirmField === 'buyer' ? 'buyer_confirmed' : 'seller_confirmed'
    await supabase.from('offers').update({ [field]: true }).eq('id', offerId)
    loaded.current = false
    load()
    setProcessing(null)
  }

  const handleReportNoShow = async (offerId: string, reportedUserId: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการรายงานอีกฝ่ายว่าไม่มาตามนัด? การกระทำนี้จะส่งผลต่อคะแนนความน่าเชื่อถือของอีกฝ่าย')) return
    setProcessing(offerId)
    await supabase.rpc('report_no_show', { offer_id_param: offerId, reported_user_id: reportedUserId })
    loaded.current = false
    load()
    setProcessing(null)
  }

  const handleSubmitReview = async () => {
    if (!reviewingOffer || !user) return
    setSubmittingReview(true)
    const isIncoming = reviewingOffer.seller_id === user.id
    const reviewedId = isIncoming ? reviewingOffer.buyer_id : reviewingOffer.seller_id

    await supabase.from('reviews').insert({
      offer_id: reviewingOffer.id,
      reviewer_id: user.id,
      reviewed_id: reviewedId,
      rating: reviewRating,
      comment: reviewComment.trim() || null,
    })

    setMyReviews(prev => new Set([...prev, reviewingOffer.id]))
    setReviewingOffer(null)
    setReviewRating(5)
    setReviewComment('')
    setSubmittingReview(false)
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
    completed: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'ดีลสำเร็จ' },
    rejected: { bg: 'bg-red-50', text: 'text-red-700', label: 'ปฏิเสธ' },
    cancelled: { bg: 'bg-gray-50', text: 'text-gray-500', label: 'ยกเลิก' },
    waiting: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'เปิดอยู่' },
    matched: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'จับคู่แล้ว' },
  }

  // Helper to check if chat is still open
  const isChatOpen = (offer: any) => {
    if (offer.status !== 'accepted' && offer.status !== 'completed') return false
    if (offer.completed_at) {
      const expiry = new Date(offer.completed_at).getTime() + 2 * 24 * 60 * 60 * 1000
      return Date.now() < expiry
    }
    return true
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
              const counterparty = offer.counterparty
              const counterpartyId = offer._context === 'buy-listing-owner' ? offer.seller_id : offer.buyer_id
              const myConfirmField = offer._myConfirmField as 'buyer' | 'seller'
              const myConfirmed = myConfirmField === 'seller' ? offer.seller_confirmed : offer.buyer_confirmed
              const otherConfirmed = myConfirmField === 'seller' ? offer.buyer_confirmed : offer.seller_confirmed
              const s = statusColors[offer.status] || statusColors.pending
              const timeAgo = getTimeAgo(offer.created_at)
              const chatOpen = isChatOpen(offer)
              const hasReviewed = myReviews.has(offer.id)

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
                      <Link href={`/profile/${counterpartyId}`} className="flex items-center gap-1.5 mt-1.5 group">
                        {counterparty?.avatar_url ? (
                          <img src={counterparty.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                        )}
                        <span className="text-xs text-gray-500 group-hover:text-blue-600">
                          {counterparty?.display_name} {offer._context === 'buy-listing-owner' ? 'ต้องการขาย' : 'ต้องการซื้อ'}
                        </span>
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

                  {/* Accepted — deal flow */}
                  {offer.status === 'accepted' && (
                    <div className="space-y-3">
                      <div className="bg-emerald-50 rounded-xl p-3 text-sm text-emerald-700 space-y-1.5">
                        <div className="font-semibold text-center">✅ ตอบรับแล้ว — ติดต่อ{offer._context === 'buy-listing-owner' ? 'ผู้ขาย' : 'ผู้ซื้อ'}ได้เลย</div>
                        {counterparty?.email && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📧</span>
                            <a href={`mailto:${counterparty.email}`} className="underline underline-offset-2">{counterparty.email}</a>
                          </div>
                        )}
                        {counterparty?.phone && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📞</span>
                            <a href={`tel:${counterparty.phone}`} className="underline underline-offset-2">{counterparty.phone}</a>
                          </div>
                        )}
                      </div>

                      {/* Chat + Confirm + Report */}
                      <div className="flex gap-2">
                        {chatOpen && (
                          <Link href={`/chat/${offer.id}`}
                            className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold text-center hover:bg-blue-700 transition">
                            💬 แชท
                          </Link>
                        )}
                        {!myConfirmed ? (
                          <button onClick={() => handleConfirm(offer.id, myConfirmField)}
                            disabled={processing === offer.id}
                            className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition disabled:opacity-50">
                            {processing === offer.id ? '...' : `✓ ${myConfirmField === 'seller' ? 'ยืนยันส่งมอบแล้ว' : 'ยืนยันรับของแล้ว'}`}
                          </button>
                        ) : (
                          <div className="flex-1 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-semibold text-center">
                            ✓ คุณยืนยันแล้ว
                            {!otherConfirmed && <div className="text-[10px] text-emerald-400 font-normal">{myConfirmField === 'seller' ? 'รอผู้ซื้อยืนยัน' : 'รอผู้ขายยืนยัน'}</div>}
                          </div>
                        )}
                      </div>

                      {/* Report no-show */}
                      <button onClick={() => handleReportNoShow(offer.id, counterpartyId)}
                        disabled={processing === offer.id}
                        className="w-full py-2 text-xs text-red-400 hover:text-red-600 transition">
                        ⚠️ รายงาน{offer._context === 'buy-listing-owner' ? 'ผู้ขาย' : 'ผู้ซื้อ'}ไม่มาตามนัด
                      </button>
                    </div>
                  )}

                  {/* Completed — rate & review */}
                  {offer.status === 'completed' && (
                    <div className="space-y-3">
                      <div className="bg-blue-50 rounded-xl p-3 text-center">
                        <div className="text-sm font-semibold text-blue-700">🎉 ดีลสำเร็จ!</div>
                        <div className="text-[11px] text-blue-500 mt-0.5">ทั้งสองฝ่ายยืนยันเรียบร้อย</div>
                      </div>
                      <div className="flex gap-2">
                        {chatOpen && (
                          <Link href={`/chat/${offer.id}`}
                            className="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-semibold text-center hover:bg-gray-200 transition">
                            💬 แชท
                          </Link>
                        )}
                        {!hasReviewed ? (
                          <button onClick={() => { setReviewingOffer(offer); setReviewRating(5); setReviewComment('') }}
                            className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition">
                            ⭐ ให้คะแนน & รีวิว
                          </button>
                        ) : (
                          <div className="flex-1 py-2.5 bg-amber-50 text-amber-600 rounded-xl text-sm font-semibold text-center">
                            ⭐ ให้คะแนนแล้ว
                          </div>
                        )}
                      </div>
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
              const counterparty = offer.counterparty
              const counterpartyId = offer._context === 'seller' ? offer.buyer_id : offer.seller_id
              const myConfirmField = offer._myConfirmField as 'buyer' | 'seller'
              const myConfirmed = myConfirmField === 'buyer' ? offer.buyer_confirmed : offer.seller_confirmed
              const otherConfirmed = myConfirmField === 'buyer' ? offer.seller_confirmed : offer.buyer_confirmed
              const s = statusColors[offer.status] || statusColors.pending
              const chatOpen = isChatOpen(offer)
              const hasReviewed = myReviews.has(offer.id)

              return (
                <div key={offer.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-sm text-gray-800">{ev?.name} • {listing?.distance}</h3>
                      <Link href={`/profile/${counterpartyId}`} className="flex items-center gap-1.5 mt-1.5 group">
                        {counterparty?.avatar_url ? (
                          <img src={counterparty.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">🏃</div>
                        )}
                        <span className="text-xs text-gray-500 group-hover:text-blue-600">
                          {offer._context === 'seller' ? 'ผู้ซื้อ' : 'ผู้ขาย'}: {counterparty?.display_name}
                        </span>
                      </Link>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.bg} ${s.text}`}>{s.label}</span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <div className="text-xs text-gray-500">ราคาที่เสนอ</div>
                    <div className="text-2xl font-extrabold text-blue-600">฿{offer.offer_price?.toLocaleString()}</div>
                  </div>

                  {/* Accepted — deal flow for buyer */}
                  {offer.status === 'accepted' && (
                    <div className="space-y-3 mt-3">
                      <div className="bg-emerald-50 rounded-xl p-3 text-sm text-emerald-700 space-y-1.5">
                        <div className="font-semibold text-center">🎉 {offer._context === 'seller' ? 'ผู้ซื้อ' : 'ผู้ขาย'}ตอบรับแล้ว! ติดต่อนัด{offer._context === 'seller' ? 'ส่ง' : 'รับ'}ได้เลย</div>
                        {counterparty?.email && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📧</span>
                            <a href={`mailto:${counterparty.email}`} className="underline underline-offset-2">{counterparty.email}</a>
                          </div>
                        )}
                        {counterparty?.phone && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📞</span>
                            <a href={`tel:${counterparty.phone}`} className="underline underline-offset-2">{counterparty.phone}</a>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {chatOpen && (
                          <Link href={`/chat/${offer.id}`}
                            className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold text-center hover:bg-blue-700 transition">
                            💬 แชท
                          </Link>
                        )}
                        {!myConfirmed ? (
                          <button onClick={() => handleConfirm(offer.id, myConfirmField)}
                            disabled={processing === offer.id}
                            className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition disabled:opacity-50">
                            {processing === offer.id ? '...' : `✓ ${myConfirmField === 'buyer' ? 'ยืนยันรับของแล้ว' : 'ยืนยันส่งมอบแล้ว'}`}
                          </button>
                        ) : (
                          <div className="flex-1 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-semibold text-center">
                            ✓ คุณยืนยันแล้ว
                            {!otherConfirmed && <div className="text-[10px] text-emerald-400 font-normal">{myConfirmField === 'buyer' ? 'รอผู้ขายยืนยัน' : 'รอผู้ซื้อยืนยัน'}</div>}
                          </div>
                        )}
                      </div>

                      {/* Report no-show */}
                      <button onClick={() => handleReportNoShow(offer.id, counterpartyId)}
                        disabled={processing === offer.id}
                        className="w-full py-2 text-xs text-red-400 hover:text-red-600 transition">
                        ⚠️ รายงาน{offer._context === 'seller' ? 'ผู้ซื้อ' : 'ผู้ขาย'}ไม่มาตามนัด / ไม่ส่งของ
                      </button>
                    </div>
                  )}

                  {/* Completed — rate & review */}
                  {offer.status === 'completed' && (
                    <div className="space-y-3 mt-3">
                      <div className="bg-blue-50 rounded-xl p-3 text-center">
                        <div className="text-sm font-semibold text-blue-700">🎉 ดีลสำเร็จ!</div>
                        <div className="text-[11px] text-blue-500 mt-0.5">ทั้งสองฝ่ายยืนยันเรียบร้อย</div>
                      </div>
                      <div className="flex gap-2">
                        {chatOpen && (
                          <Link href={`/chat/${offer.id}`}
                            className="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-semibold text-center hover:bg-gray-200 transition">
                            💬 แชท
                          </Link>
                        )}
                        {!hasReviewed ? (
                          <button onClick={() => { setReviewingOffer(offer); setReviewRating(5); setReviewComment('') }}
                            className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition">
                            ⭐ ให้คะแนน & รีวิว
                          </button>
                        ) : (
                          <div className="flex-1 py-2.5 bg-amber-50 text-amber-600 rounded-xl text-sm font-semibold text-center">
                            ⭐ ให้คะแนนแล้ว
                          </div>
                        )}
                      </div>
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

      {/* Review Modal */}
      {reviewingOffer && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center" onClick={() => setReviewingOffer(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-4 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">ให้คะแนน & รีวิว</h3>
              <p className="text-xs text-gray-400 mt-1">ให้คะแนนอีกฝ่ายเพื่อสร้างชุมชนที่ดี</p>
            </div>

            {/* Star rating */}
            <div className="flex justify-center gap-2">
              {[1,2,3,4,5].map(star => (
                <button key={star} onClick={() => setReviewRating(star)} className="transition transform hover:scale-110">
                  <svg className={`w-10 h-10 ${star <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </button>
              ))}
            </div>
            <div className="text-center text-sm text-gray-500">
              {reviewRating === 1 && 'แย่มาก'}
              {reviewRating === 2 && 'ไม่ค่อยดี'}
              {reviewRating === 3 && 'ปานกลาง'}
              {reviewRating === 4 && 'ดี'}
              {reviewRating === 5 && 'ยอดเยี่ยม!'}
            </div>

            {/* Comment */}
            <textarea
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              placeholder="เขียนรีวิว (ไม่บังคับ)..."
              rows={3}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300 resize-none"
            />

            <div className="flex gap-2">
              <button onClick={() => setReviewingOffer(null)}
                className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50">
                ยกเลิก
              </button>
              <button onClick={handleSubmitReview} disabled={submittingReview}
                className="flex-1 py-3 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition disabled:opacity-50">
                {submittingReview ? 'กำลังส่ง...' : 'ส่งรีวิว'}
              </button>
            </div>
          </div>
        </div>
      )}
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
