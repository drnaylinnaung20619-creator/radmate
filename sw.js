const CACHE_NAME = 'radmate-pwa-v655';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './firebase_auth_bridge.js',
  './firestore_content_manager.js',
  './radmate_admin_sync.js',
  './sectional_anatomy_studio.js',
  './long_case_studio.js',
  './data/frcr_long_cases.js',
  './auto_quiz_mode.js',
  './usg_organ_volume_calc.js',
  './hollow_organs_calc.js',
  './data/sectional_modules.js',
  './content_protection.js',
  './favicon.ico',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './data/avatar_badges.js',
  './data/radmate_daily_pearls.json',
  './data/rads_figo_hub.js',
  './data/signs_chest_abdomen.js',
  './data/pocket_atlas_anatomy.js',
  './data/pathology_pic_cases.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then(
      (res) => { clearTimeout(t); resolve(res); },
      (err) => { clearTimeout(t); reject(err); }
    );
  });
}

function offlineFallbackResponse() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RadMate Offline</title></head><body style="font-family:sans-serif;max-width:420px;margin:72px auto;padding:20px;text-align:center;color:#0f172a"><h2>Connection issue</h2><p style="color:#475569;font-size:14px">Could not load RadMate right now. Please check your internet connection or VPN, then try again.</p><button onclick="location.reload()" style="margin-top:12px;padding:10px 20px;border:0;border-radius:10px;background:#0f7657;color:#fff;font-weight:700;cursor:pointer">Retry</button></body></html>`;
  return new Response(html, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((r) => r || new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } })))
    );
    return;
  }

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetchWithTimeout(new Request(event.request.url, { cache: 'no-store' }), 8000)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches.match('./index.html', { ignoreSearch: true })
            .then((r) => r || caches.match('./', { ignoreSearch: true }))
            .then((r) => r || offlineFallbackResponse())
        )
    );
    return;
  }

  event.respondWith(
    fetchWithTimeout(event.request, 6000)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then((r) => r || Response.error())
      )
  );
});
