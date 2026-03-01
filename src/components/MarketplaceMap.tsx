'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CATEGORIES, CategoryKey } from '@/lib/categories'

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

interface MarketplaceMapProps {
  listings: any[]
  activeCategory: string
}

export default function MarketplaceMap({ listings, activeCategory }: MarketplaceMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const markersRef = useRef<any[]>([])
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedListing, setSelectedListing] = useState<any>(null)

  // Request GPS
  useEffect(() => {
    if (!navigator.geolocation) {
      setError('เบราว์เซอร์ไม่รองรับ GPS')
      setLoading(false)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLoading(false)
      },
      () => {
        // Default to Bangkok
        setUserPos({ lat: 13.7563, lng: 100.5018 })
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [])

  // Filter listings for map
  const mapListings = listings.filter(l => {
    if (!l.latitude || !l.longitude) return false
    if (activeCategory !== 'all') {
      const cat = l.category || 'bib_road'
      if (cat !== activeCategory) return false
    }
    return true
  }).map(l => ({
    ...l,
    category: l.category || 'bib_road',
    _distance: userPos ? haversine(userPos.lat, userPos.lng, l.latitude, l.longitude) : null,
  }))

  // Init map
  useEffect(() => {
    if (!userPos || !mapRef.current || mapInstanceRef.current) return
    const containerEl = mapRef.current
    const pos = userPos

    let cancelled = false

    async function initMap() {
      const L = (await import('leaflet')).default

      if (!document.querySelector('link[href*="leaflet"]')) {
        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
        document.head.appendChild(link)
      }

      if (cancelled || !containerEl) return

      const map = L.map(containerEl, {
        center: [pos.lat, pos.lng],
        zoom: 13,
        zoomControl: false,
        attributionControl: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(map)

      // User position marker
      const userIcon = L.divIcon({
        html: '<div style="width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>',
        className: '',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      })
      L.marker([pos.lat, pos.lng], { icon: userIcon }).addTo(map)

      mapInstanceRef.current = map
      setTimeout(() => map.invalidateSize(), 100)
    }

    initMap()
    return () => { cancelled = true }
  }, [userPos])

  // Update markers when listings or category changes
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    const loadMarkers = async () => {
      const L = (await import('leaflet')).default

      // Clear old markers
      markersRef.current.forEach(m => map.removeLayer(m))
      markersRef.current = []

      // Add new markers
      mapListings.forEach(l => {
        const catDef = CATEGORIES[l.category as CategoryKey]
        const markerIcon = L.divIcon({
          html: `<div style="width:28px;height:28px;border-radius:50%;background:${catDef.colorHex};border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;font-size:14px">${catDef.icon}</div>`,
          className: '',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        })

        const marker = L.marker([l.latitude, l.longitude], { icon: markerIcon }).addTo(map)
        marker.on('click', () => setSelectedListing(l))
        markersRef.current.push(marker)
      })
    }

    loadMarkers()
  }, [mapListings.length, activeCategory])

  // Cleanup
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  if (error) {
    return (
      <div className="bg-gray-50 rounded-2xl p-5 text-center">
        <div className="text-3xl mb-2">📍</div>
        <p className="text-sm text-gray-500">{error}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-2xl p-5 text-center">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs text-gray-400">กำลังหาตำแหน่งของคุณ...</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Stats */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-gray-600 font-semibold">📍 รอบตัวคุณมี {mapListings.length} รายการ</span>
      </div>

      {/* Legend */}
      {mapListings.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(
            mapListings.reduce((acc: Record<string, number>, l) => {
              acc[l.category] = (acc[l.category] || 0) + 1
              return acc
            }, {})
          ).map(([cat, count]) => {
            const catDef = CATEGORIES[cat as CategoryKey]
            return (
              <span key={cat} className="flex items-center gap-1 text-[10px] text-gray-500">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: catDef.colorHex }} />
                {catDef.labelShort} ({count})
              </span>
            )
          })}
        </div>
      )}

      {/* Map */}
      <div ref={mapRef} className="w-full h-72 rounded-2xl overflow-hidden border border-gray-200 bg-gray-100" />

      {/* Selected listing detail */}
      {selectedListing && (
        <SelectedListingCard listing={selectedListing} onClose={() => setSelectedListing(null)} />
      )}

      {mapListings.length === 0 && (
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-400">ยังไม่มีรายการที่มีพิกัดในหมวดนี้</p>
        </div>
      )}
    </div>
  )
}

function SelectedListingCard({ listing, onClose }: { listing: any; onClose: () => void }) {
  const cat = listing.category || 'bib_road'
  const catDef = CATEGORIES[cat as CategoryKey]

  let title = catDef.label
  if (cat === 'gear') title = listing.gear_type || 'อุปกรณ์วิ่ง'
  else if (cat === 'shoes') title = `${listing.shoe_brand || ''} ${listing.shoe_model || ''}`
  else if (cat === 'hotel') title = listing.hotel_name || 'โรงแรม'
  else title = listing.events?.name || catDef.label

  const distText = listing._distance != null
    ? listing._distance < 1
      ? `${Math.round(listing._distance * 1000)} ม.`
      : `${listing._distance.toFixed(1)} กม.`
    : null

  const isRent = listing.listing_mode === 'rent'
  const offerLink = listing.type === 'sell' ? `/offer/${listing.id}` : `/sell-offer/${listing.id}`

  return (
    <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100">
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ backgroundColor: catDef.colorHex + '15' }}>
          {catDef.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-gray-800 truncate">{title}</h4>
            {isRent && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-600">เช่า</span>}
          </div>
          {listing.distance && <p className="text-[11px] text-gray-400 truncate">{listing.distance}</p>}
          <div className="flex items-center gap-2 mt-1">
            <span className={`font-extrabold text-sm ${catDef.colorText}`}>
              ฿{listing.asking_price?.toLocaleString()}
            </span>
            {distText && <span className="text-[10px] text-gray-400">• {distText}</span>}
          </div>
          {listing.users && (
            <div className="flex items-center gap-1.5 mt-1.5">
              {listing.users.avatar_url ? (
                <img src={listing.users.avatar_url} alt="" className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-gray-100 flex items-center justify-center text-[7px]">🏃</div>
              )}
              <span className="text-[10px] text-gray-400">{listing.users.display_name}</span>
            </div>
          )}
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-gray-500 shrink-0">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <Link href={offerLink}
        className="block w-full mt-3 py-2.5 text-center bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
        {listing.type === 'sell' ? 'สนใจ ติดต่อเลย →' : 'เสนอขายให้ →'}
      </Link>
    </div>
  )
}
