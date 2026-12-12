'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'

// Number of deals waiting on ME: offers on my listings that I haven't
// answered yet + accepted deals I haven't confirmed. Shared by the mobile
// bottom-nav bell and the desktop header bell.
export function useActionCount(enabled = true) {
  const pathname = usePathname()
  const [count, setCount] = useState(0)
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const supabase = createClient()
    let active = true

    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!active) return
      setLoggedIn(!!user)
      if (!user) { setCount(0); return }

      const [pendingRes, acceptedRes] = await Promise.all([
        supabase
          .from('offers')
          .select('id, listings ( user_id )')
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`)
          .eq('status', 'pending'),
        supabase
          .from('offers')
          .select('buyer_id, seller_id, buyer_confirmed, seller_confirmed')
          .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id}`)
          .eq('status', 'accepted'),
      ])
      if (!active) return

      // Only offers on my own listings need my answer — not the ones I sent
      let n = (pendingRes.data || []).filter((o: any) => o.listings?.user_id === user.id).length
      ;(acceptedRes.data || []).forEach((o: any) => {
        const myConfirmed = o.seller_id === user.id ? o.seller_confirmed : o.buyer_confirmed
        if (!myConfirmed) n++
      })
      setCount(n)
    }

    check()
    const interval = setInterval(check, 30000)
    return () => { active = false; clearInterval(interval) }
  }, [pathname, enabled])

  return { count, loggedIn }
}
