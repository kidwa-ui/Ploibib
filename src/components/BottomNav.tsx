'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-client'

function IconHome({ active }: { active: boolean }) {
  return (
    <svg className="w-6 h-6" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}

function IconSearch({ active }: { active: boolean }) {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function IconCreate({ active }: { active: boolean }) {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function IconBell({ active }: { active: boolean }) {
  return (
    <svg className="w-6 h-6" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

function IconProfile({ active }: { active: boolean }) {
  return (
    <svg className="w-6 h-6" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

const tabs = [
  { href: '/', label: 'หน้าแรก', Icon: IconHome },
  { href: '/search', label: 'ค้นหา', Icon: IconSearch },
  { href: '/create', label: 'ลงขาย', Icon: IconCreate },
  { href: '/matches', label: 'การแจ้งเตือน', Icon: IconBell },
  { href: '/profile', label: 'ฉัน', Icon: IconProfile },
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
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition relative ${active ? 'text-red-500' : 'text-gray-400'}`}>
            <t.Icon active={active} />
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
