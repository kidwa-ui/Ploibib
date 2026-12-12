'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'
import { sendNotification } from '@/lib/push-notifications'
import { listingTitle } from '@/lib/categories'
import { isChatOpen, chatTimeLeft, OFFER_STATUS_LABEL } from '@/lib/chat'

export default function ChatPage() {
  const params = useParams()
  const offerId = params.offerId as string
  const router = useRouter()
  const supabase = createClient()

  const [user, setUser] = useState<any>(null)
  const [offer, setOffer] = useState<any>(null)
  const [otherUser, setOtherUser] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const loaded = useRef(false)
  const lastMarkedRef = useRef<string | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchMessages = useCallback(async () => {
    if (!offerId) return
    const { data } = await supabase
      .from('messages')
      .select('*, users:sender_id ( display_name, avatar_url )')
      .eq('offer_id', offerId)
      .order('created_at', { ascending: true })
    if (data) setMessages(data)
  }, [offerId])

  // Initial load
  useEffect(() => {
    async function init() {
      if (loaded.current) return
      loaded.current = true

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login?redirect=/chat/' + offerId); return }
      setUser(user)

      // Fetch offer with both parties' info
      const { data: offerData } = await supabase
        .from('offers')
        .select('*, listings ( *, events ( name ) ), buyer:buyer_id ( display_name, avatar_url ), seller:seller_id ( display_name, avatar_url )')
        .eq('id', offerId)
        .single()

      if (!offerData || (offerData.buyer_id !== user.id && offerData.seller_id !== user.id)) {
        router.push('/matches')
        return
      }

      setOffer(offerData)

      // Determine the other user
      const isBuyer = offerData.buyer_id === user.id
      setOtherUser(isBuyer ? offerData.seller : offerData.buyer)

      // Fetch messages
      await fetchMessages()
      setLoading(false)
    }
    init()
  }, [offerId])

  // The deal can change while the chat is open (accepted, rejected, ...)
  const refreshOffer = useCallback(async () => {
    const { data } = await supabase
      .from('offers')
      .select('status, completed_at, closed_at, buyer_confirmed, seller_confirmed')
      .eq('id', offerId)
      .maybeSingle()
    if (data) setOffer((prev: any) => prev ? { ...prev, ...data } : prev)
  }, [offerId])

  const chatOpen = isChatOpen(offer)

  // Poll for new messages + deal status every 5 seconds
  useEffect(() => {
    if (loading || !chatOpen) return
    const interval = setInterval(() => { fetchMessages(); refreshOffer() }, 5000)
    return () => clearInterval(interval)
  }, [loading, chatOpen, fetchMessages, refreshOffer])

  // Auto-scroll when new messages arrive
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Mark chat as read — only when the newest message changes, so the
  // 5-second poll doesn't write on every tick
  useEffect(() => {
    if (!user || loading) return
    const latest = messages[messages.length - 1]
    const latestKey = latest ? String(latest.id) : 'none'
    if (lastMarkedRef.current === latestKey) return
    lastMarkedRef.current = latestKey
    supabase.from('chat_reads').upsert({
      offer_id: offerId,
      user_id: user.id,
      last_read_at: new Date().toISOString(),
    }).then(() => {})
  }, [messages, user, loading])

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || sending || !chatOpen) return
    setSending(true)
    const content = newMessage.trim()
    setNewMessage('')

    setSendError(false)

    // Optimistic add
    const optimistic = {
      id: 'temp-' + Date.now(),
      offer_id: offerId,
      sender_id: user.id,
      content,
      created_at: new Date().toISOString(),
      users: { display_name: 'คุณ', avatar_url: null },
    }
    setMessages(prev => [...prev, optimistic])

    const { error: insertError } = await supabase.from('messages').insert({
      offer_id: offerId,
      sender_id: user.id,
      content,
    })

    if (insertError) {
      // Remove optimistic message and show error
      setMessages(prev => prev.filter(m => m.id !== optimistic.id))
      setNewMessage(content)
      setSendError(true)
      setSending(false)
      refreshOffer()  // maybe the chat just closed
      return
    }

    // Push-notify the counterparty (fire-and-forget)
    if (offer) {
      const otherId = offer.buyer_id === user.id ? offer.seller_id : offer.buyer_id
      sendNotification(otherId, 'PloiBib', `💬 ${content.slice(0, 80)}`, `/chat/${offerId}`)
    }

    await fetchMessages()
    setSending(false)
  }

  if (loading) return (
    <div className="pb-24">
      <Header title="แชท" showBack />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  if (!offer) return (
    <div className="pb-24">
      <Header title="แชท" showBack />
      <div className="p-8 text-center text-gray-400">ไม่พบข้อมูล</div>
    </div>
  )

  const eventName = listingTitle(offer.listings) || 'ดีล'
  const timeLeft = chatTimeLeft(offer)
  const isListingOwner = offer.listings?.user_id === user?.id
  const closedText = offer.status === 'completed'
    ? 'แชทนี้ปิดแล้ว เนื่องจากดีลสำเร็จเกิน 2 วัน'
    : offer.status === 'rejected' ? 'แชทนี้ปิดแล้ว เนื่องจากข้อเสนอถูกปฏิเสธเกิน 2 วัน'
    : offer.status === 'cancelled' ? 'แชทนี้ปิดแล้ว เนื่องจากข้อเสนอถูกยกเลิกเกิน 2 วัน'
    : 'แชทนี้ปิดแล้ว'

  return (
    <div className="flex flex-col h-screen max-h-screen">
      <Header title={otherUser?.display_name || 'แชท'} showBack
        right={
          <div className="text-[10px] text-blue-100 text-right">
            <div>{eventName}</div>
            <div>฿{offer.offer_price?.toLocaleString()}</div>
          </div>
        }
      />

      {/* Status banner */}
      {!chatOpen ? (
        <div className="bg-gray-100 px-4 py-2 text-center text-xs text-gray-500">{closedText}</div>
      ) : offer.status === 'pending' ? (
        <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 text-center text-xs text-amber-700">
          ⏳ ข้อเสนอนี้ยังรอการตอบรับ — คุยรายละเอียดกันได้ แต่<b>อย่าเพิ่งโอนเงิน</b>จนกว่าดีลจะถูกตอบรับ
        </div>
      ) : (offer.status === 'rejected' || offer.status === 'cancelled') ? (
        <div className="bg-gray-100 px-4 py-2 text-center text-xs text-gray-500">
          ข้อเสนอนี้{offer.status === 'rejected' ? 'ถูกปฏิเสธ' : 'ถูกยกเลิก'}แล้ว · ส่งข้อความได้อีก {timeLeft}
        </div>
      ) : null}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {/* Deal info header */}
        <div className="bg-blue-50 rounded-xl p-3 text-center text-xs text-blue-600 mb-2">
          <div className="font-semibold">{eventName} • ฿{offer.offer_price?.toLocaleString()}</div>
          <div className="text-[10px] text-blue-400 mt-0.5">
            {OFFER_STATUS_LABEL[offer.status] || ''}
            {offer.status === 'pending' && isListingOwner && (
              <> · <Link href="/matches" className="underline font-semibold">ตอบรับ/ปฏิเสธ</Link></>
            )}
          </div>
          {offer.message && (
            <div className="mt-2 pt-2 border-t border-blue-100 text-[11px] text-gray-600 text-left whitespace-pre-wrap break-words">
              <span className="text-blue-400">📝 ข้อความแนบข้อเสนอ:</span> {offer.message}
            </div>
          )}
        </div>

        {messages.length === 0 && (
          <div className="text-center py-8">
            <div className="text-3xl mb-2">💬</div>
            <div className="text-sm text-gray-400">เริ่มสนทนาได้เลย!</div>
            <div className="text-xs text-gray-300 mt-1">สอบถามรายละเอียด หรือนัดหมายรับส่งของ</div>
          </div>
        )}

        {messages.map((msg: any, idx: number) => {
          const isMe = msg.sender_id === user?.id
          const msgDate = new Date(msg.created_at)
          const msgTime = msgDate.toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          })
          const msgDay = msgDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
          const prevMsgDay = idx > 0
            ? new Date(messages[idx - 1].created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
            : null
          const showDateSeparator = msgDay !== prevMsgDay

          return (
            <div key={msg.id}>
              {showDateSeparator && (
                <div className="flex items-center gap-2 my-3">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-[10px] text-gray-400 shrink-0">{msgDay}</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
              )}
            <div className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
              {!isMe && (
                <div className="shrink-0">
                  {otherUser?.avatar_url ? (
                    <img src={otherUser.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs">🏃</div>
                  )}
                </div>
              )}
              <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  isMe
                    ? 'bg-blue-600 text-white rounded-br-md'
                    : 'bg-white text-gray-800 border border-gray-100 rounded-bl-md'
                }`}>
                  {msg.content}
                </div>
                <div className={`text-[10px] text-gray-300 mt-1 ${isMe ? 'text-right' : ''}`}>
                  {msgTime}
                </div>
              </div>
            </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      {sendError && (
        <div className="bg-red-50 border-t border-red-100 px-4 py-2 text-xs text-red-600 shrink-0 flex items-center justify-between">
          <span>ส่งข้อความไม่สำเร็จ กรุณาลองใหม่</span>
          <button onClick={() => setSendError(false)} className="text-red-400 ml-2">✕</button>
        </div>
      )}
      {chatOpen ? (
        <div className="bg-white border-t border-gray-100 p-3 flex gap-2 shrink-0">
          <input
            type="text"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
            placeholder="พิมพ์ข้อความ..."
            maxLength={1000}
            className="flex-1 bg-gray-100 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center shrink-0 hover:bg-blue-700 transition disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="bg-gray-100 p-3 text-center text-xs text-gray-400 shrink-0">
          ไม่สามารถส่งข้อความได้ แชทปิดแล้ว
        </div>
      )}
    </div>
  )
}
