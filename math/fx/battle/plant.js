// 植物的畫法（2026-12-23）：葉子、花瓣、藤、樹幹、花。跟冰晶一樣一格一格算，邊是硬的。
//   葉子：迎光那半亮、背光那半暗、中間一條葉脈，翻面時變窄　藤和樹幹：圓的（左上亮、右下暗），從根長到尖，尖端發亮
import { EMIT, TAU, clamp, lerp, noise } from "./core.js";

export const snap = (a, n = 16) => Math.round(a / (TAU / n)) * (TAU / n);
const put = (L, x, y, col) => { if (x < 0 || y < 0 || x >= L.w || y >= L.h) return; const o = (y * L.w + x) * 4; L.b[o] = col; L.b[o + 1] = 0; L.b[o + 2] = EMIT[col]; };

// 葉子的寬度曲線（從根到尖），每種胖瘦只算一次
const PROF = new Map(), prof = (fat) => { let p = PROF.get(fat); if (!p) PROF.set(fat, (p = Float32Array.from({ length: 65 }, (_, i) => Math.sin(Math.PI * (i / 64) ** fat) ** 0.8))); return p; };

/** 一片葉子（或花瓣）：(x,y) 中心、a 朝哪邊、len 全長、w 半寬、P 八階色盤、flip -1～1 翻到第幾度（0＝側面，只剩一條線）、fat 0.6 尖～1.4 圓、vein 葉脈 */
export function leaf(L, P, x, y, a, len, w, { flip = 1, fat = 0.9, vein = true, up = 0, edge = true } = {}) {
  const c = Math.cos(a), s = Math.sin(a), h = Math.max(0.55, Math.abs(w * flip)), r = Math.ceil(len / 2 + 1), lit = (flip < 0 ? -1 : 1) * (s * -0.55 - c * -0.83) >= 0 ? 1 : -1, x0 = Math.round(x - Math.abs(c) * r - Math.abs(s) * h - 1), x1 = Math.round(x + Math.abs(c) * r + Math.abs(s) * h + 1), W = prof(fat), y0 = Math.round(y - Math.abs(s) * r - Math.abs(c) * h - 1), y1 = Math.round(y + Math.abs(s) * r + Math.abs(c) * h + 1);
  if (x1 < 0 || y1 < 0 || x0 >= L.w || y0 >= L.h) return; L.row(Math.max(0, y0), Math.min(L.h - 1, y1));
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const dx = X - x, dy = Y - y, u = (dx * c + dy * s) / len + 0.5; if (u < 0 || u > 1) continue; const v = dy * c - dx * s, q = Math.abs(v); if (q > h + 0.3) continue; const hw = h * W[(u * 64) | 0]; if (q > hw + 0.3) continue;
    let k = v * lit < 0 ? 4 : 2; if (vein && q < 0.5 && u > 0.08 && u < 0.86 && h > 1.4) k = 5; else if (edge && q > hw - 0.8 && h > 1.8) k = v * lit < 0 ? 5 : 1; if (u > 0.8) k++; put(L, X, Y, P[clamp(k + up, 0, P.length - 1)]);
  }
}

/** 一條藤或樹幹：path(q) 給 0～1 的位置（格），r0→r1 半徑，grow 長到第幾成；bark 樹皮紋、tip 尖端幾格發亮、P 色盤（深→亮，最後兩階是發亮的尖端） */
export function stem(L, P, path, r0, r1, grow, { bark = 0, tip = 5, seed = 0, steps = 120, from = 0 } = {}) {
  if (grow <= from) return; const n = Math.max(4, Math.ceil(steps * (grow - from))); let [ax, ay] = path(from); const top = P.length - 3;
  for (let i = 1; i <= n; i++) {
    const q = from + (grow - from) * (i / n), [bx, by] = path(q), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, end = (grow - q) * steps, r00 = lerp(r0, r1, q), cap = Math.max(6, r00 * 1.7), r = r00 * (end < cap ? 0.12 + 0.88 * Math.sqrt(end / cap) : 1), lit = nx * -0.55 + ny * -0.83, m = Math.max(1, Math.ceil(d * 1.6));
    for (let j = 0; j < m; j++) { const x = lerp(ax, bx, j / m), y = lerp(ay, by, j / m); for (let v = -r; v <= r; v += 0.5) { const e = v / Math.max(0.6, r), X = Math.round(x + nx * v), Y = Math.round(y + ny * v); let k = 0.5 + top * (0.5 + 0.5 * e * lit - 0.42 * e * e) + (bark ? (noise(v * 0.5 + seed * 9, q * steps * 0.09 * bark, seed) - 0.5) * 3 : 0); if (end < tip) k = top + 1 + (end < tip * 0.5 ? 1 : 0); if (Math.abs(e) > 0.86 && r > 1.6 && end >= tip) k = e * lit > 0 ? top - 1 : 0; put(L, X, Y, P[clamp(Math.round(k), 0, P.length - 1)]); } if (Y0 > y - r) Y0 = y - r; if (Y1 < y + r) Y1 = y + r; }
    ax = bx; ay = by;
  }
  L.row(Math.max(0, Math.floor(Y0) - 1), Math.min(L.h - 1, Math.ceil(Y1) + 1)); Y0 = 1e9; Y1 = -1e9;
}
let Y0 = 1e9, Y1 = -1e9;

/** 一朵花：(x,y) 中心、R 半徑、k 開了幾成、n 幾瓣、P 花瓣、C 花心色、ys 壓多扁（躺在地上的花）、rot 轉、rows 幾層 */
export function flower(L, P, C, x, y, R, k, { n = 6, ys = 1, rot = 0, rows = 2, fat = 1.25 } = {}) {
  if (k <= 0.05) return;
  for (let m = 0; m < rows; m++) { const rr = R * (1 - m * 0.34) * k; for (const half of [0, 1]) for (let i = 0; i < n; i++) { const a = rot + ((i + m * 0.5) / n) * TAU, sa = Math.sin(a); if ((sa > 0 ? 1 : 0) !== half) continue; const ex = Math.cos(a) * rr * 0.56, ey = sa * rr * 0.56 * ys, len = Math.max(2.5, rr * 0.92 * Math.hypot(Math.cos(a), sa * ys)); leaf(L, P, x + ex, y + ey, Math.atan2(sa * ys, Math.cos(a)), len, Math.max(1, rr * 0.3 * (0.6 + 0.4 * ys)), { fat, vein: rr > 9, up: m }); } }
  const r = Math.max(1, R * 0.2 * k); for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (Math.hypot(i, j / Math.max(0.5, ys)) <= r) put(L, Math.round(x + i), Math.round(y + j), C[(i + j < -r * 0.4 ? 3 : i + j > r * 0.6 ? 1 : 2)]); L.row(Math.max(0, Math.floor(y - r)), Math.min(L.h - 1, Math.ceil(y + r)));
}
