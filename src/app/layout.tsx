import type { Metadata, Viewport } from 'next'
import './globals.css'
import BottomNav from '@/components/BottomNav'
import DesktopHeader from '@/components/DesktopHeader'
import PWARegister from '@/components/PWARegister'

export const metadata: Metadata = {
  title: 'PloiBib | ปล่อยบิบ',
  description: 'ตลาดนักวิ่ง — บิบ โรงแรม อุปกรณ์ รองเท้า ซื้อขายอย่างปลอดภัย',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PloiBib',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: { url: '/icon-192.png', sizes: '192x192' },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#2563eb',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-gray-100 antialiased font-[Prompt,system-ui,-apple-system,sans-serif]">
        <PWARegister />
        {/* Desktop header — hidden on mobile */}
        <DesktopHeader />

        {/* Page wrapper */}
        <div className="flex justify-center min-h-screen md:block md:min-h-0">
          <div className="w-full max-w-md md:max-w-4xl bg-gray-50 min-h-screen relative shadow-2xl shadow-gray-300/50 md:shadow-none md:mx-auto">
            {children}
            <BottomNav />
          </div>
        </div>
      </body>
    </html>
  )
}
