// AzwAI's test lab. Games added in Admin → AzwAI → Playtester are kept in this browser only.
// This answers requests for their files from that private copy, so they run without being on the website.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), home = new URL(self.registration.scope);
  if (u.origin !== home.origin || !u.pathname.startsWith(home.pathname) || u.pathname.endsWith('/sw.js')) return;
  e.respondWith(caches.open('azwai-lab').then((c) => c.match(u.origin + u.pathname)).then((r) => r || new Response('', { status: 404 })));
});
