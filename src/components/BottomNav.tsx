'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-client'

const tabs = [
  { href: '/', label: 'หน้าแรก', icon: '🏠' },
  { href: '/search', label: 'หาบิบ', icon: '🔍' },
  { href: '/create', label: 'ลงบิบ', icon: '📤' },
  { href: '/matches', label: 'แมทช์', icon: '🤝' },
  { href: '/profile', label: 'โปรไฟล์', icon: '👤' },
]

export default function BottomNav() {
  const pathname = usePathname()
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    async function checkOffers() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { count } = await supabase
        .from('offers')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', user.id)
        .eq('status', 'pending')

      setPendingCount(count || 0)
    }

    checkOffers()
    // Poll every 30 seconds
    const interval = setInterval(checkOffers, 30000)
    return () => clearInterval(interval)
  }, [pathname])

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
