'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

const MENU_ITEMS = [
  { href: '/about', icon: '🏃', label: 'เกี่ยวกับ PloiBib' },
  { href: '/help/posting', icon: '📝', label: 'คำแนะนำการโพสต์' },
  { href: '/help/membership', icon: '⭐', label: 'สิทธิ์การใช้งานของสมาชิก' },
  { href: '/privacy', icon: '🔒', label: 'นโยบายข้อมูลส่วนบุคคล' },
  { href: '/install', icon: '📱', label: 'ติดตั้งแอป PloiBib' },
]

export default function HamburgerMenu({ tone = 'on-color' }: { tone?: 'on-color' | 'on-white' }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const buttonClass = tone === 'on-color'
    ? 'bg-white/15 hover:bg-white/25 text-white'
    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="เปิดเมนู"
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition active:scale-95 ${buttonClass}`}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]"
            onClick={() => setOpen(false)}
          />

          {/* Drawer */}
          <div className="absolute right-0 top-0 h-full w-72 max-w-[85vw] bg-white shadow-2xl flex flex-col animate-[slideInRight_0.25s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-blue-500 text-white flex items-center justify-between">
              <div className="flex flex-col leading-none">
                <span className="text-[10px] text-blue-200 font-medium tracking-widest uppercase">เมนู</span>
                <span className="text-[18px] font-extrabold tracking-tight">
                  <span>Ploi</span><span style={{ color: '#FFB800' }}>Bib</span>
                </span>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="ปิดเมนู"
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-2">
              {MENU_ITEMS.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-5 py-3.5 text-gray-700 hover:bg-gray-50 active:bg-gray-100 transition"
                >
                  <span className="text-xl shrink-0">{item.icon}</span>
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="px-5 py-4 border-t border-gray-100 text-[11px] text-gray-400">
              PloiBib © {new Date().getFullYear()}
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideInRight { from { transform: translateX(100%) } to { transform: translateX(0) } }
      `}</style>
    </>
  )
}
