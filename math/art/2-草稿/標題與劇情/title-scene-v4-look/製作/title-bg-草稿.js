// ⚠ 草稿：src/scenes/title-bg.js 的複製，只改了「畫哪些圖、每層退多少」；遊戲沒有用到這個檔。改動的地方標【新】。
// 標題頁的背景動畫「會動的學院」（2026-12-01 使用者：方向 C，要有雲海在高空的感覺、有深度有層次；照打開遊戲的時間換時段）。
// 沿用原本那張像素浮空島（areaart 的 g1：天空、高雲、低雲、浮空島），往上加層：
//   ① 天空（硬色階）＋太陽／月亮＋星星、流星   ② 遠方雲海（兩層）   ③ 遠方的小浮空島   ④ 原圖的高雲、低雲
//   ⑤ 主島（原圖）＋夜晚窗戶的燈   ⑥ 兩側的練習小島（魔法放在這上面）   ⑦ 近處的大雲   ⑧ 最前面的雲絲、光點
//   越遠的層越淡、越接近天空的顏色、動得越慢；越近的越濃、動得越快——深度感靠這個。
// 會發生的事（約 32 秒一輪）：熱氣球慢慢飄過、鳥群飛過（夜晚沒有）、頁頁飛過、五種屬性輪流在兩側的小島上放一招（一次只有一招）。
// 時段（照裝置的時間）：清晨 5:30～6:30、白天 7:30～15:30、黃昏 16:30～18:30、夜晚 19:30～4:30；中間各一小時慢慢過渡。
//   開發用：網址加 ?hour=17.5 可以指定時間。
// 「介面動畫：減少」→ 只畫一張靜態的；「閃光效果：減弱」→ 魔法的光暈調弱。中間（標題、按鈕）不放事件。

import { createFrame, clearFrame, createFx, composite } from "../../../../../../pixelfx/src/core/index.js";
import * as flamePillar from "../../../../../../pixelfx/src/fx/fire/flame-pillar.js";
import * as geyser from "../../../../../../pixelfx/src/fx/water/geyser.js";
import * as frostNova from "../../../../../../pixelfx/src/fx/ice/frost-nova.js";
import * as strike from "../../../../../../pixelfx/src/fx/lightning/lightning-strike.js";
import * as greatVine from "../../../../../fx/spells/great-vine.js";
import { pagepageFrame } from "../../../../../fx/pagepage.js";
import { loadAreaArt } from "../../../../../src/battle/areaart.js";
import { reduced } from "../../../../../src/motion.js";
import { fxPrefs } from "../../../../../src/fx-prefs.js";

const W = 384, H = 216, HORIZON = 150;
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (a) => "#" + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));
const rand = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixc = (a, b, k) => mix(a, b, k);
const canvas = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// ── 四個時段的顏色。sky＝天空由上到下三個顏色；sea＝雲海 [受光的頂, 身體, 陰影]；tint＝原圖要乘上的顏色（白＝不變）
const MOODS = {
  dawn:  { sky: ["#c9a6d2", "#e6b0c8", "#f8c6bc"], sea: ["#fff4de", "#f6ccd0", "#b99bd0"], tint: "#f2dade", isle: "#d9c2d6", orb: ["#fff6d8", "#ffd27a"], orbAt: [300, 132, 13], stars: 0.15, lamp: 0.3, dim: 0.14, birds: 1 },
  day:   { sky: ["#74b9f4", "#8fc6f2", "#b4d8f4"], sea: ["#ffffff", "#e2eafc", "#b6c6ee"], tint: "#ffffff", isle: "#ffffff", orb: ["#ffffff", "#fff3b8"], orbAt: [318, 30, 9], stars: 0, lamp: 0, dim: 0.2, birds: 1 },
  dusk:  { sky: ["#8c5590", "#b8607f", "#e0806e"], sea: ["#ffdca6", "#e58f84", "#7c5c9c"], tint: "#f0a892", isle: "#c2909a", orb: ["#fff0c0", "#ff9a4a"], orbAt: [82, 136, 14], stars: 0.25, lamp: 0.7, dim: 0.12, birds: 1 },
  night: { sky: ["#10153c", "#182050", "#263068"], sea: ["#aebcec", "#5c6aac", "#2a306e"], tint: "#8894d4", isle: "#8e9ae0", orb: ["#f4f6ff", "#b8c4f0"], orbAt: [70, 34, 8], stars: 1, lamp: 1, dim: 0.04, birds: 0 },
};
// 一天的時間軸：[開始小時, 時段]；兩個時段之間的空檔＝過渡
const DAY = [[-4.5, "night"], [5.5, "dawn"], [6.5, "dawn"], [7.5, "day"], [15.5, "day"], [16.5, "dusk"], [18.5, "dusk"], [19.5, "night"], [28.5, "night"]];
function moodAt(hour) {
  let i = 0;
  while (i < DAY.length - 2 && hour >= DAY[i + 1][0]) i++;
  const [h0, a] = DAY[i], [h1, b] = DAY[i + 1], k = a === b ? 0 : Math.max(0, Math.min(1, (hour - h0) / (h1 - h0)));
  const A = MOODS[a], B = MOODS[b], out = { key: `${a}>${b}:${(Math.round(k * 20) / 20).toFixed(2)}`, moon: (k < 0.5 ? a : b) === "night" };
  for (const f of ["sky", "sea", "orb"]) out[f] = A[f].map((c, j) => mix(c, B[f][j], k));
  for (const f of ["tint", "isle"]) out[f] = mix(A[f], B[f], k);
  for (const f of ["stars", "lamp", "dim", "birds"]) out[f] = A[f] + (B[f] - A[f]) * k;
  // 太陽、月亮：過渡的前半從原本的位置沉下去，後半新的那個升上來
  const P = k < 0.5 ? A.orbAt : B.orbAt, sink = k < 0.5 ? k * 2 : (1 - k) * 2;
  out.orbAt = [P[0], P[1] + sink * 60, P[2]];
  return out;
}
const hourNow = () => { const q = Number(new URLSearchParams(location.search).get("hour")); if (location.search.includes("hour=") && !Number.isNaN(q)) return q; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

// 【新】整個畫面一起調（2026-12-22 使用者：「飽和度再調低 10%，亮度也提升 10%」）。只在換時段時算一次，不用每一格畫面都算
//   變亮先靠掀薄最上面那層壓暗的紗（m.dim）：雲頂不會變成死白；紗掀完還不夠（夜晚）才把顏色本身加亮
const TONE = { sat: 0.68, tower: 1, light: 1.3, gain: 1 };          // 使用者三次調整後的值：飽和度 −10%、−10%、−15%；亮度 +10%、+10%（清晨本來就亮，加得少）。tower＝近處兩根柱子不跟著變淡（使用者：「前面柱子的飽和度調回來」）
const toneRGB = ([r, g, b], sat = TONE.sat) => {
  const top = Math.max(r, g, b), v = top / 255, k = TONE.gain / (1 + (TONE.gain / 0.98 - 1) * v ** 4);      // 越亮的地方加得越少：雲頂不會衝到全白、亮面和雲身還分得開
  return [r, g, b].map((c) => Math.min(255, (top - (top - c) * sat) * k));                       // 往最亮的那個顏色靠：只變淡、不會跟著變暗
};
function toneMood(m) {
  const want = TONE.light * (1 - m.dim); TONE.gain = Math.max(1, want);
  for (const f of ["sky", "sea", "orb"]) m[f] = m[f].map((c) => hex(toneRGB(rgb(c))));
  m.dim = Math.max(0, 1 - want); return m;
}
function toned(c, sat) { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3]) a.set(toneRGB([a[i], a[i + 1], a[i + 2]], sat), i); g.putImageData(d, 0, 0); return c; }

// ── 原圖乘上時段的顏色（形狀不變，只換色） ──
function tinted(src, color, sat = TONE.sat) {
  const c = canvas(src.width, src.height), g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  if (color.toLowerCase() !== "#ffffff") { g.globalCompositeOperation = "multiply"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "destination-in"; g.drawImage(src, 0, 0); }
  return toned(c, sat);
}

// ── 雲海：一排一排的圓堆出來的雲頂，三階顏色（頂端受光、身體、底下陰影），左右可以接起來 ──
//   top＝雲頂大概在哪一列、amp＝起伏多高、r＝雲團多大、seed
function cloudSea([light, body, shade], { top, amp, r, seed, h = H }) {
  const c = canvas(W, h), g = c.getContext("2d"), n = Math.round(W / (r * 0.9));
  const blobs = Array.from({ length: n }, (_, i) => ({ x: (i + rand(i + seed) * 0.8) * (W / n), y: top + rand(i * 3 + seed) * amp + (i % 3 === 0 ? -amp * 0.6 : 0), r: r * (0.7 + rand(i * 7 + seed) * 0.7) }));
  const disc = (x, y, rr, col) => { g.fillStyle = col; for (let dy = -Math.ceil(rr); dy <= rr; dy++) { const w = Math.floor(Math.sqrt(Math.max(0, rr * rr - dy * dy))); for (const ox of [-W, 0, W]) g.fillRect(Math.round(x + ox - w), Math.round(y + dy), w * 2, 1); } };
  g.fillStyle = body; g.fillRect(0, top + amp + r * 0.4, W, h);
  for (const b of blobs) disc(b.x, b.y, b.r, light);                        // 先畫亮的，再往右下疊身體色 → 左上留一圈受光的邊
  for (const b of blobs) disc(b.x + 1.5, b.y + 2, b.r - 0.5, body);
  // 陰影面：下面再一排矮一點、錯開的雲團（像後面一層雲的影子），不是一顆一顆的球
  for (const b of blobs) disc(b.x + b.r * 0.9, b.y + b.r * 1.9 + 3, b.r * 1.15, shade);
  for (const b of blobs) disc(b.x + b.r * 0.9 + 1.5, b.y + b.r * 1.9 + 5, b.r * 1.15 - 0.5, mixc(shade, body, 0.45));
  // 下面一條一條的陰影帶（越下面越暗），邊緣用鋸齒狀接，不用漸層
  const y0 = Math.round(top + amp + r * 3.4);
  g.fillStyle = shade; for (let x = 0; x < W; x++) { const yy = y0 + Math.round(Math.sin(x * 0.11 + seed) * 2 + Math.sin(x * 0.037 + seed * 2) * 3); g.fillRect(x, yy, 1, h); }
  return c;
}

// ── 小浮空島：平的草頂、底下倒三角的岩石；far＝遠方的剪影（一個顏色加一點亮邊） ──
function isletArt(w, h, cols, seed, tower = false) {
  const c = canvas(w + 4, h + 20), g = c.getContext("2d"), [top, rock, dark] = cols, cx = (w + 4) / 2;
  for (let y = 0; y < h; y++) {
    const k = y / h, hw = Math.round((w / 2) * (1 - k) ** 0.65 + Math.sin(y * 1.7 + seed) * 1.2);
    if (hw < 1) break;
    g.fillStyle = y < 3 ? top : rock; g.fillRect(Math.round(cx - hw), 18 + y, hw * 2, 1);
    if (y === 0) { g.fillStyle = mix(top, "#ffffff", 0.45); g.fillRect(Math.round(cx - hw) + 1, 18, hw * 2 - 2, 1); }
    if (y >= 3) { g.fillStyle = dark; g.fillRect(Math.round(cx + hw * 0.3), 18 + y, Math.ceil(hw * 0.7), 1); }        // 右邊背光
  }
  if (tower) { g.fillStyle = rock; g.fillRect(Math.round(cx - 2), 9, 4, 9); g.fillStyle = dark; g.fillRect(Math.round(cx), 9, 2, 9); g.fillStyle = top; g.fillRect(Math.round(cx - 3), 7, 6, 2); g.fillRect(Math.round(cx - 1), 4, 2, 3); }
  return c;
}

// ── 熱氣球（小小的像素圖：深藍的球、金色的星和邊、籃子） ──
function balloonArt() {
  const rows = [
    "....nnnn....", "..nnNNNNnn..", ".nNNNggNNNn.", ".nNNggggNNd.", "nNNNNggNNNdd", "nNNNNNNNNNdd", "nNNNNNNNNddd", ".nNNNNNNNdd.", ".ggggggggGG.", "..nNNNNNdd..", "...nNNNdd...", "....l..l....", "....l..l....", "....bbbb....", "....bBBb....", "....bbbb....",
  ], pal = { n: "#1a2456", N: "#2c3a8a", d: "#141c44", g: "#f5c84a", G: "#b8862a", l: "#8a7a5a", b: "#8a5a2a", B: "#5c3a18" };
  const c = canvas(12, 16), g = c.getContext("2d");
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// ── 近景的高塔（2026-12-01 使用者：兩側加像素高塔當門框）：圓柱形的石塔，左邊受光、右邊背光；每隔一段一圈突出的石環（有的鑲金邊），
//   石環之間是拱形的窗。頂端超出畫面（roof＝true 才畫尖屋頂）。回傳 { c: 畫布, wins: 窗戶的位置（夜晚點燈用） }
function towerArt(w, h, seed, roof = false) {
  const pad = 4, c = canvas(w + pad * 2, h), g = c.getContext("2d"), wins = [];
  const ST = ["#f6f1e8", "#e4dcea", "#c3b9d8", "#978cbc", "#6a5f98"], GOLD = ["#fff0b0", "#e8b83c", "#a87820"], ROOF = ["#8fb0f0", "#5878d0", "#3a4ea0", "#27346e"];
  const top = roof ? Math.round(w * 1.5) : 0;
  for (let x = 0; x < w; x++) { const u = x / (w - 1); g.fillStyle = u < 0.08 ? ST[1] : u < 0.3 ? ST[0] : u < 0.62 ? ST[1] : u < 0.86 ? ST[2] : ST[3]; g.fillRect(pad + x, top, 1, h - top); }
  // 一條一條的直紋（石塊的縫）
  for (let x = 4; x < w - 2; x += 5 + Math.floor(rand(x + seed) * 3)) { g.fillStyle = x / w < 0.6 ? ST[2] : ST[4]; for (let y = top; y < h; y += 2) if (rand(x * 7 + y + seed) > 0.35) g.fillRect(pad + x, y, 1, 1); }
  // 石環＋窗
  const gap = Math.max(24, Math.round(w * 0.62));
  for (let y = top + 6, k = 0; y < h; y += gap, k++) {
    const gold = k % 2 === 0;
    for (let x = -3; x < w + 3; x++) { const u = (x + 3) / (w + 5), col = gold ? (u < 0.5 ? GOLD[0] : u < 0.8 ? GOLD[1] : GOLD[2]) : (u < 0.45 ? ST[0] : u < 0.8 ? ST[1] : ST[3]); g.fillStyle = col; g.fillRect(pad + x, y, 1, 2); g.fillStyle = u < 0.6 ? ST[2] : ST[4]; g.fillRect(pad + x, y + 2, 1, 2); }
    g.fillStyle = ST[4]; for (let x = -2; x < w + 2; x++) g.fillRect(pad + x, y + 4, 1, 1);          // 石環底下的影子
    const n = w > 30 ? 2 : 1, wy = y + Math.round(gap * 0.38);
    if (wy + 10 < h) for (let i = 0; i < n; i++) {
      const wx = pad + Math.round(w * (n === 2 ? (i ? 0.56 : 0.24) : 0.36)), ww = Math.max(3, Math.round(w * 0.11)), wh = ww * 2 + 2;
      g.fillStyle = ST[4]; g.fillRect(wx - 1, wy, ww + 2, wh + 1); g.fillRect(wx, wy - 1, ww, 1);
      g.fillStyle = "#39407e"; g.fillRect(wx, wy, ww, wh); g.fillStyle = "#56609e"; g.fillRect(wx, wy, 1, wh);
      g.fillStyle = ST[0]; g.fillRect(wx - 1, wy + wh + 1, ww + 2, 1);
      wins.push([wx, wy, ww, wh]);
    }
  }
  if (roof) {      // 尖屋頂：藍色的錐，左亮右暗，底下一圈金邊，頂端一顆金球
    for (let y = 0; y < top; y++) { const hw = Math.max(1, Math.round((w / 2 + 3) * (y / top))); for (let x = -hw; x < hw; x++) { const u = (x + hw) / (hw * 2); g.fillStyle = u < 0.25 ? ROOF[0] : u < 0.55 ? ROOF[1] : u < 0.85 ? ROOF[2] : ROOF[3]; g.fillRect(pad + Math.round(w / 2) + x, y, 1, 1); } }
    g.fillStyle = GOLD[1]; g.fillRect(pad - 3, top, w + 6, 2); g.fillStyle = GOLD[0]; g.fillRect(pad - 3, top, Math.round(w / 2), 1);
    g.fillStyle = GOLD[0]; g.fillRect(pad + Math.round(w / 2) - 1, 0, 2, 3);
  }
  return { c, wins };
}

// ── 霧：一條往下越來越濃的網點（像素風的「柔邊」），蓋在東西的腳上，讓它像泡在雲裡 ──
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function fogStrip(color, h, max = 1) {
  const c = canvas(W, h), g = c.getContext("2d"), [r, gg, b] = rgb(color), gr = g.createLinearGradient(0, 0, 0, h);
  c.dataset.c = color;
  gr.addColorStop(0, `rgba(${r},${gg},${b},0)`); gr.addColorStop(1, `rgba(${r},${gg},${b},${max})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, h);
  return c;
}
// 把霧「印」在一張圖的腳上（只蓋在圖有畫東西的地方，不會變成橫過整個畫面的一條網點）
function bake(c, fog, y) { const g = c.getContext("2d"); g.globalCompositeOperation = "source-atop"; g.drawImage(fog, 0, y); g.fillStyle = fog.dataset.c; g.fillRect(0, y + fog.height, c.width, c.height); g.globalCompositeOperation = "source-over"; return c; }
const ISLAND_DY = 24;          // 主島比原圖往下移這麼多格：放在畫面正中間，不被上面的標題擋住
const TOWER_AT = [[-10, -12], [346, -12], [322, 34]];
// ── 光束：從上面斜斜照到主島的一道光（中間密、兩邊疏的網點） ──
function shaftArt(color) {
  const c = canvas(), g = c.getContext("2d"); g.fillStyle = color;
  for (const [hw, a] of [[34, 0.22], [22, 0.28], [11, 0.36]]) { g.globalAlpha = a; g.beginPath(); g.moveTo(290 - hw * 0.6, 0); g.lineTo(290 + hw * 0.6, 0); g.lineTo(190 + hw * 1.5, HORIZON + 20); g.lineTo(190 - hw * 1.5, HORIZON + 20); g.fill(); }
  return c;
}
// 在一張圖上蓋一層顏色（強度 k）：越遠的東西越接近天空的顏色＝空氣感
function fade(c, color, k) { const g = c.getContext("2d"); g.globalCompositeOperation = "source-atop"; g.globalAlpha = k; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; return c; }

// 【新】手寫的圖層（V4）。空氣感：每一層照離鏡頭的遠近往當下的天空色退，暗部退得比亮部多（遠的東西先沒有黑色）
const ART = {};
const FILES = ["island-back", "island-mid", "island-front", "island-lit", "tower-l", "tower-r", "tower-l-lit", "tower-r-lit", "far", "clouds", "isles", "sea-far", "sea-mid", "sea-near", "sea-front"];
const loadArt = () => Promise.all(FILES.map(async (n) => { const im = new Image(); im.src = new URL(`../層/${n}.png`, import.meta.url).href + "?" + Date.now(); await im.decode(); const c = canvas(im.width, im.height); c.getContext("2d").drawImage(im, 0, 0); ART[n] = c; }));
const cut = (c, x, y, w, h) => { const o = canvas(w, h); o.getContext("2d").drawImage(c, -x, -y); return o; };
function airy(src, color, k, foot = null, sat = 1) {   // sat＝飽和度（1＝不變）          // foot＝[從哪一列開始, 每幾列多退一階, 每階多退多少]：越靠近雲海越淡，一階一階的，不用漸層
  const c = canvas(src.width, src.height), g = c.getContext("2d"); g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, h = rgb(color);
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue;
    const y = Math.floor(i / 4 / c.width), l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255, kk = Math.min(0.94, k * (1.35 - 0.6 * l) + (foot && y >= foot[0] ? (Math.floor((y - foot[0]) / foot[1]) + 1) * foot[2] : 0));
    for (let j = 0; j < 3; j++) { const v = l * 255 + (a[i + j] - l * 255) * sat; a[i + j] = v + (h[j] - v) * kk; } }
  g.putImageData(d, 0, 0); return c;
}
const CLOUD = ["#fbf6f4", "#d6daf8", "#b8bff0", "#a3abe2"].map(rgb);
function cloudOf(src, sea) {                          // 雲的三階換成當下時段的雲色
  const c = canvas(src.width, src.height), g = c.getContext("2d"); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data, to = [...sea, mix(sea[2], "#2a2f6a", 0.13)].slice(0, 4).map(rgb);
  for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const j = CLOUD.findIndex((q) => q[0] === a[i] && q[1] === a[i + 1]); a.set(to[Math.max(0, j)], i); }
  g.putImageData(d, 0, 0); return c;
}
const AIR = { back: 0.62, mid: 0.49, front: 0.36 }, SAT = { back: 0.72, mid: 0.78, front: 0.82, tower: 0.86 };    // 主島三層各退多少

// 五種屬性在小島上放的那一招（都縮小了：這裡是遠景）；一輪 32 秒，每 6 秒一招，左右輪流
const SPELLS = [
  { mod: flamePillar, speed: 1.3, dur: 0.8, opts: { height: 42 } },
  { mod: geyser, speed: 2.0, dur: 1.2, opts: { height: 42 } },
  { mod: frostNova, speed: 1.1, dur: 1.4, opts: { reach: 26 } },
  { mod: greatVine, speed: 1, dur: 1.5, opts: { height: 46, thick: 0.6 } },
  { mod: strike, speed: 1.5, dur: 1.2, opts: {} },
];
const SPOTS = [[110, 156], [278, 160]];          // 兩側練習小島的草頂（魔法的腳下）
const LOOP = 32, CX = 192, CY = 124;          // CX、CY：鏡頭往前推時的中心（主島的城堡）
// 每一層離鏡頭多近（數字越大越近）：點「開始」之後鏡頭往前，近的東西放大得快、往兩邊滑出去，遠的幾乎不動
const Z = { sky: 0.08, seaFar: 0.3, farIsle: 0.5, seaMid: 0.8, cloud: 1.0, isle: 1.5, island: 2.0, seaNear: 2.4, tower: 3.4, wisp: 5 };

export async function titleBackground(cv, { freeze = null, hour = null, camAt = 0, keep = false } = {}) {      // freeze、hour：開發用的定格頁（dev/title-bg.html）指定第幾秒、幾點
  // 2026-12-01 使用者：下載更新時不要看到紫色的底 → 不等原圖：天空、雲海、塔都是程式畫的，馬上就有；原圖（主島、原本的雲）下載好再補上
  let art = null;
  const artReady = loadAreaArt("g1").catch(() => null);
  if (freeze != null) art = await artReady;
  await loadArt();                                     // 【新】
  if (!keep && !cv.isConnected) return;
  const g = cv.getContext("2d");
  // SS: one art pixel = SS canvas pixels, so layers can move by less than one art pixel (smooth drifting)
  let SS = 1, cap = 3;
  const fitScale = (force = 0) => {
    const dpr = window.devicePixelRatio || 1, cw = cv.clientWidth || window.innerWidth, ch = cv.clientHeight || window.innerHeight;
    if (force) cap = force;
    const dev = Number(new URLSearchParams(location.search).get("ss")); if (dev >= 1 && dev <= 4) force = dev;          // 開發用：?ss=1～4 指定解析度
    const want = force || (freeze != null || reduced() ? 1 : Math.max(2, Math.min(cap, Math.ceil(Math.max(cw / W, ch / H) * dpr - 0.15))));
    if (want !== SS || cv.width !== W * want) { SS = want; cv.width = W * SS; cv.height = H * SS; }
    g.imageSmoothingEnabled = false;
  };
  fitScale();
  const q = (v) => Math.round(v * SS) / SS;          // snap to the finest step the canvas can show
  const base = () => g.setTransform(SS, 0, 0, SS, 0, 0);
  const frame = createFrame(W, H), img = new ImageData(W, H), layer = canvas();
  const balloon = balloonArt(), pg = canvas(8, 8);
  const farSrc = [towerArt(8, 74, 21), towerArt(10, 92, 25, true), towerArt(7, 64, 29), towerArt(9, 84, 33, true), towerArt(8, 70, 37), towerArt(11, 100, 41, true)];
  const towerSrc = [towerArt(50, H + 20, 3), towerArt(40, H + 20, 8), towerArt(16, H - 30, 14, true)];
  const stars = Array.from({ length: 80 }, (_, i) => ({ x: Math.round(rand(i) * W), y: Math.round(rand(i + 100) * (HORIZON - 20)), ph: rand(i + 200) * 6.28, big: i % 9 === 0 }));

  // 照時段準備好各層的圖（時段變了才重做）
  let M = null, L = null;
  function build() {
    const m = moodAt(hour ?? hourNow());
    if (M && m.key === M.key) return;
    M = toneMood(m);
    const hz = m.sky[2], far = (c, k) => mix(c, hz, k);
    L = {
      // 【新】手寫的雲海四層：越遠越接近天空色、越小越扁、飄得越慢
      seaFar: cloudOf(ART["sea-far"], m.sea.map((c) => far(c, 0.66))), seaMid: cloudOf(ART["sea-mid"], m.sea.map((c) => far(c, 0.38))),
      seaNear: cloudOf(ART["sea-near"], m.sea), seaFront: cloudOf(ART["sea-front"], m.sea.map((c, i) => mix(c, m.sea[2], i ? 0 : 0.1))),
      // 【新】遠到近：遠塔 → 淡城堡 → 高雲低雲 → 島後面的雲 → 主島後中前 → 島腳的雲 → 近處的塔
      hz, farA: [cut(ART.far, 108, 0, 42, 96), cut(ART.far, 72, 0, 36, 96)].map((c) => airy(tinted(c, m.isle), hz, 0.73, [44, 8, 0.05])), farB: airy(tinted(cut(ART.far, 72, 0, 36, 96), m.isle), hz, 0.5 + 0.18 * m.stars, [44, 8, 0.07]),
      castle: [cut(ART.far, 0, 0, 30, 28), cut(ART.far, 48, 0, 24, 31)].map((c) => airy(tinted(c, m.isle), hz, 0.32 + 0.4 * m.stars)),      // 夜裡天空暗，淡色的城堡要退更多才不會比主島亮
      hi: (() => { const c = canvas(), g = c.getContext("2d"), s = cloudOf(ART.clouds, m.sea.map((q) => far(q, 0.5))); g.drawImage(cut(s, 0, 0, 46, 14), 93, 24); g.drawImage(cut(s, 50, 0, 46, 14), 262, 31); return c; })(),
      lo: (() => { const c = canvas(), g = c.getContext("2d"), s = cloudOf(ART.clouds, m.sea.map((q) => far(q, 0.32))); g.drawImage(cut(s, 0, 18, 82, 26), 40, 66); g.drawImage(cut(s, 84, 18, 50, 16), 297, 92); return c; })(),
      behind: (() => { const s = cloudOf(ART.clouds, m.sea.map((q) => far(q, 0.3))); return [cut(s, 0, 48, 42, 20), cut(s, 46, 48, 36, 18), cut(s, 86, 48, 62, 16), cut(s, 152, 48, 26, 9)]; })(),
      front: (() => { const s = cloudOf(ART.clouds, [far(m.sea[0], 0.14), far(m.sea[1], 0.2), far(m.sea[1], 0.32)]); return [cut(s, 0, 72, 36, 9), cut(s, 40, 72, 42, 10), cut(s, 0, 86, 120, 14)]; })(),
      island: [["back", AIR.back], ["mid", AIR.mid], ["front", AIR.front]].map(([n, k]) => airy(tinted(ART["island-" + n], m.isle), hz, k, [76, 4, 0.12], SAT[n])), islandLit: airy(tinted(ART["island-lit"], "#ffffff"), hz, 0.12), towersLit: ["tower-l-lit", "tower-r-lit"].map((n) => tinted(ART[n], "#ffffff", TONE.tower)),
      small: [[0, 0, 18, 22, 0.36], [24, 0, 15, 20, 0.5], [44, 10, 10, 7, 0.3]].map(([x, y, w, h, k]) => airy(tinted(cut(ART.isles, x, y, w, h), m.isle), hz, k + 0.1, null, 0.8)),
      balloon: airy(tinted(cut(ART.isles, 80, 2, 17, 22), m.isle), hz, 0.32, null, 0.8),
      towers: ["tower-l", "tower-r"].map((n) => bake(airy(tinted(ART[n], m.isle, TONE.tower), hz, 0, null, SAT.tower), fogStrip(m.sea[0], 50, 1), H - 66 + 12)),
      shaft: shaftArt(m.orb[0]), shaftA: m.moon ? 0.1 : 0.22,
      sideIsles: [[0, 28, 34, 19], [40, 28, 30, 17]].map(([x, y, w, h]) => airy(tinted(cut(ART.isles, x, y, w, h), m.isle), hz, 0.26, null, 0.84)),
      wisp: m.sea[0],
    };
  }
  build();
  if (!art) artReady.then((a) => { if (!a) return; art = a; M = null; build(); });

  // 魔法：一次一個
  let fx = null, lastSpell = -1, shoot = null, cam = camAt;
  // 鏡頭：把接下來要畫的這一層依遠近放大（cam＝0 就是原樣）
  const depth = (z) => { const k = 1 + cam * z; g.setTransform(k * SS, 0, 0, k * SS, CX * (1 - k) * SS, CY * (1 - k) * SS); };
  const scroll = (c, x, y = 0) => { const o = ((q(x) % W) + W) % W; g.drawImage(c, -o, y); g.drawImage(c, W - o, y); };

  function draw(t, dt) {
    const m = M, bob = (sp, ph = 0) => q(Math.sin((t / sp) * Math.PI * 2 + ph) * 1.5);
    // ① 天空：三個相近的顏色之間平順漸變（2026-12-01 使用者：層次差太大、不要一條一條）
    const skyAt = (y) => { const u = Math.max(0, Math.min(1, y / (HORIZON + 10))); return u < 0.5 ? mix(m.sky[0], m.sky[1], u * 2) : mix(m.sky[1], m.sky[2], (u - 0.5) * 2); };
    base();
    { const gr = g.createLinearGradient(0, 0, 0, HORIZON + 10); gr.addColorStop(0, m.sky[0]); gr.addColorStop(0.5, m.sky[1]); gr.addColorStop(1, m.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    depth(Z.sky);
    // 星星（夜晚、清晨黃昏淡淡幾顆）
    if (m.stars > 0.02) for (const s of stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + s.ph), a = m.stars * (0.35 + 0.65 * tw) * (1 - s.y / (HORIZON * 1.3));
      if (a < 0.12 || (!s.big && m.stars < 0.5 && s.ph > 2)) continue;
      g.globalAlpha = a; g.fillStyle = s.big ? "#ffffff" : "#cfd8ff"; g.fillRect(s.x, s.y, 1, 1);
      if (s.big && tw > 0.7) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    g.globalAlpha = 1;
    // 流星（夜晚才有）：白頭、拖一條越來越淡的尾巴
    if (shoot) { shoot.t += dt; const u = shoot.t / 0.7; if (u >= 1) shoot = null; else { const x = shoot.x + u * 90, y = shoot.y + u * 38; for (let i = 0; i < 14; i++) { g.globalAlpha = (1 - i / 14) * (1 - u * 0.6) * m.stars; g.fillStyle = i < 2 ? "#ffffff" : i < 7 ? "#ffe9a0" : "#c9a0ff"; g.fillRect(q(x - i * 2.2), q(y - i * 0.93), i < 3 ? 2 : 1, 1); } g.globalAlpha = 1; } }
    // 太陽／月亮：兩階的圓＋外面一圈淡光（網點），月亮缺一角
    { const [ox, oy, r] = m.orbAt; if (oy - r < HORIZON + 30) {
        g.fillStyle = m.orb[1]; g.globalAlpha = 0.22; g.beginPath(); g.arc(ox, oy, r + 7, 0, 7); g.fill(); g.globalAlpha = 0.4; g.beginPath(); g.arc(ox, oy, r + 3, 0, 7); g.fill(); g.globalAlpha = 1;
        const disc = (x, y, rr, c) => { g.fillStyle = c; for (let dy = -rr; dy <= rr; dy++) { const w = Math.floor(Math.sqrt(rr * rr - dy * dy)); g.fillRect(x - w, y + dy, w * 2, 1); } };
        disc(Math.round(ox), Math.round(oy), r, m.orb[1]); disc(Math.round(ox) - 1, Math.round(oy) - 1, r - 2, m.orb[0]);
        if (m.moon) disc(Math.round(ox) + 4, Math.round(oy) - 3, r - 2, skyAt(oy - 3));
      } }
    // ② 遠方雲海（很慢）　③ 遠方的小島（各自輕輕浮）
    depth(Z.seaFar);
    [[58, 100, 0], [276, 90, 1]].forEach(([x, y, i]) => g.drawImage(L.farA[i], x, y));      // 【新】最遠的塔：幾乎就是天空的顏色
    scroll(L.seaFar, t * 1.2, 126); g.fillStyle = mix(m.sea[2], L.hz, 0.66); g.fillRect(-W, 153, W * 3, H);
    g.globalAlpha = 0.22; g.fillStyle = L.hz; g.fillRect(-W, 50, W * 3, H); g.globalAlpha = 1;                                        // 後面的東西全部蓋一層薄薄的空氣
    depth(Z.farIsle);
    g.drawImage(L.farB, 82, 76);                      // 【新】近一點的遠塔
    [[70, 130, 2, 1.7], [292, 116, 1, 3.1]].forEach(([x, y, i, ph]) => g.drawImage(L.small[i], x, y + bob(8, ph)));
    depth(Z.seaMid); scroll(L.seaMid, t * 2.6 + 130, 141); g.fillStyle = mix(m.sea[2], L.hz, 0.38); g.fillRect(-W, 172, W * 3, H);
    g.globalAlpha = 0.12; g.fillStyle = L.hz; g.fillRect(-W, 70, W * 3, H); g.globalAlpha = 1;
    // 一道光從上面斜斜照到主島
    g.globalAlpha = L.shaftA; g.drawImage(L.shaft, 0, 0); g.globalAlpha = 1;
    depth(Z.cloud);
    // ④ 原圖的高雲、低雲
    if (L.hi) { scroll(L.hi, t * 7); scroll(L.lo, t * 3); }
    // 熱氣球：在主島後面，從左到右飄一整輪（看不到的時候在畫面外）
    { const u = ((t + 6) % 64) / 64, x = -20 + u * (W + 40), y = 58 + Math.sin(t * 0.5) * 3 + Math.sin(u * Math.PI) * -10; g.drawImage(L.balloon, q(x), q(y) - 4); }
    // 鳥群（白天）：五隻，兩格拍翅
    if (m.birds > 0.3) { const u = ((t + 18) % LOOP) / 11; if (u < 1) for (let i = 0; i < 5; i++) { const x = q(W + 20 - u * (W + 60) + i * 9 + (i % 2) * 3), y = q(44 + i * 4 * (i % 2 ? 1 : -1) + Math.sin(t * 2 + i) * 2), up = Math.floor(t * 5 + i * 0.4) % 2; g.fillStyle = mix("#2a2f5a", m.sky[1], 0.25); g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y + (up ? -1 : 1), 1, 1); g.fillRect(x + 1, y + (up ? -1 : 1), 1, 1); g.fillRect(x - 2, y + (up ? -2 : 1), 1, 1); g.fillRect(x + 2, y + (up ? -2 : 1), 1, 1); } }
    // ⑤ 主島（原圖）＋窗戶的燈
    const iy = bob(4) + ISLAND_DY;
    // 【新】淡城堡和島後面的雲：動得比主島少
    depth(Z.cloud);
    const cy = bob(7, 0.6) * 0.6 + ISLAND_DY, sway = q(Math.sin(t * 0.13) * 4);
    g.drawImage(L.castle[0], 168, 40 + cy); g.drawImage(L.castle[1], 233, 41 + cy);
    [[110, 76], [159, 62], [230, 66], [286, 82]].forEach(([x, y], i) => g.drawImage(L.behind[i], x + sway * (i % 2 ? 0.5 : -0.5), y + cy));
    depth(Z.island);
    for (const [rx, ry, a] of [[118, 64, 0.07], [84, 46, 0.08], [54, 30, 0.1]]) { g.globalAlpha = a; g.fillStyle = m.sea[0]; g.beginPath(); g.ellipse(CX, 92 + iy, rx, ry, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    for (const c of L.island) g.drawImage(c, 143, 19 + iy);
    const lit = Math.max(0, Math.min(1, (m.lamp - 0.45) / 0.25));          // 黃昏起全亮，清晨不亮（半亮的藍配黃會髒）
    if (lit) { g.globalAlpha = lit * (0.86 + 0.08 * Math.sin(t * 1.3)); g.drawImage(L.islandLit, 143, 19 + iy); g.globalAlpha = 1; }
    g.drawImage(L.small[0], 122, 112 + bob(6, 2)); g.drawImage(L.small[2], 232, 147 + bob(5, 4));
    // 島腳前面的雲：蓋住岩石的尖端
    g.drawImage(L.front[2], 134 - sway, 122 + ISLAND_DY * 0.25 + 2); g.drawImage(L.front[0], 236 + sway * 1.5, 118 + 8); g.drawImage(L.front[1], 108 + sway * 1.5, 130 + 6);
    // ⑥ 兩側的練習小島（魔法放在這上面），跟著輕輕浮
    depth(Z.isle);
    const sideY = [bob(5, 1), bob(6, 2.4)];
    SPOTS.forEach(([x, y], i) => { const a = L.sideIsles[i]; g.drawImage(a, Math.round(x - a.width / 2), y - 18 + sideY[i]); });
    // 魔法（畫在特效自己的畫布上再疊上來）
    if (fx) {
      fx.t += dt; fx.inst.update(dt * fx.speed);
      if (fx.t >= fx.dur && !fx.stopped) { fx.stopped = true; fx.inst.stop(); }
      if (fx.inst.done() || fx.t > fx.dur + 1.2) fx = null;
      else { fx.inst.options.y = fx.y + Math.round(sideY[fx.side]); clearFrame(frame); fx.inst.draw(frame); composite(frame, img.data, null, fxPrefs.softFlash ? 0.5 : 0.9); layer.getContext("2d").putImageData(img, 0, 0); g.drawImage(layer, 0, 0); }
    }
    // ⑦ 近處的大雲（比較快），蓋住畫面下緣
    // 近景：兩側的高塔（左邊一座大的；右邊一座＋前面一根有尖頂的細塔），腳被近處的雲蓋住
    // 主島和近處的塔之間，幾片薄霧慢慢飄過
    depth(2.2);
    for (let i = 0; i < 3; i++) { const x = ((t * (3 + i * 2) + i * 170) % (W + 240)) - 120, y = 158 + i * 10; g.globalAlpha = 0.2; g.fillStyle = m.sea[0]; g.beginPath(); g.ellipse(x, y, 74 + i * 22, 5 + i * 2, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    depth(Z.tower);
    // 畫布是「蓋滿」螢幕的：比較方的螢幕（平板）左右會被裁掉 → 塔跟著看得到的範圍往內靠，才不會跑到畫面外
    const vis = cv.clientHeight ? Math.min(W, (H * cv.clientWidth) / cv.clientHeight) : W, ex = Math.round((W - vis) / 2);
    [[-10, 0], [314, 1]].forEach(([x0, i]) => {
      const x = x0 + (i === 0 ? ex : -ex);
      g.drawImage(L.towers[i], x, -12);
      if (lit) { g.globalAlpha = lit * (0.92 + 0.08 * Math.sin(t * 1.7 + i)); g.drawImage(L.towersLit[i], x, -12); g.globalAlpha = 1; }
    });
    depth(Z.seaNear);
    scroll(L.seaNear, t * 6 + 60, 150 + bob(9)); scroll(L.seaFront, t * 10, 197 + bob(7, 2)); g.fillStyle = mix(m.sea[2], "#2a2f6a", 0.13); g.fillRect(-W, 219, W * 3, 20);
    depth(Z.wisp);
    // 頁頁：每一輪從左下飛到右上一次
    { const u = ((t + 9) % LOOP) / 5; if (u < 1) { const f = pagepageFrame("idle", t % 1, 0), x = -20 + u * (W + 40), y = 150 - u * 70 + Math.sin(u * 9) * 6; pg.width = f.w; pg.height = f.h; pg.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); g.drawImage(pg, q(x), q(y)); } }
    // ⑧ 最前面：幾縷雲絲很快地橫過去、往上飄的光點
    for (let i = 0; i < 4; i++) { const sp = 14 + i * 5, x = ((t * sp + i * 137) % (W + 120)) - 60, y = 24 + i * 46 + q(Math.sin(t * 0.3 + i) * 3), len = 34 + i * 9, wx = q(W - x); g.globalAlpha = 0.16; g.fillStyle = L.wisp; g.fillRect(wx, y, len, 2); g.fillRect(wx + 6, y + 2, len - 14, 1); g.fillRect(wx + 10, y - 1, len - 22, 1); }
    g.globalAlpha = 1;
    base();
    // 進學院：最後一段整個畫面亮起來（「閃光效果：減弱」時亮得淡一點）
    if (cam > 0.55) { g.globalAlpha = Math.min(1, (cam - 0.55) / 0.4) * (fxPrefs.softFlash ? 0.6 : 1); g.fillStyle = mix(m.sea[0], "#ffffff", 0.5); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    g.fillStyle = `rgba(23,18,42,${m.dim * (1 - cam)})`; g.fillRect(0, 0, W, H);                         // 壓暗一點，字比較清楚（夜晚本來就暗，幾乎不壓）
    for (let i = 0; i < 26; i++) {
      const u = (t * (0.05 + rand(i) * 0.08) + rand(i + 7)) % 1, x = q(rand(i + 3) * W + Math.sin(t + i) * 4), y = q(H - u * 230);
      if (Math.sin(t * 3 + i) < -0.4) continue;
      g.fillStyle = i % 3 ? "#fff3b0" : "#c9b8ff"; g.fillRect(x, y, 1, 1);
    }
  }

  let t = 0, last = performance.now(), nextBuild = 30, entering = null;
  function step(dt) {
    t += dt;
    if (t > nextBuild) { nextBuild = t + 30; build(); }       // 開著不關：每半分鐘看一次時間，時段會跟著慢慢變
    // 每 6 秒一招，照火、水、冰、森、雷的順序，左右輪流；第一招在 3 秒
    const n = Math.floor((t - 3) / 10);
    if (t >= 3 && n !== lastSpell && !fx && !entering) { lastSpell = n; const S = SPELLS[n % 5], side = n % 2, [x, y] = SPOTS[side]; fx = { inst: createFx(S.mod, { ...S.opts, x, y, seed: 3 + n }), speed: S.speed, dur: S.dur, t: 0, side, y }; }
    if (!shoot && M.stars > 0.7 && Math.floor(t / 9) !== Math.floor((t - dt) / 9)) shoot = { x: 60 + rand(Math.floor(t)) * 200, y: 8 + rand(Math.floor(t) + 5) * 40, t: 0 };
    // 點了「開始」：鏡頭往前推（先慢後快），兩側的塔和雲往左右滑出去，最後整個亮起來
    if (entering) { entering.t += dt; const u = Math.min(1, entering.t / ENTER_T); cam = u * u * (3 - 2 * u) * u; if (u >= 1) { const done = entering.done; entering = null; cam = 1; draw(t, dt); done(); return; } }
    draw(t, dt);
  }
  const ENTER_T = 1.25;
  /** 播「進入學院」的鏡頭。回傳 Promise，播完才 resolve；減少動畫時馬上 resolve */
  const enter = () => new Promise((done) => { if (reduced() || entering || !cv.isConnected) return done(); entering = { t: 0, done }; setTimeout(done, (ENTER_T + 0.4) * 1000); });
  if (freeze != null) { while (t < freeze) step(1 / 30); return { enter }; }
  // 回到還沒往前飛的樣子；迴圈停了就叫醒
  const reset = () => { cam = 0; entering = null; idle = 0; if (reduced()) { draw(3, 0); return; } if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  if (reduced()) { draw(3, 0); return { enter, reset }; }
  let statN = 0, gap = 16, running = false, idle = 0, cost = 0, half = false, lastW = 0, lastH = 0, slowFor = 0;
  const tick = (now) => {
    if (!cv.isConnected) { if (!keep || ++idle > 180) { running = false; return; } last = now; return requestAnimationFrame(tick); }   // 共用的畫布：從一個畫面搬到下一個畫面的那一下先等著，不要停
    idle = 0;
    // 開場小動畫還蓋著時不畫
    if (document.querySelector("#splash:not(.out)")) { last = now; return requestAnimationFrame(tick); }
    // 2026-12-01 使用者：雲海和其他移動要順 → 不再固定每秒 30 張，跟著螢幕更新；
    //   這台裝置畫一張太久（平均超過 11 毫秒）才改成隔一張畫一次，還是太久就把畫布的解析度降一級
    if (half && !entering && now - last < 25) return requestAnimationFrame(tick);
    if (cv.clientWidth !== lastW || cv.clientHeight !== lastH) { lastW = cv.clientWidth; lastH = cv.clientHeight; fitScale(); }
    gap += (Math.min(200, now - last) - gap) * 0.05;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const c0 = performance.now();
    step(dt);
    cost += (performance.now() - c0 - cost) * 0.08;
    if (++statN % 60 === 0) cv.dataset.stat = `${SS}x ${cost.toFixed(1)}ms gap ${gap.toFixed(0)}${half ? " half" : ""}`;          // 開發用：看這台裝置畫一張要多久
    // 太吃力的兩種樣子：畫的程式本身很久（cost）→ 先改成隔一張畫；螢幕更新跟不上（gap：兩張之間平均超過 40 毫秒）→ 解析度降一級
    if (cost > 11 && !half) { half = true; cost = 6; }
    if ((cost > 11 || (gap > 40 && !document.hidden)) && SS > 1) { if (++slowFor > 120) { slowFor = 0; cost = 6; gap = 20; fitScale(SS - 1); lastW = cv.clientWidth; lastH = cv.clientHeight; } } else slowFor = 0;
    requestAnimationFrame(tick);
  };
  running = true; requestAnimationFrame(tick);
  return { enter, reset };
}

let shared = null;
/** 載入畫面、下載更新畫面、標題頁共用的那一張背景：{ cv 畫布, ctl: Promise<{ enter 往前飛, reset 回到原樣 }> } */
export function sharedTitleBg() {
  if (!shared) { const cv = canvas(); cv.className = "titlebg"; shared = { cv, ctl: titleBackground(cv, { keep: true }) }; }
  shared.ctl.then((c) => c?.reset());
  return shared;
}
