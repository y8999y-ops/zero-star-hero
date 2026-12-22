// 赤焰塔：塔頂的大火在呼吸，火星一顆一顆往上飄；大動作＝火焰竄高、噴出一圈火星，窗戶和屋頂跟著亮起來。
import { flame, flag, each, noise, bump, hash, TAU } from "./kit.js";

const WINDOWS = [[42, 68, 53, 77], [22, 87, 31, 98], [42, 90, 53, 100], [64, 87, 73, 98]];
const flare = (e) => (e ? (e.p < 0.18 ? -0.18 * Math.sin((e.p / 0.18) * Math.PI) : bump(e.p - 0.18, 1.5) * (1 - (e.p - 0.18) * 0.25)) : 0);

/** 火星：大的有黑邊（跟原稿一樣），快熄的只剩一點 */
function ember(g, x, y, k) {
  x = Math.round(x); y = Math.round(y);
  if (k > 0.62) g.cells(new Map([[`${x},${y - 1}`, "i"], [`${x - 1},${y}`, "i"], [`${x},${y}`, "y"], [`${x + 1},${y}`, "h"], [`${x},${y + 1}`, "n"]]));
  else if (k > 0.3) g.cells(new Map([[`${x},${y}`, "i"], [`${x},${y + 1}`, "n"]]));
  else g.px(x, y, "n");
}

export default {
  id: "fire", pad: [16, 34, 16, 4], event: 1.9,
  back(g, t, e) {                          // 畫在火焰後面，才不會浮在火上
    // 火星：平常慢慢飄，大動作噴一圈
    each(t, 5, 11, 2.2, 3.6, (a, life, i, r) => { const p = a / life; ember(g, 40 + r(0) * 13 + Math.sin(a * (1.6 + r(1)) + r(2) * TAU) * (2 + 4 * p) + (r(3) - 0.5) * 26 * p, 6 - p * (22 + 10 * r(4)), 1 - p * 0.95); });
    each(t, 2, 15, 1.8, 2.6, (a, life, i, r) => { const p = a / life; if (p < 0.8) ember(g, (i ? 78 : 16) + Math.sin(a * 3 + r(1) * 6) * 2, 44 - p * 16, 0.6 - p * 0.5); });
    if (e && e.p > 0.3) for (let i = 0; i < 11; i++) {
      const a = e.p - 0.3 - hash(i, 90 + e.k) * 0.18, life = 0.85 + hash(i, 91 + e.k) * 0.6; if (a < 0 || a > life) continue;
      const th = Math.PI * (1.08 + (0.84 * (i + hash(i, 92 + e.k) * 0.8)) / 11), v = 34 + 22 * hash(i, 93 + e.k);
      ember(g, 47 + Math.cos(th) * v * (1 - Math.exp(-2.4 * a)) * 0.95, 4 + Math.sin(th) * v * (1 - Math.exp(-2.4 * a)) * 0.62 + 13 * a * a, 1 - a / life);
    }
  },
  layers: {
    大火: (g, L, t, e) => {
      const k = flare(e);
      flame(g, 46.5, 15, 9 + Math.max(0, k) * 1.4, 17 * (1 + k * 0.72), t, 1);
      // 火舌尖端脫落的小火苗
      each(t, 1, 40, 1.1, 1.1, (a, life, i, r) => { const p = a / 0.5; if (p < 1) flame(g, 44 + r(0) * 6 + p * (r(1) - 0.5) * 6, -7 - Math.round(p * 9 + Math.max(0, k) * 11), 2.1 * (1 - p * 0.5), 5 * (1 - p * 0.6), t, 9, { tongues: 1, cols: "nhi" }); });
    },
    火星: () => {},                       // 原稿的五顆換成會飛的
    小火: (g, L, t, e) => { const k = Math.max(0, flare(e)); flame(g, 16, 52, 2.6, 7 + k * 3, t * 0.9, 3, { tongues: 2 }); flame(g, 78, 52, 2.6, 7 + k * 3, t * 1.07 + 5, 4, { tongues: 2 }); },
    側旗: (g, L, t) => g.bend(L, (x, y) => { const v = (y - 86) / 22, s = x < 47 ? 0 : 2.1; return [v < 0.2 ? 0 : Math.round(Math.sin(t * 1.5 + s - v * 2.2) * 1.3 * v), 0]; }),
    門旗: (g, L, t) => flag(g, L, t, { amp: 0.9, speed: 1.3, phase: 1 }),
  },
  front(g, t, e) {
    const k = Math.max(0, flare(e));
    // 屋頂靠近火的地方被照亮（跟著火一明一暗）
    const R = 11 + 3 * noise(t * 3, 21) + k * 16;
    g.recolor([24, 29, 70, 58], (x, y, c) => { const d = Math.hypot(x - 47, (y - 24) * 0.9); return d > R ? null : c === "b" ? "n" : c === "n" ? "h" : c === "h" && d < R * 0.75 ? "i" : null; });
    // 窗裡的火光：每扇各閃各的
    WINDOWS.forEach((b, i) => { const v = noise(t * (2.1 + i * 0.37), 50 + i) + k * 0.6; g.recolor(b, v > 0.62 ? { g: "y", i: "g", h: "i" } : v < 0.34 ? { y: "g", g: "i", i: "h" } : {}); });
    // 兩盞火燈
    [[25, 123, 3], [68, 123, 4]].forEach(([x, y, s]) => { const v = noise(t * 2.6, 60 + s); g.recolor([x - 3, y - 2, x + 3, y + 3], (X, Y, c) => (c === "y" ? (Math.hypot(X - x + 0.5, Y - y) < 1 + 2 * v ? "w" : "y") : null)); g.glow(x, y, v > 0.5 ? 8 : 7, "g", 0.12 + 0.12 * v); });
  },
};
