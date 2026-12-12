'use client'

import { useRouter } from 'next/navigation'
import { ReactNode } from 'react'
import HamburgerMenu from './HamburgerMenu'
import ChatButton from './ChatButton'

export default function Header({ title, showBack, right }: { title: string; showBack?: boolean; right?: ReactNode }) {
  const router = useRouter()
  return (
    <div className="sticky top-0 z-20 bg-gradient-to-r from-blue-600 to-blue-500 text-white px-4 py-3.5 flex items-center gap-3 shadow-lg shadow-blue-600/20">
      {showBack && (
        <button
          onClick={() => router.back()}
          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition active:scale-95"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
      <h1 className="text-[17px] font-bold flex-1 tracking-tight">{title}</h1>
      {right}
      {/* On desktop the global DesktopHeader already has chat + menu */}
      <div className="md:hidden flex items-center gap-3">
        <ChatButton />
        <HamburgerMenu />
      </div>
    </div>
  )
}
