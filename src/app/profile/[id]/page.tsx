'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { createClient } from '@/lib/supabase-client'

export default function PublicProfilePage() {
  const params = useParams()
  const userId = params.id as string
  const supabase = createClient()

  const [profile, setProfile] = useState<any>(null)
  const [stats, setStats] = useState<any>(null)
  const [listings, setListings] = useState<any[]>([])
  const [reviews, setReviews] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAllReviews, setShowAllReviews] = useState(false)

  useEffect(() => {
    async function load() {
      const [pRes, sRes, lRes, rRes] = await Promise.all([
        // email/phone columns are no longer readable via the API (v12)
        supabase.from('users').select('id, display_name, avatar_url, created_at').eq('id', userId).single(),
        supabase.from('user_stats').select('*').eq('user_id', userId).single(),
        supabase.from('listings')
          .select('*, events ( name, event_date, province )')
          .eq('user_id', userId)
          .eq('status', 'waiting')
          .order('created_at', { ascending: false })
          .limit(10),
        supabase.from('reviews')
          .select('*, reviewer:reviewer_id ( display_name, avatar_url )')
          .eq('reviewed_id', userId)
          .order('created_at', { ascending: false })
          .limit(20),
      ])

      if (pRes.data) setProfile(pRes.data)
      if (sRes.data) setStats(sRes.data)
      setListings(lRes.data || [])
      setReviews(rRes.data || [])
      setLoading(false)
    }
    if (userId) load()
  }, [userId])

  if (loading) {
    return (
      <div className="pb-24">
        <Header title="โปรไฟล์" showBack />
        <div className="p-4 flex items-center justify-center min-h-[50vh]">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="pb-24">
        <Header title="โปรไฟล์" showBack />
        <div className="p-4 text-center py-16">
          <div className="text-5xl mb-4">❓</div>
          <p className="text-gray-500">ไม่พบผู้ใช้</p>
        </div>
      </div>
    )
  }

  const repScore = stats
    ? Math.min(100, Math.max(0, 50 + (stats.completed_deals * 5) - (stats.cancelled_deals * 15) - (stats.no_response_count * 10)))
    : 50
  const repLevel = repScore >= 81 ? 'highly_trusted' : repScore >= 56 ? 'trusted' : 'new'
  const repLabels: Record<string, { text: string; emoji: string; cls: string }> = {
    new: { text: 'ใหม่', emoji: '🩶', cls: 'text-gray-500 bg-gray-50 border-gray-200' },
    trusted: { text: 'Trusted', emoji: '💙', cls: 'text-blue-700 bg-blue-50 border-blue-200' },
    highly_trusted: { text: 'Highly Trusted', emoji: '💚', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  }
  const rep = repLabels[repLevel]
  const avgRating = stats && stats.rating_count > 0 ? (stats.total_rating_sum / stats.rating_count).toFixed(1) : null
  const memberSince = new Date(profile.created_at).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3)

  return (
    <div className="pb-24">
      <Header title={profile.display_name || 'โปรไฟล์'} showBack />
      <div className="p-4 space-y-4">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center mx-auto mb-3">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-4xl">🏃</span>
            )}
          </div>
          <h2 className="text-lg font-bold text-gray-800">{profile.display_name}</h2>
          <p className="text-gray-300 text-xs mt-0.5">สมาชิกตั้งแต่ {memberSince}</p>
          <div className="flex justify-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map(i => (
              <svg key={i} className={`w-4 h-4 ${avgRating && i <= Math.round(parseFloat(avgRating)) ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}`} viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            ))}
            <span className="text-xs text-gray-400 ml-1">{avgRating ? `${avgRating} (${stats?.rating_count} รีวิว)` : 'ยังไม่มีรีวิว'}</span>
          </div>
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${rep.cls}`}>
            <span>{rep.emoji}</span>
            <span>{rep.text}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h3 className="font-bold text-sm mb-3 text-gray-700">สถิติ</h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="py-1">
              <div className="text-2xl font-extrabold text-emerald-600">{stats?.completed_deals || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium mt-0.5">ดีลสำเร็จ</div>
            </div>
            <div className="py-1">
              <div className={`text-2xl font-extrabold ${(stats?.cancelled_deals || 0) > 0 ? 'text-red-400' : 'text-gray-200'}`}>
                {stats?.cancelled_deals || 0}
              </div>
              <div className="text-[10px] text-gray-500 font-medium mt-0.5">การยกเลิก</div>
            </div>
            <div className="py-1">
              <div className={`text-2xl font-extrabold ${repScore >= 81 ? 'text-emerald-600' : repScore >= 56 ? 'text-blue-600' : 'text-gray-400'}`}>
                {repScore}
              </div>
              <div className="text-[10px] text-gray-500 font-medium mt-0.5">Trust Score</div>
            </div>
          </div>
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
        </div>

        {/* Reviews Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-50">
            <h3 className="font-bold text-sm text-gray-700">
              รีวิวจากผู้ใช้งาน ({reviews.length})
            </h3>
          </div>

          {reviews.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-3xl mb-2">⭐</div>
              <p className="text-sm text-gray-400">ยังไม่มีรีวิว</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {visibleReviews.map((review: any) => {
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

              {reviews.length > 3 && !showAllReviews && (
                <button onClick={() => setShowAllReviews(true)}
                  className="w-full p-3 text-center text-xs text-blue-600 font-semibold hover:bg-gray-50 transition">
                  ดูรีวิวทั้งหมด ({reviews.length}) →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Active Listings */}
        {listings.length > 0 && (
          <div>
            <h3 className="font-bold text-sm text-gray-800 mb-3">Active Listings ({listings.length})</h3>
            <div className="space-y-3">
              {listings.map((l: any) => {
                const ev = l.events
                const includes: string[] = []
                if (l.includes_bib) includes.push(`บิบ${l.bib_gender ? ` (${l.bib_gender})` : ''}`)
                if (l.includes_shirt) includes.push(`เสื้อ${l.shirt_size ? ` ${l.shirt_size}` : ''}`)
                if (l.includes_finisher_shirt) includes.push(`Finisher${l.finisher_shirt_size ? ` ${l.finisher_shirt_size}` : ''}`)
                if (l.includes_medal) includes.push('เหรียญ')
                if (l.includes_other) includes.push(l.includes_other)

                return (
                  <div key={l.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm text-gray-800">{ev?.name} • {l.distance}</h4>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {includes.map(inc => <span key={inc} className="text-[10px] bg-gray-50 text-gray-500 px-1.5 py-0.5 rounded">{inc}</span>)}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${l.type === 'sell' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                          {l.type === 'sell' ? 'ปล่อยบิบ' : 'ตั้งรับ'}
                        </span>
                        {l.price_mode === 'open' && (
                          <div className="text-lg font-extrabold text-blue-600 mt-1">฿{l.asking_price?.toLocaleString()}</div>
                        )}
                      </div>
                    </div>
                    {l.type === 'sell' && (
                      <Link href={`/create?event=${ev?.id || l.event_id}&distance=${l.distance}&type=buy`}
                        className="block w-full mt-3 py-2 text-center bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
                        สนใจซื้อบิบนี้ →
                      </Link>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
