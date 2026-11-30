// 測試共用：讓遊戲程式在 Node 裡跑得動
//   fetch(file://…)：Node 的 fetch 不能讀本機檔案 → 改成讀檔（題庫 JSON 要用）
//   localStorage：用一個記憶體裡的假的；location：假網址

import fs from "node:fs";
import { fileURLToPath } from "node:url";

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("file:")) {
    const p = fileURLToPath(url);
    if (!fs.existsSync(p)) return new Response("Not Found", { status: 404 });
    return new Response(fs.readFileSync(p), { status: 200 });
  }
  return realFetch(input, init);
};

// 遊戲程式在載入時會讀網址（?mute 靜音）
if (!globalThis.location) globalThis.location = /** @type {any} */ (new URL("http://localhost/math/?mute"));

{
  // Node 26 自己有一個 localStorage（沒設定時會跳警告）→ 一律換成記憶體裡的
  const m = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  } });
}

/** 固定的亂數（測試結果每次一樣） */
export function seededRand(seed = 1) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
