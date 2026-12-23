// 白霜堂室內：窗外下著雪、屋裡飄著細雪花；水晶一叢一叢閃過一道光；冰柱滴水；月暈一呼一吸。冰晶天平輕輕晃幾下，又回到一樣高。
// 大動作「極光」：綠色到紫色的光簾從每一扇窗的夜空飄過去。
import { W, X, beat, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

const IC = "krpPW";
const STAR = `
.....y.....
.....y.....
....yWg....
....yWg....
..yyyWggg..
yyyyWWWgggj
..yyyWggj..
....yWj....
....ygj....
.....g.....
.....j.....
`;
const TIPS = [[-137, 50, 121], [137, 50, 121], [-69, 87, 148], [68, 87, 148], [-162, 29, 148], [162, 29, 148]];      // 會滴水的冰柱：尖端在哪、滴到哪
const GEMS = [[-134, 121], [133, 121], [-78, 103], [77, 103], [-314, 121], [314, 121]], CRYSTALS = [[-164, 165], [164, 165], [-132, 201], [132, 201], [-203, 205], [203, 205], [-220, 90], [220, 90], [-340, 197], [340, 197]];
const Q = 67;          // 天平的正中間（教具的格子）
export default {
  pad: [8, 10, 8, 4], events: [["極光", 7.5]],
  back(R, t, e) {
    // 月暈：外圈一呼一吸
    const m = 25.2 + 1.5 * Math.sin(t * 0.9); for (const b of R.bands(2)) { const d = b.aux / 6; if (d > 24.2 && d > m) R.step(b.i, "krpPW", -1); }
    // 極光：上緣亮、往下一條一條變淡；先綠後紫
    if (e?.id === "極光") {
      const k = Math.min(1, e.p / 1.4, (7.5 - e.p) / 1.6), T = beat(t, 9), col = [];
      for (let x = 0; x < W; x++) { const y = 50 + 16 * Math.sin(x / 41 + T * 0.55 + e.k) + 7 * Math.sin(x / 17 - T * 0.8), h = (38 + 34 * noise(x * 0.09 + T * 0.7, 7) + 18 * noise(x * 0.31 - T * 0.9, 8)) * k; col.push([Math.round(y), h, noise(x * 0.012 - T * 0.16 + e.k, 9) > 0.52 ? "v" : "u"]); }
      for (const i of R.list(1)) { const x = i % W, [y, h, c] = col[x], d = (i - x) / W - y; if (d < 0 || d > h) continue; R.mixAt(i, R.c[c.charCodeAt(0)], (d < 3 ? 0.9 : d < h * 0.34 ? 0.72 : d < h * 0.68 ? 0.48 : 0.26) * Math.min(1, k * 1.4)); }
    }
    // 窗外的雪（只在玻璃裡）
    each(t, 90, 21, 5, 10, (a, life, i, h) => { const y = 8 + (a / life) * 145, j = R.i(h(0) * W + Math.sin(a * 0.9 + h(1) * TAU) * 7 - a * 2, y), d = R.id[j]; if (d >= 1 && d <= 3 && !R.solid[j]) { R.buf[j] = R.c[87]; if (i % 4 === 0 && R.id[j + 1] === d) R.buf[j + 1] = R.c[87]; } });
    // 水晶：一道光斜斜掃過去，每一叢時間不同
    for (const id of [6, 7]) for (const g of new Set(R.bands(id).map((b) => b.grp))) {
      const T = 5.5 + hash(g, 3) * 4, p = mod(t + hash(g, 4) * T, T) / 1.1; if (p > 1) continue; const at = -40 + p * 190, cx = id === 6 ? 0 : 0;
      for (const b of R.bands(id)) if (b.grp === g) { const L = b.i, o = L[0] % W, hit = []; for (const i of L) { const x = i % W, s = mod(x - o + 60 + cx, W) + ((i - x) / W - (L[0] - o) / W) * 0.6; if (s > at && s < at + 11) hit.push(i); } R.step(hit, IC, 1); }
    }
    // 尖端的星光
    GEMS.forEach(([x, y], n) => { const p = mod(t * 0.42 + n * 0.377, 2.2); if (p < 0.55) R.twinkle(X + x, y - 2, 1 + bump(p, 0.55) * 5, "W", "W", "P"); });
    CRYSTALS.forEach(([x, y], n) => { const p = mod(t * 0.37 + n * 0.613, 2.9); if (p < 0.5) R.twinkle(X + x, y, 1 + bump(p, 0.5) * 6, "W", "W", "P"); });
    for (const s of [-173, 173, -323, 323]) { const v = 6.5 + 2.5 * Math.sin(t * 1.3 + s) + 1.5 * noise(t * 2.2, s); R.twinkle(X + s, 63, v, "W"); R.disc(X + s, 63, v > 7 ? 2 : 1, "W"); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R.px(X + s + a * 3, 63 + b * 3, "P"); }
    // 冰柱滴水
    TIPS.forEach(([x, y0, y1], n) => {
      const T = 4.4 + hash(n, 11) * 3.6, a = mod(t + hash(n, 12) * T, T), y = y0 + 120 * Math.max(0, a - 0.7) ** 2, fall = Math.sqrt((y1 - y0) / 120) + 0.7;
      if (a < 0.7) { R.px(X + x, y0 + (a > 0.35 ? 1 : 0), "W"); return; } if (a < fall) { R.rect(X + x, y - 2, 1, 3, "W"); R.px(X + x + 1, y, "p"); return; }
      const p = (a - fall) / 0.4; if (p < 1) for (const s of [-1, 1]) for (const v of [1, 1.8]) R.px(X + x + s * p * 7 * v, y1 - 14 * p * (1 - p) * (2.6 - v), p < 0.6 ? "W" : "P");
    });
    // 地上的月光：慢慢晃
    for (const i of R.list(5)) { const x = i % W, y = (i - x) / W; if (noise(x * 0.11 + t * 0.8, y) > 0.64) R.buf[i] = R.c[80]; }
    // 金星帶：一顆接一顆亮
    for (let n = 0; n < 11; n++) { const p = mod(t * 0.7 - n * 0.13, 4); if (p < 0.4) R.twinkle(X + [-318, -196, -154, -112, -43, 0, 43, 112, 154, 196, 318][n], 245, 1 + bump(p, 0.4) * 3.5, "W", "y"); }
    // 屋裡的雪花：近的大、遠的小，慢慢飄
    each(t, 46, 31, 9, 17, (a, life, i, h) => { const p = a / life, x = h(0) * W + Math.sin(a * (0.5 + h(1) * 0.6) + h(2) * TAU) * 14 - a * 1.5, y = -6 + p * 268, s = i % 5 === 0 ? 3 : i % 5 < 3 ? 2 : 1; if (s === 3) { R.twinkle(x, y, 3, "W", "W"); for (const [q, r] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R.px(x + q, y + r, "P"); } else R.rect(x, y, s, s, "W"); });
  },
  front() {},
  prop(P, t) {
    P.blit();
    // 晃幾下又平：兩邊一樣重
    const T = 8.5, a = mod(t + 2, T), k = a < 6 ? Math.exp(-0.62 * a) : 0, tilt = 7.5 * k * Math.sin(2.5 * a), lag = Math.round(2.6 * k * Math.sin(2.5 * a - 0.9));
    for (const s of [-1, 1]) {
      const dy = Math.round(s * tilt), x0 = Q + s * 42, cx = x0 + lag;
      // S 形的橫桿、捲起來的尾端
      for (let d = 8; d <= 44; d++) { const u = d / 42, y = Math.round(ARM(d) + s * tilt * u), w = d < 40 ? 7 : 6; for (let j = 0; j < w; j++) P.px(Q + s * d, y - 3 + j, j === 0 ? "W" : j === 1 ? "w" : j < w - 2 ? ((d + j * 3) % 11 < 2 ? "P" : "m") : j === w - 2 ? "D" : "s"); }
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d <= 4.3) P.px(x0 + i, 26 + dy + j, d > 3.5 ? "s" : i + j < -2 ? "W" : i + j < 2 ? "w" : "m"); }
      // 金環、鍊子
      for (const [ry, r] of [[30, 3], [37, 2.4]]) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d <= r + 0.4 && d > r - 1.2) P.px(x0 + i, ry + dy + j, i + j < 0 ? "y" : i + j < 3 ? "g" : "j"); }
      for (let j = 0; j < 26; j++) for (const d of [-1, 1]) { const x = Math.round(x0 + (lag * j) / 26 + d * (1.5 + j * 0.7)); P.px(x, 39 + j + dy, j % 3 === 2 ? "j" : "y"); P.px(x + 1, 39 + j + dy, j % 3 === 2 ? "j" : "g"); }
      // 秤盤：厚厚的冰，斜斜的切面
      for (let j = 0; j < 11; j++) { const w = j < 2 ? 22 : 22 - (j - 1) ** 1.35 * 0.62; for (let i = -Math.round(w); i <= Math.round(w); i++) { const u = (i + w) / (2 * w); P.px(cx + i, 64 + j + dy, j === 0 ? "W" : j === 2 ? "k" : j === 10 ? "r" : (i + j * 2 + 60) % 15 < 2 ? "W" : u < 0.24 ? "P" : u < 0.58 ? "p" : u < 0.84 ? "r" : "f"); } }
      for (const [x, w, h] of [[-15, 8, 11], [-6, 9, 15], [4, 11, 19]]) weight(P, cx + x, 64 + dy, w, h);          // 冰砝碼：兩邊一模一樣
    }
    // 正中間的菱形徽：白石框、金星
    for (let y = -15; y <= 15; y++) { const h = 15 - Math.abs(y); for (let i = -h; i <= h; i++) { const d = h - Math.abs(i); P.px(Q + i, 27 + y, d < 1 ? "s" : d < 3 ? (i + y < 0 ? "W" : "m") : d < 4 ? "D" : d < 5 ? "s" : i + y < 0 ? "f" : "n"); } }
    P.st(STAR, Q - 5, 22);
  },
  over(P, t) { [[67, 1], [22, 58], [112, 58]].forEach(([x, y], n) => { const p = mod(t * 0.5 + n * 0.9, 2.7); if (p < 0.5) P.twinkle(x, y, 1 + bump(p, 0.5) * 4, "W", "W", "P"); }); },
};
const ARM = (d) => { const L = [[8, 26], [15, 23], [22, 23.4], [29, 27], [35, 29.4], [40, 28], [46, 25]], k = Math.max(0, L.findIndex(([x]) => x > d) - 1), [x0, y0] = L[k], [x1, y1] = L[k + 1], u = (d - x0) / (x1 - x0); return y0 + (y1 - y0) * u * u * (3 - 2 * u); };
function weight(P, x, y, w, h) {       // 一顆冰砝碼：圓頭、肩膀、一面一面的身體
  const r = w > 9 ? 3 : 2, m = Math.floor(w / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (j === 0 && (i === 0 || i === w - 1)) continue; const u = i / (w - 1); P.px(x + i, y - h + j, i === 0 || i === w - 1 ? "k" : j < 2 ? "W" : j === Math.floor(h * 0.45) ? "P" : u < 0.3 ? "W" : u < 0.55 ? "P" : u < 0.8 ? "p" : "r"); }
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) P.px(x + m + i, y - h - r + j + 1, Math.hypot(i, j) > r - 0.2 ? "k" : i + j < 0 ? "W" : "p");
}
