// 千頁圖書館：渾天儀的兩道環慢慢轉，書各自飄、自己翻頁，光軌一段一段掃過去；大動作＝左邊的書吐出一串書頁，飛過渾天儀上面、落進右邊的書。
import { gear, mod, hash, noise, clamp, TAU } from "./kit.js";

const C = [113.5, 22];
/** 一道環：a＝長半徑、f＝轉到多斜、tilt＝歪幾度；回傳前半、後半兩團格子 */
function hoop(a, f, tilt, front, back) {
  const F = new Map(), B = new Map(), b = a * Math.sin(f), ct = Math.cos(tilt), st = Math.sin(tilt);
  for (let q = 0; q < TAU; q += 0.35 / a) {
    const u = Math.cos(q) * a, v = Math.sin(q) * b, x = C[0] + u * ct - v * st, y = C[1] + u * st + v * ct, near = Math.sin(q) * Math.sign(Math.sin(f) || 1) > 0, m = near ? F : B;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const k = `${Math.round(x) + i},${Math.round(y) + j - 1}`, c = near ? front[j] : back[j]; if (!m.has(k) || j === 0) m.set(k, c); }
  }
  return [F, B];
}
const bob = (s, w = 1) => (g, L, t) => { const dy = Math.round(Math.sin(t * (0.95 + s * 0.11) + s * 1.9) * 2 * w), dx = Math.round(Math.sin(t * 0.6 + s * 2.7) * 0.9); g.blit(L, dx, dy); return [dx, dy]; };
/** 打開的書：飄著，隔幾秒翻一頁 */
const open = (s, spine, dir) => (g, L, t) => {
  const [dx, dy] = bob(s)(g, L, t), T = 3.1 + s * 0.17, u = mod(t + s, T) / 0.62; if (u > 1) return;
  const a = Math.PI * (dir > 0 ? u : 1 - u), tip = Math.cos(a) * 10, up = Math.sin(a) * 8, n = Math.max(1, Math.round(Math.abs(tip))), m = new Map();
  for (let i = 0; i <= n; i++) { const k = i / n, x = spine + dx + Math.sign(tip) * i, lift = up * Math.sqrt(k); for (let y = 31; y <= 42; y++) m.set(`${x},${Math.round(y + dy - lift)}`, i === n ? "m" : y === 34 || y === 37 ? "e" : "w"); }
  g.cells(m, { line: "K", inner: "s" });
};
const STAR = [[89, 6, 0], [143, 12, 1.3], [161, 43, 2.2], [54, 62, 3.4], [174, 62, 4.1]];
const WIN = [[106, 68, 122, 81], [83, 75, 91, 84], [93, 75, 102, 84], [128, 75, 136, 84], [140, 75, 148, 84], [31, 95, 38, 104], [53, 95, 60, 104], [170, 95, 177, 104], [192, 95, 199, 104]];

export default {
  id: "library", pad: [4, 24, 4, 4], event: 3.1,
  layers: {
    左紅書: bob(1), 左藍書: bob(2), 右藍書: bob(3), 右紅書: bob(4), 左開書: open(5, 49, 1), 右開書: open(6, 179, -1),
    // 光軌：亮的一段沿著軌跡跑過去
    光軌: (g, L, t) => g.warp(L, (x, y, c) => { const left = x < C[0], row = y < 28 ? 0 : y < 43 ? 1 : 2, x0 = left ? [49, 70, 43][row] : [170, 144, 176][row], w = 14, u = (left === (row < 2) ? x - x0 : x0 + w - x) / w, p = mod(t * 0.55 + row * 0.37 + (left ? 0 : 0.5), 1) * 2; return u < p && u > p - 0.75 ? c : null; }),
    十字: (g, L, t) => STAR.forEach(([x, y, s]) => { const v = Math.sin(t * 1.9 + s * 1.7), r = v > 0.45 ? 2 : v > -0.35 ? 1 : 0, m = new Map(); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r) m.set(`${x + i},${y + j}`, i + j < 0 ? "y" : i + j > 0 ? "j" : "g"); g.cells(m); }),
    環: (g, L, t, e) => {
      const k = e ? 1.6 * Math.sin(clamp(e.p / 3) * Math.PI) : 0, a = t * 0.55 + k;
      const [F1, B1] = hoop(22, a, -0.42, ["y", "g", "j"], ["j", "p", "o"]), [F2, B2] = hoop(17, -a * 0.8 + 1.2, 0.62, ["g", "g", "j"], ["j", "p", "o"]), o = { line: "K", inner: "x" };
      g.cells(B1, o); g.cells(B2, o);
      const rod = new Map(); for (let y = -1; y <= 41; y++) for (let x = 112; x <= 115; x++) if (y > 1 || x < 116) rod.set(`${x},${y}`, x === 112 ? "y" : x < 115 ? "g" : "j");
      g.cells(rod, o);
      const ball = new Map(); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 5.8) ball.set(`${114 + x},${22 + y}`, x * 0.6 + y * 0.8 < -2.6 ? (d < 4.4 && x < -1 ? "w" : "y") : x * 0.6 + y * 0.8 < 2 ? "g" : "j"); }
      g.cells(ball, o); g.cells(F2, o); g.cells(F1, o);
    },
    大輪: (g, L, t) => gear(g, 133, 51, { R: 7.4, body: 5.6, hole: 3.6, hub: 1.6, teeth: 8, spokes: 0, a: t * 0.5, dark: "v", line: "v", out: "x" }),
    小輪: (g, L, t) => gear(g, 144, 59, { R: 4.3, body: 3, hole: 1.6, hub: 0.6, teeth: 6, spokes: 0, a: -t * 0.9 + 0.3, dark: "v", line: "v", out: "x" }),
  },
  front(g, t, e) {
    // 窗裡的燈：有人走過，忽明忽暗
    WIN.forEach((b, i) => { const v = noise(t * 0.55 + i * 3.3, 30 + i); if (v < 0.3) g.recolor(b, { y: "g", g: "j" }); else if (v > 0.78) g.recolor(b, { g: "y" }); });
    if (!e) return;
    for (let i = 0; i < 7; i++) {
      const a = (e.p - i * 0.18) / 1.75; if (a < 0 || a > 1) continue;
      const q = a * a * (3 - 2 * a), x = Math.round(49 + q * 130), y = Math.round(33 - Math.sin(q * Math.PI) * (46 + (i % 3) * 3) + Math.sin(a * 9 + i) * 1.5), k = Math.floor(a * 11 + i) % 4, m = new Map();
      const P = [[".wwwwwww", ".weeeeew", "wwwwwww.", "weeeeew.", "wwwwwww."], ["....ww..", "...wew..", "..wew...", ".wew....", ".ww....."], ["wwwwwww.", "weeeeew.", ".wwwwwww", ".weeeeew", ".wwwwwww"], ["ww....ww", "wewwwwew", ".weeeew.", "..wwww..", "........"]][k]; P.forEach((r, j) => [...r].forEach((c, n) => c !== "." && m.set(`${x + n - 4},${y + j - 2}`, c)));
      g.cells(m, { line: "K", inner: "x" });
      for (let n = 1; n < 4; n++) { const b = clamp(a - n * 0.035), z = b * b * (3 - 2 * b); if ((n + Math.floor(t * 12) + i) % 3 === 0) g.px(49 + z * 130, 34 - Math.sin(z * Math.PI) * (46 + (i % 3) * 3), "y"); }
    }
  },
};
