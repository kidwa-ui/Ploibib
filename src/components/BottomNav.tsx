'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-client'

/* ─── Icons ─────────────────────────────────────────────────────────────── */

function IconHome({ active }: { active: boolean }) {
  return active ? (
    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.47 3.841a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.061l-1.06-1.06V19.5a1.5 1.5 0 01-1.5 1.5H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.25a1.5 1.5 0 01-1.5-1.5V10.41l-1.06 1.06a.75.75 0 101.06 1.061l8.69-8.69z"/>
    </svg>
  ) : (
    <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  )
}

function IconSearch({ active }: { active: boolean }) {
  return (
    <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.6} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function IconBell({ active }: { active: boolean }) {
  return active ? (
    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" d="M5.25 9a6.75 6.75 0 0113.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 01-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 11-7.48 0 24.585 24.585 0 01-4.831-1.244.75.75 0 01-.298-1.205A8.217 8.217 0 005.25 9.75V9z" clipRule="evenodd"/>
    </svg>
  ) : (
    <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

function IconProfile({ active }: { active: boolean }) {
  return active ? (
    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd"/>
    </svg>
  ) : (
    <svg className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

/* ─── Tab button ─────────────────────────────────────────────────────────── */

function TabItem({
  href, label, active, badge = 0, children,
}: {
  href: string; label: string; active: boolean; badge?: number; children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={`relative flex flex-col items-center justify-center flex-1 py-1.5 rounded-2xl transition-colors duration-200 select-none ${active ? 'text-blue-600' : 'text-gray-400'}`}
    >
      {/* Icon area with active background pill */}
      <div className={`relative flex items-center justify-center w-11 h-8 rounded-xl transition-all duration-200 ${active ? 'bg-blue-50' : ''}`}>
        {children}

        {/* Notification badge */}
        {badge > 0 && (
          <span
            className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-[3px] text-white text-[9px] font-black rounded-full flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #FF5F5F, #DC2626)',
              boxShadow: '0 2px 6px rgba(220,38,38,0.55), 0 1px 2px rgba(0,0,0,0.15)',
              border: '2px solid white',
              letterSpacing: '-0.3px',
            }}
          >
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </div>

      {/* Label */}
      <span className={`text-[10px] mt-[3px] transition-all duration-200 leading-none ${active ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>

      {/* Active indicator dot */}
      {active && (
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[18px] h-[3px] rounded-full bg-blue-600" />
      )}
    </Link>
  )
}

/* ─── Main component ─────────────────────────────────────────────────────── */

export default function BottomNav() {
  const pathname = usePathname()
  const [pendingCount, setPendingCount] = useState(0)

  const isChat = pathname.startsWith('/chat/')
  const isCreateActive = pathname.startsWith('/create')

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

  return (
    <div className="md:hidden">
      {/* Page content spacer */}
      <div className="h-[68px]" />

      {/* ── Floating Nav Bar ──────────────────────────────────────────────── */}
      <div
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40"
        style={{ filter: 'drop-shadow(0 -2px 20px rgba(0,0,0,0.06))' }}
      >
        <div
          className="relative px-1 pt-1 pb-[12px] flex items-center"
          style={{
            background: 'rgba(255,255,255,0.93)',
            backdropFilter: 'blur(24px) saturate(200%)',
            WebkitBackdropFilter: 'blur(24px) saturate(200%)',
            borderRadius: '20px 20px 0 0',
            borderTop: '1px solid rgba(255,255,255,0.9)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,1)',
          }}
        >
          {/* Left 2 tabs */}
          <TabItem href="/" label="หน้าแรก" active={pathname === '/'}>
            <IconHome active={pathname === '/'} />
          </TabItem>
          <TabItem href="/search" label="ค้นหา" active={pathname.startsWith('/search')}>
            <IconSearch active={pathname.startsWith('/search')} />
          </TabItem>

          {/* Center gap — reserved for FAB */}
          <div className="flex-shrink-0 w-[60px]" />

          {/* Right 2 tabs */}
          <TabItem href="/matches" label="แจ้งเตือน" active={pathname.startsWith('/matches')} badge={pendingCount}>
            <IconBell active={pathname.startsWith('/matches')} />
          </TabItem>
          <TabItem href="/profile" label="ฉัน" active={pathname.startsWith('/profile')}>
            <IconProfile active={pathname.startsWith('/profile')} />
          </TabItem>
        </div>
      </div>

      {/* ── Floating Action Button (FAB) ──────────────────────────────────── */}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-50"
        style={{ bottom: '20px' }}
      >
        {/* Soft ambient halo (always visible, breathes) */}
        <div
          className="fab-halo absolute rounded-full pointer-events-none"
          style={{
            inset: '-9px',
            background: 'radial-gradient(circle, rgba(59,130,246,0.28) 0%, rgba(37,99,235,0.12) 50%, transparent 72%)',
          }}
        />

        {/* Pulse ring (idle animation) — hidden when active */}
        {!isCreateActive && (
          <div
            className="fab-glow-ring absolute rounded-full pointer-events-none"
            style={{
              inset: '-3px',
              background: 'rgba(99,155,255,0.35)',
            }}
          />
        )}

        {/* White border ring — creates separation from nav bar */}
        <div
          className="absolute rounded-full"
          style={{
            inset: '-3px',
            background: 'white',
            boxShadow: '0 0 0 1px rgba(0,0,0,0.03)',
          }}
        />

        {/* Main FAB button */}
        <Link
          href="/create"
          className="relative flex items-center justify-center rounded-full overflow-hidden select-none"
          style={{
            width: '56px',
            height: '56px',
            background: isCreateActive
              ? 'linear-gradient(145deg, #1D4ED8 0%, #1E40AF 100%)'
              : 'linear-gradient(145deg, #60A5FA 0%, #3B82F6 30%, #2563EB 65%, #1D4ED8 100%)',
            boxShadow: isCreateActive
              ? '0 4px 16px rgba(29,78,216,0.5), 0 2px 6px rgba(0,0,0,0.12), inset 0 -2px 4px rgba(0,0,0,0.12)'
              : '0 8px 28px rgba(37,99,235,0.6), 0 4px 10px rgba(37,99,235,0.3), 0 2px 4px rgba(0,0,0,0.08), inset 0 -2px 4px rgba(0,0,0,0.1)',
            transform: isCreateActive ? 'scale(0.94)' : 'scale(1)',
            transition: 'transform 0.15s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.15s ease',
          }}
          aria-label="ลงขาย"
        >
          {/* Inner highlight — gives 3D / glass depth */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: 'linear-gradient(155deg, rgba(255,255,255,0.40) 0%, rgba(255,255,255,0.10) 40%, transparent 55%)',
            }}
          />

          {/* Bottom inner shadow for depth */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.12) 100%)',
            }}
          />

          {/* Plus icon */}
          <svg
            className="relative z-10 text-white"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </Link>
      </div>
    </div>
  )
}
