// 大廳建築動態的共用畫筆（2026-12-22 使用者：每棟房子要有自己的特效和動態，而且不要一起動）。
// 建築＝手寫稿的圖層（parts.js）照順序疊；會動的那幾層交給各棟的檔案畫（fx/hub/<棟>.js）。
// 1 格＝大廳 1 格，跟建築同一個像素大小；顏色用那一棟自己的色盤，外框規則也一樣（碰到天空的那一圈才是黑）。
// 每棟檔案輸出：{ id, pad:[左,上,右,下], event:大動作幾秒, layers:{ 圖層名(g,L,t,e) }, back(g,t,e), front(g,t,e) }
//   t＝這一棟自己的秒數；e＝大動作（null＝沒有；否則 { p:開始後幾秒, k:第幾次 }）。全部是 t 的函式，不用 Math.random。
import { HUB } from "./parts.js";

export const TAU = Math.PI * 2;
export const hash = (i, k = 0) => { let h = (Math.floor(i) * 374761393 + k * 668265263 + 1013904223) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mod = (a, n) => ((a % n) + n) % n;
/** 平滑的雜訊（0～1）：k＝第幾條 */
export const noise = (t, k = 0) => { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return hash(i, k) * (1 - s) + hash(i + 1, k) * s; };
/** 0→1→0 的一個鼓包 */
export const bump = (p, d) => (p <= 0 || p >= d ? 0 : Math.sin((p / d) * Math.PI));

const rgba = (hex) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const COLOR = new Map();
const NONE = "_".charCodeAt(0), HOLE = ".".charCodeAt(0);

const DECODED = new Map();
/** 解開一棟的圖層 */
export function building(id) {
  if (DECODED.has(id)) return DECODED.get(id);
  const S = HUB[id], pal = {};
  for (const k in S.pal) pal[k] = rgba(S.pal[k]);
  const layers = S.layers.map((L) => {
    const c = new Uint8Array(L.w * L.h).fill(NONE); let i = 0;
    for (const m of L.d.matchAll(/([A-Za-z_.])(\d*)/g)) { const n = m[2] ? Number(m[2]) : 1; c.fill(m[1].charCodeAt(0), i, i + n); i += n; }
    return { n: L.n ?? null, x: L.x, y: L.y, w: L.w, h: L.h, c, at: (x, y) => { x -= L.x; y -= L.y; const v = x >= 0 && y >= 0 && x < L.w && y < L.h ? c[y * L.w + x] : NONE; return v === NONE ? "" : String.fromCharCode(v); } };
  });
  const full = new Uint8Array(S.w * S.h).fill(HOLE);
  for (const L of layers) for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const v = L.c[y * L.w + x]; if (v !== NONE) full[(L.y + y) * S.w + L.x + x] = v; }
  const B = { id, w: S.w, h: S.h, pal, layers, full, at: (x, y) => (x >= 0 && y >= 0 && x < S.w && y < S.h ? String.fromCharCode(full[y * S.w + x]) : ".") };
  DECODED.set(id, B);
  return B;
}

export class Pen {
  constructor(B, pad = [0, 0, 0, 0]) {
    this.B = B; this.l = pad[0]; this.t = pad[1];
    this.w = B.w + pad[0] + pad[2]; this.h = B.h + pad[1] + pad[3];
    this.buf = new Uint32Array(this.w * this.h);
    this.bytes = new Uint8ClampedArray(this.buf.buffer);
  }
  clear() { this.buf.fill(0); }
  color(c) { if (c.length === 1) return this.B.pal[c]; let v = COLOR.get(c); if (v == null) COLOR.set(c, (v = rgba(c))); return v; }
  idx(x, y) { x = Math.round(x) + this.l; y = Math.round(y) + this.t; return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  /** 畫一格（不透明）；c＝色代號或 #rrggbb */
  px(x, y, c) { const i = this.idx(x, y); if (i >= 0) this.buf[i] = this.color(c); }
  /** 這一格目前有沒有東西 */
  empty(x, y) { const i = this.idx(x, y); return i < 0 || this.buf[i] >>> 24 === 0; }
  /** 半透明疊一格 */
  mix(x, y, c, a) {
    const i = this.idx(x, y); if (i < 0 || a <= 0) return;
    const s = this.color(c), d = this.buf[i], da = (d >>> 24) / 255, oa = a + da * (1 - a);
    const ch = (sh) => Math.round((((s >>> sh) & 255) * a + ((d >>> sh) & 255) * da * (1 - a)) / oa);
    this.buf[i] = ((Math.round(oa * 255) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
  }
  /** 整層照原樣畫（可以平移） */
  blit(L, dx = 0, dy = 0) {
    const R = L.rgb ??= Uint32Array.from(L.c, (v) => (v === NONE || v === HOLE ? 0 : this.B.pal[String.fromCharCode(v)]));
    for (let y = 0; y < L.h; y++) {
      const Y = L.y + y + dy + this.t; if (Y < 0 || Y >= this.h) continue;
      for (let x = 0, i = y * L.w; x < L.w; x++, i++) { if (L.c[i] === NONE) continue; const X = L.x + x + dx + this.l; if (X >= 0 && X < this.w) this.buf[Y * this.w + X] = R[i]; }
    }
  }
  /** 逐格畫一層；f(x, y, 色) → 要改的色（回傳 null 不畫）；dx、dy 整層平移 */
  warp(L, f, dx = 0, dy = 0) {
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const v = L.c[y * L.w + x]; if (v === NONE) continue;
      const X = L.x + x + dx, Y = L.y + y + dy, i = this.idx(X, Y); if (i < 0) continue;
      if (v === HOLE) { this.buf[i] = 0; continue; }
      let c = String.fromCharCode(v); if (f) { c = f(L.x + x, L.y + y, c); if (c == null) continue; }
      this.buf[i] = this.color(c);
    }
  }
  /** 每列／每行各自位移：shift(x, y) → [dx, dy]（整數）。用在旗子、招牌、吊籃 */
  bend(L, shift, f) {
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const v = L.c[y * L.w + x]; if (v === NONE || v === HOLE) continue;
      const X = L.x + x, Y = L.y + y, [dx, dy] = shift(X, Y); let c = String.fromCharCode(v);
      if (f) { c = f(X, Y, c); if (c == null) continue; }
      this.px(X + dx, Y + dy, c);
    }
  }
  /** 把畫面上某個範圍的格子換色：map 是 {原色:新色}，或函式 (x,y,原色)→新色／null。
   *  原色看靜態稿；已經被別的東西畫過的格子不動（指針、旗子、飛過的東西不會被蓋掉）→ 要先換色、再疊柔光 */
  recolor([x0, y0, x1, y1], map) {
    const f = typeof map === "function" ? map : (x, y, c) => map[c];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = this.B.at(x, y), i = this.idx(x, y); if (i < 0 || o === "." || this.buf[i] !== this.B.pal[o]) continue; const c = f(x, y, o); if (c) this.buf[i] = this.color(c); }
  }
  /** 一團格子（Map："x,y"→色）＋外圍一圈線。over＝連建築上面也描線（東西在建築前面時用）；inner＝碰到建築的那邊用這個色描；clip(x,y)＝只畫在這些格子 */
  cells(m, { line = "K", over = false, inner = null, clip = null } = {}) {
    if (clip) for (const k of [...m.keys()]) if (!clip(...k.split(",").map(Number))) m.delete(k);
    if (line) for (const k of m.keys()) { const [x, y] = k.split(",").map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!m.has(`${x + i},${y + j}`)) { if (over || this.empty(x + i, y + j)) this.px(x + i, y + j, line); else if (inner && !(clip && !clip(x + i, y + j))) this.px(x + i, y + j, inner); } }
    for (const [k, c] of m) { const [x, y] = k.split(",").map(Number); this.px(x, y, c); }
  }
  /** 硬邊的兩圈柔光（半透明） */
  glow(x, y, r, c, a = 0.25) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r + 0.3) this.mix(x + i, y + j, c, d <= r * 0.6 ? a : a * 0.5); }
  }
  /** 四角星光：s＝0～3，越大越長 */
  twinkle(x, y, s, core = "#ffffff", arm = core, tip = arm) {
    if (s <= 0) return;
    this.px(x, y, core);
    for (let k = 1; k < s; k++) { const c = k === s - 1 && s > 2 ? tip : arm; this.px(x + k, y, c); this.px(x - k, y, c); this.px(x, y + k, c); this.px(x, y - k, c); }
  }
  /** 直線（折線的一段），回呼每一格 */
  line(x0, y0, x1, y1, f) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) f(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n));
  }
}

/** 掛旗：上緣固定，越下面擺越大。amp＝最下面擺幾格 */
export function flag(g, L, t, { amp = 1.4, speed = 1.7, phase = 0, wind = 0 } = {}) {
  g.bend(L, (x, y) => { const v = (y - L.y) / L.h; return [v < 0.18 ? 0 : Math.round((Math.sin(t * speed + phase - v * 2.4) * amp + wind) * v), 0]; });
}

/** 循環的粒子：n 顆，各自的壽命；fn(age, life, i, r)，r(k)＝這一輪的隨機數 */
export function each(t, n, seed, lo, hi, fn) {
  for (let i = 0; i < n; i++) {
    const life = lo + hash(i, seed) * (hi - lo), at = t + hash(i, seed + 1) * life * 7, loop = Math.floor(at / life);
    fn(at - loop * life, life, i, (k) => hash(i * 131 + loop * 17, seed + 7 + k));
  }
}

/** 齒輪：中心、齒頂半徑 R、齒數、轉角；光從左上 */
export function gear(g, cx, cy, { R, body = R - 2, hole, hub = 2, teeth = 8, spokes = 4, a = 0, dark = "o", line = "x", out = "K", duty = 0.1, clip = null }) {
  const m = new Map(), r = Math.ceil(R) + 1, inner = [];
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > R + 0.35) continue;
    const th = Math.atan2(dy, dx) - a;
    if (d > body + 0.35 && Math.cos(th * teeth) < duty) continue;
    const lit = (-dx * 0.6 - dy * 0.8) / Math.max(1, d); let c = lit > 0.5 ? "y" : lit > -0.45 ? "g" : "j";
    if (d <= hole + 0.2 && d > hub + 0.2) {
      const k = mod(th * spokes / TAU, 1), off = Math.min(k, 1 - k) * (TAU / spokes) * d;
      if (!spokes || off > 0.75) { c = d > hole - 0.8 ? line : dark; } else c = lit > 0.2 ? "y" : "g";
    } else if (d <= hub + 0.2) c = d < 0.8 ? line : dx + dy < 0 ? "y" : "j";
    m.set(`${x},${y}`, c);
  }
  g.cells(m, { line: out, over: out !== "K", clip });
}

/** 火舌：在 y 列以上畫一團火；W＝半寬、H＝高。cols＝外到內的色 */
export function flame(g, x, y, W, H, t, seed, { cols = "nhigy", lean = 0, tongues = 3, line = "K" } = {}) {
  const T = [];
  const f = (k, s) => noise(t * s + seed * 9.7, seed * 13 + k);
  T.push([0, W, H * (0.86 + 0.28 * f(1, 5)), (f(2, 3.2) - 0.5) * W * 0.9]);
  if (tongues > 1) T.push([-W * 0.52, W * 0.55, H * (0.38 + 0.38 * f(3, 4.3)), -W * 0.12 + (f(4, 4) - 0.5) * W * 0.6]);
  if (tongues > 2) T.push([W * 0.5, W * 0.52, H * (0.4 + 0.42 * f(5, 4.7)), W * 0.1 + (f(6, 3.7) - 0.5) * W * 0.6]);
  const m = new Map(), top = Math.ceil(H * 1.25);
  for (let j = 0; j <= top; j++) for (let i = -Math.ceil(W * 1.6) - 1; i <= Math.ceil(W * 1.6) + 1; i++) {
    let best = 0;
    for (const [bx, w, h, sw] of T) {
      const v = (j + 0.2) / h; if (v >= 1) continue;
      const wig = Math.sin(j * 0.55 - t * 11 + bx) * 0.5 * v * Math.min(1, W / 5);
      const c = bx + sw * v * v + lean * v * v * W + wig, hw = w * Math.pow(1 - v, 0.72) * (0.86 + 0.3 * Math.sin(Math.min(1, v * 2.4) * Math.PI));
      const u = 1 - Math.abs(i - c) / Math.max(0.6, hw); if (u <= 0) continue;
      best = Math.max(best, Math.pow(u, 0.75) * (1 - 0.62 * v) * (0.55 + 0.45 * Math.min(1, w / W)));
    }
    if (best <= 0.02) continue;
    const k = best < 0.2 ? 0 : best < 0.4 ? 1 : best < 0.58 ? 2 : best < 0.74 ? 3 : 4;
    m.set(`${Math.round(x + i)},${y - j}`, cols[Math.min(cols.length - 1, k)]);
  }
  g.cells(m, { line });
}

/** 閃電：一段長、一段短地折過去（長短、左右都不固定），越到尾端越細。wide＝前面幾成是兩格粗；fork＝分岔幾條 */
export function bolt(g, x0, y0, x1, y1, seed, { amp = 0.22, seg = 7, core = "l", edge = "h", out = null, fork = 0, wide = 0 } = {}) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, n = Math.max(2, Math.round(d / seg)), P = [[x0, y0]]; let k = 0;
  for (let i = 1; i < n; i++) { k += (i % 2 ? 1.45 : 0.55) * (0.75 + 0.5 * hash(seed * 31 + i, 4)) / n; const kk = Math.min(0.94, k), o = (i % 2 ? 1 : -0.55) * (hash(seed, 6) < 0.5 ? 1 : -1) * (0.4 + 0.9 * hash(seed * 31 + i, 5)) * seg * amp * 3 * (1 - kk * 0.55); P.push([x0 + (x1 - x0) * kk - uy * o, y0 + (y1 - y0) * kk + ux * o]); }
  P.push([x1, y1]);
  const C = new Set(), E = new Set(), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i + 1 < P.length; i++) g.line(...P[i], ...P[i + 1], (x, y) => { C.add(`${x},${y}`); if (i / P.length < wide) C.add(`${x},${y + 1}`); });
  for (const k2 of C) { const [x, y] = k2.split(",").map(Number); for (const [i, j] of D4) { const q = `${x + i},${y + j}`; if (!C.has(q)) E.add(q); } }
  if (out) for (const k2 of E) { const [x, y] = k2.split(",").map(Number); for (const [i, j] of D4) { const q = `${x + i},${y + j}`; if (!C.has(q) && !E.has(q)) g.px(x + i, y + j, out); } }
  for (const k2 of E) g.px(...k2.split(",").map(Number), edge);
  for (const k2 of C) g.px(...k2.split(",").map(Number), core);
  for (let f = 0; f < fork; f++) { const m = P[1 + Math.floor(hash(seed, 20 + f) * (P.length - 2))], s = f % 2 ? 1 : -1, L = d * (0.2 + 0.16 * hash(seed, 30 + f)); bolt(g, m[0], m[1], m[0] + (ux * 0.75 - uy * s * 0.7) * L, m[1] + (uy * 0.75 + ux * s * 0.7) * L, seed + 71 + f, { amp, seg: seg * 0.7, core, edge, out: null }); }
}

/** 煙／霧：硬邊的兩階圓團，半透明 */
export function puff(g, x, y, r, a, light, shade) {
  const R = Math.ceil(r);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d > r) continue; g.mix(x + i, y + j, i * 0.5 + j * 0.8 > r * 0.32 ? shade : light, a); }
}

/** 地基下面的影子：每一行最下面那格往下 3 格（只算貼地的那一段） */
export function groundShadow(g) {
  const B = g.B, out = [];
  for (let x = 0; x < B.w; x++) { let y = B.h - 1; while (y >= 0 && B.at(x, y) === ".") y--; if (y < B.h - 26) continue; for (let k = 1; k <= 3; k++) { const i = g.idx(x, y + k); if (i >= 0) out.push(i, k); } }
  return out;
}
/** 影子只畫在還空著的格子（最後才補，不會蓋到建築） */
export function drawShadow(g, S) { for (let n = 0; n < S.length; n += 2) if (g.buf[S[n]] >>> 24 === 0) g.buf[S[n]] = ([0x6a, 0x48, 0x26][S[n + 1] - 1] << 24 | 0x33142a) >>> 0; }

/** 畫一整棟（圖層照順序疊，會動的交給 fx） */
export function drawBuilding(g, fx, t, e = null) {
  g.clear(); fx.back?.(g, t, e);
  for (const L of g.B.layers) { const f = L.n && fx.layers?.[L.n]; if (f) f(g, L, t, e); else g.blit(L); }
  fx.front?.(g, t, e);
}
