// Offline support: cache the app shell and every score page.
// The app's own files (HTML/JS/CSS) are fetched fresh when online, so updates
// appear on the next open; score images are served from the cache.
const CACHE = "pacc-carols-v4";
const FILES = [
  "./", "index.html", "style.css", "app.js", "carols.js", "page-sizes.js", "manifest.json",
  "icon.svg", "icon-192.png", "icon-512.png",
  "pages/p01.png",
  "pages/p02.png",
  "pages/p03.png",
  "pages/p04.png",
  "pages/p05.png",
  "pages/p06.png",
  "pages/p07.png",
  "pages/p08.png",
  "pages/p09.png",
  "pages/p10.png",
  "pages/p11.png",
  "pages/p12.png",
  "pages/p13.png",
  "pages/p14.png",
  "pages/p15.png",
  "pages/p16.png",
  "pages/p17.png",
  "pages/p18.png",
  "pages/p19.png",
  "pages/p20.png",
  "pages/p21.png",
  "pages/p22.png",
  "pages/p23.png",
  "pages/p24.png",
  "pages/p25.png",
  "pages/p26.png",
  "pages/p27.png",
  "pages/p28.png",
  "pages/p29.png",
  "pages/p30.png",
  "pages/p31.png",
  "pages/p32.png",
  "pages/p33.png",
  "pages/p34.png",
  "pages/p35.png",
  "pages/p36.png",
  "pages/p37.png",
  "pages/p38.png",
  "pages/p39.png",
  "pages/p40.png",
  "pages/p41.png",
  "pages/p42.png",
  "pages/p43.png",
  "pages/p44.png",
  "pages/p45.png",
  "pages/p46.png",
  "pages/p47.png",
  "pages/p48.png",
  "pages/p49.png",
  "pages/p50.png",
  "pages/p51.png",
  "pages/p52.png",
  "pages/p53.png"
];

// Fetch bypassing the browser's HTTP cache, so a new version never re-caches stale files.
const fresh = (url) => fetch(new Request(url, { cache: "reload" }));

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(FILES.map((f) => fresh(f).then((res) => {
        if (!res.ok) throw new Error(`${f}: ${res.status}`);
        return c.put(f, res);
      }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const save = (req, res) => {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
  return res;
};

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.includes("/pages/")) {
    // Score images: cache first.
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => save(e.request, res))));
    return;
  }

  // App files: network first (skipping the HTTP cache), falling back to the
  // cache if offline or if the network takes longer than 3 seconds.
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fromCache = () => caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || caches.match("index.html"));
    const timer = setTimeout(() => fromCache().then((hit) => { if (hit && !done) { done = true; resolve(hit); } }), 3000);
    fetch(e.request, { cache: "no-cache" })
      .then((res) => save(e.request, res))
      .then((res) => { if (!done) { done = true; clearTimeout(timer); resolve(res); } })
      .catch(() => fromCache().then((hit) => { if (!done) { done = true; clearTimeout(timer); resolve(hit || Response.error()); } }));
  }));
});
