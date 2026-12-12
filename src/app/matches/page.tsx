'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'
import { sendNotification } from '@/lib/push-notifications'
import { LISTING_DISPLAY_FIELDS, listingLabel, listingTitle, listingSubtitle } from '@/lib/categories'
import { isChatOpen, chatTimeLeft } from '@/lib/chat'

const SHIPPING_PROVIDERS = ['Kerry', 'Flash', 'ไปรษณีย์ไทย', 'J&T', 'อื่นๆ']

export default function NotificationsPage() {
  const router = useRouter()
  const supabase = createClient()
  const loaded = useRef(false)

  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<any[]>([])
  const [processing, setProcessing] = useState<string | null>(null)
  const [copiedTracking, setCopiedTracking] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Review modal
  const [reviewingOffer, setReviewingOffer] = useState<any>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [myReviews, setMyReviews] = useState<Set<string>>(new Set())

  // Counterparty contact info — fetched per-offer via RPC (email/phone are
  // no longer readable from the users table directly)
  const [contacts, setContacts] = useState<Record<string, { email?: string; phone?: string }>>({})

  // Delivery modal
  const [deliveryOffer, setDeliveryOffer] = useState<any>(null)
  const [deliveryMethod, setDeliveryMethod] = useState<'meetup' | 'shipping'>('meetup')
  const [meetingLocation, setMeetingLocation] = useState('')
  const [meetingDate, setMeetingDate] = useState('')
  const [shippingProvider, setShippingProvider] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [shippingCost, setShippingCost] = useState('')
  const [savingDelivery, setSavingDelivery] = useState(false)

  const load = useCallback(async () => {
    if (loaded.current) return
    loaded.current = true

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login?redirect=/matches'); return }
    setUser(user)

    const [asSellerRes, asBuyerRes, listRes, reviewRes] = await Promise.all([
      supabase.from('offers')
        .select(`*, listings ( id, type, ${LISTING_DISPLAY_FIELDS}, events ( name, event_date, province ) ), counterparty:buyer_id ( display_name, avatar_url )`)
        .eq('seller_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('offers')
        .select(`*, listings ( id, type, ${LISTING_DISPLAY_FIELDS}, events ( name, event_date, province ) ), counterparty:seller_id ( display_name, avatar_url )`)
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

    setMyReviews(new Set((reviewRes.data || []).map((r: any) => r.offer_id)))

    // Build unified timeline
    const timeline: any[] = []

    // Process offers where I'm seller
    ;(asSellerRes.data || []).forEach(o => {
      const isListingOwner = o.listings?.type === 'sell'
      timeline.push({
        ...o,
        _type: 'offer',
        _role: 'seller',
        _isIncoming: isListingOwner,
        _myConfirmField: 'seller' as const,
        _sortDate: o.updated_at || o.created_at,
      })
    })

    // Process offers where I'm buyer
    ;(asBuyerRes.data || []).forEach(o => {
      const isListingOwner = o.listings?.type === 'buy'
      timeline.push({
        ...o,
        _type: 'offer',
        _role: 'buyer',
        _isIncoming: isListingOwner,
        _myConfirmField: 'buyer' as const,
        _sortDate: o.updated_at || o.created_at,
      })
    })

    // Process my listings (no offers yet)
    ;(listRes.data || []).forEach(l => {
      const hasOffer = timeline.some(t => t._type === 'offer' && t.listing_id === l.id)
      if (!hasOffer) {
        timeline.push({
          ...l,
          _type: 'listing',
          _sortDate: l.updated_at || l.created_at,
        })
      }
    })

    timeline.sort((a, b) => new Date(b._sortDate).getTime() - new Date(a._sortDate).getTime())
    setItems(timeline)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const reload = async () => { loaded.current = false; await load() }

  const handleOffer = async (offerId: string, action: 'accepted' | 'rejected') => {
    if (action === 'rejected' && !confirm('ปฏิเสธข้อเสนอนี้?\n\nหลังปฏิเสธ คุณยังส่งข้อความถึงอีกฝ่ายได้อีก 2 วัน')) return
    setProcessing(offerId)
    // .eq('status','pending') guards against double-accepting a stale card
    const { error } = await supabase.from('offers').update({
      status: action,
      seller_response_at: new Date().toISOString(),
    }).eq('id', offerId).eq('status', 'pending')

    if (error) {
      alert('ดำเนินการไม่สำเร็จ: ' + error.message)
      await reload()
      setProcessing(null)
      return
    }

    const answered = items.find(o => o.id === offerId)
    if (answered) {
      const otherId = answered._role === 'seller' ? answered.buyer_id : answered.seller_id
      sendNotification(otherId, 'PloiBib',
        action === 'accepted' ? '✅ ข้อเสนอของคุณได้รับการตอบรับแล้ว!' : '❌ ข้อเสนอของคุณถูกปฏิเสธ',
        action === 'accepted' ? '/matches' : `/chat/${offerId}`)
    }
    await reload()
    setProcessing(null)
  }

  const handleConfirm = async (offerId: string, myConfirmField: 'buyer' | 'seller') => {
    setProcessing(offerId)
    const field = myConfirmField === 'buyer' ? 'buyer_confirmed' : 'seller_confirmed'

    try {
      const res = await fetch('/api/confirm-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId, role: myConfirmField }),
      })

      const result = await res.json()

      if (!res.ok) {
        alert('ยืนยันไม่สำเร็จ: ' + (result.error || 'เกิดข้อผิดพลาด'))
        setProcessing(null)
        return
      }

      // Optimistic UI update
      if (result.bothConfirmed) {
        setItems(prev => prev.map(item => {
          if (item.id !== offerId) return item
          return { ...item, buyer_confirmed: true, seller_confirmed: true, status: 'completed' }
        }))
        sendNotification(result.otherUserId, 'PloiBib', '🏃 ดีลสำเร็จ!', '/matches')
      } else {
        setItems(prev => prev.map(item => {
          if (item.id !== offerId) return item
          return { ...item, [field]: true }
        }))
        sendNotification(result.otherUserId, 'PloiBib', '✓ อีกฝ่ายยืนยันแล้ว รอคุณยืนยัน', '/matches')
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการยืนยัน กรุณาลองใหม่')
    }

    setProcessing(null)
  }

  const loadContact = async (offerId: string) => {
    if (contacts[offerId]) return
    const { data } = await supabase.rpc('get_counterparty_contact', { offer_id_param: offerId })
    const c = Array.isArray(data) ? data[0] : data
    if (c) setContacts(prev => ({ ...prev, [offerId]: c }))
  }

  const handleCancelPending = async (offerId: string) => {
    if (!confirm('ถอนข้อเสนอนี้?')) return
    setProcessing(offerId)
    const { error } = await supabase.from('offers')
      .update({ status: 'cancelled' })
      .eq('id', offerId)
      .eq('status', 'pending')
    if (error) alert('ดำเนินการไม่สำเร็จ: ' + error.message)
    await reload()
    setProcessing(null)
  }

  const handleCancelDeal = async (offer: any) => {
    if (!confirm('ยกเลิกดีลที่ตกลงกันแล้ว?\n\nการยกเลิกจะหัก Trust Score ของคุณ −15 คะแนน และประกาศจะกลับเข้าตลาดอีกครั้ง')) return
    setProcessing(offer.id)
    const { error } = await supabase.rpc('cancel_accepted_offer', { offer_id_param: offer.id })
    if (error) {
      alert('ยกเลิกไม่สำเร็จ: ' + error.message)
    } else {
      const otherId = offer._role === 'seller' ? offer.buyer_id : offer.seller_id
      sendNotification(otherId, 'PloiBib', '❌ อีกฝ่ายยกเลิกดีล', '/matches')
    }
    await reload()
    setProcessing(null)
  }

  const handleReportNoShow = async (offerId: string, reportedUserId: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการรายงานอีกฝ่ายว่าไม่มาตามนัด?')) return
    setProcessing(offerId)
    await supabase.rpc('report_no_show', { offer_id_param: offerId, reported_user_id: reportedUserId })
    await reload()
    setProcessing(null)
  }

  const handleSubmitReview = async () => {
    if (!reviewingOffer || !user) return
    setSubmittingReview(true)
    const reviewedId = reviewingOffer._role === 'seller' ? reviewingOffer.buyer_id : reviewingOffer.seller_id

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

  const handleSaveDelivery = async () => {
    if (!deliveryOffer) return
    setSavingDelivery(true)

    const update: any = { delivery_method: deliveryMethod }
    if (deliveryMethod === 'meetup') {
      update.meeting_location = meetingLocation
      update.meeting_date = meetingDate || null
    } else {
      update.shipping_provider = shippingProvider
      update.tracking_number = trackingNumber
      update.shipping_cost = parseInt(shippingCost) || 0
    }

    await supabase.from('offers').update(update).eq('id', deliveryOffer.id)

    const otherId = deliveryOffer._role === 'seller' ? deliveryOffer.buyer_id : deliveryOffer.seller_id
    if (deliveryMethod === 'meetup') {
      sendNotification(otherId, 'PloiBib', `📍 นัดเจอที่ ${meetingLocation}`, '/matches')
    } else {
      sendNotification(otherId, 'PloiBib', `📮 ส่งพัสดุ ${shippingProvider} เลขติดตาม: ${trackingNumber}`, '/matches')
    }

    setDeliveryOffer(null)
    setSavingDelivery(false)
    reload()
  }

  const openDeliveryModal = (offer: any) => {
    setDeliveryOffer(offer)
    setDeliveryMethod(offer.delivery_method || 'meetup')
    setMeetingLocation(offer.meeting_location || '')
    setMeetingDate(offer.meeting_date ? offer.meeting_date.slice(0, 16) : '')
    setShippingProvider(offer.shipping_provider || '')
    setTrackingNumber(offer.tracking_number || '')
    setShippingCost(offer.shipping_cost?.toString() || '')
  }

  const needsAction = (item: any) => {
    if (item._type === 'listing') return false
    if (item.status === 'pending' && item._isIncoming) return true
    if (item.status === 'accepted') {
      const myConfirmed = item._myConfirmField === 'seller' ? item.seller_confirmed : item.buyer_confirmed
      if (!myConfirmed) return true
    }
    return false
  }

  if (loading) return (
    <div className="pb-24"><Header title="แจ้งเตือน" />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  return (
    <div className="pb-24">
      <Header title="🔔 แจ้งเตือน" />
      <div className="p-4 space-y-3">
        {items.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🔔</div>
            <div className="text-gray-500">ยังไม่มีกิจกรรม</div>
            <div className="text-gray-400 text-sm mt-1">เมื่อมีคนสนใจบิบของคุณ จะแสดงที่นี่</div>
            <Link href="/search" className="inline-block mt-4 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">🔍 เข้าตลาด</Link>
          </div>
        ) : items.map(item => {
          if (item._type === 'listing') return <ListingCard key={`l-${item.id}`} listing={item} />

          const offer = item
          const listing = offer.listings
          const counterparty = offer.counterparty
          const counterpartyId = offer._role === 'seller' ? offer.buyer_id : offer.seller_id
          const myConfirmField = offer._myConfirmField as 'buyer' | 'seller'
          const myConfirmed = myConfirmField === 'seller' ? offer.seller_confirmed : offer.buyer_confirmed
          const otherConfirmed = myConfirmField === 'seller' ? offer.buyer_confirmed : offer.seller_confirmed
          const bothConfirmed = !!(offer.buyer_confirmed && offer.seller_confirmed)
          const isDealDone = offer.status === 'completed' || bothConfirmed
          const chatOpen = isChatOpen(offer) || (isDealDone && !offer.completed_at)
          const hasReviewed = myReviews.has(offer.id)
          const isExpanded = expandedId === offer.id
          const active = needsAction(offer)
          const timeAgo = getTimeAgo(offer._sortDate)

          return (
            <div key={offer.id}
              className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all cursor-pointer
                ${active ? 'border-blue-200' : 'border-gray-50'}`}
              onClick={() => {
                const willExpand = !isExpanded
                setExpandedId(willExpand ? offer.id : null)
                if (willExpand && offer.status === 'accepted' && !bothConfirmed) loadContact(offer.id)
              }}>

              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 shrink-0">
                    <div className={`w-2.5 h-2.5 rounded-full ${active ? 'bg-blue-500 animate-pulse' : 'bg-gray-300'}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] text-gray-400 mb-1">{timeAgo}</div>

                    <div className="text-sm font-semibold text-gray-800 mb-0.5">
                      {offer.status === 'pending' && offer._isIncoming && (
                        <>🔔 {counterparty?.display_name} สนใจ{offer._role === 'buyer' ? 'ขายให้' : 'ซื้อ'}</>
                      )}
                      {offer.status === 'pending' && !offer._isIncoming && (
                        <>📤 คุณเสนอ{offer._role === 'buyer' ? 'ซื้อ' : 'ขาย'}ไปแล้ว</>
                      )}
                      {offer.status === 'accepted' && !bothConfirmed && (
                        <>✅ ตอบรับแล้ว — {counterparty?.display_name}</>
                      )}
                      {isDealDone && (
                        <>🏃 ดีลสำเร็จ!</>
                      )}
                      {offer.status === 'rejected' && (
                        <>❌ ถูกปฏิเสธ</>
                      )}
                      {offer.status === 'cancelled' && (
                        <>⚪ ยกเลิก</>
                      )}
                    </div>

                    <div className="text-xs text-gray-500">
                      {listingLabel(listing)}
                    </div>

                    <div className="text-lg font-extrabold text-blue-600 mt-1">
                      ฿{offer.offer_price?.toLocaleString()}
                    </div>

                    {offer.status === 'pending' && offer._isIncoming && (
                      <span className="text-[10px] text-amber-600 font-semibold">รอคุณตอบรับ</span>
                    )}
                    {offer.status === 'pending' && !offer._isIncoming && (
                      <span className="text-[10px] text-gray-400">รอ{offer._role === 'buyer' ? 'ผู้ขาย' : 'ผู้ซื้อ'}ตอบรับ</span>
                    )}

                    {offer.status === 'pending' && offer.message && (
                      <div className="mt-1.5 text-xs text-gray-600 bg-gray-50 rounded-lg px-2.5 py-1.5 whitespace-pre-wrap break-words">
                        📝 {offer.message}
                      </div>
                    )}
                  </div>

                  <Link href={`/profile/${counterpartyId}`} className="shrink-0 flex flex-col items-center gap-1" onClick={e => e.stopPropagation()}>
                    {counterparty?.avatar_url ? (
                      <img src={counterparty.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs">🏃</div>
                    )}
                    <span className="text-[10px] text-blue-500 font-medium max-w-[60px] truncate hover:underline">
                      {counterparty?.display_name || 'ผู้ใช้'}
                    </span>
                  </Link>
                </div>

                {/* My own pending offer: chat + withdraw */}
                {offer.status === 'pending' && !offer._isIncoming && (
                  <div className="flex gap-2 mt-3 ml-5" onClick={e => e.stopPropagation()}>
                    <Link href={`/chat/${offer.id}`}
                      className="flex-1 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-semibold text-center hover:bg-blue-100 transition">
                      💬 แชท
                    </Link>
                    <button onClick={() => handleCancelPending(offer.id)}
                      disabled={processing === offer.id}
                      className="flex-1 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-400 hover:text-red-500 hover:border-red-200 transition disabled:opacity-50">
                      {processing === offer.id ? '...' : 'ถอนข้อเสนอ ✗'}
                    </button>
                  </div>
                )}

                {/* Inline action for pending incoming */}
                {offer.status === 'pending' && offer._isIncoming && (
                  <div className="flex gap-2 mt-3 ml-5" onClick={e => e.stopPropagation()}>
                    <Link href={`/chat/${offer.id}`} aria-label="แชท"
                      className="w-11 shrink-0 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold flex items-center justify-center hover:bg-blue-100 transition">
                      💬
                    </Link>
                    <button onClick={() => handleOffer(offer.id, 'rejected')}
                      disabled={processing === offer.id}
                      className="flex-1 py-2 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 disabled:opacity-50">
                      ปฏิเสธ ✗
                    </button>
                    <button onClick={() => handleOffer(offer.id, 'accepted')}
                      disabled={processing === offer.id}
                      className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
                      {processing === offer.id ? '...' : 'ตอบรับ ✓'}
                    </button>
                  </div>
                )}
              </div>

              {/* Rejected / cancelled: last words while the chat is still open */}
              {(offer.status === 'rejected' || offer.status === 'cancelled') && chatOpen && (
                <div className="px-4 pb-4 -mt-1 ml-5" onClick={e => e.stopPropagation()}>
                  <Link href={`/chat/${offer.id}`}
                    className="block w-full py-2 bg-gray-100 text-gray-600 rounded-xl text-xs font-semibold text-center hover:bg-gray-200 transition">
                    💬 ส่งข้อความถึง {counterparty?.display_name || 'อีกฝ่าย'}
                    <span className="font-normal text-gray-400"> · แชทปิดใน {chatTimeLeft(offer)}</span>
                  </Link>
                </div>
              )}

              {/* Expanded */}
              {isExpanded && (offer.status === 'accepted' || isDealDone) && (
                <div className="border-t border-gray-50 p-4 space-y-3 bg-gray-50/50" onClick={e => e.stopPropagation()}>

                  {/* Deal done: both confirmed → show success + review */}
                  {isDealDone && (
                    <div className="space-y-3">
                      <div className="bg-blue-50 rounded-xl p-4 text-center">
                        <div className="text-3xl mb-1">🎉</div>
                        <div className="text-sm font-bold text-blue-700">ดีลสำเร็จ!</div>
                        <div className="text-[10px] text-blue-400 mt-0.5">ทั้งสองฝ่ายยืนยันเรียบร้อยแล้ว</div>
                      </div>
                      <div className="flex gap-2">
                        {chatOpen && (
                          <Link href={`/chat/${offer.id}`}
                            className="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-semibold text-center">
                            💬 แชท
                          </Link>
                        )}
                        {!hasReviewed ? (
                          <button onClick={() => { setReviewingOffer(offer); setReviewRating(5); setReviewComment('') }}
                            className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold">
                            ⭐ รีวิว {counterparty?.display_name}
                          </button>
                        ) : (
                          <div className="flex-1 py-2.5 bg-amber-50 text-amber-600 rounded-xl text-sm font-semibold text-center">
                            ⭐ ให้คะแนนแล้ว
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Still in progress: accepted but not both confirmed yet */}
                  {offer.status === 'accepted' && !bothConfirmed && (
                    <>
                      <div className="bg-emerald-50 rounded-xl p-3 text-sm text-emerald-700 space-y-1.5">
                        <div className="font-semibold text-center">ติดต่อ{offer._role === 'buyer' ? 'ผู้ขาย' : 'ผู้ซื้อ'}</div>
                        {contacts[offer.id]?.email && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📧</span>
                            <a href={`mailto:${contacts[offer.id].email}`} className="underline">{contacts[offer.id].email}</a>
                          </div>
                        )}
                        {contacts[offer.id]?.phone && (
                          <div className="flex items-center gap-2 text-xs">
                            <span>📞</span>
                            <a href={`tel:${contacts[offer.id].phone}`} className="underline">{contacts[offer.id].phone}</a>
                          </div>
                        )}
                        {!contacts[offer.id] && (
                          <div className="text-xs text-center text-emerald-400">กำลังโหลดข้อมูลติดต่อ...</div>
                        )}
                      </div>

                      {/* Delivery info: meetup */}
                      {offer.delivery_method === 'meetup' && offer.meeting_location && (
                        <div className="bg-blue-50 rounded-xl p-3 text-sm space-y-1">
                          <div className="font-semibold text-blue-700">🤝 นัดเจอ</div>
                          <div className="text-xs text-blue-600">📍 {offer.meeting_location}</div>
                          {offer.meeting_date && (
                            <div className="text-xs text-blue-600">📅 {new Date(offer.meeting_date).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                          )}
                        </div>
                      )}

                      {/* Delivery info: shipping */}
                      {offer.delivery_method === 'shipping' && offer.shipping_provider && (
                        <div className="bg-purple-50 rounded-xl p-3 text-sm space-y-1">
                          <div className="font-semibold text-purple-700">📮 ส่งขนส่ง</div>
                          <div className="text-xs text-purple-600">ขนส่ง: {offer.shipping_provider}</div>
                          {offer.shipping_cost > 0 && (
                            <div className="text-xs text-purple-600">ค่าส่ง: ฿{offer.shipping_cost}</div>
                          )}
                          {offer.tracking_number && (
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex-1 bg-white border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs text-purple-700 font-mono select-all">
                                {offer.tracking_number}
                              </div>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(offer.tracking_number)
                                  setCopiedTracking(true)
                                  setTimeout(() => setCopiedTracking(false), 2000)
                                }}
                                className="shrink-0 px-2.5 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg">
                                {copiedTracking ? '✓ คัดลอกแล้ว' : 'คัดลอก'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2">
                        {offer._role === 'seller' && !offer.meeting_location && !offer.shipping_provider && (
                          <button onClick={() => openDeliveryModal(offer)}
                            className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">
                            📦 เลือกวิธีส่งมอบ
                          </button>
                        )}

                        {offer._role === 'seller' && (offer.meeting_location || offer.shipping_provider) && (
                          <button onClick={() => openDeliveryModal(offer)}
                            className="w-full py-2 text-xs text-blue-500 font-semibold">
                            แก้ไขข้อมูลการส่ง
                          </button>
                        )}

                        <div className="flex gap-2">
                          {chatOpen && (
                            <Link href={`/chat/${offer.id}`}
                              className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold text-center">
                              💬 แชท
                            </Link>
                          )}
                          {!myConfirmed ? (
                            <button onClick={() => handleConfirm(offer.id, myConfirmField)}
                              disabled={processing === offer.id}
                              className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                              {processing === offer.id ? '...' : `✓ ${myConfirmField === 'seller' ? 'ยืนยันส่งมอบแล้ว' : 'ยืนยันรับของแล้ว'}`}
                            </button>
                          ) : (
                            <div className="flex-1 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-semibold text-center">
                              ✓ คุณยืนยันแล้ว
                              {!otherConfirmed && <div className="text-[10px] text-emerald-400 font-normal">รอ{myConfirmField === 'seller' ? 'ผู้ซื้อ' : 'ผู้ขาย'}ยืนยัน</div>}
                            </div>
                          )}
                        </div>

                        <button onClick={() => handleReportNoShow(offer.id, counterpartyId)}
                          disabled={processing === offer.id}
                          className="w-full py-2 text-xs text-red-400 hover:text-red-600">
                          ⚠️ รายงานอีกฝ่ายไม่มาตามนัด
                        </button>

                        <button onClick={() => handleCancelDeal(offer)}
                          disabled={processing === offer.id}
                          className="w-full py-2 text-xs text-gray-400 hover:text-red-500">
                          ❌ ยกเลิกดีลนี้ (−15 คะแนน)
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Review Modal */}
      {reviewingOffer && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center" onClick={() => setReviewingOffer(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-4 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">ให้คะแนน & รีวิว</h3>
            </div>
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
              {reviewRating === 1 && 'แย่มาก'}{reviewRating === 2 && 'ไม่ค่อยดี'}{reviewRating === 3 && 'ปานกลาง'}{reviewRating === 4 && 'ดี'}{reviewRating === 5 && 'ยอดเยี่ยม!'}
            </div>
            <textarea value={reviewComment} onChange={e => setReviewComment(e.target.value)}
              placeholder="เขียนรีวิว (ไม่บังคับ)..." rows={3}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none" />
            <div className="flex gap-2">
              <button onClick={() => setReviewingOffer(null)} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500">ยกเลิก</button>
              <button onClick={handleSubmitReview} disabled={submittingReview}
                className="flex-1 py-3 bg-amber-500 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submittingReview ? 'กำลังส่ง...' : 'ส่งรีวิว'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Method Modal */}
      {deliveryOffer && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center" onClick={() => setDeliveryOffer(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-4 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">📦 เลือกวิธีส่งมอบ</h3>
            </div>

            <div className="flex bg-gray-100 rounded-xl p-1">
              <button onClick={() => setDeliveryMethod('meetup')}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${deliveryMethod === 'meetup' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
                🤝 นัดเจอ
              </button>
              <button onClick={() => setDeliveryMethod('shipping')}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${deliveryMethod === 'shipping' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-400'}`}>
                📮 ส่งขนส่ง
              </button>
            </div>

            {deliveryMethod === 'meetup' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">📍 สถานที่นัดเจอ</label>
                  <input type="text" value={meetingLocation} onChange={e => setMeetingLocation(e.target.value)}
                    placeholder="เช่น BTS อโศก, หน้างานวิ่ง" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">📅 วันเวลา (ไม่บังคับ)</label>
                  <input type="datetime-local" value={meetingDate} onChange={e => setMeetingDate(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ขนส่ง</label>
                  <select value={shippingProvider} onChange={e => setShippingProvider(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm bg-white">
                    <option value="">เลือกขนส่ง</option>
                    {SHIPPING_PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">เลข tracking</label>
                  <input type="text" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)}
                    placeholder="เลขพัสดุ" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ค่าส่ง (บาท)</label>
                  <input type="number" value={shippingCost} onChange={e => setShippingCost(e.target.value)}
                    placeholder="0" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => setDeliveryOffer(null)} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500">ยกเลิก</button>
              <button onClick={handleSaveDelivery} disabled={savingDelivery || (deliveryMethod === 'meetup' ? !meetingLocation : !shippingProvider)}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {savingDelivery ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ListingCard({ listing }: { listing: any }) {
  const timeAgo = getTimeAgo(listing._sortDate)
  const isBib = !listing.category || listing.category === 'bib_road' || listing.category === 'bib_trail'
  const typeLabel = listing.type === 'sell' ? (isBib ? 'ปล่อยบิบ' : 'ขาย') : (isBib ? 'ตั้งรับ' : 'หาซื้อ')
  const subtitle = listingSubtitle(listing)
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-50">
      <div className="flex items-start gap-3">
        <div className="mt-1 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] text-gray-400 mb-1">{timeAgo}</div>
          <div className="text-sm font-semibold text-gray-800">
            📤 คุณลงประกาศ {listingTitle(listing)}
          </div>
          <div className="text-xs text-gray-500">{[subtitle, typeLabel].filter(Boolean).join(' • ')}</div>
          {listing.price_mode === 'open' && listing.asking_price && (
            <div className="text-sm font-bold text-blue-600 mt-1">฿{listing.asking_price?.toLocaleString()}</div>
          )}
          <span className="text-[10px] text-gray-400 mt-1 block">
            {listing.status === 'waiting' ? 'ยังไม่มีคนสนใจ' : listing.status === 'matched' ? 'จับคู่แล้ว' : listing.status}
          </span>
        </div>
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
  if (days === 1) return 'เมื่อวาน'
  return `${days} วันที่แล้ว`
}
