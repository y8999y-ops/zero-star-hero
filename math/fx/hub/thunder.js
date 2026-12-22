// 紫雷閣：三組線圈由下往上充電，塔頂的球劈啪冒小電光；大動作＝電從兩翼跳到中間、爬上塔頂，再往兩邊放出大閃電。
import { bolt, each, hash, mod, noise, flag, clamp } from "./kit.js";

const BALL = [51, 10], MID = [51, 76], WL = [19, 86], WR = [83, 86];
const TUBES = [[[16, 91, 24, 97], [16, 97, 24, 103]], [[80, 91, 88, 97], [80, 97, 88, 103]], [[46, 85, 57, 89], [46, 90, 57, 94]]];
const HOT = { b: "h", h: "i", i: "l" }, COLD = { l: "i", i: "h", h: "b" };
const WIN = [[10, 118, 19, 133], [21, 118, 30, 133], [73, 118, 82, 133], [84, 118, 93, 133], [31, 74, 36, 87], [67, 74, 73, 87], [47, 48, 56, 57], [40, 48, 44, 57], [59, 48, 63, 57]];
const STRIKE = 0.75;                                        // 放電的那一刻

export default {
  id: "thunder", pad: [28, 32, 28, 4], event: 1.8,
  layers: { 閃電: () => {} },                                // 原稿的四道換成會跳的
  front(g, t, e) {
    const F = Math.floor(t * 12);
    // 線圈：下面那節先亮、再換上面那節；三組快慢不同
    TUBES.forEach(([up, low], i) => {
      const T = [1.9, 2.3, 1.4][i], u = mod(t / T + i * 0.37, 1), full = e && e.p < STRIKE + 0.2 && e.p > (i === 2 ? 0.4 : 0.1);
      g.recolor(low, full || (u > 0.1 && u < 0.5) ? HOT : u > 0.78 ? COLD : {});
      g.recolor(up, full || (u > 0.38 && u < 0.72) ? HOT : u > 0.82 || u < 0.1 ? COLD : {});
    });
    // 塔頂的球：小電光往四面八方，一次只亮一兩格時間，間隔不固定
    each(t, 3, 5, 0.55, 1.25, (a, life, i, r) => {
      if (a > 0.17) return;
      const th = Math.PI * (1.02 + 0.96 * r(0)), d = 8 + 6 * r(1);
      bolt(g, BALL[0] + Math.cos(th) * 5, BALL[1] + Math.sin(th) * 4.5, BALL[0] + Math.cos(th) * (5 + d), BALL[1] + Math.sin(th) * (5 + d), Math.floor(r(2) * 999) + (F % 2), { amp: 0.3, seg: 4, out: null, edge: "h" });
    });
    // 兩翼的線圈偶爾跳到旁邊的金頂
    [[WL, [14, 71], 2.7, 1], [WR, [88, 71], 3.4, 2]].forEach(([A, Z, T, s]) => { const u = mod(t + s * 1.3, T); if (u < 0.2) bolt(g, A[0], A[1] - 1, Z[0], Z[1], Math.floor(t * 12) + s * 50, { amp: 0.3, seg: 5, out: null, edge: "h" }); });
    // 球面上的亮點一直在跑
    const bx = Math.round(Math.sin(t * 3.1) * 2.5); g.px(BALL[0] + bx, 9 + (F % 3), "w");
    if (!e) return;
    const p = e.p, S = F + e.k * 97;
    if (p < 0.42 && p > 0.12) { bolt(g, WL[0] + 3, WL[1] + 1, MID[0] - 3, MID[1] + 2, S, { amp: 0.24, seg: 6 }); bolt(g, WR[0] - 3, WR[1] + 1, MID[0] + 3, MID[1] + 2, S + 9, { amp: 0.24, seg: 6 }); }
    if (p > 0.34 && p < STRIKE) {                           // 一團電沿著塔身爬上去
      const k = clamp((p - 0.34) / (STRIKE - 0.36)), y = MID[1] + (BALL[1] - MID[1]) * k * k;
      bolt(g, 51, Math.min(MID[1], y + 16), 51, y, S + 20, { amp: 0.3 }); g.glow(51, Math.round(y), 5, "i", 0.35);
    }
    const q = p - STRIKE;
    if (q >= 0 && q < 0.42 && !(q > 0.16 && q < 0.22)) {     // 大閃電：閃兩下
      const n = Math.floor(q / 0.085) + e.k * 13, thick = { amp: 0.3, seg: 11, fork: 2, wide: 0.5, out: "b" };
      g.recolor([47, 7, 56, 14], { y: "l", g: "y", j: "g" }); g.glow(BALL[0], BALL[1], 9, "i", 0.4);
      for (const [x, y, s] of [[-14, 12, 1], [17, -14, 2], [87, -14, 3], [118, 12, 4]]) bolt(g, BALL[0] + (x < 51 ? -4 : 4), BALL[1] - 2, x + hash(n, s) * 6 - 3, y + hash(n, s + 5) * 6 - 3, n * 7 + s, thick);
    }
    if (q >= 0 && q < 0.5) for (const b of WIN) g.recolor(b, q < 0.14 || (q > 0.22 && q < 0.34) ? { b: "h", h: "i", i: "l" } : {});
    // 放完電：火花從球上掉下來
    if (q > 0.1) for (let i = 0; i < 9; i++) { const a = q - 0.1 - hash(i, 70 + e.k) * 0.15, L = 0.5 + hash(i, 71 + e.k) * 0.4; if (a < 0 || a > L) continue; const vx = (hash(i, 72 + e.k) - 0.5) * 60, x = 51 + vx * a, y = 8 - 22 * a * hash(i, 73 + e.k) + 70 * a * a; g.px(x, y, a < L * 0.5 ? "l" : "i"); if (a < L * 0.6) g.px(x, y - 1, "h"); }
  },
};
