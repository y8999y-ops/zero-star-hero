// 蒼流館：水從圓頂往兩邊順著屋頂流下來，右邊的出水口一直沖，泡泡在圓窗裡往上升；大動作＝一道大浪從中間推到兩邊、在屋簷濺起水花。
import { mod, hash, noise, each, clamp, TAU } from "./kit.js";

const CX = 82;
const crest = (e) => (e ? 6 + e.p * 58 : -99);             // 大浪現在推到離中間幾格
const TOPS = new WeakMap();
function tops(L) {
  if (!TOPS.has(L)) { const T = {}; for (let x = L.x; x < L.x + L.w; x++) for (let y = L.y; y < L.y + L.h; y++) if ("biuW".includes(L.at(x, y) || "?")) { T[x] = y; break; } TOPS.set(L, T); }
  return TOPS.get(L);
}
function wave(g, L, t, e) {
  const T = tops(L), k = crest(e);
  const lift = (x) => { const d = Math.abs(x - CX), n = Math.abs(d - k); return Math.round(Math.sin(d * 0.24 - t * 3.1) * 0.9) - (n < 7 ? Math.round(2.4 * Math.cos((n / 7) * Math.PI * 0.5)) : 0); };
  g.bend(L, (x) => [0, lift(x)], (x, y, c) => {
    if (!"biuW".includes(c)) return c;
    const d = Math.abs(x - CX), q = y - (T[x] ?? y), hot = Math.abs(d - k) < 5;
    if (c === "b" || c === "i") {                          // 水身：兩排亮紋順著往下流
      const s = q <= 5 ? mod(d - t * 17, 21) < 7 && q >= 3 && q <= 4 : mod(d - t * 12 + 9, 26) < 6 && q >= 7 && q <= 7;
      return hot ? (s ? "W" : q < 6 ? "u" : "i") : s ? "u" : q <= 3 && mod(d - t * 9, 17) < 6 ? "i" : "b";
    }
    return hot || mod(d - t * 23, 34) < 6 ? "W" : "u";     // 浪邊的白光
  });
  // 浪抬起來時補上下面露出的一格
  for (let x = L.x; x < L.x + L.w; x++) { const l = lift(x); if (l < 0) for (let y = L.y + L.h; y >= L.y; y--) if ("iu".includes(L.at(x, y) || "?")) { for (let q = 0; q < -l; q++) g.px(x, y - q, "b"); g.px(x, y + l, "u"); break; } }
}
/** 水滴：上白下藍，兩格 */
const drop = (g, x, y) => { x = Math.round(x); y = Math.round(y); g.px(x, y, "W"); g.px(x, y + 1, "i"); };

export default {
  id: "water", pad: [14, 14, 14, 4], event: 1.7,
  layers: {
    左浪: wave, 右浪: wave,
    旗: (g, L, t) => g.bend(L, (x, y) => { const v = (y - 77) / 26, s = x < CX ? 0 : 1.7; return [v < 0.2 ? 0 : Math.round(Math.sin(t * 1.4 + s - v * 2.4) * 1.2 * v), 0]; },
      (x, y, c) => (c === "u" && mod(x + Math.floor(t * 5), 7) < 2 ? "W" : c)),
  },
  front(g, t, e) {
    const B = g.B, F = Math.floor(t * 14);
    // 出水口：一條一條往下沖
    for (let x = 140; x < 148; x++) for (let y = 95; y < 118; y++) {
      if (!"biuW".includes(B.at(x, y))) continue;
      const v = mod(y - F * 2 + Math.floor(hash(x, 3) * 13), 13), side = x === 140 || x === 147;
      g.px(x, y, y < 97 + (x % 2) ? "b" : v < 2 ? "W" : v < 6 ? (side ? "i" : "u") : v < 10 ? "i" : "b");
    }
    // 水池：亮紋往外漂，離出水口越近越急
    g.recolor([10, 112, 60, 130], (x, y, c) => (!"biu".includes(c) ? null : mod(-x - t * (5 + (y % 3) * 1.6) + hash(y, 5) * 40, 23) < 6 && y % 2 === 0 ? (hash(y, 6) < 0.5 ? "u" : "i") : "b"));
    g.recolor([104, 112, 156, 130], (x, y, c) => (!"biu".includes(c) ? null : mod(x + t * (8 + (y % 3) * 2) + hash(y, 7) * 40, 21) < 7 && y % 2 === 1 ? (hash(y, 8) < 0.6 ? "u" : "i") : "b"));
    // 水花：一團一團翻，加上彈起來的水珠
    for (let x = 136; x < 153; x++) {
      const n = Math.abs(x - 144), h = (n < 8 ? 3.4 : 1.4) * (0.55 + 0.45 * Math.sin(x * 1.3 + t * 8) * Math.sin(x * 0.5 - t * 5.1)) + (n < 5 ? 1.6 : 0);
      if ("?.Kzrfl".includes(B.at(x, 119))) continue;
      for (let q = 0; q < Math.max(1, h); q++) g.px(x, 119 - q, q > h - 1.6 || hash(x * 7 + q, F >> 1) < 0.55 ? "W" : "u");
      if (mod(x * 3 + (F >> 1), 5) < 2) g.px(x, 120, "u");
    }
    each(t, 5, 21, 0.5, 0.8, (a, life, i, r) => drop(g, 144 + (r(0) - 0.5) * 22 * (a / life) * 1.2, 115 - 26 * a * (0.7 + r(1) * 0.5) + 52 * a * a));
    // 圓窗：泡泡一顆一顆往上
    const inside = (x, y) => Math.hypot(x - 82, y - 70.2) < 9.6 && "biuWcav".includes(B.at(x, y));
    g.recolor([71, 59, 94, 82], (x, y, c) => (!inside(x, y) ? null : Math.hypot(x - 82, y - 70.2) > 8.5 ? (x + y > 153 ? "a" : "c") : "b"));
    for (let i = 0; i < 6; i++) {
      const life = 2.6 + hash(i, 31) * 2, u = mod(t / life + hash(i, 32), 1), loop = Math.floor(t / life + hash(i, 32)), R = 1.2 + hash(i * 9 + loop, 33) * 2.9;
      const bx = 82 + (hash(i * 9 + loop, 34) - 0.5) * 13 + Math.sin(t * 2.4 + i * 2) * 1.1, by = 82 - u * 24, r = R * (0.7 + 0.3 * u);
      for (let y = Math.floor(by - r - 1); y <= by + r + 1; y++) for (let x = Math.floor(bx - r - 1); x <= bx + r + 1; x++) { const d = Math.hypot(x - bx, y - by); if (d > r + 0.3 || !inside(x, y)) continue; g.px(x, y, r > 1.8 && x - bx < -r * 0.2 && y - by < -r * 0.2 && d < r * 0.85 ? "W" : d > r - 0.8 ? "u" : "i"); }
    }
    // 兩扇圓窗、金星頂：偶爾一點光
    const s = mod(t, 4.7); if (s < 0.5) g.twinkle(82, 5, s < 0.12 || s > 0.38 ? 2 : 4, "W", "w", "y");
    // 大浪：浪頭噴水珠，推到兩邊屋簷時濺開
    if (e) for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1, d0 = 14 + (i >> 1) * 7.5, t0 = (d0 - 6) / 58, a = e.p - t0; if (a < 0 || a > 0.55) continue;
      const x = CX + side * (d0 + a * (14 + 10 * hash(i, 41 + e.k))), y0 = 62 - clamp((66 - d0) / 66) * 22;
      drop(g, x, y0 - 9 - 34 * a * (0.7 + 0.5 * hash(i, 42 + e.k)) + 74 * a * a);
    }
    if (e && e.p > 1.05) for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const a = e.p - 1.05 - i * 0.07; if (a > 0 && a < 0.62) drop(g, CX + side * (72 + i * 1.6 + a * 8), 60 - 14 * a + 110 * a * a); }
  },
};
