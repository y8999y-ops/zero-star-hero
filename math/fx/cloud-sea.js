// 雲海背景（2026-12-01 使用者：背景整個換掉，用特效做雲海與飄動；只要雲海、不要浮島）
// 標題頁、啟動畫面、更新畫面共用。384×216 像素畫，每一格都是程式算的：
//   天空：上面深藍紫 → 地平線的粉橘光（一階一階的色帶，交界用 2×2 網點過渡），上半有星星在閃
//   雲海：4 層（遠 → 近），越近越大、越亮、飄得越快；每層左右接得起來，一直往左飄
//   飄動：天上幾條細雲絲、從雲海往上飄的光點、偶爾一張書頁被風吹過去
// createCloudSea({ w, theme, sky }) → { w, h, frame(t, out: Uint32Array, ox) }（顏色是 ABGR，跟 _grid.js 一樣，可以直接 putImageData）
//   w：畫面多寬（高固定 216，寬照螢幕比例，像素才是正方形）；theme："dusk" 黃昏（載入畫面）、"day" 白天（大廳、花園戰鬥的天空）
//   sky：false＝只畫雲（其他透明），疊在原本的天空圖上；ox：橫向捲動（大廳左右滑時雲跟著慢慢動）
import { toU32 } from "./_grid.js";

export const W = 384, H = 216;

const SKY = ["#120e2a", "#1d1745", "#2c235f", "#4a3378", "#6a4284", "#a05e8e", "#e7998e"];
const SKY_Y = [0, 30, 60, 84, 100, 112, 121];          // 每一階從哪一列開始
const STAR = ["#fff6d8", "#c9b8ff", "#8f80c8"];
const WISP = SKY[3];
const MOTE = [STAR[0], "#ffd35c"];
const PAPER = [STAR[0], "#dca0a8"];
// 雲：遠 → 近。base 雲頂的平均高度、r 雲團半徑範圍、sp 每秒往左幾格；顏色 body 身體、top 雲頂、rim 最亮的邊、line 雲團交界的線
const LAYERS = [
  // 色數：天空 7＋星星 3＋金光點 1＋雲 4 層 × 3＋最近一層的陰影 1＝24（交界線、陰影用下一層的身體色，不另外加色）
  { base: 130, r: [6, 13], n: 30, sp: 2, body: "#9a6194", top: "#bb7f9c", rim: "#dca0a8", line: "#76508f" },
  { base: 150, r: [9, 18], n: 24, sp: 4, body: "#76508f", top: "#a07aaa", rim: "#cfa4c0", line: "#54428a" },
  { base: 174, r: [13, 24], n: 19, sp: 7, body: "#54428a", top: "#8270b8", rim: "#b9a6e0", line: "#352d6e" },
  { base: 200, r: [18, 30], n: 16, sp: 12, body: "#352d6e", top: "#5f54a8", rim: "#a196e6", line: "#241e52" },
];
// 白天版（2026-12-01 使用者：大廳、花園戰鬥的天空也要雲海）：白、淡藍紫，雲頂剛好在地平線（花園樹籬）上面，浮空學院的下半截埋在雲裡
const DAY = [
  { base: 104, r: [5, 11], n: 34, sp: 1.5, body: "#d3e2f8", top: "#e6effc", rim: "#f6f9ff", line: "#bfd2f2", f: 0.15 },
  { base: 114, r: [8, 15], n: 26, sp: 3, body: "#dde0f8", top: "#eeeffd", rim: "#ffffff", line: "#c8cbf0", f: 0.25 },
  { base: 126, r: [11, 20], n: 20, sp: 5, body: "#d2cdf2", top: "#e9e6fc", rim: "#ffffff", line: "#b6afe4", f: 0.35 },
  { base: 140, r: [14, 26], n: 16, sp: 8, body: "#c3bbec", top: "#e0dbfa", rim: "#ffffff", line: "#a69dd8", f: 0.45 },
];

// 固定種子的亂數（每次畫出來都一樣）
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// 一層雲：雲團（圓）沿著 x 排一圈（左右接得起來），雲頂＝圓的上緣；後面再一排比較低的雲團，畫出雲團之間的交界線
function makeLayer(L, seed, W) {
  const R = rng(seed), px = new Uint32Array(W * H);
  const puffs = (n, dy, k) => Array.from({ length: n }, (_, i) => ({ x: ((i + R() * 0.8) / n) * W, r: (L.r[0] + R() * (L.r[1] - L.r[0])) * k, y: L.base + dy + (R() - 0.5) * L.r[0] }));
  const n = Math.max(4, Math.round(L.n * W / 384));            // 畫面越寬雲團越多（密度一樣）
  const top = puffs(n, 0, 1), low = puffs(Math.round(n * 1.3), L.r[1] * 0.55, 0.8);
  const edge = (set, x) => {                    // 這一欄的雲頂高度（越小越高），沒有雲就 Infinity
    let e = Infinity;
    for (const p of set) {
      let dx = Math.abs(x + 0.5 - p.x); dx = Math.min(dx, W - dx);
      if (dx < p.r) e = Math.min(e, p.y - Math.sqrt(p.r * p.r - dx * dx));
    }
    return Math.round(e);
  };
  const C = { body: toU32(L.body), top: toU32(L.top), rim: toU32(L.rim), line: toU32(L.line) };
  for (let x = 0; x < W; x++) {
    const e = Math.max(0, Math.min(edge(top, x), L.base + 4)), e2 = edge(low, x);
    // 雲頂往左右的斜率：受光（上方）的那幾格亮一點
    for (let y = e; y < H; y++) {
      const d = y - e;
      let c = d === 0 ? C.rim : d < 3 ? C.top : C.body;
      if (d >= 3 && d < 5 && (x + y) % 2 === 0) c = C.top;             // 亮面到身體用網點過渡
      if (d > 30 || (d > 24 && (x + y) % 2 === 0)) c = C.line;          // 越往下越暗（雲海的厚度）
      if (e2 < Infinity && y === e2 && y > e + 3) c = C.line;          // 後面雲團的交界線
      else if (e2 < Infinity && y === e2 - 1 && y > e + 3) c = C.top;  // 交界線上面一格是下一團的亮邊
      px[y * W + x] = c;
    }
  }
  return px;
}

export function createCloudSea({ w = W, theme = "dusk", sky: withSky = true } = {}) {
  const W = Math.max(64, Math.round(w)), day = theme === "day";
  // 天空（不會動的部分）
  const sky = new Uint32Array(W * H);
  const S = SKY.map(toU32);
  for (let y = 0; y < H; y++) {
    let k = 0; while (k + 1 < SKY_Y.length && y >= SKY_Y[k + 1]) k++;
    for (let x = 0; x < W; x++) {
      // 兩階交界的上面 6 列：網點越靠近交界越密（1/4 → 1/2 → 3/4），色帶不會一條一條很硬
      const gap = k + 1 < SKY_Y.length ? SKY_Y[k + 1] - y : 99;
      const bayer = [0, 2, 3, 1][(x % 2) + (y % 2) * 2];
      const next = gap <= 2 ? bayer < 3 : gap <= 4 ? bayer < 2 : gap <= 6 ? bayer < 1 : false;
      sky[y * W + x] = S[next ? k + 1 : k];
    }
  }
  const layers = (day ? DAY : LAYERS).map((L, i) => ({ L, px: makeLayer(L, 17 + i * 101, W) }));
  const R = rng(5);
  const stars = Array.from({ length: Math.round(46 * W / 384) }, () => ({ x: Math.floor(R() * W), y: Math.floor(R() * 92), c: Math.floor(R() * 3), ph: R() * 6.28, sp: 0.6 + R() * 1.6, big: R() < 0.12 }));
  const wisps = Array.from({ length: 5 }, () => ({ x: R() * W, y: 58 + Math.floor(R() * 44), len: 18 + Math.floor(R() * 30), sp: 1 + R() * 2 }));
  const motes = Array.from({ length: 22 }, () => ({ x: R() * W, ph: R(), sp: 0.04 + R() * 0.06, sw: R() * 6.28 }));
  const ST = STAR.map(toU32), WI = toU32(WISP), MO = MOTE.map(toU32), PA = PAPER.map(toU32);
  const put = (out, x, y, c) => { x = ((x % W) + W) % W; if (y >= 0 && y < H) out[y * W + x] = c; };

  return {
    w: W, h: H,
    frame(t, out, ox = 0) {
      if (!withSky) {
        // 只畫雲：其他透明
        out.fill(0);
        for (const { L, px } of layers) {
          const o = (((Math.floor(t * L.sp + ox * (L.f ?? 0.3)) % W) + W) % W);
          for (let y = Math.max(0, L.base - L.r[1] - 4); y < H; y++) { const row = y * W; for (let x = 0; x < W; x++) { const c = px[row + ((x + o) % W)]; if (c) out[row + x] = c; } }
        }
        return;
      }
      out.set(sky);
      // 星星：一閃一閃（暗的時候不畫）
      for (const s of stars) {
        const b = Math.sin(t * s.sp + s.ph);
        if (b < -0.3) continue;
        put(out, s.x, s.y, ST[s.c]);
        if (s.big && b > 0.6) { put(out, s.x - 1, s.y, ST[2]); put(out, s.x + 1, s.y, ST[2]); put(out, s.x, s.y - 1, ST[2]); put(out, s.x, s.y + 1, ST[2]); }
      }
      // 細雲絲：慢慢往左
      for (const w of wisps) {
        const x0 = Math.round(w.x - t * w.sp);
        for (let i = 0; i < w.len; i++) put(out, x0 + i, w.y, WI);
        for (let i = 4; i < w.len - 6; i++) put(out, x0 + i + 3, w.y + 1, WI);
      }
      // 雲海：遠 → 近，每層用整數格往左捲
      for (const { L, px } of layers) {
        const o = Math.floor(t * L.sp) % W;
        for (let y = Math.max(0, L.base - L.r[1] - 4); y < H; y++) {
          const row = y * W;
          for (let x = 0; x < W; x++) { const c = px[row + ((x + o) % W)]; if (c) out[row + x] = c; }
        }
      }
      // 光點：從雲海往上飄、左右晃，快到天上時消失
      for (const m of motes) {
        const u = (m.ph + t * m.sp) % 1, y = Math.round(200 - u * 150), x = Math.round(m.x + Math.sin(t * 1.3 + m.sw) * 4);
        if (u > 0.85 && Math.floor(t * 8 + m.sw * 3) % 2) continue;     // 快消失時一閃一閃
        put(out, x, y, MO[u < 0.5 ? 0 : 1]);
      }
      // 書頁：每 9 秒一張，從右邊被風吹到左邊，上下翻飛
      const k = (t % 9) / 9;
      if (k < 0.7) {
        const q = k / 0.7, x = Math.round(W + 10 - q * (W + 30)), y = Math.round(84 + Math.sin(q * 9) * 10 - q * 20), flip = Math.sin(q * 14) > 0;
        const pw = flip ? 5 : 3;
        for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < pw; dx++) put(out, x + dx, y + dy, dy === 3 || dx === pw - 1 ? PA[1] : PA[0]);
      }
    },
  };
}
