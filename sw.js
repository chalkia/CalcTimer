// Service worker του Time&Calc: κρατά τα αρχεία της εφαρμογής ώστε να ανοίγει και χωρίς internet.
//
// ΣΗΜΑΝΤΙΚΟ: σε κάθε νέα έκδοση άλλαξε τον αριθμό στο CACHE_NAME (π.χ. v2 -> v3).
// Έτσι οι παλιές αποθηκευμένες εκδόσεις σβήνονται και τα κινητά παίρνουν τη νέα.
const CACHE_NAME = 'timecalc-v2';

const APP_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith('timecalc-') && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  // Η σελίδα: πρώτα από το internet (για να φαίνονται αμέσως οι νέες εκδόσεις),
  // και αν δεν υπάρχει σύνδεση, από την αποθηκευμένη.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Μόνο σωστή απάντηση αντικαθιστά την αποθηκευμένη (όχι σελίδα σφάλματος, π.χ. 404).
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Εικονίδια και manifest: πρώτα από την αποθήκη, αλλιώς από το internet.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
