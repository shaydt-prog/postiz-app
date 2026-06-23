// Service worker בסיסי ל-PWA: מטמון "App Shell" לגישה מהירה / אופליין חלקי.
const CACHE = 'invoice-app-v1';
const SHELL = ['/', '/login', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // אין למטמן בקשות API או בקשות שאינן GET — תמיד מהרשת.
  if (request.method !== 'GET' || new URL(request.url).pathname.startsWith('/api')) {
    return;
  }
  // Network-first עם נפילה למטמן (טוב לדפים), כדי לקבל מידע עדכני כשיש רשת.
  event.respondWith(
    fetch(request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(request).then((r) => r || caches.match('/')))
  );
});
