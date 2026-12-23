// 魔法陣（像素線）：外圈量角器刻度＋站在圈上轉的數字＋中間的幾何。每個屬性的圖形不同：
//   火＝三個三角形、水＝波浪、冰＝六角雪花、森＝黃金螺旋、雷＝八角折線（不用六芒星、五芒星：宗教和神祕學的聯想，不適合小朋友）
// 只畫線和數字；光暈、往上升的光都由 light.js 算（look.rise）。
import { TAU, clamp, lerp, out3, smooth, noise, RUNES } from "./core.js";

/**
 * L 圖層；(cx,cy) 圓心、R 半徑（格）；ys、xs 壓多扁（貼地 ys≈0.3；立起來 xs≈0.42；都是 1＝正面）；t 秒
 * k 畫出來的進度 0～1（像用圓規畫）；off 0→1 收掉（一段一段斷開、變暗，不是變透明）
 * elem 屬性、spin 轉的方向和快慢、digits 要不要數字、base 要不要壓暗的底、pulse 整圈亮幾階
 */
export function magicCircle(L, cx, cy, R, ys, t, { k = 1, off = 0, elem = "fire", xs = 1, spin = 1, digits = true, base = true, pulse = 0 } = {}) {
  if (k <= 0 || off >= 1) return;
  const flat = ys < xs, dep = (b) => (flat ? Math.sin(b) : Math.cos(b)), P = (r, b) => [cx + Math.cos(b) * r * R * xs, cy + Math.sin(b) * r * R * ys], K = (a, b) => out3((k - a) / (b - a)), sweep = t * 3.4, fall = Math.floor(off * 3.4);
  if (base && off < 0.5) { const q = K(0, 0.3) * (1 - smooth(0.12, 0.5, off)); L.dark(cx, cy, R * xs * 1.02 * q, R * ys * 1.05 * q); }
  // 亮度：前面亮、後面暗一階；掃過去的那道光最亮；收掉的時候降階、斷開
  const lv = (v, b, seed = 0) => { if (off > 0 && noise(b * 4 + 30, seed) < off * 1.05) return 0; const d = Math.abs((((b - sweep) % TAU) + TAU * 1.5) % TAU - Math.PI); return clamp(v - (dep(b) < -0.15 ? 1 : 0) + (d < 0.35 ? 2 : d < 0.7 ? 1 : 0) + pulse - fall, 0, 7); };
  const arc = (r, b0, b1, v, sd = 0) => { const n = Math.max(8, Math.ceil(Math.abs(b1 - b0) * R * 0.28)), Q = []; for (let i = 0; i <= n; i++) Q.push(P(r, lerp(b0, b1, i / n))); L.path(Q, (u) => lv(v, lerp(b0, b1, u), sd)); };
  const seg = (r0, b0, r1, b1, v, kk = 1) => { const A = P(r0, b0), B = P(r1, b1); L.path([A, [lerp(A[0], B[0], kk), lerp(A[1], B[1], kk)]], (u) => lv(v, Math.atan2((lerp(A[1], B[1], u * kk) - cy) / ys, (lerp(A[0], B[0], u * kk) - cx) / xs), 5)); };
  const o1 = K(0, 0.5), s0 = -Math.PI / 2 + t * 0.5 * spin, rot = t * 0.8 * spin, in1 = 1 - 1.6 / (R * Math.min(xs, ys));
  // 外圈：像圓規從一點往兩邊畫；前半圈下面多一格暗的，看起來有厚度
  for (const d of [1, -1]) { arc(in1, s0, s0 + d * TAU * 0.5 * o1, 3); arc(1, s0, s0 + d * TAU * 0.5 * o1, 6); }
  if (flat && off < 0.5 && o1 > 0.96) { const n = Math.ceil(R * 3), Q = []; for (let i = 0; i <= n; i++) { const b = (i / n) * Math.PI; Q.push([cx + Math.cos(b) * R * xs, cy + 1 + Math.sin(b) * R * ys]); } L.path(Q, 3); }
  if (o1 < 0.99) for (const d of [1, -1]) { const [x, y] = P(1, s0 + d * TAU * 0.5 * o1).map(Math.round); L.px(x, y, 7); L.px(x + 1, y, 7); L.px(x, y + 1, 7); }
  // 量角器刻度、內圈
  const o2 = K(0.15, 0.6); if (o2 > 0) { arc(0.9, s0, s0 - TAU * o2, 4, 1); const m = flat ? 36 : 24; for (let i = 0; i < m * o2; i++) { const b = s0 + (i / m) * TAU; seg(i % 3 ? 0.945 : 0.91, b, 0.985, b, i % 3 ? 3 : 4); } }
  const o3 = K(0.3, 0.75), ri = 0.62; if (o3 > 0) arc(ri, -s0, -s0 + TAU * o3, 5, 2);
  // 中間的幾何
  const o4 = K(0.42, 0.95), poly = (r, n, step, a0, v) => { for (let i = 0; i < n; i++) seg(r, a0 + (i / n) * TAU, r, a0 + ((i + step) / n) * TAU, v, o4); }, curve = (n, f, v) => { const Q = []; for (let i = 0; i <= n * o4; i++) Q.push(P(...f(i / n))); if (Q.length > 1) L.path(Q, (u) => lv(v, f(u * o4)[1], 4)); };
  if (o4 > 0) {
    if (elem === "fire") { for (let i = 0; i < 3; i++) poly(ri, 3, 1, rot + (i / 9) * TAU, i === 1 ? 4 : 5); }
    else if (elem === "water") { curve(150, (u) => [0.53 + 0.07 * Math.sin(u * TAU * 9 + t * 3), u * TAU + rot], 5); curve(110, (u) => [0.36 + 0.055 * Math.sin(u * TAU * 7 - t * 3), u * TAU - rot], 4); }
    else if (elem === "ice") { poly(ri, 6, 1, rot, 5); for (let i = 0; i < 6; i++) { const b = rot + (i / 6) * TAU; seg(0.2, b, ri * o4, b, 5); if (o4 > 0.7) for (const s of [-1, 1]) { seg(0.3, b, 0.45, b + s * 0.3, 4); seg(0.43, b, 0.56, b + s * 0.2, 4); } } }
    else if (elem === "forest") { for (let m = 0; m < 7; m++) curve(26, (u) => [0.17 * Math.exp(u * 1.29), rot + (m / 7) * TAU + u * 2.1], 5); for (let m = 0; m < 4; m++) curve(26, (u) => [0.17 * Math.exp(u * 1.29), rot + (m / 4) * TAU - u * 2.1], 3); }
    else poly(ri, 8, 3, rot, 5);
    const m = { fire: 9, water: 6, ice: 6, forest: 7, thunder: 8 }[elem], big = !flat && xs > 0.7;
    if (off < 0.6) for (let i = 0; i < m; i++) { const [x, y] = P(ri, rot + (i / m) * TAU).map(Math.round), q = lv(6, rot + (i / m) * TAU); for (const [a, b] of big ? [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]] : [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) L.px(x + a, y + b, a || b ? Math.max(4, q - 1) : 7); }
    if (elem !== "forest") arc(0.19, 0, TAU, 5, 6); for (let i = 0; i < 3; i++) { const b = -t * 3 * spin + (i / 3) * TAU; arc(0.27, b, b + 1.05, 6, 8); }
  }
  // 站在圈上的數字：先把後面的線挖開，字才清楚
  if (digits && o3 > 0.2 && off < 0.35) { const n = 12, D = []; for (let i = 0; i < n * o3; i++) { const b = (i / n) * TAU - t * 0.6 * spin; D.push([Math.sin(b), i, b]); } D.sort((a, b) => a[0] - b[0]); for (const [s, i, b] of D) { const [x, y] = P(0.765, b).map(Math.round); L.wipe(x, y - 1, 3, 4); L.text(RUNES[(i * 7 + 1) % RUNES.length], x, y - 1, clamp(lv(s > 0 ? 6 : 5, b, 9), 3, 7)); } }
}

/** 繞著主角往上升的數字螺旋：half -1 畫後半（主角後面）、1 畫前半；經過臉前面時不畫。burst 0→1＝出手時往外飛散 */
export function helix(L, cx, cy, R, ys, t, k, half, { n = 13, burst = 0, tall = 98 } = {}) {
  if (k <= 0 || burst > 0.8) return;
  for (let i = 0; i < n; i++) {
    const f = (i / n + t * 0.42) % 1, b = f * TAU * 1.7 + t * 1.5, s = Math.sin(b); if (f > k || f > 0.93 || f < 0.06 || (half < 0 ? s >= 0 : s < 0)) continue;
    const r = R * (1 - 0.38 * f) * (1 + 1.3 * burst), x = cx + Math.cos(b) * r, y = cy - 13 - f * tall * (0.4 + 0.6 * k) + s * r * ys; if (s > 0 && Math.abs(x - cx) < 26) continue;
    L.text(RUNES[(i * 5 + 2) % RUNES.length], x, y, Math.max(3, (s > 0.1 ? 7 : 5) - (f > 0.75 ? 1 : 0) - (burst > 0.3 ? 1 : 0) - (burst > 0.6 ? 1 : 0)));
  }
}
