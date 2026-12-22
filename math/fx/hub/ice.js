// 白霜堂：一道冷光慢慢掃過冰屋頂，冰柱滴水，雪片和地面的寒氣飄著；大動作＝塔頂的雪花亮起來、散出一圈小雪花，屋簷從中間往兩邊結霜。
import { mod, hash, each, noise, puff, clamp, TAU } from "./kit.js";

const TIPS = [[9, 78, 100], [13, 81, 100], [26, 79, 98], [36, 79, 98], [49, 73, 74], [96, 73, 74], [109, 79, 98], [119, 79, 98], [132, 81, 100], [137, 78, 100]];
const UP = { d: "i", i: "u", u: "q", q: "W" };

/** 雪花：1＝一點、2＝十字、3＝六瓣小雪花 */
function flake(g, x, y, s, turn = 0) {
  x = Math.round(x); y = Math.round(y);
  if (s >= 3) { for (const [i, j] of turn ? [[1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 2], [-2, -2], [2, -2], [-2, 2]]) g.px(x + i, y + j, Math.abs(i) + Math.abs(j) > 1 ? "q" : "W"); g.px(x, y, "W"); return; }
  if (s >= 2) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(x + i, y + j, "q");
  g.px(x, y, "W");
}

export default {
  id: "ice", pad: [18, 16, 18, 6], event: 2.4,
  layers: {
    旗: (g, L, t) => g.bend(L, (x, y) => { const v = (y - 71) / 24, s = x < 73 ? 0.6 : 2.6; return [v < 0.2 ? 0 : Math.round(Math.sin(t * 1.15 + s - v * 2.2) * 1.2 * v), 0]; }),
    // 地上的四顆星光：各自明滅
    星光: (g, L, t) => [[53, 120, 0], [47, 124, 1.9], [92, 120, 3.1], [98, 124, 0.8]].forEach(([x, y, s], i) => { const u = mod(t * (0.42 + i * 0.05) + s, 1.6); if (u < 1) { const k = Math.sin(u * Math.PI); g.twinkle(x, y, k > 0.75 ? 3 : k > 0.3 ? 2 : 1, "W", "W", "i"); } }),
  },
  back(g, t) {
    // 房子後面的雪：小、慢
    each(t, 9, 61, 6, 9, (a, life, i, r) => { const p = a / life; flake(g, -14 + r(0) * 172 + Math.sin(a * 0.9 + r(1) * 6) * 4, -14 + p * 118, r(2) < 0.35 ? 2 : 1); });
    // 地面的寒氣：貼著地慢慢往兩邊爬
    each(t, 7, 91, 5, 8, (q, life, i, r) => { const p = q / life, dir = i % 2 ? 1 : -1, x = 73 + dir * (30 + p * 50), k = Math.sin(p * Math.PI); puff(g, x, 134 - r(0) * 5 - p * 2, 4 + 5 * k, 0.55 * k, "W", "#e4effb"); puff(g, x - dir * 5, 135 - r(0) * 4, 3 + 3.5 * k, 0.55 * k, "W", "#e4effb"); });
  },
  front(g, t, e) {
    // 冷光斜斜掃過屋頂，隔幾秒一次
    const T = 5.6, u = mod(t, T), s = -30 + u * 74, ex = e ? 6 + e.p * 62 : -99;
    g.recolor([5, 22, 142, 66], (x, y, c) => { const d = x + (y - 22) * 0.8 - s; return (d > 0 && d < 9) || (d > 13 && d < 16) ? UP[c] : null; });
    // 屋簷結霜：大動作時從中間往兩邊亮
    if (e) g.recolor([4, 56, 143, 82], (x, y, c) => { const d = Math.abs(Math.abs(x - 73) - (y - 64) * 0.5 - ex); return d < 8 ? (d < 4 && y > 65 ? { d: "q", i: "W", u: "W", q: "W" }[c] : UP[c]) : null; });
    // 塔頂大雪花：光沿著六臂繞
    const a = t * 1.3, glow = e ? Math.sin(clamp(e.p / 0.7) * Math.PI) : 0;
    g.recolor([65, 1, 81, 17], (x, y, c) => { const d = Math.hypot(x - 73, y - 9); if (glow > 0.45) return { d: "u", i: "q", u: "W", q: "W" }[c]; return d > 1.5 && Math.cos(Math.atan2(y - 9, x - 73) - a) > 0.86 ? UP[c] : c === "W" && Math.cos(Math.atan2(y - 9, x - 73) - a) < -0.7 ? "q" : null; });
    if (glow > 0) g.glow(73, 9, 8 + Math.round(glow * 5), "W", 0.28 * glow);
    // 冰噴泉：冰面輪流閃
    each(t, 4, 71, 0.9, 1.7, (q, life, i, r) => { const P = [[73, 111], [66, 118], [80, 117], [64, 124], [70, 122], [79, 123], [83, 126], [73, 117]][Math.floor(r(0) * 8)], k = Math.sin(clamp(q / 0.55) * Math.PI); if (q < 0.55) g.twinkle(P[0], P[1], k > 0.7 ? 3 : 2, "W", "W", "q"); });
    // 冰柱滴水：每根自己的間隔
    TIPS.forEach(([x, y, end], i) => {
      const T2 = 3.6 + hash(i, 81) * 5, q = mod(t + hash(i, 82) * T2, T2), fall = Math.max(0, q - 0.7);
      if (q < 0.7) { if (q > 0.25) g.px(x, y, q > 0.5 ? "W" : "u"); return; }
      const Y = y + 90 * fall * fall, G = end + 4 + (hash(i, 83) * 4) | 0;
      if (Y < G) { g.px(x, Y, "W"); g.px(x, Y - 1, "i"); } else { const z = fall - Math.sqrt((G - y) / 90); if (z < 0.22) { const w = z < 0.1 ? 1 : 2; g.px(x - w, G - w + 1, "u"); g.px(x + w, G - w + 1, "u"); g.px(x, G, "W"); } }
    });
    // 前面的雪：大一點、會轉
    each(t, 8, 101, 5.5, 8, (q, life, i, r) => { const p = q / life; flake(g, -12 + r(0) * 168 + Math.sin(q * 1.1 + r(1) * 6) * 6, -12 + p * 142, i < 3 ? 3 : i < 6 ? 2 : 1, Math.floor(q * 1.6) % 2); });
    // 大動作：一圈小雪花散開、再飄下來
    if (e && e.p > 0.3) for (let i = 0; i < 12; i++) { const q = e.p - 0.3, L = 1.5 + hash(i, 111 + e.k) * 0.6; if (q > L) continue; const th = ((i + hash(i, 112 + e.k) * 0.5) / 12) * TAU, R = 32 * (1 - Math.exp(-2.6 * q)); flake(g, 73 + Math.cos(th) * R * 1.5, 9 + Math.sin(th) * R * 0.75 + 10 * q * q, q < L * 0.7 ? 3 : 2, (Math.floor(q * 5) + i) % 2); }
  },
};
