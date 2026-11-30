// Service worker do celular pareado: recebe push {tipo, titulo, corpo}.
self.addEventListener('push', (event) => {
  let data = { titulo: 'Açaí Família', corpo: '' }
  try { data = { ...data, ...event.data.json() } } catch { /* ignora */ }
  event.waitUntil(
    self.registration.showNotification(data.titulo, { body: data.corpo, tag: data.tipo, icon: '/icon.svg' }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/m'))
})
