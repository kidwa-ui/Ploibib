import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PloiBib | ปล่อยบิบ',
    short_name: 'PloiBib',
    description: 'ตลาดนักวิ่ง — บิบ โรงแรม อุปกรณ์ รองเท้า ซื้อขายอย่างปลอดภัย',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#2563eb',
    theme_color: '#2563eb',
    lang: 'th',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
