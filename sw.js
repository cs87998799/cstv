const CACHE = 'sarah-tv-shell-v4';
const SHELL = ['./', './index.html', './offline.html'];
const OFFLINE_IMAGES = [
  'https://globalzonetoday.com/wp-content/uploads/2020/12/Alyx-Star-Actress-1.jpg',
  'https://i2.wp.com/celebritate.com/wp-content/uploads/2023/05/Alyx-Star.jpg',
  'https://image.tmdb.org/t/p/original/hTg7TICJNfl3GJ5h0DG95yZRmrK.jpg',
  'https://i0.wp.com/celebritate.com/wp-content/uploads/2023/05/Leah-Gotti.jpg?resize=1382%2C1536&ssl=1',
  'https://comatozze.in/images/Comatozze2.jpg',
  'https://img.gazeta.press/files3/979/22404979/photo_2026-01-27_12-45-06-pic_32ratio_1200x800-1200x800-60997.jpg',
  'https://assets.mycast.io/actor_images/actor-ellie-nova-1586832_large.jpg',
  'https://globalzonetoday.com/wp-content/uploads/Ellie-Nova-Actress-1.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL).catch(() => {});
    // Cache portrait images as opaque responses too, so they remain available offline.
    await Promise.allSettled(OFFLINE_IMAGES.map(async src => {
      const request = new Request(src, { mode: 'no-cors', cache: 'reload' });
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (OFFLINE_IMAGES.includes(url.href)) {
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      return fetch(req);
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          const target = url.pathname.endsWith('/offline.html') ? './offline.html' : './index.html';
          caches.open(CACHE).then(cache => cache.put(target, copy));
        }
        return response;
      }).catch(async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match('./offline.html')) ||
          (await cache.match('./index.html')) ||
          Response.error();
      })
    );
    return;
  }

  if (/\.(m3u|m3u8|ts|mp4)$/i.test(url.pathname)) return;

  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(response => {
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
      }
      return response;
    }))
  );
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (_) { data = { body: event.data ? event.data.text() : '' }; }

  const title = String(data.title || 'Sarah TV').slice(0, 80);
  const options = {
    body: String(data.body || 'নতুন আপডেট').slice(0, 240),
    icon: './favicon.ico',
    badge: './favicon.ico',
    data: { url: data.url || './' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || './', self.location.origin);
  if (target.origin !== self.location.origin) target.href = self.location.origin + '/';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const client of list) {
      if ('focus' in client) {
        client.navigate(target.href);
        return client.focus();
      }
    }
    return clients.openWindow(target.href);
  }));
});
