'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-client'

interface Props {
  variant: 'desktop' | 'mobile'
}

export default function EventSearchBar({ variant }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [allEvents, setAllEvents] = useState<any[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]
    supabase
      .from('events')
      .select('id, name, slug, event_date, province')
      .eq('is_active', true)
      .gte('event_date', today)
      .order('event_date', { ascending: true })
      .then(({ data }) => setAllEvents(data || []))
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    const q = query.toLowerCase()
    const filtered = allEvents
      .filter(
        ev =>
          ev.name?.toLowerCase().includes(q) ||
          ev.province?.toLowerCase().includes(q)
      )
      .slice(0, 8)
    setResults(filtered)
  }, [query, allEvents])

  const isDesktop = variant === 'desktop'

  return (
    <div className="relative w-full">
      {/* Search icon */}
      <div className={`absolute top-1/2 -translate-y-1/2 pointer-events-none ${isDesktop ? 'left-3.5 text-blue-300' : 'left-3 text-blue-300'}`}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={e => { setQuery(e.target.value); setShowDropdown(true) }}
        onFocus={() => setShowDropdown(true)}
        onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
        placeholder="ค้นหางานวิ่ง, จังหวัด..."
        className={`w-full rounded-xl text-sm text-white placeholder-blue-200 focus:outline-none transition-all
          ${isDesktop
            ? 'pl-10 pr-4 py-2.5 bg-white/15 border border-white/20 focus:bg-white/25 focus:border-white/40'
            : 'pl-9 pr-4 py-2 bg-white/15 border border-white/20 focus:bg-white/25 focus:border-white/40'
          }`}
      />

      {/* Clear button */}
      {query && (
        <button
          onMouseDown={e => e.preventDefault()}
          onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus() }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-200 hover:text-white"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      {/* Dropdown */}
      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50">
          {results.map((ev, i) => (
            <Link
              key={ev.id}
              href={`/event/${ev.slug || ev.id}`}
              className={`flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors ${i < results.length - 1 ? 'border-b border-gray-50' : ''}`}
              onMouseDown={e => e.preventDefault()}
              onClick={() => { setQuery(''); setShowDropdown(false) }}
            >
              <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-gray-800 truncate">{ev.name}</div>
                <div className="text-[11px] text-gray-400">
                  {new Date(ev.event_date).toLocaleDateString('th-TH', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })}{' '}·{' '}{ev.province}
                </div>
              </div>
              <svg className="w-3.5 h-3.5 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
