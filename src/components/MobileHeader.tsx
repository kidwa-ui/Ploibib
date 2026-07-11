'use client'

import Link from 'next/link'
import { useState } from 'react'
import EventSearchBar from './EventSearchBar'
import HamburgerMenu from './HamburgerMenu'
import ChatButton from './ChatButton'

export default function MobileHeader() {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <div className="md:hidden sticky top-0 z-20 bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-600/20">
      {/* Top row: logo + icons */}
      <div className="px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex flex-col leading-none">
          <span className="text-[11px] text-blue-200 font-medium tracking-widest uppercase">ยินดีต้อนรับสู่</span>
          <h1 className="text-[19px] font-extrabold tracking-tight leading-tight">
            <span>Ploi</span><span style={{ color: '#FFB800' }}>Bib</span>
          </h1>
        </Link>

        <div className="flex items-center gap-2">
          {/* Search icon */}
          <button
            onClick={() => setSearchOpen(v => !v)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition active:scale-95
              ${searchOpen ? 'bg-white/30' : 'bg-white/15 hover:bg-white/25'}`}
            aria-label="ค้นหา"
          >
            {searchOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            )}
          </button>

          {/* Chat icon */}
          <ChatButton />

          {/* Profile icon */}
          <Link href="/profile" className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-95">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </Link>

          <HamburgerMenu />
        </div>
      </div>

      {/* Expandable search bar */}
      {searchOpen && (
        <div className="px-4 pb-3">
          <EventSearchBar variant="mobile" />
        </div>
      )}
    </div>
  )
}
