// 學院商店：招牌一晃一晃，遮陽棚的邊被風吹成波浪，櫥窗的水晶球慢慢發光；大動作＝白帽子跳一下，從帽口蹦出一把星星。
import { flag, noise, clamp, hash, mod, TAU } from "./kit.js";

const star = (g, x, y, r) => { const m = new Map(); x = Math.round(x); y = Math.round(y); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r) m.set(`${x + i},${y + j}`, i + j < 0 ? "y" : i + j > 0 ? "j" : "g"); g.cells(m, { line: "K", inner: "x" }); };

export default {
  id: "shop", pad: [4, 8, 8, 4], event: 1.9,
  layers: {
    招牌: (g, L, t) => { const s = Math.sin(t * 1.7) * 2.1 * (0.6 + 0.4 * noise(t * 0.4, 3)); g.bend(L, (x, y) => [Math.round(s * clamp((y - 65) / 18)), 0]); },
    // 棚邊：最下面幾列一格一格上下起伏，像布在飄
    棚: (g, L, t) => { g.blit(L); for (let x = L.x; x < L.x + L.w; x++) { const d = Math.round(Math.sin(x * 0.24 - t * 2.8) * 0.8); if (d > 0) for (let y = L.y + L.h - 1; y >= 74; y--) { const c = L.at(x, y); if (c && c !== ".") g.px(x, y + d, c); } if (d > 0) { const c = L.at(x, 73); if (c) g.px(x, 74, c); } } },
    旗: (g, L, t) => flag(g, L, t, { amp: 1, speed: 1.6, phase: 1.2 }),
    白帽: (g, L, t, e) => { const p = e ? e.p : 9, dy = p < 0.18 ? 1 : p < 0.5 ? -Math.round(Math.sin(((p - 0.18) / 0.32) * Math.PI) * 3) : p < 0.6 ? 1 : 0; if (dy <= 0) g.blit(L, 0, dy); else g.warp(L, (x, y, c) => c, 0, dy); },
  },
  front(g, t, e) {
    // 水晶球：光在裡面轉
    const v = 0.5 + 0.5 * Math.sin(t * 1.3);
    g.recolor([75, 92, 84, 100], (x, y, c) => { if (!"idcw".includes(c)) return null; const q = mod(Math.atan2(y - 96, x - 79) - t * 1.8, TAU); return q < 1.1 ? "w" : q < 2.4 ? "i" : q > 5 ? "c" : "d"; });
    g.glow(79, 96, v > 0.6 ? 7 : 6, "i", 0.12 + 0.16 * v);
    // 門口兩盞燈
    [[11, 88, 1], [34, 88, 2]].forEach(([x, y, s]) => { const k = noise(t * 1.8, 20 + s); g.glow(x, y, k > 0.5 ? 6 : 5, "y", 0.16 + 0.14 * k); });
    // 閣樓窗的反光
    const u = mod(t, 5.6) * 24 - 6; g.recolor([45, 33, 60, 46], (x, y, c) => (Math.abs(x - 45 + (y - 33) - u) < 2.2 ? { c: "d", d: "i", i: "w" }[c] : null));
    if (e && e.p > 0.3) for (let i = 0; i < 9; i++) {
      const a = e.p - 0.3 - (i % 3) * 0.09, L = 1 + hash(i, 31 + e.k) * 0.4; if (a < 0 || a > L) continue;
      const vx = (i - 4) * 7.5 + (hash(i, 32 + e.k) - 0.5) * 8, x = 58 + vx * a, y = 80 - (40 + 16 * hash(i, 33 + e.k)) * a + 62 * a * a; star(g, x, y, a < L * 0.3 ? 1 : a < L * 0.72 ? 2 : 1);
    }
  },
};
