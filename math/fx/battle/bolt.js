// 閃電的畫法（2026-12-23）：折線，每一格都換一個新形狀。中間白、外面黃、最外面紫（亮線的七階，見 light.js 的 RAMP.thunder）；越到尾巴越細，會分岔。
import { Rng } from "./core.js";

/** 一道閃電的折線：兩點之間一直取中點、往旁邊推一下。amp 歪多少（全長的幾成）、detail 折幾次 */
export function jag(R, x0, y0, x1, y1, amp = 0.16, detail = 5) {
  let P = [[x0, y0], [x1, y1]]; for (let d = 0; d < detail; d++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], k = R.range(-amp, amp); Q.push([(ax + bx) / 2 - (by - ay) * k, (ay + by) / 2 + (bx - ax) * k], [bx, by]); } P = Q; if (Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) < 3) break; }
  return P;
}
/** 把一條折線畫粗：w 半寬幾格；v 中間亮到第幾階；thin 尾巴細到幾成 */
export function trace(L, P, w = 1, v = 7, thin = 0.3) {
  const n = P.length - 1, dx = Math.abs(P[n][0] - P[0][0]), dy = Math.abs(P[n][1] - P[0][1]), tall = dy > dx, m = Math.ceil(w);
  for (let o = -m - 1; o <= m + 1; o++) L.path(tall ? P.map(([x, y]) => [x + o, y]) : P.map(([x, y]) => [x, y + o]), (q) => { const r = w * (1 - (1 - thin) * q), e = Math.abs(o) - r; return e <= -0.5 || (o === 0 && e <= 0.5) ? v : e <= 0.5 ? v - 1 : e <= 1.5 ? Math.max(3, v - 3) : 0; });
}
/** 一道會分岔的閃電。座標是格；seed 換一個數字就換一個形狀 */
export function bolt(L, x0, y0, x1, y1, { w = 1, v = 7, amp = 0.16, forks = 3, seed = 1, thin = 0.3, spread = 0.8 } = {}) {
  const R = new Rng(seed), P = jag(R, x0, y0, x1, y1, amp), len = Math.hypot(x1 - x0, y1 - y0), a0 = Math.atan2(y1 - y0, x1 - x0); trace(L, P, w, v, thin);
  for (let i = 0; i < forks; i++) { const [x, y] = P[Math.floor(R.range(0.12, 0.85) * (P.length - 1))], a = a0 + (R.chance(0.5) ? 1 : -1) * R.range(0.3, spread), l = len * R.range(0.12, 0.3), ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; trace(L, jag(R, x, y, ex, ey, 0.2, 4), Math.max(0, w * 0.4), v - 1, 0); if (R.chance(0.5)) { const b = a + R.range(-0.7, 0.7); trace(L, jag(R, (x + ex) / 2, (y + ey) / 2, (x + ex) / 2 + Math.cos(b) * l * 0.5, (y + ey) / 2 + Math.sin(b) * l * 0.5, 0.2, 3), 0, v - 2, 0); } }
  return P;
}
/** 繞著一顆球、一個身體爬的電弧（橢圓的一段） */
export function hug(L, cx, cy, rx, ry, a0, a1, { v = 7, seed = 1, rough = 0.16, w = 0 } = {}) { const R = new Rng(seed), P = [], n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) * 0.3)); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, k = 1 + R.range(-rough, rough); P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } trace(L, P, w, v, 0.4); }
