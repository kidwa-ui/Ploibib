// Activate immediately on install + replace any old SW
self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Network-first passthrough — required for PWA installability
self.addEventListener('fetch', (event) => {
  // Let the browser handle navigation/asset requests normally.
  // We don't cache anything yet — keep behavior identical to no SW.
  return
})

self.addEventListener('push', function (event) {
  const data = event.data?.json() || {}
  event.waitUntil(
    self.registration.showNotification(data.title || 'PloiBib', {
      body: data.body || 'มีการอัปเดตใหม่',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: data.url || '/' },
    })
  )
})

self.addEventListener('notificationclick', function (event) {
  event.notification.close()
  event.waitUntil(clients.openWindow(event.notification.data.url))
})
