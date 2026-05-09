'use client'

import { useEffect } from 'react'

export default function PWARegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Capture beforeinstallprompt globally so the install modal can read it
    // whenever the user opens it (not just when a specific component mounts).
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      ;(window as any).__deferredInstallPrompt = e
      window.dispatchEvent(new CustomEvent('ploibib:install-available'))
    }
    const onInstalled = () => {
      ;(window as any).__deferredInstallPrompt = null
      window.dispatchEvent(new CustomEvent('ploibib:installed'))
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register('/sw.js')
        .catch(err => console.warn('SW registration failed:', err))
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  return null
}
