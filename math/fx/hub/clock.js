// 刻度鐘塔：齒輪一秒走一格、停一下再走，分針跟著跳；大動作＝整點報時：指針轉一整圈、齒輪飛轉，鐘聲一圈一圈從鐘樓往兩邊盪出去，塔頂的星星亮。
import { gear, mod, clamp, flag, noise, TAU } from "./kit.js";

const tick = (t) => { const n = Math.floor(t), f = clamp((t - n) / 0.22); return n + 1 - (1 - f) ** 3; };
const ease = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
const ring = (e) => (e ? ease(clamp((e.p - 0.1) / 1.5)) : 0);

function hand(g, a, len, wide) {
  const s = Math.sin(a), c = -Math.cos(a), m = new Map();
  for (let r = 0; r <= len; r += 0.5) { const x = 46.5 + s * r, y = 113.5 + c * r; m.set(`${Math.round(x)},${Math.round(y)}`, r > len - 2 ? "c" : "a"); if (wide && r < len - 1.5) m.set(`${Math.round(x + c * 0.9)},${Math.round(y - s * 0.9)}`, "v"); }
  for (const [k, q] of m) g.px(...k.split(",").map(Number), q);
}

export default {
  id: "clock", pad: [22, 12, 22, 4], event: 2.6,
  layers: {
    輪: (g, L, t, e) => {
      const a = (tick(t) + ring(e) * 14) * (TAU / 24), dark = g.color("x"), clip = (x, y) => { const i = g.idx(x, y); return i >= 0 && g.buf[i] === dark; };
      gear(g, 47, 74.5, { R: 9.6, body: 7.8, hole: 6, hub: 2, teeth: 12, spokes: 4, a, dark: "x", out: null, clip });
      gear(g, 26, 77.5, { R: 6.6, body: 5, hole: 3.2, hub: 1.2, teeth: 8, spokes: 0, a: -a * 1.5 + 0.2, dark: "x", out: null, clip });
      gear(g, 67, 79, { R: 5, body: 3.8, hole: 2.2, hub: 0.8, teeth: 6, spokes: 0, a: -a * 2, dark: "x", out: null, clip });
    },
    針: (g, L, t, e) => { const m = tick(t) / 60 + 0.17 + ring(e); hand(g, (m / 12 + 10 / 12) * TAU, 8, true); hand(g, m * TAU, 13, true); },
    左旗: (g, L, t) => flag(g, L, t, { amp: 1.5, speed: 1.25, phase: 0.4 }),
    右旗: (g, L, t) => flag(g, L, t, { amp: 1.5, speed: 1.35, phase: 2.5 }),
  },
  front(g, t, e) {
    // 塔頂的星：光從左上滑到右下
    const s = mod(t, 5.3) * 22 - 4; g.recolor([38, 0, 56, 15], (x, y, c) => { const d = x - 38 + y - s; return d > 0 && d < 4 ? { y: "w", g: "y", j: "g" }[c] : null; });
    const p5 = mod(t, 5.3); if (p5 > 0.75 && p5 < 1.15) g.twinkle(43, 4, p5 > 0.85 && p5 < 1.05 ? 3 : 2, "w", "w", "y");
    // 天窗裡的燈
    if (noise(t * 1.3, 8) > 0.55) g.recolor([42, 44, 51, 54], { b: "i" });
    if (!e) return;
    const k = clamp(e.p / 0.3) * clamp((2.5 - e.p) * 2);
    g.recolor([30, 97, 64, 131], (x, y, c) => (k > 0.5 && Math.hypot(x - 46.5, y - 113.5) < 16.5 ? { e: "w", w: "#fffbe6" }[c] : null));
    if (e.p > 0.15 && e.p < 2.1) { g.recolor([38, 0, 56, 15], { g: "y", y: "w", j: "g" }); g.glow(46, 7, 9 + (Math.floor(e.p * 8) % 2), "y", 0.3 * k); }
    // 鐘聲：三聲，各一圈金色的弧
    for (let n = 0; n < 3; n++) {
      const a = (e.p - 0.35 - n * 0.55) / 0.85; if (a < 0 || a > 1) continue;
      const R = 38 + 24 * (1 - (1 - a) ** 2), w = 0.42 * (1 - a * 0.35);
      for (const side of [-1, 1]) for (let q = -w; q <= w; q += 0.5 / R) { if (a > 0.55 && mod(Math.floor(q * R), 3) === 0) continue; const x = 47 + side * Math.cos(q) * R, y = 74 + Math.sin(q) * R; if (a < 0.6) g.px(x - side, y, "j"); g.px(x, y, a < 0.35 ? "y" : "g"); if (a < 0.35) g.px(x + side, y, "y"); }
    }
  },
};
