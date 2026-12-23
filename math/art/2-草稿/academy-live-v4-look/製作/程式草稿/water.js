// 蒼流館室內：瀑布一直往下流、底下冒水花；天花板和水池的水光在晃；雲慢慢飄過玻璃圓頂；藤葉輕輕搖。分數水盤的兩道水柱落下來，水面一圈一圈漾開。
// 大動作「跳魚」：小金魚從水渠跳出來，濺起水花；「分水」：六等分的水盤一格一格亮起來（六分之一、六分之二……）。
import { W, X, beat, waterfall, flowing, drift, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

const AQ = "bBDiW";
const FALLS = [[-14, 149, 197, 28], ...[-140, 140, -311, 311].map((a) => [a - 9, 166, 197, 18]), ...[0, -80, 80, -162, 162, -333, 333].map((a) => [a - 10, 238, 258, 21])].map(([x, y0, y1, w], seed) => waterfall({ x: X + x, y0, y1, w, seed: seed * 11 + 3 }));
const Q = 61, CY = 59, RX = 50.8, RY = 17.6;          // 水盤的水面（教具的格子）
const JETS = [waterfall({ x: 34, y0: 9, y1: 49, w: 7, seed: 201 }), waterfall({ x: 81, y0: 9, y1: 49, w: 7, seed: 207 })];
JETS.forEach((f) => f.cols.forEach((c, i) => (c.tone = [2, 3, 4, 4, 4, 3, 2][i] - 1)));
const FISH = `
.........KKKKK..........
.......KK66666KK........
KK...KK5666666665KK.....
K5K.K555WW666WW6655KK...
K65K55WWWWW66WWW66KW5K..
.K6555WWWW5566W655KK65K.
.K6555WWW555556555566K..
K65K55555555WWWW5555K...
K5K.KK44WWWWWWWWWKK.....
KK....KKKK5KKKKKK.......
.........K44K...........
..........KK............
`;

/** 水花：一團一團冒出來；ok(i)＝可以畫的格子 */
function foam(R, f, t, seed) {
  const n = Math.round(f.w * 0.8), ok = (i) => i >= 0 && !R.solid[i] && (R.id[i] === 2 || R.id[i] === 8 || (R.id[i] === 4 && i < 261 * W));
  for (let k = 0; k < n; k++) {
    const T = beat(t, 9, hash(k, seed) * 9), v = noise(T * 3.4 + k * 2.7, seed + k), bx = f.x - 5 + ((f.w + 10) * (k + 0.5)) / n + (hash(k, seed + 1) - 0.5) * 3, side = clamp(Math.min(bx - f.x + 5, f.x + f.w + 5 - bx) / 6), r = (1.4 + 2.4 * v) * (0.6 + 0.4 * side), by = f.y1 - 0.5 - v * 2.6 * side;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y * 1.2 <= r * r) { const i = R.i(bx + x, by + y); if (ok(i)) R.buf[i] = R.c[(k % 4 === 0 || y > 1 ? "i" : "W").charCodeAt(0)]; }
  }
  each(t, Math.ceil(f.w / 4), seed + 40, 0.5, 0.9, (a, life, i, h) => { const p = a / life, j = R.i(f.x + h(0) * f.w + (h(1) - 0.5) * 16 * p, f.y1 - 2 - (10 + 8 * h(2)) * 4 * p * (1 - p) * (f.w > 20 && f.y0 < 200 ? 1.2 : 0.7)); if (ok(j)) R.buf[j] = R.c[87]; });
}

export default {
  pad: [70, 12, 60, 26], events: [["跳魚", 2.2], ["分水", 4.6], ["跳魚", 2.2]],
  back(R, t) {
    // 天花板和前面的水池：水光晃
    const q = beat(t, 8), dx = new Int8Array(324), dy = new Int8Array(W); for (let y = 0; y < 324; y++) dx[y] = Math.round(1.9 * Math.sin(y * 0.21 + q * 1.5) + 1.1 * Math.sin(y * 0.09 - q * 0.9)); for (let x = 0; x < W; x++) dy[x] = Math.round(1.6 * Math.sin((x * TAU * 10) / W + q * 1.2) + 0.9 * Math.sin((x * TAU * 26) / W - q * 1.9));
    R.wobble(1, dx, dy, R.c[68]); R.wobble(4, dx, dy);
    for (const i of R.list(4)) { const x = i % W, y = (i - x) / W; if (y > 260 && drift(x, y, t, 5) === 1) R.buf[i] = R.c[y % 3 ? 105 : 87]; }
    for (const i of R.list(3)) { const x = i % W, y = (i - x) / W, d = drift(x, y, t, 9); R.buf[i] = R.c[y < 206 ? 66 : d === 1 ? 105 : d ? 87 : 68]; }
    // 雲：圓頂的飄得快一點，窗外的慢一點
    const a = Math.floor(t * 2.6), b = Math.floor(t * 1.5 + 0.5); for (const i of R.list(5)) { const x = i % W, y = i - x; R.buf[i] = R.sky[y + mod(x - (y < 80 * W ? a : b), W)]; }
    FALLS.forEach((f, n) => {
      const T = beat(t, 12, n * 0.23); for (let i = 0; i < f.w; i++) for (let y = f.y0; y < f.y1; y++) { const j = R.i(f.x + i, y); if (R.id[j] === 2) R.buf[j] = R.c[AQ.charCodeAt(flowing(f.cols[i], y, T))]; }
      foam(R, f, t, 300 + n * 20);
    });
    R.sway((l) => (l.tag === 1 ? [Math.round(Math.sin(t * (0.9 + (l.grp % 4) * 0.13) + l.grp * 1.7 - l.av / 24) * (l.av / 40) * 2.2)] : [0]));
    // 水氣裡的小光點
    each(t, 12, 71, 3.5, 6, (a, life, i, h) => { const p = a / life; if (p > 0.08 && p < 0.92) R.twinkle(X + (h(0) - 0.5) * 300 + Math.sin(a + h(1) * 6) * 5, 250 - p * 90 * (0.6 + h(2)), 1 + bump(p, 1) * (i % 4 === 0 ? 2.4 : 0.9), "W"); });
  },
  front(R, t) {
    // 前面的水渠：水光漂過去（蓮葉、蓮花不動）
    for (let y = 304; y < 313; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (R.gcode[i] !== 68) continue; const d = drift(x, y, t, 21); if (d) R.buf[i] = R.fc[d === 1 ? 105 : 87]; }
  },
  prop(P, t, e) {
    P.blit();
    // 分水：從右邊開始，一格一格亮
    if (e?.id === "分水") for (let y = 40; y < 78; y++) for (let x = 8; x < 114; x++) if (P.is(x, y, 1)) { const s = Math.floor(mod(Math.atan2((y - CY) / RY, (x - Q) / RX) - Math.PI / 6, TAU) / (TAU / 6)), p = e.p - s * 0.5; if (p > 0 && e.p < 4.1) P.px(x, y, p < 0.3 ? "W" : "i"); }
    // 水面：水柱落下的地方一圈一圈漾開
    const rings = JETS.flatMap((f, k) => [0, 1, 2].map((n) => { const p = mod(t * 0.9 + n / 3 + k * 0.17, 1); return [f.x + 3, 51, 3 + p * 24, p]; }));
    for (let y = 40; y < 78; y++) for (let x = 8; x < 114; x++) if (P.is(x, y, 1)) for (const [cx, cy, r, p] of rings) if (Math.abs(Math.hypot(x - cx, (y - cy) / 0.36) - r) < (p < 0.5 ? 1.3 : 0.8)) { P.px(x, y, p < 0.55 ? "W" : p < 0.85 ? "i" : "D"); break; }
    for (let y = 4; y < 14; y++) for (let x = 42; x < 81; x++) if (P.is(x, y, 2) && drift(x, y, t * 0.8, 31)) P.px(x, y, "i");
    JETS.forEach((f, k) => {
      for (let i = 0; i < f.w; i++) for (let y = f.y0 + (Math.abs(i - 3) > 2 ? 1 : 0); y < f.y1; y++) P.px(f.x + i, y, AQ[flowing(f.cols[i], y, beat(t, 12, k * 0.5))]);
      for (let n = 0; n < 7; n++) { const v = noise(beat(t, 9, n * 0.4) * 3.6 + n * 3, 400 + n + k * 9); P.disc(f.x + 3 + (n - 3) * 2.1, 49 - v * 2.4, 1 + v * 1.5, n % 3 === 0 ? "i" : "W"); }
    });
  },
  over(P, t, e) {
    JETS.forEach((f, k) => each(t, 4, 430 + k, 0.45, 0.8, (a, life, i, h) => { const p = a / life; P.px(f.x + 3 + (h(0) - 0.5) * 20 * p, 48 - 40 * p * (1 - p) * (0.5 + h(1)), "W"); }));          // 濺起來的小水滴
    if (e?.id === "分水" && e.p > 3 && e.p < 4.4) [[18, 54], [61, 45], [104, 54], [36, 72], [86, 72]].forEach(([x, y], n) => P.twinkle(x, y, bump(e.p - 3 - n * 0.13, 0.7) * 5, "W", "W", "i"));
    if (e?.id !== "跳魚") return;
    // 跳魚：從水渠跳到水盤前面再掉回去；牠的頭跟著往上、往下
    const y0 = 113, up = 56, dir = e.k % 2 ? -1 : 1, p = (e.p - 0.2) / 1.15, xa = dir > 0 ? 36 : 124, xx = (v) => xa + dir * 76 * v, yy = (v) => y0 - up * 4 * v * (1 - v);
    if (p > 0 && p < 1) { const s = (-up * 4 * (1 - 2 * p)) / 76, k = clamp(s, -0.9, 0.9); fish(P, xx(p), yy(p), k, dir < 0, y0 + 1); }
    [[0.2, 0], [1.3, 1]].forEach(([at, v]) => splash(P, xx(v), y0 + 2, e.p - at, e.k + v));
  },
};
function fish(P, x, y, slope, flip, line) {     // 跟著方向一欄一欄斜著畫；水面以下不畫
  FISH.trim().split("\n").forEach((l, j) => { for (let i = 0; i < l.length; i++) { const c = l[flip ? l.length - 1 - i : i]; if (c === ".") continue; const d = i - 11.5, Y = Math.round(y - 5 + j + d * slope * (flip ? -1 : 1) * 0.8); if (Y < line) P.px(x + d, Y, c); } });
}
function splash(P, x, y, a, k) {
  if (a < 0 || a > 0.95) return;
  for (let n = 0; n < 22; n++) { const th = Math.PI * (1.1 + (0.8 * (n + hash(n, k)) / 22)), v = 36 + 34 * hash(n, k + 1), X_ = x + Math.cos(th) * v * a, Y = y + Math.sin(th) * v * a * 1.5 + 95 * a * a; if (Y < y + 1) { if (n % 3 === 0 && a < 0.6) P.rect(X_, Y, 2, 2, "i"); else if (n % 2) P.px(X_ + 1, Y, "i"); P.px(X_, Y, "W"); } }
  if (a < 0.3) for (let d = -5; d <= 5; d++) { const h = Math.round((1 - (d / 6) ** 2) * bump(a, 0.3) * (5 + 11 * hash(d + 9, k))); for (let j = 0; j < h; j++) P.px(x + d, y - j, j > h - 3 || Math.abs(d) > 3 ? "W" : "i"); }      // 中間沖起來的水柱
  const r = 4 + a * 18; for (let d = -r; d <= r; d++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - (d / r) ** 2)) * r * 0.2); if (a < 0.7) { P.px(x + d, y + 1 + h, a < 0.4 ? "W" : "i"); P.px(x + d, y + 1 - h, a < 0.4 ? "W" : "i"); } }
}
