// 家園的像素圖（企劃書 8b.2）：壁紙、地板、床、窗、陽台門、獎盃架、畫框、數晶盆栽、食盆、愛心、陽台的風景。
// 2026-12-23 使用者：「全部通過」→ 全部換成逐格手畫的圖（assets/home/，原稿 art/2-草稿/室內/room-*-v4-look）。
//   房間座標 320×180，圖的 1 個像素＝房間 1 格，畫布放大成整數倍；每件最多 16 色，陽台前景 21 色。
//   陽台外面的天空、雲海、浮島、熱氣球是標題頁那一套（assets/title/，title-bg.js 本來就會載好），照離鏡頭的遠近變淡、慢慢飄。
import { titleArt, titleLayer, airy, cut } from "./scenes/title-bg.js";

const WALL_IDS = ["cream", "star", "mint", "pink", "wood"], FLOOR_IDS = ["wood", "check", "grass", "stone", "rug"];
const NAMES = ["bed", "window", "door", "trophy-on", "trophy-off", "frame", "balcony", "heart", "z",
  ...WALL_IDS.map((i) => `wall-${i}`), ...FLOOR_IDS.map((i) => `floor-${i}`),
  ...["e", 0, 1, 2, 3, 4].map((i) => `pot-${i}`), ...["e", "cookie", "jelly", "cake"].map((i) => `bowl-${i}`)];
/** @type {Record<string, HTMLCanvasElement>} */
const ART = {};
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const BLANK = {};                                  // 圖載不到時的空白（大小照原本的，位置和點擊範圍才不會跑掉）
const SIZE = { bed: [100, 58], window: [66, 50], door: [36, 60], frame: [42, 34], "trophy-on": [60, 28], "trophy-off": [60, 28], pot: [40, 56], bowl: [28, 21], heart: [11, 10], z: [10, 10] };
const art = (n) => ART[n] ?? (BLANK[n] ??= canvas(...(SIZE[n] ?? SIZE[n.split("-")[0]] ?? [1, 1])));
async function load(n) {
  for (let i = 0; i < 3 && !ART[n]; i++) try {
    const im = new Image(); im.src = new URL(`../assets/home/${n}.png`, import.meta.url).href; await im.decode();
    const c = canvas(im.width, im.height); c.getContext("2d").drawImage(im, 0, 0); ART[n] = c;
  } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
}
/** 進房間前先載好（約 30 KB）；失敗的下次進來再試 */
export const homeArt = () => Promise.all([...NAMES.filter((n) => !ART[n]).map(load), titleArt()]);

// ── 壁紙（牆 0～72，含上面的壓條、下面的護牆板）、地板（72～180） ──
export const FLOOR_Y = 72;
export const drawWall = (c, id) => c.drawImage(art(`wall-${WALL_IDS.includes(id) ? id : "cream"}`), 0, 0);
export const drawFloor = (c, id) => c.drawImage(art(`floor-${FLOOR_IDS.includes(id) ? id : "wood"}`), 0, FLOOR_Y);
// 選單上的小方塊：從整張圖切一塊看得出花樣的地方（左上角）
const CROP = { "wall-cream": [88, 8], "wall-star": [92, 8], "wall-mint": [24, 14], "wall-pink": [48, 8], "wall-wood": [92, 8], "floor-wood": [86, 38], "floor-check": [70, 38], "floor-grass": [114, 38], "floor-stone": [90, 38], "floor-rug": [157, 39] };
export function swatch(kind, id) {
  const c = canvas(48, 30), n = `${kind}-${id}`, [x, y] = CROP[n] ?? [0, 8];
  c.getContext("2d").drawImage(art(n), -x, -y);
  return c;
}

export const bed = () => art("bed");
export const windowArt = () => art("window");
export const doorArt = () => art("door");
export const frameArt = () => art("frame");
export const heartArt = () => art("heart");
export const zArt = () => art("z");
/** 獎盃架：打倒的王＝金獎盃，沒打倒是石頭色的空杯（兩張圖一座一座拼：第 i 座在 x 2＋11i，寬 10） */
const trophies = new Map();
export function trophyArt(won) {
  const key = won.map(Number).join(""), on = art("trophy-on"), off = art("trophy-off");
  if (!trophies.has(key)) {
    const c = canvas(off.width, off.height), g = c.getContext("2d"); g.drawImage(off, 0, 0);
    won.forEach((w, i) => { if (w) { g.clearRect(2 + i * 11, 0, 10, 18); g.drawImage(on, 2 + i * 11, 0, 10, 18, 2 + i * 11, 0, 10, 18); } });
    if (!ART["trophy-on"] || !ART["trophy-off"]) return c;
    trophies.set(key, c);
  }
  return trophies.get(key);
}
/** 數晶盆栽：0 種子、1 嫩芽、2 兩片葉子、3 花苞、4 開花結數晶果實；-1 空盆 */
export const plantArt = (stage) => art(`pot-${stage < 0 ? "e" : stage}`);
/** 寵物食盆（有食物時看得到食物） */
export const bowlArt = (food) => art(`bowl-${food ?? "e"}`);

// ── 陽台的風景：後面是標題頁的天空，前面是石牆、石欄杆、木地板、藤蔓 ──
const SKY = ["#74b9f4", "#8fc6f2", "#b4d8f4"];
let far = null;
function farLayers() {
  if (far) return far;
  const T = titleLayer, hz = SKY[2], a = (n, x, y, w, h, k) => airy(cut(T(n), x, y, w, h), hz, k), all = (n, k) => airy(T(n), hz, k);
  const L = { towerA: a("far", 108, 0, 42, 96, 0.73), towerB: a("far", 72, 0, 36, 96, 0.62), hi1: a("clouds", 0, 0, 46, 14, 0.4), hi2: a("clouds", 50, 0, 46, 14, 0.4), big: a("clouds", 0, 18, 82, 26, 0.18), mid: a("clouds", 84, 18, 50, 16, 0.25),
    seaFar: all("sea-far", 0.6), seaMid: all("sea-mid", 0.34), seaNear: all("sea-near", 0.1),
    isle: a("isles", 0, 28, 34, 19, 0.2), tree: a("isles", 0, 0, 18, 22, 0.24), house: a("isles", 24, 0, 15, 20, 0.34), tiny: a("isles", 44, 10, 10, 7, 0.45), balloon: a("isles", 80, 2, 17, 22, 0.3) };
  if (T("sea-near")?.width > 1 && T("isles")?.width > 1) far = L;          // 標題頁的圖還沒載到就下一格再試
  return L;
}
/** t＝秒；k＝畫布一格是幾個螢幕像素（移動取到螢幕像素，慢慢飄才不會一格一格跳） */
export function drawBalcony(c, W, H, t = 0, k = 1) {
  const L = farLayers(), q = (v) => Math.round(v * k) / k, bob = (s, ph) => q(Math.sin((t / s) * Math.PI * 2 + ph) * 1.5);
  const g = c.createLinearGradient(0, 0, 0, 96); SKY.forEach((s, i) => g.addColorStop(i / 2, s)); c.fillStyle = g; c.fillRect(0, 0, W, 106);
  const drift = (im, x, y, v) => { const w = W + 100; c.drawImage(im, q(((((x + t * v + 90) % w) + w) % w) - 90), y); };           // 從左飄到右，出去再從左邊進來
  const sea = (im, x, y) => { const w = im.width; if (w < 2) return; const o = q(((x % w) + w) % w); c.drawImage(im, -o, y); if (w - o < W) c.drawImage(im, w - o, y); };
  c.drawImage(L.towerA, 284, 10); c.drawImage(L.towerB, 66, 18);
  drift(L.hi1, 178, 6, 1.2); drift(L.hi2, 58, 12, 1.2);
  sea(L.seaFar, 30 + t * 0.6, 58);
  c.drawImage(L.tiny, 236, 54 + bob(9, 3)); drift(L.balloon, 150, 12 + bob(11, 0), 2);
  drift(L.big, 86, 34, 2.2); drift(L.mid, 228, 24, 1.7);
  sea(L.seaMid, 120 + t * 1.3, 70);
  c.drawImage(L.isle, 262, 44 + bob(8, 1)); c.drawImage(L.tree, 206, 30 + bob(7, 2.2)); c.drawImage(L.house, 182, 50 + bob(8, 4));
  sea(L.seaNear, 60 + t * 2.4, 80);
  c.drawImage(art("balcony"), 0, 0);
}
