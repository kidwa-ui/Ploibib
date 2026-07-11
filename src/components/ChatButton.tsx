'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'

// Header chat entry — links to /chats with an unread-message badge.
// Re-checks on every route change (so the badge clears after reading a chat)
// and every 30s while idle.
export default function ChatButton() {
  const [unread, setUnread] = useState(0)
  const [loggedIn, setLoggedIn] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const supabase = createClient()
    let active = true

    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!active) return
      setLoggedIn(!!user)
      if (!user) { setUnread(0); return }
      const { data, error } = await supabase.rpc('get_unread_message_counts')
      if (!active || error) return
      setUnread((data || []).reduce((sum: number, r: any) => sum + Number(r.unread), 0))
    }

    check()
    const interval = setInterval(check, 30000)
    return () => { active = false; clearInterval(interval) }
  }, [pathname])

  if (!loggedIn) return null

  return (
    <Link
      href="/chats"
      aria-label="แชท"
      className="relative w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-95 text-white shrink-0"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
      {unread > 0 && (
        <span
          className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-[3px] text-white text-[9px] font-black rounded-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #FF5F5F, #DC2626)',
            boxShadow: '0 2px 6px rgba(220,38,38,0.55)',
            border: '2px solid white',
          }}
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  )
}
