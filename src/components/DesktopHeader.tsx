'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'
import EventSearchBar from './EventSearchBar'
import HamburgerMenu from './HamburgerMenu'
import ChatButton from './ChatButton'
import NotificationBell from './NotificationBell'

export default function DesktopHeader() {
  const [user, setUser] = useState<any>(null)
  const pathname = usePathname()

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const navLinks = [
    { href: '/', label: 'หน้าแรก' },
    { href: '/search', label: 'ตลาด' },
    { href: '/search?nearby=true', label: 'ใกล้ฉัน' },
  ]

  return (
    <header className="hidden md:block sticky top-0 z-30 bg-gradient-to-r from-blue-600 to-blue-500 shadow-lg shadow-blue-600/20">
      <div className="max-w-4xl mx-auto px-6 py-3 flex items-center gap-5">

        {/* Logo */}
        <Link href="/" className="shrink-0 flex flex-col leading-none mr-1">
          <span className="text-[9px] text-blue-200 font-medium tracking-widest uppercase">ยินดีต้อนรับสู่</span>
          <span className="text-[20px] font-extrabold tracking-tight">
            <span className="text-white">Ploi</span><span style={{ color: '#FFB800' }}>Bib</span>
          </span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1 shrink-0">
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors
                ${pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href.split('?')[0]))
                  ? 'bg-white/20 text-white'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
                }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Search bar */}
        <div className="flex-1">
          <EventSearchBar variant="desktop" />
        </div>

        {/* CTA + Auth */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/create"
            className="px-4 py-2 bg-white text-blue-600 rounded-xl text-[13px] font-bold hover:bg-blue-50 transition active:scale-95"
          >
            + ลงขาย
          </Link>
          <Link
            href={user ? '/profile' : '/login'}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/15 hover:bg-white/25 border border-white/20 rounded-xl text-[13px] font-semibold text-white transition active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            {user ? 'โปรไฟล์' : 'เข้าสู่ระบบ'}
          </Link>
          <NotificationBell />
          <ChatButton />
          <HamburgerMenu />
        </div>
      </div>
    </header>
  )
}
