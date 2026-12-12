'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'
import { LISTING_DISPLAY_FIELDS, listingTitle } from '@/lib/categories'
import { isChatOpen } from '@/lib/chat'

const STATUS_CHIP: Record<string, { label: string; cls: string }> = {
  pending: { label: 'รอตอบรับ', cls: 'bg-amber-50 text-amber-600' },
  rejected: { label: 'ถูกปฏิเสธ', cls: 'bg-gray-100 text-gray-400' },
  cancelled: { label: 'ยกเลิกแล้ว', cls: 'bg-gray-100 text-gray-400' },
}

function getTimeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'เมื่อสักครู่'
  if (mins < 60) return `${mins} นาที`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ชม.`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'เมื่อวาน'
  return `${days} วัน`
}

export default function ChatsPage() {
  const router = useRouter()
  const supabase = createClient()
  const loaded = useRef(false)

  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (loaded.current) return
      loaded.current = true

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login?redirect=/chats'); return }

      // Every offer has a chat — from the moment it's made (see lib/chat.ts)
      const { data: offers } = await supabase
        .from('offers')
        .select(`*, buyer:buyer_id ( display_name, avatar_url ), seller:seller_id ( display_name, avatar_url ), listings ( ${LISTING_DISPLAY_FIELDS}, events ( name ) )`)
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(200)

      const allOffers = offers || []
      const ids = allOffers.map((o: any) => o.id)

      // Latest message per chat
      const lastMsgs: Record<string, any> = {}
      if (ids.length > 0) {
        const { data: msgs } = await supabase
          .from('messages')
          .select('offer_id, content, created_at, sender_id')
          .in('offer_id', ids)
          .order('created_at', { ascending: false })
          .limit(300)
        msgs?.forEach((m: any) => { if (!lastMsgs[m.offer_id]) lastMsgs[m.offer_id] = m })
      }

      // Unread counts
      const unreadMap: Record<string, number> = {}
      const { data: unreadData } = await supabase.rpc('get_unread_message_counts')
      ;(unreadData || []).forEach((r: any) => { unreadMap[r.offer_id] = Number(r.unread) })

      // Rejected / cancelled offers only show if someone actually talked,
      // or the 2-day "last word" window is still open
      const offerList = allOffers.filter((o: any) =>
        !['rejected', 'cancelled'].includes(o.status) || lastMsgs[o.id] || isChatOpen(o))

      const enriched = offerList.map((o: any) => ({
        ...o,
        _other: o.buyer_id === user.id ? o.seller : o.buyer,
        _last: lastMsgs[o.id] || null,
        _lastIsMine: lastMsgs[o.id]?.sender_id === user.id,
        _unread: unreadMap[o.id] || 0,
        _open: isChatOpen(o),
        _sortDate: lastMsgs[o.id]?.created_at || o.updated_at || o.created_at,
      }))

      enriched.sort((a: any, b: any) => new Date(b._sortDate).getTime() - new Date(a._sortDate).getTime())
      setRows(enriched)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return (
    <div className="pb-24"><Header title="💬 แชท" showBack />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  return (
    <div className="pb-24">
      <Header title="💬 แชท" showBack />
      <div className="p-4 space-y-2">
        {rows.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">💬</div>
            <div className="text-gray-500">ยังไม่มีแชท</div>
            <div className="text-gray-400 text-sm mt-1">แชทจะเปิดเมื่อคุณยื่นข้อเสนอ หรือมีคนยื่นข้อเสนอให้คุณ</div>
            <Link href="/search" className="inline-block mt-4 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">🔍 เข้าตลาด</Link>
          </div>
        ) : rows.map((row: any) => {
          const other = row._other
          return (
            <Link key={row.id} href={`/chat/${row.id}`}
              className={`flex items-center gap-3 bg-white rounded-2xl p-3.5 shadow-sm border transition hover:shadow-md
                ${row._unread > 0 ? 'border-blue-200' : 'border-gray-50'} ${!row._open ? 'opacity-60' : ''}`}>
              <div className="relative shrink-0">
                {other?.avatar_url ? (
                  <img src={other.avatar_url} alt="" className="w-11 h-11 rounded-full object-cover" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-lg">🏃</div>
                )}
                {row._unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                    {row._unread > 9 ? '9+' : row._unread}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm truncate ${row._unread > 0 ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>
                    {other?.display_name || 'ผู้ใช้'}
                  </span>
                  <span className="text-[10px] text-gray-400 shrink-0">
                    {row._last ? getTimeAgo(row._last.created_at) : getTimeAgo(row._sortDate)}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 truncate">
                  {listingTitle(row.listings) || 'ดีล'} • ฿{row.offer_price?.toLocaleString()}
                </div>
                <div className={`text-xs truncate mt-0.5 ${row._unread > 0 ? 'text-gray-700 font-medium' : 'text-gray-400'}`}>
                  {row._last
                    ? `${row._lastIsMine ? 'คุณ: ' : ''}${row._last.content}`
                    : 'เริ่มสนทนาได้เลย!'}
                </div>
              </div>
              {!row._open ? (
                <span className="shrink-0 text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">ปิดแล้ว</span>
              ) : STATUS_CHIP[row.status] && (
                <span className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full ${STATUS_CHIP[row.status].cls}`}>
                  {STATUS_CHIP[row.status].label}
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
