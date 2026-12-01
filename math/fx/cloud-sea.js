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
// 白天版（2026-12-01 使用者：大廳、花園戰鬥的天空；要有遠近層次與空氣感、背景建築取消；
//   第二次：不要網點、空氣感再加強、少兩層、天空不要太多層、最遠的雲不要破碎和斷線）
//   天空：從上面的藍平順漸變到地平線的淡藍白（沒有色帶）
//   雲：4 層，越遠越小、越淡越藍（往地平線的顏色靠）、飄越慢；外緣一整圈亮邊（不會斷），沒有內部線條、沒有網點
//   空氣感：每畫完一層（最近的除外），就從那層雲頂往下蓋一層半透明的霧（越往下越濃），後面的雲沉在霧裡、前面的雲頂浮出來
const DAY_TOP = "#5ea6ec", DAY_HZ = "#d4e8fc", MIST = "#e6f0fd";
const mixHex = (a, b, k) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - k) + parseInt(b.slice(1 + i, 3 + i), 16) * k).toString(16).padStart(2, "0")).join("");
const HZ = "#c9e2fb";
const dayPal = (k) => ({ rim: mixHex("#ffffff", HZ, k * 0.6), top: mixHex("#f3f2fd", HZ, k), body: mixHex("#dbd6f6", HZ, k), shade: mixHex("#c4bdee", HZ, k) });
// spacing（雲團間距）比最小半徑小，雲頂才會連成一整片、不會有斷掉的平段
const DAY = [
  { base: 100, r: [8, 13], sp: 1, f: 0.08, ...dayPal(0.6), fog: [5, 18, 0.42] },
  { base: 113, r: [11, 18], sp: 2.4, f: 0.16, ...dayPal(0.38), fog: [6, 20, 0.38] },
  { base: 128, r: [14, 24], sp: 4.5, f: 0.28, ...dayPal(0.15), fog: [8, 24, 0.34] },
  { base: 148, r: [18, 32], sp: 8, f: 0.44, ...dayPal(0) },
];

// 白天的一層雲：只有外緣亮邊（上面、左右露出來的格子都算，所以亮邊連續）→ 下面兩格亮面 → 身體
function makeDayLayer(L, seed, W) {
  const R = rng(seed), px = new Uint32Array(W * H);
  const n = Math.max(6, Math.round(W / (L.r[0] * 1.05)));
  const puffs = Array.from({ length: n }, (_, i) => ({ x: ((i + (R() - 0.5) * 0.5) / n) * W, r: L.r[0] + R() * (L.r[1] - L.r[0]), y: L.base + (R() - 0.5) * L.r[0] * 0.8 }));
  const top = new Array(W), own = new Array(W);
  for (let x = 0; x < W; x++) {
    let e = Infinity, who = null;
    for (const p of puffs) { let dx = Math.abs(x + 0.5 - p.x); dx = Math.min(dx, W - dx); if (dx < p.r) { const v = p.y - Math.sqrt(p.r * p.r - dx * dx); if (v < e) { e = v; who = p; } } }
    top[x] = Math.round(Math.min(e, L.base + L.r[0] * 0.5)); own[x] = who;
  }
  const C = { rim: toU32(L.rim), top: toU32(L.top), body: toU32(L.body), shade: toU32(L.shade) };
  for (let x = 0; x < W; x++) {
    const e = Math.max(0, top[x]), l = top[(x - 1 + W) % W], r = top[(x + 1) % W];
    // 每一團雲自己有亮面和陰影（光從左上來）：這一格落在哪幾團裡，就看最前面（圓心最低）的那一團 → 一團一團鼓起來，交界跟著圓走、不會有直的切線
    for (let y = e; y < H; y++) {
      const d = y - e, exposed = d === 0 || y < l || y < r;
      let c = C.body;
      if (exposed) c = C.rim;
      else {
        let p = null, pdx = 0;
        for (const q of puffs) { let dx = x + 0.5 - q.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; const dy = y + 0.5 - q.y; if (dx * dx + dy * dy < q.r * q.r && (!p || q.y > p.y)) { p = q; pdx = dx; } }
        if (p) {
          // 光從上面來：沿著這一團的上緣一條亮面（跟著弧度彎）；下半部被一個往上偏的圓切出陰影（交界也是弧線）
          const arc = p.y - Math.sqrt(Math.max(0, p.r * p.r - pdx * pdx)), sx = pdx + p.r * 0.15, sy = y + 0.5 - p.y + p.r * 0.4;
          c = y < arc + Math.max(2, p.r * 0.3) ? C.top : sx * sx + sy * sy > p.r * p.r * 0.95 ? C.shade : C.body;
        }
        else c = y > L.base + L.r[0] * 0.4 ? C.shade : C.body;
      }
      px[y * W + x] = c;
    }
  }
  return px;
}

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
  const SK = SKY, SY = SKY_Y;
  const S = SK.map(toU32);
  for (let y = 0; y < H; y++) {
    let k = 0; while (k + 1 < SY.length && y >= SY[k + 1]) k++;
    for (let x = 0; x < W; x++) {
      // 兩階交界的上面 6 列：網點越靠近交界越密（1/4 → 1/2 → 3/4），色帶不會一條一條很硬
      const gap = k + 1 < SY.length ? SY[k + 1] - y : 99;
      const bayer = [0, 2, 3, 1][(x % 2) + (y % 2) * 2];
      const next = gap <= 2 ? bayer < 3 : gap <= 4 ? bayer < 2 : gap <= 6 ? bayer < 1 : false;
      sky[y * W + x] = S[next ? k + 1 : k];
    }
  }
  const layers = day ? DAY.map((L, i) => ({ L, px: makeDayLayer(L, 17 + i * 101, W) })) : LAYERS.map((L, i) => ({ L, px: makeLayer(L, 17 + i * 101, W) }));
  if (day) {
    // 白天的天空：一列一個顏色，平順漸變（沒有色帶）；地平線以下是霧色
    const T = DAY_TOP, Z = DAY_HZ;
    for (let y = 0; y < H; y++) { const k = Math.min(1, y / 104), c = toU32(y < 104 ? mixHex(T, Z, Math.pow(k, 1.4)) : MIST); sky.fill(c, y * W, (y + 1) * W); }
  }
  // 霧：每層一張「每一列蓋多少霧」的表（從雲頂往下 a 格開始、b 格後到最濃 m）
  const mistRGB = [0, 2, 4].map((i) => parseInt(MIST.slice(1 + i, 3 + i), 16));
  const fogRows = day ? DAY.map((L) => L.fog ? Array.from({ length: H }, (_, y) => { const [a, b, m] = L.fog, d = y - (L.base - L.r[0] * 0.3); return d <= a ? 0 : Math.min(m, ((d - a) / b) * m); }) : null) : [];
  const fog = (out, rows) => {
    for (let y = 0; y < H; y++) {
      const k = rows[y]; if (k <= 0) continue;
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const c = out[row + x], r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
        out[row + x] = 0xff000000 | (Math.round(b + (mistRGB[2] - b) * k) << 16) | (Math.round(g + (mistRGB[1] - g) * k) << 8) | Math.round(r + (mistRGB[0] - r) * k);
      }
    }
  };
  const R = rng(5);
  const stars = Array.from({ length: Math.round(46 * W / 384) }, () => ({ x: Math.floor(R() * W), y: Math.floor(R() * 92), c: Math.floor(R() * 3), ph: R() * 6.28, sp: 0.6 + R() * 1.6, big: R() < 0.12 }));
  const wisps = Array.from({ length: 5 }, () => ({ x: R() * W, y: 58 + Math.floor(R() * 44), len: 18 + Math.floor(R() * 30), sp: 1 + R() * 2 }));
  const motes = Array.from({ length: 22 }, () => ({ x: R() * W, ph: R(), sp: 0.04 + R() * 0.06, sw: R() * 6.28 }));
  const MI = toU32(MIST), HZC = toU32(HZ), ST = STAR.map(toU32), WI = toU32(WISP), MO = MOTE.map(toU32), PA = PAPER.map(toU32);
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
      if (day) {
        // 白天：高空幾條淡淡的雲絲（很慢），然後雲海（遠 → 近，大廳左右滑時每層照遠近跟著動）
        for (const w of wisps) {
          // 一片扁扁的雲：中間厚兩邊薄（上面一排短、中間最長、下面一排淡）
          const x0 = Math.round(w.x - t * w.sp * 0.6 - ox * 0.05), y = w.y - 30;
          const rows = [[0.35, MI], [0.65, MI], [1, MI], [0.8, HZC]];          // 上窄下寬、底下一排帶藍（受光在上）
          rows.forEach(([k, c], j) => { const n = Math.round(w.len * k), s0 = Math.round((w.len - n) / 2 + (j === 0 ? -3 : j === 3 ? 3 : 0)); for (let i = 0; i < n; i++) put(out, x0 + s0 + i, y - 2 + j, c); });
        }
        layers.forEach(({ L, px }, i) => {
          const o = (((Math.floor(t * L.sp + ox * (L.f ?? 0.3)) % W) + W) % W);
          for (let y = Math.max(0, L.base - L.r[1] - 4); y < H; y++) { const row = y * W; for (let x = 0; x < W; x++) { const c = px[row + ((x + o) % W)]; if (c) out[row + x] = c; } }
          if (fogRows[i]) fog(out, fogRows[i]);
        });
        return;
      }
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
