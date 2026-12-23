// 白霜堂室內：窗外下著雪、屋裡飄著細雪花；水晶一叢一叢閃過一道光；冰柱滴水；月暈一呼一吸。冰晶天平輕輕晃幾下，又回到一樣高。
// 大動作「極光」：綠色到紫色的光簾從每一扇窗的夜空飄過去。
import { W, X, beat, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

const IC = "krpPW";
const STAR = `
...y...
...y...
..yyg..
yyyyggq
..ygq..
...g...
...q...
`;
const TIPS = [[-135, 50, 95], [135, 50, 95], [-151, 30, 232], [152, 32, 232], [-71, 85, 95], [71, 85, 95]];      // 會滴水的冰柱：尖端在哪、滴到哪
const GEMS = [[-134, 95], [134, 95], [-77, 115], [77, 115], [-300, 95], [300, 95]], CRYSTALS = [[-169, 152], [161, 152], [-141, 178], [189, 178], [-222, 114], [222, 114], [-330, 188], [330, 188]];

export default {
  pad: [8, 10, 8, 4], events: [["極光", 7.5]],
  back(R, t, e) {
    // 月暈：外圈一呼一吸
    const m = 27.4 + 1.6 * Math.sin(t * 0.9); for (const b of R.bands(2)) { const d = b.aux / 6; if (d > 26 && d > m) R.step(b.i, "krpPW", -1); }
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
    for (const s of [-1, 1]) { const v = 6.5 + 2.5 * Math.sin(t * 1.3 + s) + 1.5 * noise(t * 2.2, 40 + s); R.twinkle(X + s * 174, 64, v, "W"); R.disc(X + s * 174, 64, v > 7 ? 2 : 1, "W"); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R.px(X + s * 174 + a * 3, 64 + b * 3, "P"); }
    // 冰柱滴水
    TIPS.forEach(([x, y0, y1], n) => {
      const T = 4.4 + hash(n, 11) * 3.6, a = mod(t + hash(n, 12) * T, T), y = y0 + 120 * Math.max(0, a - 0.7) ** 2, fall = Math.sqrt((y1 - y0) / 120) + 0.7;
      if (a < 0.7) { R.px(X + x, y0 + (a > 0.35 ? 1 : 0), "W"); return; } if (a < fall) { R.rect(X + x, y - 2, 1, 3, "W"); R.px(X + x + 1, y, "p"); return; }
      const p = (a - fall) / 0.4; if (p < 1) for (const s of [-1, 1]) for (const v of [1, 1.8]) R.px(X + x + s * p * 7 * v, y1 - 14 * p * (1 - p) * (2.6 - v), p < 0.6 ? "W" : "P");
    });
    // 地上的月光：慢慢晃
    for (const i of R.list(5)) { const x = i % W, y = (i - x) / W; if (noise(x * 0.11 + t * 0.8, y) > 0.64) R.buf[i] = R.c[80]; }
    // 金星帶：一顆接一顆亮
    for (let n = 0; n < 15; n++) { const p = mod(t * 0.7 - n * 0.11, 4); if (p < 0.4) R.twinkle(35 + n * 48, 246, 1 + bump(p, 0.4) * 3.5, "W", "y"); }
    // 屋裡的雪花：近的大、遠的小，慢慢飄
    each(t, 46, 31, 9, 17, (a, life, i, h) => { const p = a / life, x = h(0) * W + Math.sin(a * (0.5 + h(1) * 0.6) + h(2) * TAU) * 14 - a * 1.5, y = -6 + p * 268, s = i % 5 === 0 ? 3 : i % 5 < 3 ? 2 : 1; if (s === 3) { R.twinkle(x, y, 3, "W", "W"); for (const [q, r] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R.px(x + q, y + r, "P"); } else R.rect(x, y, s, s, "W"); });
  },
  front() {},
  prop(P, t) {
    P.blit();
    // 晃幾下又平：兩邊一樣重
    const T = 8.5, a = mod(t + 2, T), k = a < 6 ? Math.exp(-0.62 * a) : 0, tilt = Math.round(7.5 * k * Math.sin(2.5 * a)), lag = Math.round(2.6 * k * Math.sin(2.5 * a - 0.9)), Q = 63;
    for (let x = Q - 45; x <= Q + 45; x++) { const u = (x - Q) / 45, y = Math.round(22 + 8.28 * u * u + tilt * u); [4, 4, 3, 2, 2, 1, 0].forEach((s, j) => P.px(x, y + j, IC[s])); }
    for (const s of [-1, 1]) P.ball(Q + s * 43, 31 + s * tilt, 5, "jqqgyy");
    for (let y = -12; y <= 12; y++) { const h = 12 - Math.abs(y); for (let i = -h; i <= h; i++) { const d = h - Math.abs(i); P.px(Q + i, 27 + y, d < 1 ? "j" : d < 3 ? (i + y < 0 ? "y" : "g") : d < 4 ? "N" : "n"); } }
    P.st(STAR, Q - 3, 24);
    for (const s of [-1, 1]) {
      const cx = Q + s * 43 + lag, dy = s * tilt, x0 = Q + s * 43;
      for (let j = 0; j < 30; j++) for (const d of [-1, 1]) { const x = Math.round(x0 + (lag * j) / 30 + d * (2 + j * 0.52)); P.px(x, 37 + j + dy, j % 3 ? "y" : "q"); P.px(x + 1, 37 + j + dy, j % 3 ? "g" : "j"); }
      for (let j = 0; j < 10; j++) { const w = j > 1 ? 17 * Math.sqrt(Math.max(0, 1 - (j / 10.5) ** 2)) : 17; for (let i = Math.round(-w); i <= Math.round(w); i++) { const u = (i + w) / (2 * w); P.px(cx + i, 67 + j + dy, j === 0 ? "W" : j === 2 ? "k" : u < 0.3 ? "P" : u < 0.62 ? "p" : "r"); } }
      for (const [x, w, h] of [[-13, 8, 14], [-4, 9, 19], [6, 8, 12]]) { ice(P, cx + x, 67 - h + dy, w, h); P.rect(cx + x, 67 - Math.floor(h / 2) + dy, w, 1, "k"); ice(P, cx + x + Math.floor(w / 2) - 2, 64 - h + dy, 4, 3); }
    }
  },
  over(P, t) { [[63, 0], [20, 60], [106, 60]].forEach(([x, y], n) => { const p = mod(t * 0.5 + n * 0.9, 2.7); if (p < 0.5) P.twinkle(x, y, 1 + bump(p, 0.5) * 4, "W", "W", "P"); }); },
};
const ice = (P, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w; P.px(x + i, y + j, IC[j < 2 || u < 0.16 ? 4 : u < 0.42 ? 3 : u < 0.76 ? 2 : 1]); } };
