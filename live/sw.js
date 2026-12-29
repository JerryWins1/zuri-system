// Zuri System · offline shell · v25 · 2026-12-22 (v25: v2.87 — money fixes: totals past 1000 payments, expense edits keep recorded-by and project, bill payments not counted twice, staff double-tap · v24: v2.86 — area-tied staff: approvals only their area, records keep their area on save · v23: v2.85 — review fixes: link safety, letters in number boxes, offline sign-out, offline jobs, typing kept · v22: v2.84 — 📷 one camera for every photo: camera.js · v21: v2.81 — a refused voice asks for one tap instead of the phone's choppy voice · v20: v2.80 — the video sound button works when the phone cannot save · v19: v2.79 — 💼 Sales: sales.js, lessons_sales.js · v18: v2.57 — recorded voice for the email video · v17: v2.56 — ✉️ Alerts by email · v16: v2.55 — the old address now sends everyone here; links point at preview/ · v15: v2.54 — recorded voice: voice/index.json; clips are kept once played · v14: v2.53 — 📣 Alerts: alerts.js, lessons_alerts.js, guides/alerts.html · v13: v2.52 — 🚀 Getting ready: golive.js, golive_data.js, lessons_golive.js, guides/golive.html · v12: v2.38 — Business Week coach video · v11: v2.37 — coach.js, the in-app Business Week Test Coach · v10: v2.36 — customer search across every status, HQ approvals link · v9: v2.35 price list, VAT box, who opened a job · v8: planner_math.js, projects.js, lessons_projects.js · v7: timesavers.js, approvals.js, lessons_timesavers.js · v6: receipts)
// v5 (7 Oct deep check #40): CDN files are copied BEFORE the page gets the response ("body already used" left
//     charts, the map and importing broken offline).
// v4: a missing file is never answered with the home page (that turned a dropped practice.js into "Something went wrong");
//     on very slow signal, a saved copy is used after 8 seconds instead of waiting forever.
// App files: network first (always fresh when there's signal), cached copy when there isn't.
// Libraries from the CDN: cache first (they never change at a pinned version).
// Database calls are never cached here — the app keeps its own copy of the jobs it needs.
const CACHE = 'zuri-live-v2.87';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'js/config.js', 'js/app.js', 'js/hq.js', 'js/alerts.js', 'js/sales.js', 'js/door.js', 'js/camera.js', 'js/lessons_sales.js', 'js/lessons_alerts.js', 'js/lessons_areas.js', 'js/golive_data.js', 'js/golive.js', 'js/lessons_golive.js', 'js/coach.js', 'js/home.js', 'js/tasks.js', 'js/jobs.js', 'js/customers.js', 'js/money.js', 'js/statements.js', 'js/imports.js', 'js/admin.js', 'js/practice.js', 'js/training.js', 'voice/index.json', 'js/checklist_data.js', 'js/testing.js', 'js/lessons_fields.js', 'js/lessons_day.js', 'js/map.js', 'js/staffpay.js', 'js/gate.js', 'js/selfcheck.js', 'js/codes.js', 'js/company.js', 'js/receipts.js', 'js/lessons_receipts.js', 'js/timesavers.js', 'js/approvals.js', 'js/lessons_timesavers.js', 'js/planner_math.js', 'js/projects.js', 'js/lessons_projects.js', 'guides/testers.html', 'guides/welcome.html',
  'guides/field.html', 'guides/callcenter.html', 'guides/finance.html', 'guides/partners.html', 'guides/trainer.html', 'guides/videos.html', 'guides/golive.html', 'guides/alerts.html',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];

self.addEventListener('install', (e) => {
  // One file failing on weak signal must not stop the rest from being saved.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('zuri-live')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;
  const cdn = /(^|\.)(jsdelivr\.net|cloudflare\.com)$/.test(url.hostname);
  if (cdn) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.headers.has('range')) return; // audio asking for a slice: straight to the network (iPhones choke on whole files here)
  const saved = () => caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true }))
    .then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : null));
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; resolve(r); } };
    const timer = setTimeout(() => saved().then((hit) => { if (hit) finish(hit); }), 8000);
    fetch(req).then((res) => {
      clearTimeout(timer);
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); finish(res); return; }
      saved().then((hit) => finish(hit || res)); // a hiccup (404/500 mid-update): the saved copy beats an error
    }).catch(() => { clearTimeout(timer); saved().then((hit) => finish(hit || Response.error())); });
  }));
});
