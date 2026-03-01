'use client'

import { useEffect, useRef, useState } from 'react'

interface LocationPickerMapProps {
  initialLat: number | null
  initialLng: number | null
  onSelect: (lat: number, lng: number) => void
  onCancel: () => void
}

export default function LocationPickerMap({ initialLat, initialLng, onSelect, onCancel }: LocationPickerMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  )
  const [loading, setLoading] = useState(!center)

  // Get user position if no initial coords
  useEffect(() => {
    if (center) return
    if (!navigator.geolocation) {
      // Default to Bangkok
      setCenter({ lat: 13.7563, lng: 100.5018 })
      setLoading(false)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLoading(false)
      },
      () => {
        // Default to Bangkok on failure
        setCenter({ lat: 13.7563, lng: 100.5018 })
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [center])

  // Initialize map
  useEffect(() => {
    if (!center || !mapRef.current || mapInstanceRef.current) return
    const containerEl = mapRef.current
    const pos = center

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
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(map)

      // Update center state on map move
      map.on('moveend', () => {
        const c = map.getCenter()
        setCenter({ lat: c.lat, lng: c.lng })
      })

      mapInstanceRef.current = map
      setTimeout(() => map.invalidateSize(), 100)
    }

    initMap()

    return () => { cancelled = true }
  }, [center])

  // Cleanup
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-xl p-5 text-center">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs text-gray-400">กำลังหาตำแหน่งของคุณ...</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">เลื่อนแผนที่เพื่อเลือกตำแหน่งปักหมุด</p>
      <div className="relative">
        <div ref={mapRef} className="w-full h-64 rounded-xl overflow-hidden border border-gray-200 bg-gray-100" />
        {/* Center pin overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1000]">
          <div className="flex flex-col items-center">
            <div className="text-3xl -mb-1" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}>📍</div>
            <div className="w-2 h-2 bg-red-500 rounded-full opacity-50" />
          </div>
        </div>
      </div>
      {center && (
        <div className="text-[10px] text-gray-400 text-center">
          ({center.lat.toFixed(4)}, {center.lng.toFixed(4)})
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel}
          className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50">
          ยกเลิก
        </button>
        <button type="button" onClick={() => center && onSelect(center.lat, center.lng)}
          className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700">
          ยืนยันตำแหน่งนี้
        </button>
      </div>
    </div>
  )
}
