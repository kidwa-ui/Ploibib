'use client'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="th">
      <body className="bg-gray-100 antialiased font-[Prompt,system-ui,-apple-system,sans-serif]">
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-sm">
            <div className="text-5xl mb-4">😵‍💫</div>
            <h1 className="text-lg font-bold text-gray-800 mb-1">เกิดข้อผิดพลาด</h1>
            <p className="text-sm text-gray-400 mb-6">ระบบโหลดหน้านี้ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>
            <button
              onClick={reset}
              className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold text-sm w-full"
            >
              ลองใหม่
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
