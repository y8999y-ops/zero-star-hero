// 宿舍：兩根煙囪輪流冒煙，旗子和壁燈輕輕動，窗裡的燈有亮有暗；大動作＝一個戴尖帽的學生從左邊的窗走到右邊的窗。
import { puff, each, flag, noise, clamp, mod } from "./kit.js";

const WIN = [[24, 38, 29, 46], [82, 38, 87, 46], [21, 89, 32, 96], [82, 89, 94, 96]];
const ROOM = [[25, 57, 38, 65], [73, 57, 86, 65]];
const smoke = (g, t, x0, seed) => each(t, 4, seed, 3.2, 4.4, (a, life, i, r) => { const p = a / life; puff(g, x0 + (r(0) - 0.5) * 4 + p * p * 15 + Math.sin(a * 1.7 + r(1) * 6) * 1.4, 8 - p * 27, 2 + 3.8 * Math.sqrt(p), 0.92 * clamp((1 - p) * 1.8) * clamp(p * 8), "#f6f3fb", "#cfd2e6"); });

export default {
  id: "dorm", pad: [6, 26, 16, 4], event: 4.2,
  back(g, t) { smoke(g, t, 25, 11); if (mod(t, 17) < 12) smoke(g, t * 0.92, 85, 12); },
  layers: { 旗: (g, L, t) => g.bend(L, (x, y) => { const v = clamp((y - 92) / 15); return [v < 0.15 ? 0 : Math.round(Math.sin(t * 1.55 - v * 2.4) * 1.4 * v), 0]; }) },
  front(g, t, e) {
    WIN.forEach((b, i) => { const v = noise(t * 0.42 + i * 5.1, 20 + i); if (v < 0.3) g.recolor(b, { y: "g", g: "j" }); else if (v > 0.75) g.recolor(b, { g: "y" }); });
    const v = noise(t * 2, 31); g.recolor([35, 93, 41, 99], v > 0.6 ? { y: "w", g: "y" } : {}); g.glow(38, 96, v > 0.5 ? 8 : 7, "y", 0.14 + 0.14 * v);
    // 窗裡走過的影子：頭、尖帽、身體
    if (e) ROOM.forEach(([x0, y0, x1, y1], i) => {
      const p = (e.p - i * 2) / 2.1; if (p < 0 || p > 1) return;
      const x = Math.round(x0 - 5 + p * (x1 - x0 + 10)), hop = Math.floor(e.p * 6) % 2;
      g.recolor([x0, y0, x1, y1], (X, Y, c) => { if (!"yg".includes(c)) return null; const d = Math.abs(X - x), y = Y - y0 + hop; return (y <= 2 && d <= y * 0.7) || (y === 3 && d <= 3) || (y >= 4 && y <= 5 && d <= 1.5) || (y > 5 && d <= 2.5) ? (y === 3 || y <= 2 ? "a" : "p") : null; });
    });
  },
};
