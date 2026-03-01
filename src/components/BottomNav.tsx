'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-client'

const tabs = [
  { href: '/', label: 'หน้าแรก', icon: '🏠' },
  { href: '/search', label: 'ตลาด', icon: '🔍' },
  { href: '/create', label: 'ลงขาย', icon: '📤' },
  { href: '/matches', label: 'แจ้งเตือน', icon: '🔔' },
  { href: '/profile', label: 'โปรไฟล์', icon: '👤' },
]

export default function BottomNav() {
  const pathname = usePathname()
  const [pendingCount, setPendingCount] = useState(0)

  // Hide BottomNav on chat pages (chat uses full-screen layout with its own input)
  const isChat = pathname.startsWith('/chat/')

  useEffect(() => {
    if (isChat) return
    async function checkOffers() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Count pending offers + accepted offers needing action
      const [pendingRes, acceptedRes] = await Promise.all([
        supabase
          .from('offers')
          .select('*', { count: 'exact', head: true })
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`)
          .eq('status', 'pending'),
        supabase
          .from('offers')
          .select('buyer_id, seller_id, buyer_confirmed, seller_confirmed, delivery_method')
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`)
          .eq('status', 'accepted'),
      ])

      let actionNeeded = pendingRes.count || 0
      // Count accepted offers where user hasn't confirmed or delivery not set up
      ;(acceptedRes.data || []).forEach((o: any) => {
        const isSeller = o.seller_id === user.id
        const myConfirmed = isSeller ? o.seller_confirmed : o.buyer_confirmed
        if (!myConfirmed) actionNeeded++
      })

      setPendingCount(actionNeeded)
    }

    checkOffers()
    const interval = setInterval(checkOffers, 30000)
    return () => clearInterval(interval)
  }, [pathname, isChat])

  if (isChat) return null

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-lg border-t border-gray-100 px-2 py-1.5 flex justify-around z-50">
      {tabs.map(t => {
        const active = t.href === '/' ? pathname === '/' : pathname.startsWith(t.href)
        return (
          <Link key={t.href} href={t.href}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition relative ${active ? 'text-blue-600' : 'text-gray-400'}`}>
            <span className="text-xl leading-none">{t.icon}</span>
            <span className={`text-[10px] mt-0.5 ${active ? 'font-semibold' : ''}`}>{t.label}</span>
            {t.href === '/matches' && pendingCount > 0 && (
              <span className="absolute -top-0.5 right-1 w-4 h-4 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold animate-pulse">
                {pendingCount}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}
