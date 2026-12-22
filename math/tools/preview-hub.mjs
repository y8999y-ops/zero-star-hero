// 大廳建築動態預覽：把某一棟在不同時間的樣子排成一張 PNG；加 raw 會輸出連續影格（給 GIF 用）。
// 用法（在 math/ 底下）：node tools/preview-hub.mjs fire out.png [開始秒 0] [間隔秒 0.1] [幾格 12] [倍率 3] [大動作從第幾秒開始，沒有就不放] [只看範圍 x0,y0,x1,y1]
//   node tools/preview-hub.mjs check   每棟跑 60 秒：找出畫錯的色代號、每格花多久、畫布邊有沒有被切到
import { writeFileSync } from "node:fs";
import { encodePNG } from "../../pixelfx/tools/lib/png.mjs";
import { building, Pen, drawBuilding } from "../fx/hub/kit.js";
import { HUB_FX } from "../fx/hub/index.js";

const [id, out = "hub.png", t0 = 0, dt = 0.1, n = 12, K = 3, ev = "", box = ""] = process.argv.slice(2);
const SKY = [168, 200, 232], GROUND = [240, 214, 178];
if (id === "check") {
  let bad = 0;
  for (const fx of Object.values(HUB_FX)) {
    const g = new Pen(building(fx.id), fx.pad), miss = new Set(), col = g.color.bind(g); g.color = (c) => { const v = col(c); if (v == null || Number.isNaN(v)) miss.add(c); return v ?? 0xffff00ff; };
    let edge = 0, max = 0; const a = performance.now(), N = 720;
    for (let i = 0; i < N; i++) {
      const t = 3 + i / 12, k = Math.floor(i / 72), p = (i % 72) / 12, s = performance.now(); drawBuilding(g, fx, t, p < fx.event ? { p, k } : null); max = Math.max(max, performance.now() - s);
      for (let x = 0; x < g.w; x++) if (g.buf[x] >>> 24 === 255) { edge++; break; }
    }
    const ms = (performance.now() - a) / N; if (miss.size) bad++;
    console.log(fx.id.padEnd(11), `${g.w}×${g.h}`, `平均 ${ms.toFixed(2)} ms／格，最久 ${max.toFixed(1)}`, miss.size ? `色代號錯：${[...miss]}` : "色代號 OK", edge ? `碰到畫布上緣 ${edge} 格` : "");
  }
  process.exit(bad ? 1 : 0);
}
const fx = HUB_FX[id], g = new Pen(building(id), fx.pad), k = Number(K), N = Number(n);
const [bx0, by0, bx1, by1] = box ? box.split(",").map(Number) : [-fx.pad[0], -fx.pad[1], g.B.w + fx.pad[2], g.B.h + fx.pad[3]];
const w = bx1 - bx0, h = by1 - by0, cols = Math.min(N, Math.max(1, Math.floor(1900 / (w * k + 4)))), rows = Math.ceil(N / cols), W = cols * (w * k + 4), H = rows * (h * k + 4), img = new Uint8Array(W * H * 4).fill(255);
for (let i = 0; i < N; i++) {
  const t = Number(t0) + i * Number(dt), p = ev === "" ? -1 : t - Number(ev); drawBuilding(g, fx, t, p >= 0 && p < fx.event ? { p, k: 1 } : null);
  const ox = (i % cols) * (w * k + 4), oy = Math.floor(i / cols) * (h * k + 4);
  for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) {
    const X = bx0 + Math.floor(x / k), Y = by0 + Math.floor(y / k), q = g.idx(X, Y), v = q < 0 ? 0 : g.buf[q], a = (v >>> 24) / 255, B = Y > g.B.h - 16 ? GROUND : SKY, o = ((oy + y) * W + ox + x) * 4;
    for (let c = 0; c < 3; c++) img[o + c] = Math.round(((v >>> (c * 8)) & 255) * a + B[c] * (1 - a));
  }
}
writeFileSync(out, encodePNG(W, H, img)); console.log(id, `${W}×${H}`, `${N} 格`);
