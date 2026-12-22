// 共鳴之井：水滴落下、漣漪一圈一圈散開，五顆寶石輪流亮，齒輪轉、星墜輕輕擺；大動作＝五色的光一道一道飛進星墜，星星亮起來、光撒回水面。
import { gear, mod, clamp, noise, hash, TAU } from "./kit.js";

const GEM = [[30, 49, "R", { R: "O", O: "w" }, "#ff8a55"], [68, 49, "P", { P: "U", U: "w" }, "#b9b0f2"], [67, 66, "f", { f: "l", l: "w" }, "#a8d148"], [49, 71, "D", { U: "D", D: "w", e: "w" }, "#ffffff"], [31, 66, "C", { b: "B", B: "C", C: "D" }, "#38cbf8"]];
const swing = (t) => Math.sin(t * 1.25) * 1.5;
const T = 2.9;

export default {
  id: "well", pad: [12, 14, 12, 4], event: 2.5,
  layers: {
    大輪: (g, L, t, e) => gear(g, 49.5, 11, { R: 10.6, body: 8.6, hole: 6.6, hub: 2.4, teeth: 10, spokes: 4, a: t * 0.32 + (e ? e.p * 1.2 : 0), dark: "o" }),
    左輪: (g, L, t, e) => gear(g, 26, 19.5, { R: 6.8, body: 5.2, hole: 3.4, hub: 1.5, teeth: 8, spokes: 0, a: -t * 0.5 - (e ? e.p * 1.8 : 0), dark: "x" }),
    右輪: (g, L, t, e) => gear(g, 73, 19.5, { R: 6.8, body: 5.2, hole: 3.4, hub: 1.5, teeth: 8, spokes: 0, a: -t * 0.5 + 0.4 - (e ? e.p * 1.8 : 0), dark: "x" }),
    水面: (g, L, t, e) => {
      const lit = e ? clamp((e.p - 1.25) * 4) * clamp((2.5 - e.p) * 1.4) : 0;
      g.warp(L, (x, y, c) => {
        if (c === "w") c = "B";
        if (!"BCDb".includes(c)) return c;
        const edge = !"BCDbw".includes(L.at(x - 2, y) || ".") || !"BCDbw".includes(L.at(x, y - 3) || ".") || !"BCDbw".includes(L.at(x + 2, y) || "."), d = Math.hypot(x - 49.5, (y - 62) / 0.45);
        for (let k = 0; k < 2; k++) { const a = mod(t, T) - 0.55 - k * 0.32; if (a > 0 && Math.abs(d - a * 15) < 1.25) return a < 0.7 ? "D" : a < 1.5 ? "C" : c === "b" ? "b" : "C"; }
        if (edge && c === "b") return "b";
        if (lit > 0.3 && d < 20 * lit) return hash(x + y * 3, Math.floor(t * 8)) < 0.12 ? "w" : d < 10 ? "D" : "C";
        return mod(x + Math.floor(t * 4) + y * 7, 19) < 4 && y % 4 === 1 ? "C" : c === "b" ? "b" : "B";
      });
      [[48, 53, 0], [36, 58, 1.1], [60, 58, 2], [52, 65, 3.2], [42, 67, 4]].forEach(([x, y, s]) => { const v = Math.sin(t * 1.5 + s * 1.9); if (v > 0.1) g.twinkle(x, y, v > 0.75 ? 3 : v > 0.4 ? 2 : 1, "w", "w", "D"); });
    },
    星: (g, L, t) => g.bend(L, (x, y) => [Math.round(swing(t) * clamp((y - 23) / 20)), 0], (x, y, c) => { const k = mod(t, 3.4) * 24 - 6; return Math.abs(x - 42 + (y - 30) * 0.8 - k) < 1.8 ? { C: "D", D: "w", B: "C" }[c] ?? c : c; }),
  },
  front(g, t, e) {
    // 星墜尖端滴下來的水
    const a = mod(t, T); if (a < 0.55) { const y = 46 + 58 * a * a; if (y < 62) { g.px(49 + swing(t), y, "D"); g.px(49 + swing(t), y - 1, "C"); } }
    // 寶石：一顆接一顆亮
    GEM.forEach(([x, y, , map, col], i) => {
      const u = mod(t / 6.5 - i / 5, 1) * 6.5, v = Math.max(u < 1.3 ? Math.sin((u / 1.3) * Math.PI) : 0, e ? (e.p > i * 0.12 && e.p < 1.5 ? 1 : 0) : 0);
      if (v < 0.25) return;
      if (v > 0.55) g.recolor([x - 4, y - 5, x + 5, y + 5], map); g.glow(x, y, v > 0.7 ? 8 : 6, col, 0.16 + 0.2 * v); if (v > 0.85) g.twinkle(x - 2, y - 2, 2, "#ffffff");
    });
    if (!e) return;
    const sx = 49 + Math.round(swing(t) * 0.6), sy = 35;
    GEM.forEach(([x, y, , , col], i) => { for (let n = 0; n < 9; n++) { const p = (e.p - 0.25 - i * 0.15) / 0.55 - n * 0.045; if (p < 0 || p > 1) continue; const q = p * p * (3 - 2 * p), X = x + (sx - x) * q + Math.sin(q * Math.PI) * (y > 50 ? 0 : x < 49 ? -9 : 9), Y = y + (sy - y) * q; g.px(X, Y, n < 2 ? "#ffffff" : col); if (n < 5) { g.px(X + 1, Y, col); g.px(X, Y + 1, col); } } });
    const b = e.p - 1.15; if (b > 0 && b < 1.2) {
      const k = Math.sin(clamp(b / 1.2) * Math.PI); g.glow(sx, sy, 8 + Math.round(5 * k), "D", 0.38 * k);
      for (let i = 0; i < 8; i++) { const th = (i / 8) * TAU + 0.2, r0 = 9 + b * 8, r1 = r0 + 5 * k; for (let r = r0; r < r1; r++) g.px(sx + Math.cos(th) * r, sy + Math.sin(th) * r, r - r0 < 2 ? "#ffffff" : "y"); }
      for (let i = 0; i < 14; i++) { const q = b - 0.15 - hash(i, 41 + e.k) * 0.3; if (q < 0 || q > 0.8) continue; g.px(sx + (hash(i, 42 + e.k) - 0.5) * 44 * Math.min(1, q * 2.4), sy + 4 + 48 * q * q, GEM[i % 5][4]); }
    }
  },
};
