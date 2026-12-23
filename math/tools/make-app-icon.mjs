// 《魔數學院》App 圖示（2026-12-23 重新設計：換成逐格手畫的新主角，臉放大，縮到桌面大小也認得出來）。
// 整張圖同一種格子（像素不混大小）；重要的東西都放在圓形裁切看得到的範圍裡（Android 會裁成圓形或圓角）。
//   node tools/make-app-icon.mjs                → assets/app/icon-512.png、icon-192.png、maskable-512.png（用 USE 那一款）
//   node tools/make-app-icon.mjs <資料夾>       → 三款都畫出來看樣子（icon-A.png、icon-B.png、icon-C.png），不動遊戲裡的圖示
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { heroCel } from "../fx/hero-cel.js";
import { encodePNG } from "../../pixelfx/tools/lib/png.mjs";

const USE = "A";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hex = (h) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const K = "#11102e";

/** 一張格子圖：G×G 格 */
class Icon {
  constructor(G) { this.G = G; this.px = new Uint32Array(G * G); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.G && y < this.G) this.px[y * this.G + x] = typeof c === "string" ? hex(c) : c; }
  fill(fn) { for (let y = 0; y < this.G; y++) for (let x = 0; x < this.G; x++) { const c = fn(x + 0.5, y + 0.5); if (c) this.set(x, y, c); } return this; }
  disc(cx, cy, r, c, r0 = 0) { return this.fill((x, y) => { const d = Math.hypot(x - cx, y - cy); return d < r && d >= r0 ? c : null; }); }
  /** 手寫的小圖案：字元 → 顏色 */
  art(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) this.set(x + i, y + j, pal[k]); })); return this; }
  /** 主角：把腳底中央放在 (x, y)；keep(列) 可以只留上半身 */
  hero(f, x, y) { for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const v = f.px[j * f.w + i]; if (v) this.set(x - f.ox + i, y - f.oy + j, v); } return this; }
}

// 數學符號：9×9，亮面、暗面、外框
const GOLD = { y: "#ffe07a", g: "#f8b63e", G: "#c97a1e", K }, SKY = { y: "#ffffff", g: "#d8ecff", G: "#8fb8ee", K };
const SIGN = {
  plus: ["...KKKKK...", "...KyygK...", "...KyygK...", "KKKKyygKKKK", "KyyyyyggggK", "KyyyyggggGK", "KggggggGGGK", "KKKKggGKKKK", "...KggGK...", "...KgGGK...", "...KKKKK..."],
  minus: ["KKKKKKKKKKK", "KyyyyyygggK", "KyyyggggGGK", "KggggGGGGGK", "KKKKKKKKKKK"],
  times: [".KKK...KKK.", "KyyyK.KyygK", "KyyygKyyggK", "KyyyyyyggGK", ".KyyyygggK.", "..KyygggK..", ".KyyggggGK.", "KyygggggGGK", "KyggGKggGGK", "KggGK.KGGGK", ".KKK...KKK."],
  divide: ["...KKKKK...", "...KyygK...", "...KygGK...", "KKKKKKKKKKK", "KyyyyyygggK", "KyyyggggGGK", "KggggGGGGGK", "KKKKKKKKKKK", "...KyygK...", "...KygGK...", "...KKKKK..."],
};
// 四角星的小亮點
const TWINKLE = ["...W...", "...W...", "..WWW..", "WWWWWWW", "..WWW..", "...W...", "...W..."], SPECK = [".W.", "WWW", ".W."];
const star = (n) => Array.from({ length: n * 2 + 1 }, (_, j) => Array.from({ length: n * 2 + 1 }, (_, i) => { const x = Math.abs(i - n), y = Math.abs(j - n); return Math.sqrt(x) + Math.sqrt(y) <= Math.sqrt(n) + 0.28 ? "W" : "."; }).join(""));

// ── A：女主角舉起星星杖，身後一輪金色的魔法陣，數學符號繞在旁邊 ──
function A() {
  const g = new Icon(86), cx = 43, cy = 43, BG = ["#191240", "#231a5a", "#2f2478", "#3d2f96"];
  g.fill((x, y) => { const d = Math.hypot(x - cx, y - cy); return BG[d > 52 ? 0 : d > 45 ? 1 : d > 39 ? 2 : 3]; });
  // 魔法陣：外圈金線、裡面一整片暖光（上亮下暗，硬邊色階）
  g.disc(cx, cy, 36, "#c97a1e").disc(cx, cy, 35, "#ffe07a").disc(cx, cy, 33, "#c97a1e").disc(cx, cy, 32, "#f8a93a");
  g.fill((x, y) => { const d = Math.hypot(x - cx + 5, y - cy + 8); return Math.hypot(x - cx, y - cy) >= 32 ? null : d < 17 ? "#fff0b8" : d < 24 ? "#ffdf82" : d < 31 ? "#fcc558" : null; });
  // 從中心往外的光芒（一格寬的短線）
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2; for (let r = 27; r < 31; r++) g.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, "#fff0b8"); }
  const LILAC = { y: "#ffffff", g: "#e4dcff", G: "#a493ea", K };
  g.art(43, 3, SIGN.plus, LILAC).art(68, 59, SIGN.times, LILAC);      // 都在圓形裁切的範圍裡
  const f = heroCel("girl", "side", "charge", 0, "#8a7cff", { wand: "star" }), X = 42, Y = 126;
  // 杖頭：後面一圈白光，前面一顆有黑框的大星星（在金色魔法陣上才看得清楚）
  const sx = X - f.ox + f.glow[0] - 1, sy = Y - f.oy + f.glow[1];
  g.art(sx - 13, sy - 13, star(13), { W: "#ffffff" }).disc(sx + 0.5, sy + 0.5, 9.5, "#fff7d8");
  g.hero(f, X, Y);
  g.art(sx - 7, sy - 8, ["......KKK......", "......KyK......", ".....KyyyK.....", ".....KyyyK.....", "KKKKKKyyyKKKKKK", "KyyyyyyWyyggggK", ".KyyyyWWWygggK.", "..KyyyyWyyggK..", "...KyyyyyggK...", "...KyyyyyggK...", "..KyyyyyggggK..", "..KyyyKKKgggK..", ".KyyKK...KKggK.", ".KKK.......KKK."], { y: "#ffd84a", g: "#f0932a", W: "#ffffff", K });
  g.art(75, 44, SPECK, { W: "#ffffff" }).art(30, 6, SPECK, { W: "#ffffff" });
  return g;
}

// ── B：男女主角一起，中間一顆大金星，晴朗的天空 ──
function B() {
  const g = new Icon(128), SKYBG = ["#3f6fe0", "#5287ee", "#6aa3f7", "#86bdfb", "#a8d6fd"];
  g.fill((x, y) => SKYBG[Math.max(0, Math.min(4, Math.floor((y + Math.sin(x * 0.09) * 3) / 25)))]);
  // 大坨的雲
  const cloud = (x, y, r, c, d) => { for (const [i, j, k] of [[-1.5, 0.2, 0.8], [-0.5, -0.35, 1], [0.6, -0.2, 0.9], [1.6, 0.3, 0.7]]) { g.disc(x + i * r, y + j * r + 2, r * k, d); } for (const [i, j, k] of [[-1.5, 0.2, 0.8], [-0.5, -0.35, 1], [0.6, -0.2, 0.9], [1.6, 0.3, 0.7]]) g.disc(x + i * r, y + j * r, r * k, c); };
  cloud(18, 104, 15, "#eef7ff", "#c3defa"); cloud(108, 108, 16, "#eef7ff", "#c3defa"); cloud(64, 118, 20, "#ffffff", "#d5e8fc");
  // 中間的大星星
  const S = (r, c) => g.fill((x, y) => {
    const dx = x - 64, dy = y - 36, k = Math.PI / 5, a = Math.atan2(dx, -dy), m = Math.abs(a - Math.round(a / (2 * k)) * 2 * k) / k;      // m：0 在尖角、1 在凹角
    return Math.hypot(dx, dy) < 1 / ((1 - m) / r + m / (r * 0.52)) ? c : null;
  });
  S(32, K); S(29.5, "#c97a1e"); S(28, "#f8b63e"); S(20, "#ffe07a");
  g.hero(heroCel("boy", "front", "idle", 0, "#3fa7ff"), 89, 156).hero(heroCel("girl", "front", "idle", 0, "#8a7cff"), 41, 158);
  g.art(23, 27, SIGN.plus, SKY).art(94, 27, SIGN.times, SKY);
  return g;
}

// ── C：正面大頭，圖示裡最大的就是臉 ──
function C() {
  const g = new Icon(64), cx = 32, cy = 34;
  // 一道一道往外的光（兩色相間），外圈深、裡面亮
  g.fill((x, y) => { const d = Math.hypot(x - cx, y - cy), a = Math.floor(((Math.atan2(y - cy, x - cx) + Math.PI) / (Math.PI * 2)) * 16) % 2; return d < 21 ? "#fff0b8" : d < 27 ? (a ? "#ffdf82" : "#ffd05e") : a ? "#fcb842" : "#f39a2c"; });
  const LILAC = { ...SKY, g: "#e4dcff", G: "#a493ea" };
  g.art(5, 6, SIGN.times, LILAC).art(47, 7, SIGN.plus, LILAC);
  g.hero(heroCel("girl", "front", "idle", 0, "#8a7cff"), 32, 121);
  return g;
}

/** 放大成 size×size：先放大到整數倍再平均縮小，格子大小才一致 */
function png(g, size) {
  const k = Math.ceil((size * 4) / g.G), big = g.G * k, out = new Uint8Array(size * size * 4), off = (big - size * 4) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, gg = 0, b = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = g.px[Math.floor((y * 4 + j + off) / k) * g.G + Math.floor((x * 4 + i + off) / k)]; r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; }
    const o = (y * size + x) * 4; out[o] = r / 16; out[o + 1] = gg / 16; out[o + 2] = b / 16; out[o + 3] = 255;
  }
  return encodePNG(size, size, out);
}

const D = { A, B, C };
if (process.argv[2]) {
  const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
  for (const [n, f] of Object.entries(D)) for (const s of [512, 192, 96, 48]) fs.writeFileSync(path.join(out, `icon-${n}${s === 512 ? "" : `-${s}`}.png`), png(f(), s));
  console.log(`三款圖示：${out}`);
} else {
  const out = path.join(root, "assets", "app"), g = D[USE]();
  fs.writeFileSync(path.join(out, "icon-512.png"), png(g, 512)); fs.writeFileSync(path.join(out, "maskable-512.png"), png(g, 512)); fs.writeFileSync(path.join(out, "icon-192.png"), png(g, 192));
  console.log("App 圖示：assets/app/icon-512.png、maskable-512.png、icon-192.png");
}
