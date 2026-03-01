'use client'

import { useState, useEffect } from 'react'
import { isPushSupported, isIOS, isStandalone, getPushPermissionState, subscribeToPush } from '@/lib/push-notifications'

export default function PushNotificationBanner() {
  const [show, setShow] = useState(false)
  const [iosWarning, setIosWarning] = useState(false)

  useEffect(() => {
    async function check() {
      if (sessionStorage.getItem('push-banner-dismissed')) return

      if (isIOS() && !isStandalone()) {
        setIosWarning(true)
        setShow(true)
        return
      }

      if (!isPushSupported()) return

      const state = await getPushPermissionState()
      if (state === 'default') {
        setShow(true)
      }
    }
    check()
  }, [])

  const handleEnable = async () => {
    if (iosWarning) {
      setShow(false)
      sessionStorage.setItem('push-banner-dismissed', '1')
      return
    }
    await subscribeToPush()
    setShow(false)
    sessionStorage.setItem('push-banner-dismissed', '1')
  }

  const handleDismiss = () => {
    setShow(false)
    sessionStorage.setItem('push-banner-dismissed', '1')
  }

  if (!show) return null

  return (
    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mx-4 mt-4 animate-slide-up">
      {iosWarning ? (
        <>
          <div className="text-sm font-semibold text-blue-800 mb-1">
            📲 สำหรับ iPhone กรุณา &ldquo;เพิ่มลงหน้าจอหลัก&rdquo; ก่อน
          </div>
          <p className="text-xs text-blue-600 mb-3">
            เปิด Safari → กดปุ่มแชร์ (share) → &ldquo;Add to Home Screen&rdquo; แล้วเปิดแจ้งเตือนได้
          </p>
          <button onClick={handleDismiss}
            className="w-full py-2 text-xs text-blue-500 font-semibold">
            เข้าใจแล้ว
          </button>
        </>
      ) : (
        <>
          <div className="text-sm font-semibold text-blue-800 mb-1">
            📲 เปิดแจ้งเตือนเพื่อไม่พลาดข้อเสนอ
          </div>
          <p className="text-xs text-blue-600 mb-3">
            รับแจ้งเตือนเมื่อมีคนสนใจบิบของคุณ หรือดีลสำเร็จ
          </p>
          <div className="flex gap-2">
            <button onClick={handleDismiss}
              className="flex-1 py-2 text-xs text-gray-400 font-semibold">
              ไว้ทีหลัง
            </button>
            <button onClick={handleEnable}
              className="flex-1 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl">
              เปิดแจ้งเตือน
            </button>
          </div>
        </>
      )}
    </div>
  )
}
