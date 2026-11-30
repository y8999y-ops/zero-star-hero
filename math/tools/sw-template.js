// 《魔數學院》更新程式（service worker，2026-11-30 第 2 批）。tools/pack-deploy.mjs 打包時填進版本號和檔案清單，產生 dist/math/sw.js。
//   安裝：把這個版本的遊戲檔案全部下載存好（下載進度傳給畫面顯示「更新中 xx%」）
//   之後：遊戲檔案都從裝置上讀（開得快）；/api/ 一律走網路
//   有新版本：畫面叫 skip → 換成新版本、刪掉舊的
const VERSION = "__VERSION__";
const FILES = __FILES__;
const CACHE = `mosu-${VERSION}`;

async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage(msg);
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    const queue = [...FILES];
    const worker = async () => {
      while (queue.length) {
        const f = queue.shift();
        try { const r = await fetch(f, { cache: "no-store" }); if (r.ok) await cache.put(f, r); } catch {}
        done++;
        if (done % 10 === 0 || done === FILES.length) tell({ type: "mosu-progress", version: VERSION, done, total: FILES.length });
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    // 第一次安裝（還沒有舊版本）就直接啟用
    if (!(await self.registration.active)) self.skipWaiting();
  })());
});

self.addEventListener("message", (e) => {
  if (e.data?.type === "mosu-skip") self.skipWaiting();
  if (e.data?.type === "mosu-version") e.source?.postMessage({ type: "mosu-version", version: VERSION });
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("mosu-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(url.pathname);
    if (hit) return hit;
    // 頁面（/math/ 或 /math/?code=…）都用 index.html
    if (req.mode === "navigate") { const idx = await cache.match("/math/index.html"); if (idx) return idx; }
    return fetch(req);
  })());
});
