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

const sideTabs = [
  { href: '/', label: 'หน้าแรก', Icon: IconHome },
  { href: '/search', label: 'ค้นหา', Icon: IconSearch },
  { href: '/matches', label: 'การแจ้งเตือน', Icon: IconBell },
  { href: '/profile', label: 'ฉัน', Icon: IconProfile },
]

export default function BottomNav() {
  const pathname = usePathname()
  const [pendingCount, setPendingCount] = useState(0)

  const isChat = pathname.startsWith('/chat/')

  useEffect(() => {
    if (isChat) return
    async function checkOffers() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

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

  const isCreateActive = pathname.startsWith('/create')

  return (
    <>
      {/* Spacer so page content doesn't hide behind nav */}
      <div className="h-20" />

      {/* Nav bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-white/95 backdrop-blur-xl border-t border-gray-100 shadow-2xl shadow-gray-300/40">
        <div className="flex items-end px-2 pt-2 pb-3">

          {/* Left two tabs */}
          {sideTabs.slice(0, 2).map(t => {
            const active = t.href === '/' ? pathname === '/' : pathname.startsWith(t.href)
            return (
              <Link key={t.href} href={t.href}
                className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-all relative
                  ${active ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <t.Icon active={active} />
                <span className={`text-[10px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>{t.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-600" />
                )}
              </Link>
            )
          })}

          {/* Center placeholder for FAB */}
          <div className="flex-1 flex justify-center">
            <div className="w-14" />
          </div>

          {/* Right two tabs */}
          {sideTabs.slice(2).map(t => {
            const active = pathname.startsWith(t.href)
            return (
              <Link key={t.href} href={t.href}
                className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-all relative
                  ${active ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>
                <t.Icon active={active} />
                <span className={`text-[10px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>{t.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-600" />
                )}
                {t.href === '/matches' && pendingCount > 0 && (
                  <span className="absolute top-0 right-3 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      </div>

      {/* FAB — separate element on top of nav bar, full circle visible */}
      <Link
        href="/create"
        className={`fixed left-1/2 -translate-x-1/2 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-xl shadow-blue-600/40 ring-4 ring-white transition-all active:scale-95
          ${isCreateActive ? 'bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'}`}
        style={{ bottom: '44px' }}
        aria-label="ลงขาย"
      >
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      </Link>
    </>
  )
}
