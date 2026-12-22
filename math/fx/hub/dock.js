// 浮空船碼頭：船在雲上一浮一沉，繩子跟著鬆緊，螺旋槳慢慢轉、小旗飄；大動作＝氣囊點火、船往上抬，螺旋槳轉快、噴出幾團白氣，再慢慢落回來。
import { flame, puff, each, mod, clamp, flag, noise, hash, TAU } from "./kit.js";

const boost = (e) => (e ? (e.p < 1.1 ? Math.sin(clamp(e.p / 1.1) * Math.PI * 0.5) : Math.cos(clamp((e.p - 1.1) / 1.7) * Math.PI * 0.5) ** 1.4) : 0);
const rise = (t, e) => Math.round(Math.sin(t * 1.15) * 1.6 - boost(e) * 6);

/** 繩子：兩端固定、中間垂下 */
function rope(g, x0, y0, x1, y1, sag) {
  const m = new Map(), n = x1 - x0;
  for (let i = 0; i <= n; i++) { const k = i / n, y = Math.round(y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)); m.set(`${x0 + i},${y}`, i % 4 < 2 ? "w" : "e"); m.set(`${x0 + i},${y + 1}`, "m"); }
  g.cells(m, { line: "K", inner: "x" });
}

export default {
  id: "dock", pad: [2, 14, 10, 8], event: 2.8,
  layers: {
    繩: () => {},
    船: (g, L, t, e) => { const dy = rise(t, e), k = boost(e); g.warp(L, k > 0.2 ? (x, y, c) => { const d = Math.hypot(x - 122.5, (y - 57) * 1.25); return y < 57 && d < 18 * k ? { v: "a", a: "c", c: "#6480e0" }[c] ?? c : c; } : null, 0, dy); if (k > 0.15) flame(g, 122, 57 + dy, 3, 4 + 4 * k, t, 7, { cols: "ojgyw", line: null }); },
    三角旗: (g, L, t, e) => { const dy = rise(t, e); g.bend(L, (x) => { const v = clamp((x - 125) / 18); return [0, dy + Math.round(Math.sin(x * 0.42 - t * (5.2 + boost(e) * 4)) * 2 * v)]; }); },
    螺旋槳: (g, L, t, e) => {
      const dy = rise(t, e), a = t * 2.6 + (e ? e.p * e.p * 3 : 0), m = new Map(), cx = 122.5, cy = 101 + dy;
      for (let y = -9; y <= 9; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, y); if (d > 9.2) continue; const q = mod(Math.atan2(y, x) - a, TAU / 4) - TAU / 8, w = Math.abs(d * Math.sin(q + (d > 4 ? 0.1 : 0))); if (d > 2.2 && w > (d < 4 ? 1 : 2.4)) continue; m.set(`${Math.round(cx + x)},${Math.round(cy + y)}`, d <= 2.2 ? (x + y < 0 ? "y" : "j") : q < -0.05 ? "y" : q < 0.18 ? "g" : "j"); }
      g.cells(m, { line: "K", inner: "x" });
    },
    旗: (g, L, t) => flag(g, L, t, { amp: 1.3, speed: 1.3, phase: 0.8 }),
    崖藤: (g, L, t) => g.bend(L, (x, y) => [Math.round(Math.sin(t * 1.2 + y * 0.18) * 1.1 * clamp((y - 104) / 14)), 0]),
  },
  back(g, t, e) {
    // 船底的薄雲慢慢往後飄；點火時多噴幾團
    each(t, 4, 31, 4.5, 7, (a, life, i, r) => { const p = a / life, k = Math.sin(p * Math.PI); puff(g, 154 - p * 58, 113 + r(0) * 9, 3 + 3 * k + 2 * r(1), 0.55 * k, "#ffffff", "#dfe8f6"); });
    if (e) for (let i = 0; i < 9; i++) { const a = e.p - 0.25 - i * 0.11; if (a < 0 || a > 1) continue; const s = i % 2 ? 1 : -1; puff(g, 122 + s * (4 + a * (16 + 8 * hash(i, 5 + e.k))), 106 + a * 10, 2 + 5 * a, 0.75 * (1 - a), "#ffffff", "#d5def0"); }
  },
  front(g, t, e) {
    const dy = rise(t, e);
    rope(g, 91, 67, 101, 73 + dy, 2.4 - dy * -0.35); rope(g, 91, 92, 106, 86 + dy, 4.5 + dy * 0.5);
    // 兩盞燈
    [[39, 60, 1], [39, 90, 2]].forEach(([x, y, s]) => { const v = noise(t * 1.6, 20 + s); g.glow(x, y, v > 0.5 ? 7 : 6, "y", 0.16 + 0.14 * v); });
    // 艙窗的反光
    const u = mod(t, 4.1) * 18 - 4; for (let y = 69; y < 78; y++) for (let x = 117; x < 128; x++) if (g.B.at(x, y) === "C" && Math.abs(x - 117 + (y - 69) - u) < 1.6) g.px(x, y + dy, "w");
  },
};
