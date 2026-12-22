// 分晶溫室：發光的果實各自呼吸，水晶輪流閃，一道天光慢慢滑過玻璃；大動作＝花座的水晶先亮、傳到門上、再衝上塔頂，光粉從塔頂散開，整屋子的果實一起亮。
import { each, hash, mod, noise, clamp, TAU } from "./kit.js";

const FRUIT = [[65, 36], [74, 35], [81, 36], [40, 50], [45, 48], [102, 51], [22, 82], [27, 79], [113, 80], [117, 82]];
const GEM = [[35, 91, [30, 86, 43, 98], 0.0], [102, 91, [96, 86, 109, 98], 0.18], [69, 59, [66, 53, 73, 64], 0.55], [69, 6, [65, 1, 74, 11], 0.95]];
const SHINE = { E: "D", D: "w", w: "#ffffff" };

export default {
  id: "greenhouse", pad: [12, 24, 12, 4], event: 2.6,
  layers: { 旗: (g, L, t) => g.bend(L, (x, y) => { const v = (y - 67) / 20, s = x < 70 ? 0 : 1.9; return [v < 0.2 ? 0 : Math.round(Math.sin(t * 1.35 + s - v * 2.2) * 1.2 * v), 0]; }) },
  front(g, t, e) {
    const all = e ? clamp((e.p - 1.05) * 3) * clamp((2.6 - e.p) * 1.6) : 0;
    // 天光：斜的一寬一窄兩條，滑過玻璃屋頂
    const s = mod(t * 17, 210) - 24, glass = { A: "#dcfbe4", B: "A", r: "f", f: "l", l: "#dcfbe4" };
    g.recolor([7, 20, 133, 57], (x, y, c) => { const d = x + (y - 20) * 0.8 - s; return (d > 0 && d < 8) || (d > 12 && d < 15) ? glass[c] : null; });
    g.recolor([19, 73, 121, 93], (x, y, c) => { const d = x + (y - 73) * 0.8 - s + 30; return x < 45 || x > 95 ? (d > 0 && d < 6 ? glass[c] : null) : null; });
    // 發光果實：一呼一吸，每顆的快慢不同
    FRUIT.forEach(([x, y], i) => {
      const v = Math.max(all, 0.5 + 0.5 * Math.sin(t * (1.1 + 0.5 * hash(i, 3)) + hash(i, 4) * TAU));
      g.recolor([x - 3, y - 4, x + 4, y + 5], (X, Y, c) => (c === "U" ? (v > 0.72 && Math.hypot(X - x, Y - y) < 1.6 ? "w" : v < 0.25 ? "B" : "U") : c === "w" ? (v < 0.4 ? "A" : "w") : null));
      if (v > 0.45) g.glow(x, y, v > 0.8 ? 6 : 5, "U", 0.14 + 0.2 * v);
    });
    // 玻璃裡的光粉：慢慢往上浮
    each(t, 9, 21, 3, 5, (a, life, i, r) => { const p = a / life, x = 18 + r(0) * 104 + Math.sin(a * 1.4 + r(1) * 6) * 3, y = 55 - p * (22 + r(2) * 8), c = g.B.at(Math.round(x), Math.round(y)); if ("ABrfl".includes(c) && p > 0.08 && p < 0.92) g.px(x, y, i % 3 ? "y" : "w"); });
    // 水晶：平常輪流閃；大動作一個接一個亮上去
    GEM.forEach(([x, y, b, at], i) => {
      const u = mod(t / 3.2 - i * 0.29, 1) * 3.2, d = e ? e.p - at : -1, hot = d > 0 && d < 0.75 ? Math.sin((d / 0.75) * Math.PI) : 0;
      const k = u * 26 - 4; g.recolor(b, (X, Y, c) => (hot > 0.4 ? SHINE[c] : Math.abs(X - b[0] + (Y - b[1]) - k) < 1.6 ? SHINE[c] : null));
      if (hot > 0) g.glow(x, y, 6 + Math.round(hot * 5), "D", 0.3 * hot + 0.1);
      if (u > 0.5 && u < 0.85) g.twinkle(x - 1, y - 2, u > 0.6 && u < 0.76 ? 3 : 2, "w", "w", "D");
    });
    if (!e) return;
    // 花座 → 門上 → 塔頂：一串光點跑過去
    [[35, 88, 69, 60, 0.2], [102, 88, 69, 60, 0.35], [69, 54, 69, 8, 0.7]].forEach(([x0, y0, x1, y1, at], j) => { for (let i = 0; i < 6; i++) { const a = (e.p - at) / 0.38 - i * 0.09; if (a < 0 || a > 1) continue; const x = x0 + (x1 - x0) * a, y = y0 + (y1 - y0) * a - Math.sin(a * Math.PI) * (j < 2 ? 12 : 0); g.px(x, y, i < 2 ? "w" : i < 4 ? "D" : "U"); if (i < 2) { g.px(x + 1, y, "D"); g.px(x, y + 1, "D"); } } });
    // 塔頂散出光粉，順著屋頂飄下來
    for (let i = 0; i < 20; i++) { const a = e.p - 1.1 - hash(i, 50 + e.k) * 0.25, L = 0.9 + hash(i, 51 + e.k) * 0.5; if (a < 0 || a > L) continue; const th = Math.PI * (1.02 + 0.96 * hash(i, 52 + e.k)), v = 46 * (1 - Math.exp(-2 * a)) * (0.5 + 0.7 * hash(i, 53 + e.k)), x = 69 + Math.cos(th) * v * 1.35, y = 5 + Math.sin(th) * v * 0.55 + 20 * a * a; if (a < L * 0.55 && i % 3 === 0) g.twinkle(Math.round(x), Math.round(y), 2, "w", "U"); else g.px(x, y, i % 2 ? "U" : "w"); }
  },
};
