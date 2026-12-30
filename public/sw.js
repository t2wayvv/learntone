const cacheName = 'learntone-14'
const files = ['./','./index.html','./style.css','./player.js','./session.js','./voice.js','./speech.js','./listening.js','./learning.js','./theory.js','./progressions.js','./app.js','./piano.jpg',
  './manifest.webmanifest','./icon-192.png','./icon-512.png']
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('learntone-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(request) || fetch(request)))
})
