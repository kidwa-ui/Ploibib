'use client'

import dynamic from 'next/dynamic'

const NearbyMap = dynamic(() => import('@/components/NearbyMap'), { ssr: false })

export default function NearbyMapSection() {
  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <h2 className="font-bold text-gray-800">📍 ของใกล้ตัว</h2>
      </div>
      <NearbyMap />
    </div>
  )
}
