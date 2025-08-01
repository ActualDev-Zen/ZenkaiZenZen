// A name for our cache
const CACHE_NAME = 'q4-projections-v1';

// The files we want to save for offline use
const FILES_TO_CACHE = [
  '/',
  'index.html',
  'style.css',
  'game.js',
  'https://cdnjs.cloudflare.com/ajax/libs/tone/14.7.77/Tone.js',
  'https://cdn.tailwindcss.com'
];

// When the service worker is installed, we open the cache and add our files
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache and caching files.');
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// When the app makes a request (e.g., for a file or an image)
self.addEventListener('fetch', (event) => {
  event.respondWith(
    // Try to find the response in the cache first
    caches.match(event.request).then((response) => {
      // If we found it in the cache, return it. Otherwise, fetch it from the network.
      return response || fetch(event.request);
    })
  );
});
