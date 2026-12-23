// 《魔數學院》App 圖示（2026-11-30 第 4 批）：見習魔數師（勝利姿勢）站在紫色魔法陣光圈前，周圍金色光點。
// 一律用 6 px 一格的像素畫，主角放在中間 80% 的安全範圍內（Android 會把圖示裁成圓形或圓角）。
//   node tools/make-app-icon.mjs → assets/app/icon-512.png、icon-192.png、maskable-512.png
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { heroFrame } from "../fx/hero.js";
import { encodePNG } from "../../pixelfx/tools/lib/png.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "assets", "app");      // 可以指定別的資料夾先看樣子
fs.mkdirSync(out, { recursive: true });

function draw(size, cell) {
  const G = Math.ceil(size / cell);                  // 格數
  const grid = new Uint32Array(G * G);              // 0xAABBGGRR
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
  const BG = ["#120d22", "#1b1433", "#241c3d", "#2f2550", "#3d3066"].map(hex);
  const c = (G - 1) / 2;
  // 一圈一圈的光暈（越中間越亮，硬邊色階）
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const d = Math.hypot(x - c, (y - c) * 1.05) / (G / 2);
    grid[y * G + x] = BG[d > 0.95 ? 0 : d > 0.78 ? 1 : d > 0.6 ? 2 : d > 0.42 ? 3 : 4];
  }
  // 魔法陣：腳下一圈橢圓（前半圈亮金、後半圈暗金），一格寬、不斷線
  const gold = hex("#f2c24a"), goldD = hex("#a8761c");
  const rx = Math.round(G * 0.34), ry = Math.round(G * 0.11), cy = Math.round(c + 26);
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < G && y < G) grid[y * G + x] = v; };
  let prevTop = null, prevBot = null;
  for (let dx = -rx; dx <= rx; dx++) {
    const dy = Math.round(ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2))), x = Math.round(c) + dx;
    const top = cy - dy, bot = cy + dy;
    // 斜率大的地方補直線，才不會斷開
    if (prevTop !== null) { for (let y = Math.min(top, prevTop) + 1; y < Math.max(top, prevTop); y++) put(x, y, goldD); for (let y = Math.min(bot, prevBot) + 1; y < Math.max(bot, prevBot); y++) put(x, y, gold); }
    put(x, top, goldD); put(x, bot, gold);
    prevTop = top; prevBot = bot;
  }
  // 金色光點（十字星）
  const sparks = [[0.2, 0.22], [0.8, 0.18], [0.14, 0.62], [0.86, 0.58], [0.5, 0.1]];
  for (const [sx, sy] of sparks) {
    const x = Math.round(sx * G), y = Math.round(sy * G);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) grid[(y + dy) * G + (x + dx)] = dx || dy ? goldD : hex("#fff0b0");
  }
  // 主角：勝利姿勢、火屬性的袍子（113 格高，格子是背景的一半大：背景一格畫主角兩格）
  const f = heroFrame("girl", "win", 0, "#ff7a2f"), hc = cell / 2, hx = Math.round(size / 2 / hc) - f.ox - 4, hy = (cy + 1) * 2 - f.oy;
  // 放大成 size×size
  const img = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const X = Math.floor(x / hc) - hx, Y = Math.floor(y / hc) - hy, h = X >= 0 && Y >= 0 && X < f.w && Y < f.h ? f.px[Y * f.w + X] : 0;
    const v = h || grid[Math.floor(y / cell) * G + Math.floor(x / cell)], i = (y * size + x) * 4;
    img[i] = v & 255; img[i + 1] = (v >> 8) & 255; img[i + 2] = (v >> 16) & 255; img[i + 3] = 255;
  }
  return encodePNG(size, size, img);
}

// 512：每格 6 px（主角 50 格高＝300 px，在中間 80% 安全範圍內）；192：每格 2 px（96 格，主角一樣在中間）
fs.writeFileSync(path.join(out, "icon-512.png"), draw(512, 6));
fs.writeFileSync(path.join(out, "maskable-512.png"), draw(512, 6));
fs.writeFileSync(path.join(out, "icon-192.png"), draw(192, 2));
console.log("App 圖示：assets/app/icon-512.png、maskable-512.png、icon-192.png");
