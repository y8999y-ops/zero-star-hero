// 《魔數學院》更新程式（service worker，2026-11-30 第 2 批）。tools/pack-deploy.mjs 打包時填進版本號和檔案清單，產生 dist/math/sw.js。
//   安裝：把這個版本的遊戲檔案全部下載存好（下載進度傳給畫面顯示「更新中 xx%」）
//   之後：遊戲檔案都從裝置上讀（開得快）；/api/ 一律走網路
//   有新版本：裝好就直接換上（畫面在標題頁時會重新載入）、刪掉舊的
// 2026-11-30 修正：Cloudflare 會把 /math/index.html 轉址到 /math/，存下來的是「轉址過的回應」，
//   拿來當頁面會被瀏覽器拒絕（顯示「無法連上這個網站」）→ 頁面一律存成 /math/、轉址過的回應重新包成一般回應；
//   找不到或出錯就直接走網路，絕不讓頁面打不開。
const VERSION = "__VERSION__";
const FILES = __FILES__;
const CACHE = `mosu-${VERSION}`;
const PAGE = "/math/";

async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage(msg);
}
/** 轉址過的回應不能拿來回應頁面 → 重新包成一般的回應 */
async function clean(r) {
  if (!r || !r.redirected) return r;
  return new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
}

// 安裝：只先存頁面（很快）→ 馬上接手；其他檔案在背景補齊，也會在用到的時候順便存起來
async function fill() {
  const cache = await caches.open(CACHE);
  const list = FILES.filter((f) => f !== "/math/index.html");
  let done = 0;
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const f = queue.shift();
      try { if (!(await cache.match(f))) { const r = await fetch(f, { cache: "no-store" }); if (r.ok) await cache.put(f, await clean(r)); } } catch {}
      done++;
      if (done % 10 === 0 || done === list.length) tell({ type: "mosu-progress", version: VERSION, done, total: list.length });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try { const r = await fetch(PAGE, { cache: "no-store" }); if (r.ok) await cache.put(PAGE, await clean(r)); } catch {}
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
  fill();                          // 背景補齊（不擋著畫面）
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin") || url.pathname.startsWith("/.well-known/")) return;
  e.respondWith((async () => {
    // 遊戲頁面（/math/、/math/index.html、/math/?code=…）一律用存好的頁面；其他頁面（像隱私權政策）照原本的網址
    const isGame = url.pathname === PAGE || url.pathname === "/math/index.html";
    if (req.mode === "navigate" && !isGame) return fetch(req);
    const key = isGame ? PAGE : url.pathname;
    let cache = null;
    try {
      cache = await caches.open(CACHE);
      const hit = await clean(await cache.match(key));
      if (hit) return hit;
    } catch {}
    const r = await fetch(req);
    // 用到的檔案順便存起來（下次從裝置讀）
    if (cache && r.ok && !r.redirected && (key === PAGE || FILES.includes(key))) cache.put(key, r.clone()).catch(() => {});
    return r;
  })());
});
