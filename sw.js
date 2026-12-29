const CACHE_NAME = 'radmate-pwa-v658';
const PRECACHE_URLS = [
  './',
  './index.html',
  './offline.html',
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
  const html = `<!doctype html><html lang="my"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RadMate — VPN / Offline</title></head><body style="font-family:system-ui,sans-serif;background:#071933;color:#f1f5f9;max-width:440px;margin:60px auto;padding:22px;text-align:center"><div style="background:#0f172a;border:1.5px solid #38bdf8;border-radius:18px;padding:22px"><div style="font-size:40px">📡🔒</div><h2 style="color:#7dd3fc;margin:8px 0">RadMate သို့ ချိတ်ဆက်မရသေးပါ</h2><p style="color:#cbd5e1;font-size:13.5px;line-height:1.6">ရိုးရိုးအင်တာနက်ဖြင့် ဝင်လို့မရပါက <b>VPN</b> ဖွင့်ပြီး (သို့မဟုတ် Phone Settings → Private DNS တွင် <code>one.one.one.one</code> ထည့်ပြီး) ပြန်ဖွင့်ပေးပါ။</p><button onclick="location.reload()" style="margin-top:12px;padding:11px 22px;border:0;border-radius:12px;background:#0284c7;color:#fff;font-weight:800;font-size:14px;cursor:pointer">🔄 ပြန်စမ်းကြည့်မည် (Reload)</button></div></body></html>`;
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
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html',
  './offline.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches.match('./index.html',
  './offline.html', { ignoreSearch: true })
            .then((r) => r || caches.match('./', { ignoreSearch: true }))
            .then((r) => r || caches.match('./offline.html', { ignoreSearch: true }) || offlineFallbackResponse())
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
