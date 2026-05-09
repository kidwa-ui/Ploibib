'use client'

import Header from '@/components/Header'

export default function EventError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="pb-24">
      <Header title="งานวิ่ง" showBack />
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="text-5xl mb-4">📡</div>
        <h2 className="text-lg font-bold text-gray-800 mb-1">โหลดข้อมูลงานไม่สำเร็จ</h2>
        <p className="text-sm text-gray-400 mb-6 text-center">เซิร์ฟเวอร์อาจตอบช้า หรือไม่พบงานนี้</p>
        <button
          onClick={reset}
          className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold text-sm"
        >
          ลองใหม่
        </button>
      </div>
    </div>
  )
}
