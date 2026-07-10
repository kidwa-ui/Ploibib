'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'
import Header from '@/components/Header'
import Link from 'next/link'
import { isPushSupported, getPushPermissionState, subscribeToPush, unsubscribeFromPush } from '@/lib/push-notifications'

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const loaded = useRef(false)

  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [stats, setStats] = useState<any>(null)
  const [myListings, setMyListings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  // Push notification
  const [pushState, setPushState] = useState<'granted' | 'denied' | 'default' | 'unsupported'>('unsupported')
  const [pushLoading, setPushLoading] = useState(false)

  // Edit name
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)

  // Stats detail modal
  const [statsModal, setStatsModal] = useState<'completed' | 'partners' | 'cancelled' | null>(null)
  const [statsOffers, setStatsOffers] = useState<any[]>([])
  const [statsLoading, setStatsLoading] = useState(false)

  // Reviews
  const [myReviews, setMyReviews] = useState<any[]>([])
  const [showAllReviews, setShowAllReviews] = useState(false)

  // Pending offers badge
  const [pendingCount, setPendingCount] = useState(0)

  // Listing management
  const [editListing, setEditListing] = useState<any>(null)
  const [editPrice, setEditPrice] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (loaded.current) return
    loaded.current = true
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUser(user)
      const [pRes, sRes, lRes, rRes] = await Promise.all([
        // email/phone columns are no longer readable via the API (v12)
        supabase.from('users').select('id, display_name, avatar_url, created_at').eq('id', user.id).single(),
        supabase.from('user_stats').select('*').eq('user_id', user.id).single(),
        supabase.from('listings')
          .select('*, events(name, event_date, province)')
          .eq('user_id', user.id)
          .eq('status', 'waiting')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase.from('reviews')
          .select('*, reviewer:reviewer_id ( display_name, avatar_url )')
          .eq('reviewed_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ])
      if (pRes.data) {
        setProfile(pRes.data)
        if (pRes.data.avatar_url) setAvatarUrl(pRes.data.avatar_url)
        setNameInput(pRes.data.display_name || '')
      }
      if (sRes.data) setStats(sRes.data)
      if (lRes.data) setMyListings(lRes.data)
      setMyReviews(rRes.data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    getPushPermissionState().then(setPushState)
  }, [])

  useEffect(() => {
    async function checkPending() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const [pendingRes, acceptedRes] = await Promise.all([
        supabase.from('offers').select('*', { count: 'exact', head: true })
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`).eq('status', 'pending'),
        supabase.from('offers').select('buyer_id, seller_id, buyer_confirmed, seller_confirmed')
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`).eq('status', 'accepted'),
      ])
      let count = pendingRes.count || 0
      ;(acceptedRes.data || []).forEach((o: any) => {
        const myConfirmed = o.seller_id === user.id ? o.seller_confirmed : o.buyer_confirmed
        if (!myConfirmed) count++
      })
      setPendingCount(count)
    }
    checkPending()
  }, [])

  const openEditModal = async (l: any) => {
    setEditListing(l)
    setEditNote(l.note || '')
    if (l.price_mode === 'hidden') {
      // Secret prices live in listing_private (owner-only RLS)
      setEditPrice('')
      const { data } = await supabase
        .from('listing_private')
        .select('min_price, max_price')
        .eq('listing_id', l.id)
        .maybeSingle()
      const v = l.type === 'sell' ? data?.min_price : data?.max_price
      if (v) setEditPrice(String(v))
    } else {
      setEditPrice(l.asking_price ? String(l.asking_price) : '')
    }
  }

  const handleSaveEdit = async () => {
    if (!editListing) return
    setEditSaving(true)
    const updateData: any = { note: editNote || null }
    const priceVal = parseInt(editPrice)
    const validPrice = !isNaN(priceVal) && priceVal > 0

    if (validPrice && editListing.price_mode === 'open') {
      updateData.asking_price = priceVal
    }
    await supabase.from('listings').update(updateData).eq('id', editListing.id)

    if (validPrice && editListing.price_mode === 'hidden') {
      await supabase.from('listing_private').upsert({
        listing_id: editListing.id,
        min_price: editListing.type === 'sell' ? priceVal : null,
        max_price: editListing.type === 'buy' ? priceVal : null,
      })
    }

    setMyListings(prev => prev.map(l => l.id === editListing.id ? { ...l, ...updateData } : l))
    setEditListing(null)
    setEditSaving(false)
  }

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm('ลบประกาศนี้? ดำเนินการแล้วไม่สามารถกู้คืนได้')) return
    // Check for accepted offers
    const { data: accepted } = await supabase
      .from('offers')
      .select('id')
      .eq('listing_id', listingId)
      .in('status', ['accepted', 'completed'])
      .limit(1)
    if (accepted && accepted.length > 0) {
      alert('ไม่สามารถลบประกาศนี้ได้ เนื่องจากมีข้อเสนอที่ตกลงกันแล้ว')
      return
    }
    setDeletingId(listingId)
    await supabase.from('listings').delete().eq('id', listingId)
    setMyListings(prev => prev.filter(l => l.id !== listingId))
    setDeletingId(null)
  }

  const handleTogglePush = async () => {
    setPushLoading(true)
    if (pushState === 'granted') {
      await unsubscribeFromPush()
      setPushState('default')
    } else {
      const ok = await subscribeToPush()
      setPushState(ok ? 'granted' : 'denied')
    }
    setPushLoading(false)
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    if (file.size > 1048576) { alert('ไฟล์ใหญ่เกินไป (สูงสุด 1MB)'); return }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { alert('รองรับเฉพาะ JPG, PNG, WEBP'); return }
    setUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${user.id}/avatar.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) { alert('อัพโหลดไม่สำเร็จ: ' + error.message); setUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    const url = `${publicUrl}?t=${Date.now()}`
    await supabase.from('users').update({ avatar_url: url }).eq('id', user.id)
    setAvatarUrl(url)
    setUploading(false)
  }

  const handleSaveName = async () => {
    if (!nameInput.trim() || !user) return
    setSavingName(true)
    await Promise.all([
      supabase.from('users').update({ display_name: nameInput.trim() }).eq('id', user.id),
      supabase.auth.updateUser({ data: { display_name: nameInput.trim() } }),
    ])
    setProfile((p: any) => ({ ...p, display_name: nameInput.trim() }))
    setSavingName(false)
    setEditingName(false)
  }

  const openStatsModal = async (type: 'completed' | 'partners' | 'cancelled') => {
    if (!user) return
    setStatsModal(type)
    setStatsLoading(true)

    let query = supabase.from('offers')
      .select('*, listings ( id, type, distance, category, events ( name, event_date ) ), buyer:buyer_id ( display_name, avatar_url ), seller:seller_id ( display_name, avatar_url )')
      .order('updated_at', { ascending: false })

    if (type === 'completed') {
      query = query.eq('status', 'completed').or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    } else if (type === 'cancelled') {
      query = query.eq('status', 'cancelled').or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    } else {
      // partners: completed deals, will deduplicate by unique user
      query = query.eq('status', 'completed').or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    }

    const { data } = await query.limit(50)
    let offers = data || []

    if (type === 'partners') {
      // Deduplicate by unique counterparty, keep most recent
      const seen = new Set<string>()
      offers = offers.filter(o => {
        const otherId = o.buyer_id === user.id ? o.seller_id : o.buyer_id
        if (seen.has(otherId)) return false
        seen.add(otherId)
        return true
      })
    }

    setStatsOffers(offers)
    setStatsLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (loading) return (
    <div className="pb-24"><Header title="โปรไฟล์" />
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  )

  if (!user) return (
    <div className="pb-24"><Header title="โปรไฟล์" />
      <div className="p-4 text-center py-16">
        <div className="text-5xl mb-4">👤</div>
        <p className="text-gray-500 mb-4">เข้าสู่ระบบเพื่อดูโปรไฟล์ของคุณ</p>
        <Link href="/login?redirect=/profile" className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm">เข้าสู่ระบบ</Link>
      </div>
    </div>
  )

  const repScore = stats ? Math.min(100, Math.max(0, 50 + (stats.completed_deals * 5) - (stats.cancelled_deals * 15) - (stats.no_response_count * 10))) : 50
  const repLevel = repScore >= 81 ? 'highly_trusted' : repScore >= 56 ? 'trusted' : 'new'
  const repMap: Record<string, { text: string; emoji: string; cls: string }> = {
    new: { text: 'ใหม่', emoji: '🩶', cls: 'text-gray-500 bg-gray-50 border-gray-200' },
    trusted: { text: 'Trusted', emoji: '💙', cls: 'text-blue-700 bg-blue-50 border-blue-200' },
    highly_trusted: { text: 'Highly Trusted', emoji: '💚', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  }
  const rep = repMap[repLevel]
  const avgRating = stats && stats.rating_count > 0 ? (stats.total_rating_sum / stats.rating_count).toFixed(1) : null
  const displayName = profile?.display_name || user.email?.split('@')[0] || 'User'
  const memberSince = new Date(user.created_at).toLocaleDateString('th-TH', { month: 'short', year: 'numeric' })

  return (
    <div className="pb-24"><Header title="โปรไฟล์" />
      <div className="p-4 space-y-4">

        {/* Avatar + Name */}
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <div className="relative inline-block mb-3">
            <div onClick={() => fileInputRef.current?.click()} className="w-24 h-24 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center cursor-pointer group relative">
              {avatarUrl ? <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" /> : <span className="text-4xl">🏃</span>}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition rounded-full">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
            </div>
            {uploading && <div className="absolute inset-0 bg-white/80 rounded-full flex items-center justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>}
            <button onClick={() => fileInputRef.current?.click()} className="absolute -bottom-1 -right-1 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="hidden" />
          </div>

          {/* Name with edit */}
          {editingName ? (
            <div className="flex items-center gap-2 justify-center mb-1">
              <input
                type="text"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') setEditingName(false) }}
                autoFocus
                className="border border-blue-300 rounded-lg px-3 py-1.5 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-200 text-center w-40"
              />
              <button onClick={handleSaveName} disabled={savingName || !nameInput.trim()} className="text-xs bg-blue-600 text-white px-2.5 py-1.5 rounded-lg disabled:opacity-50">
                {savingName ? '...' : 'บันทึก'}
              </button>
              <button onClick={() => setEditingName(false)} className="text-xs text-gray-400 px-2 py-1.5">ยกเลิก</button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <h2 className="text-lg font-bold text-gray-800">{displayName}</h2>
              <button onClick={() => { setNameInput(displayName); setEditingName(true) }} className="text-gray-300 hover:text-blue-500 transition">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            </div>
          )}

          <p className="text-gray-400 text-xs">{user.email}</p>
          <p className="text-gray-300 text-[10px] mt-0.5">สมาชิกตั้งแต่ {memberSince}</p>

          <div className="flex justify-center gap-1 my-2">
            {[1,2,3,4,5].map(i => <svg key={i} className={`w-4 h-4 ${avgRating && i <= Math.round(parseFloat(avgRating)) ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>)}
            <span className="text-xs text-gray-400 ml-1">{avgRating ? `${avgRating} (${stats?.rating_count} รีวิว)` : 'ยังไม่มีรีวิว'}</span>
          </div>

          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${rep.cls}`}>
            <span>{rep.emoji}</span>
            <span>{rep.text}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm text-gray-700">สถิติ</h3>
            <span className="text-[10px] text-gray-400">กดดูประวัติ</span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            <button onClick={() => openStatsModal('completed')} className="hover:bg-emerald-50 rounded-xl py-2 transition group">
              <div className="text-2xl font-extrabold text-emerald-600">{stats?.completed_deals || 0}</div>
              <div className="text-[10px] text-gray-500 mt-0.5 font-medium">ดีลสำเร็จ</div>
              <div className="text-[9px] text-emerald-400 mt-0.5 opacity-0 group-hover:opacity-100 transition">ดูประวัติ →</div>
            </button>
            <button onClick={() => openStatsModal('partners')} className="hover:bg-blue-50 rounded-xl py-2 transition group">
              <div className="text-2xl font-extrabold text-blue-500">{stats?.deals_with_unique_users || 0}</div>
              <div className="text-[10px] text-gray-500 mt-0.5 font-medium">คู่ค้าทั้งหมด</div>
              <div className="text-[9px] text-blue-400 mt-0.5 opacity-0 group-hover:opacity-100 transition">ดูประวัติ →</div>
            </button>
            <button onClick={() => openStatsModal('cancelled')} className="hover:bg-red-50 rounded-xl py-2 transition group">
              <div className={`text-2xl font-extrabold ${(stats?.cancelled_deals || 0) > 0 ? 'text-red-400' : 'text-gray-200'}`}>
                {stats?.cancelled_deals || 0}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5 font-medium">การยกเลิก</div>
              <div className="text-[9px] text-red-300 mt-0.5 opacity-0 group-hover:opacity-100 transition">ดูประวัติ →</div>
            </button>
            <div className="py-2">
              <div className={`text-2xl font-extrabold ${repScore >= 81 ? 'text-emerald-600' : repScore >= 56 ? 'text-blue-600' : 'text-gray-400'}`}>
                {repScore}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5 font-medium">Trust Score</div>
            </div>
          </div>
          {/* Trust progress bar */}
          <div className="mt-3">
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-gray-400">ความน่าเชื่อถือ</span>
              <span className={`font-semibold ${repScore >= 81 ? 'text-emerald-600' : repScore >= 56 ? 'text-blue-600' : 'text-gray-400'}`}>
                {repScore}/100
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${repScore >= 81 ? 'bg-emerald-500' : repScore >= 56 ? 'bg-blue-500' : 'bg-gray-300'}`}
                style={{ width: `${repScore}%` }}
              />
            </div>
          </div>
          {(stats?.no_response_count || 0) > 0 && (
            <div className="mt-2 text-[10px] text-red-400 text-center bg-red-50 rounded-lg py-1">
              ⚠️ ไม่ตอบกลับ {stats.no_response_count} ครั้ง — ส่งผลต่อคะแนน
            </div>
          )}
        </div>

        {/* Active listings */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="flex justify-between items-center p-4 border-b border-gray-50">
            <h3 className="font-bold text-sm text-gray-700">Active Listings</h3>
            <Link href="/matches" className="text-xs text-blue-600 font-medium">ดูทั้งหมด →</Link>
          </div>
          {myListings.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-3xl mb-2">📭</div>
              <p className="text-sm text-gray-400">ยังไม่มีประกาศที่ active</p>
              <Link href="/create" className="inline-block mt-3 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                + ลงประกาศใหม่
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {myListings.map((l: any) => {
                const ev = l.events
                const eventDate = ev?.event_date
                  ? new Date(ev.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
                  : ''
                return (
                  <div key={l.id} className="p-3.5 flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${l.type === 'sell' ? 'bg-emerald-400' : 'bg-blue-400'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-gray-800 truncate">{ev?.name || 'งานวิ่ง'}</div>
                      <div className="text-xs text-gray-400">{l.distance} • {eventDate} • {l.type === 'sell' ? '📤 ขาย' : '🔍 หาซื้อ'}</div>
                    </div>
                    {l.price_mode === 'open' && l.asking_price && (
                      <div className="text-sm font-bold text-blue-600 shrink-0">฿{l.asking_price.toLocaleString()}</div>
                    )}
                    {l.price_mode === 'hidden' && (
                      <div className="text-xs text-gray-400 shrink-0">🔒 ซ่อน</div>
                    )}
                    <button onClick={() => openEditModal(l)}
                      className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-gray-50 text-gray-400 hover:bg-blue-50 hover:text-blue-500 transition text-sm">
                      ✏️
                    </button>
                    <button onClick={() => handleDeleteListing(l.id)}
                      disabled={deletingId === l.id}
                      className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-500 transition text-sm">
                      {deletingId === l.id ? '…' : '🗑️'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Push Notification Status */}
        {isPushSupported() && (
          <div id="notification-settings" className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">{pushState === 'granted' ? '🔔' : '🔕'}</span>
                <div>
                  <div className="text-sm font-semibold text-gray-800">แจ้งเตือน</div>
                  <div className="text-[10px] text-gray-400">
                    {pushState === 'granted' ? 'เปิดอยู่' : pushState === 'denied' ? 'ถูกบล็อก' : 'ปิดอยู่'}
                  </div>
                </div>
              </div>
              {pushState !== 'denied' && (
                <button onClick={handleTogglePush} disabled={pushLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${pushState === 'granted' ? 'bg-gray-100 text-gray-500' : 'bg-blue-600 text-white'}`}>
                  {pushLoading ? '...' : pushState === 'granted' ? 'ปิด' : 'เปิด'}
                </button>
              )}
            </div>
            {pushState === 'denied' && (
              <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-800 space-y-1.5">
                <div className="font-semibold">วิธีเปิดการแจ้งเตือนใน Browser</div>
                <div className="space-y-1 text-amber-700">
                  <div><span className="font-medium">Chrome:</span> กดไอคอนรูปกุญแจ 🔒 ซ้ายมือของ URL → Notifications → Allow</div>
                  <div><span className="font-medium">Firefox:</span> กดไอคอนรูปกุญแจ 🔒 → เพิ่มเติม → Permissions → Notifications → Allow</div>
                  <div><span className="font-medium">Safari:</span> Safari → Settings → Websites → Notifications → ตั้งค่า Allow</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick links */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <Link href="/matches" className="w-full px-4 py-3.5 text-left flex justify-between items-center hover:bg-gray-50 transition">
            <div className="flex items-center gap-3">
              <span className="text-xl">🤝</span>
              <div>
                <div className="text-sm font-semibold text-gray-800">ข้อเสนอและการแมช</div>
                <div className="text-[11px] text-gray-400">ดูข้อเสนอและประวัติดีลทั้งหมด</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {pendingCount > 0 && (
                <span className="min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
              <span className="text-gray-300">→</span>
            </div>
          </Link>
        </div>

        {/* How reputation works */}
        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
          <h3 className="font-semibold text-sm text-gray-600 mb-3">Trust Score คำนวณอย่างไร?</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2">
              <span className="text-sm text-gray-600">ดีลสำเร็จ 1 ครั้ง</span>
              <span className="text-sm font-bold text-emerald-600">+5</span>
            </div>
            <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2">
              <span className="text-sm text-gray-600">ยกเลิกดีล 1 ครั้ง</span>
              <span className="text-sm font-bold text-red-500">−15</span>
            </div>
            <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2">
              <span className="text-sm text-gray-600">ไม่ตอบกลับ 1 ครั้ง</span>
              <span className="text-sm font-bold text-red-400">−10</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="bg-white rounded-lg py-1.5 px-2">
              <div className="font-bold text-gray-500">🩶 ใหม่</div>
              <div className="text-gray-400">0–55</div>
            </div>
            <div className="bg-blue-50 rounded-lg py-1.5 px-2">
              <div className="font-bold text-blue-600">💙 Trusted</div>
              <div className="text-blue-400">56–80</div>
            </div>
            <div className="bg-emerald-50 rounded-lg py-1.5 px-2">
              <div className="font-bold text-emerald-600">💚 Highly</div>
              <div className="text-emerald-400">81+</div>
            </div>
          </div>
        </div>

        {/* My Reviews */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-50">
            <h3 className="font-bold text-sm text-gray-700">
              รีวิวที่ได้รับ ({myReviews.length})
            </h3>
          </div>
          {myReviews.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-3xl mb-2">⭐</div>
              <p className="text-sm text-gray-400">ยังไม่มีรีวิว</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {(showAllReviews ? myReviews : myReviews.slice(0, 3)).map((review: any) => {
                const reviewer = review.reviewer
                const reviewDate = new Date(review.created_at).toLocaleDateString('th-TH', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })
                return (
                  <div key={review.id} className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Link href={`/profile/${review.reviewer_id}`} className="shrink-0">
                        {reviewer?.avatar_url ? (
                          <img src={reviewer.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs">🏃</div>
                        )}
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link href={`/profile/${review.reviewer_id}`} className="text-xs font-semibold text-gray-800 hover:text-blue-600 truncate block">
                          {reviewer?.display_name || 'ผู้ใช้'}
                        </Link>
                        <div className="text-[10px] text-gray-400">{reviewDate}</div>
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        {[1,2,3,4,5].map(i => (
                          <svg key={i} className={`w-3.5 h-3.5 ${i <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} viewBox="0 0 24 24">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
                    )}
                  </div>
                )
              })}
              {myReviews.length > 3 && !showAllReviews && (
                <button onClick={() => setShowAllReviews(true)}
                  className="w-full p-3 text-center text-xs text-blue-600 font-semibold hover:bg-gray-50 transition">
                  ดูรีวิวทั้งหมด ({myReviews.length}) →
                </button>
              )}
            </div>
          )}
        </div>

        <button onClick={handleLogout} className="w-full py-3 rounded-xl border border-red-200 text-red-400 font-semibold text-sm hover:bg-red-50 transition">
          ออกจากระบบ
        </button>
      </div>

      {/* Edit Listing Modal */}
      {editListing && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center" onClick={() => setEditListing(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-4 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">แก้ไขประกาศ</h3>
            </div>
            <div className="bg-gray-50 rounded-xl px-3 py-2 text-xs text-gray-500">
              {editListing.events?.name || 'งานวิ่ง'}
              {editListing.distance ? ` • ${editListing.distance}` : ''}
              {' • '}{editListing.type === 'sell' ? 'ขาย' : 'หาซื้อ'}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {editListing.price_mode === 'hidden'
                  ? (editListing.type === 'sell' ? 'ราคาต่ำสุดที่รับได้ (฿)' : 'ราคาสูงสุดที่จ่ายได้ (฿)')
                  : 'ราคา (฿)'}
              </label>
              <input
                type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl text-sm"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">โน้ต / รายละเอียดเพิ่มเติม</label>
              <textarea
                value={editNote} onChange={e => setEditNote(e.target.value)}
                rows={3}
                className="w-full p-3 border border-gray-200 rounded-xl text-sm resize-none"
                placeholder="เช่น สภาพดี ไม่เคยใช้งาน..."
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setEditListing(null)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-500 text-sm font-semibold">
                ยกเลิก
              </button>
              <button onClick={handleSaveEdit} disabled={editSaving}
                className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60">
                {editSaving ? 'กำลังบันทึก…' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Detail Modal */}
      {statsModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-end justify-center" onClick={() => setStatsModal(null)}>
          <div className="w-full max-w-md bg-white rounded-t-3xl p-6 space-y-4 animate-slide-up max-h-[75vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">
                {statsModal === 'completed' && 'ดีลสำเร็จ'}
                {statsModal === 'partners' && 'คู่ค้า'}
                {statsModal === 'cancelled' && 'รายการที่ยกเลิก'}
              </h3>
            </div>

            {statsLoading ? (
              <div className="py-8 flex justify-center">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : statsOffers.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-3xl mb-2">📭</div>
                <p className="text-sm text-gray-400">ยังไม่มีรายการ</p>
              </div>
            ) : (
              <div className="space-y-2">
                {statsOffers.map((offer: any) => {
                  const otherId = offer.buyer_id === user?.id ? offer.seller_id : offer.buyer_id
                  const other = offer.buyer_id === user?.id ? offer.seller : offer.buyer
                  const ev = offer.listings?.events
                  const dateStr = new Date(offer.updated_at || offer.created_at).toLocaleDateString('th-TH', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })
                  return (
                    <div key={offer.id} className="bg-gray-50 rounded-xl p-3">
                      <div className="flex items-center gap-3">
                        <Link href={`/profile/${otherId}`} className="shrink-0">
                          {other?.avatar_url ? (
                            <img src={other.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm">🏃</div>
                          )}
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link href={`/profile/${otherId}`} className="text-sm font-semibold text-gray-800 hover:text-blue-600 truncate block">
                            {other?.display_name || 'ผู้ใช้'}
                          </Link>
                          <div className="text-xs text-gray-400">
                            {ev?.name || offer.listings?.category || ''} {offer.listings?.distance && `• ${offer.listings.distance}`}
                          </div>
                          <div className="text-[10px] text-gray-300">{dateStr}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-blue-600">฿{offer.offer_price?.toLocaleString()}</div>
                          <div className={`text-[10px] font-semibold ${offer.status === 'completed' ? 'text-emerald-500' : 'text-gray-400'}`}>
                            {offer.status === 'completed' ? 'สำเร็จ' : 'ยกเลิก'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <button onClick={() => setStatsModal(null)}
              className="w-full py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500">
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
