// 《魔數學院》更新程式（service worker，2026-11-30 第 2 批）。tools/pack-deploy.mjs 打包時填進版本號和檔案清單，產生 dist/math/sw.js。
//   安裝：把這個版本的遊戲檔案全部下載存好（下載進度傳給畫面顯示「更新中 xx%」）
//   之後：遊戲檔案都從裝置上讀（開得快）；/api/ 一律走網路
//   有新版本：裝好就直接換上（畫面在標題頁時會重新載入）、刪掉舊的
// 2026-11-30 修正：Cloudflare 會把 /math/index.html 轉址到 /math/，存下來的是「轉址過的回應」，
//   拿來當頁面會被瀏覽器拒絕（顯示「無法連上這個網站」）→ 頁面一律存成 /math/、轉址過的回應重新包成一般回應；
//   找不到或出錯就直接走網路，絕不讓頁面打不開。
// 2026-12-23 修正：網站剛換版本的那一分鐘，有時還會拿到舊檔案。以前沒有檢查就存起來，新舊混在一起，之後每次打開都卡在「載入中…」
//   → 每個檔案都跟打包時算好的指紋比，對得上才存；對不上的過幾秒再拿。
const VERSION = "__VERSION__";
const HASH = __HASHES__;              // 這一版每個檔案的指紋（跟 files.json 同一份）
const FILES = Object.keys(HASH);
const CACHE = `mosu-${VERSION}`;
const PAGE = "/math/", INDEX = "/math/index.html";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function tell(msg) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage(msg);
}
/** 是這一版的檔案才存起來（重新包成一般的回應：轉址過的回應不能拿來回應頁面）。回傳有沒有存 */
async function store(cache, f, r) {
  if (!r.ok) return false;
  const buf = await r.arrayBuffer(), d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  if ([...d.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("") !== HASH[f]) return false;
  await cache.put(f === INDEX ? PAGE : f, new Response(buf, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream" } }));
  return true;
}

// 安裝：只先存頁面（很快）→ 馬上接手；其他檔案在背景補齊，也會在用到的時候順便存起來
async function fill() {
  const cache = await caches.open(CACHE), total = FILES.length - 1;
  let left = FILES.filter((f) => f !== INDEX), done = 0;
  for (let round = 0; left.length && round < 8; round++) {
    if (round) await wait(8000);                              // 有些還是舊檔案：過幾秒再拿
    const queue = left; left = [];
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const f = queue.shift();
        let ok = false;
        try { ok = !!(await cache.match(f)) || (await store(cache, f, await fetch(f, { cache: "no-store" }))); } catch {}
        if (!ok) left.push(f);
        if (round === 0 && (++done % 10 === 0 || done === total)) tell({ type: "mosu-progress", version: VERSION, done, total });
      }
    }));
  }
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 頁面一定要是這一版的：拿到舊的就等 5 秒再拿。一分鐘都拿不到就放棄這次，原本那一版照樣能玩，下次打開再更新
    for (let i = 0; i < 12; i++) {
      try { if (await store(cache, INDEX, await fetch(PAGE, { cache: "no-store" }))) return; } catch {}
      await wait(5000);
    }
    throw new Error("還拿不到新版本的頁面");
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
      const hit = await cache.match(key);
      if (hit) return hit;
    } catch {}
    const r = await fetch(req), f = isGame ? INDEX : key;
    if (cache && r.ok && HASH[f]) store(cache, f, r.clone()).catch(() => {});         // 用到的檔案順便存起來（下次從裝置讀）
    return r;
  })());
});
