'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useActionCount } from '@/lib/useActionCount'

// Desktop header bell → /matches, with the same "waiting on you" badge
// as the mobile bottom-nav bell.
export default function NotificationBell() {
  const pathname = usePathname()
  const { count, loggedIn } = useActionCount()
  if (!loggedIn) return null

  const active = pathname.startsWith('/matches')

  return (
    <Link
      href="/matches"
      aria-label="แจ้งเตือน"
      title="แจ้งเตือน"
      className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition active:scale-95 text-white shrink-0
        ${active ? 'bg-white/30' : 'bg-white/15 hover:bg-white/25'}`}
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
      </svg>
      {count > 0 && (
        <span
          className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-[3px] text-white text-[9px] font-black rounded-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #FF5F5F, #DC2626)',
            boxShadow: '0 2px 6px rgba(220,38,38,0.55)',
            border: '2px solid white',
          }}
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}
