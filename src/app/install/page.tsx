'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/Header'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Platform = 'android-chrome' | 'ios-safari' | 'desktop' | 'unknown' | 'standalone'

function detectPlatform(): Platform {
  if (typeof window === 'undefined') return 'unknown'
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  if (isStandalone) return 'standalone'

  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios-safari'
  if (/Android/i.test(ua)) return 'android-chrome'
  return 'desktop'
}

export default function InstallPage() {
  const [platform, setPlatform] = useState<Platform>('unknown')
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installing, setInstalling] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    setPlatform(detectPlatform())

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    setInstalling(true)
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setInstalled(true)
    setDeferredPrompt(null)
    setInstalling(false)
  }

  return (
    <div className="pb-24">
      <Header title="ติดตั้งแอป PloiBib" showBack />

      <div className="p-4 space-y-4">
        {/* Hero */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white text-center shadow-xl shadow-blue-600/30">
          <div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-white flex items-center justify-center text-3xl font-extrabold">
            <span className="text-blue-600">P</span><span style={{ color: '#FFB800' }}>B</span>
          </div>
          <h2 className="text-xl font-extrabold mb-1">ติดตั้ง PloiBib</h2>
          <p className="text-sm text-blue-100">เปิดเร็วขึ้น • รับแจ้งเตือน • ใช้แบบเต็มจอ</p>
        </div>

        {/* Already installed */}
        {(platform === 'standalone' || installed) && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-2">✅</div>
            <h3 className="font-bold text-emerald-700 mb-1">ติดตั้งแล้ว!</h3>
            <p className="text-sm text-emerald-600">PloiBib ถูกเพิ่มลงในเครื่องของคุณเรียบร้อย</p>
          </div>
        )}

        {/* Android — install prompt */}
        {platform === 'android-chrome' && !installed && (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">📱 Android</h3>
            {deferredPrompt ? (
              <button
                onClick={handleInstall}
                disabled={installing}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50"
              >
                {installing ? 'กำลังติดตั้ง...' : '⬇️  ติดตั้งทันที'}
              </button>
            ) : (
              <div className="text-sm text-gray-600 space-y-2">
                <p>ถ้าปุ่มติดตั้งไม่แสดง ทำตามขั้นตอน:</p>
                <ol className="list-decimal list-inside space-y-1 text-gray-500">
                  <li>กดเมนู ⋮ มุมขวาบนของ Chrome</li>
                  <li>เลือก <span className="font-medium">"ติดตั้งแอป"</span> หรือ <span className="font-medium">"เพิ่มลงในหน้าจอหลัก"</span></li>
                  <li>กด <span className="font-medium">"ติดตั้ง"</span></li>
                </ol>
              </div>
            )}
          </div>
        )}

        {/* iOS — instructions only */}
        {platform === 'ios-safari' && !installed && (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">🍎 iPhone / iPad</h3>
            <div className="text-sm text-gray-600 space-y-3">
              <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
                ⚠️ iOS ต้องเปิดด้วย <span className="font-bold">Safari</span> เท่านั้น (ไม่รองรับ Chrome/Firefox บน iOS)
              </p>
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">1</span>
                  <span>กดปุ่ม <span className="inline-flex items-center gap-1">
                    <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3 3m0 0l3-3m-3 3V2.25" />
                    </svg>
                    <span className="font-medium">"แชร์"</span>
                  </span> ที่แถบด้านล่างของ Safari</span>
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">2</span>
                  <span>เลื่อนลงและเลือก <span className="font-medium">"เพิ่มไปยังหน้าจอเริ่มต้น"</span></span>
                </li>
                <li className="flex gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">3</span>
                  <span>กด <span className="font-medium">"เพิ่ม"</span> มุมขวาบน — ไอคอน PloiBib จะปรากฏที่หน้าจอ</span>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* Desktop */}
        {platform === 'desktop' && !installed && (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">💻 Desktop</h3>
            {deferredPrompt ? (
              <button
                onClick={handleInstall}
                disabled={installing}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50"
              >
                {installing ? 'กำลังติดตั้ง...' : '⬇️  ติดตั้งทันที'}
              </button>
            ) : (
              <div className="text-sm text-gray-600 space-y-2">
                <p>มองหาไอคอน <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs">⬇</span> ที่แถบ URL ของ Chrome/Edge แล้วกดติดตั้ง</p>
                <p className="text-xs text-gray-400">หรือเลือก เมนู ⋮ → "ติดตั้ง PloiBib..."</p>
              </div>
            )}
          </div>
        )}

        {/* Benefits */}
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 border border-amber-100">
          <h3 className="font-bold text-gray-800 mb-3">✨ ทำไมต้องติดตั้ง?</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>⚡ เปิดเร็วเหมือนแอปจริง ไม่ต้องเข้าผ่าน browser</li>
            <li>🔔 รับแจ้งเตือนเมื่อมีบิบงานที่ subscribe ไว้</li>
            <li>📱 แสดงผลเต็มจอ ไม่มีแถบ address</li>
            <li>💾 ใช้พื้นที่น้อยกว่าแอปทั่วไป (~100KB)</li>
            <li>🔄 อัปเดตอัตโนมัติเมื่อเปิดใช้งาน</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
