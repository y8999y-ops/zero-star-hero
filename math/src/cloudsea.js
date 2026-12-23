// 雲海背景的畫布（fx/cloud-sea.js 畫的）：標題頁、啟動畫面、更新畫面共用。
// 時間用同一個時鐘，從啟動畫面換到標題頁時雲不會跳回原點；減少動畫時只畫一張不動的。
import { el } from "./ui.js";
import { reduced } from "./motion.js";
import { createCloudSea } from "../fx/cloud-sea.js";

let sea = null;
export function cloudSeaCanvas(spec = "canvas.seabg") {
  sea ??= createCloudSea();
  const cv = el(spec, { width: sea.w, height: sea.h });
  const g = cv.getContext("2d");
  const img = new ImageData(sea.w, sea.h), px = new Uint32Array(img.data.buffer);
  const draw = (now) => { sea.frame(20 + now / 1000, px); g.putImageData(img, 0, 0); };
  draw(performance.now());
  if (reduced()) return cv;
  let last = 0;
  const loop = (now) => {
    if (!cv.isConnected && now - last > 1000) return;           // 畫面換掉了就停
    if (now - last >= 33) { last = now; draw(now); }            // 30 張／秒就夠順
    requestAnimationFrame(loop);
  };
  requestAnimationFrame((now) => { last = now; requestAnimationFrame(loop); });
  return cv;
}

/** 大廳、花園戰鬥的天空＋雲（白天）。
 *  2026-12-23 使用者：「大廳天空雲海」→ 換成手排雲瓣的大朵雲（assets/hub/sky/，稿在 art/2-草稿/ 的 hub-sky-v4-look）：
 *    高空小雲 → 遠方大積雲 → 中間雲海 → 近處雲海，越遠越接近天色、飄得越慢，層與層之間隔一層霧；每朵造型不同、沒有橫直線、沒有建築。
 *  畫布用螢幕的實際解析度（最多 3 倍），每層用小數位置貼、跟著螢幕更新，慢慢飄不會一頓一頓（2026-12-01 使用者）。
 *  getOx：大廳左右滑時給捲動量（遊戲格數），每層照遠近跟著動 */
const TILE = 840, SKY = ["#6fb0ee", "#9cc9f3", "#d4e6fa"], MIST = [226, 237, 251];
// y 圖貼在第幾列；to 畫到第幾列就好（下面被前一層蓋住）；sp 每秒飄幾格；f 跟著鏡頭動多少；fog [從第幾列開始, 幾列後到最濃, 多濃]：蓋在這一層前面
const DAY = [
  { n: "hi", y: 4, sp: 0.9, f: 0.04 },
  { n: "big", y: 0, sp: 1.5, f: 0.1, fog: [72, 44, 0.42] },
  { n: "mid", y: 60, to: 142, sp: 2.6, f: 0.2, fog: [106, 30, 0.34] },
  { n: "near", y: 72, sp: 4.4, f: 0.34, fog: [130, 26, 0.3] },
];
const IMG = {};
let ready = null, baked = null;
const load = async (n) => { for (let i = 0; i < 3 && !IMG[n]; i++) try { const im = new Image(); im.src = new URL(`../assets/hub/sky/${n}.png`, import.meta.url).href; await im.decode(); IMG[n] = im; } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); } };
export const skyArt = () => (ready ??= Promise.all(DAY.map((L) => load(L.n))).then(() => { if (DAY.some((L) => !IMG[L.n])) ready = null; }));
// 霧只跟第幾列有關、而且蓋在後面所有東西上 → 先把「這一層前面的每一層霧」烤進圖裡，畫的時候只要貼圖（每一格都重蓋三層霧，慢手機會慢一倍）
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function mist(g, w, h, y0, from) {
  g.globalCompositeOperation = "source-atop";
  for (const { fog } of DAY.slice(from)) if (fog) for (let y = 0; y < h; y++) { const a = Math.min(1, Math.max(0, (y + y0 + 0.5 - fog[0]) / fog[1])) * fog[2]; if (a > 0) { g.fillStyle = `rgba(${MIST.join(",")},${a})`; g.fillRect(0, y, w, 1); } }
}
function bake() {
  if (baked) return baked;
  const sky = canvasOf(1, 216), s = sky.getContext("2d"), q = s.createLinearGradient(0, 0, 0, 112); SKY.forEach((c, i) => q.addColorStop(i / 2, c)); s.fillStyle = q; s.fillRect(0, 0, 1, 216); mist(s, 1, 216, 0, 0);
  const layers = DAY.map((L, i) => { const im = IMG[L.n]; if (!im) return null; const h = Math.min(im.height, (L.to ?? 216) - L.y), c = canvasOf(im.width, h), g = c.getContext("2d"); g.drawImage(im, 0, 0); mist(g, c.width, h, L.y, i); return c; });
  const out = { sky, layers };
  if (layers.every(Boolean)) baked = out;
  return out;
}
export function cloudSeaLayer(spec = "canvas.sealayer", { getOx = null } = {}) {
  const cv = el(spec, { width: 384, height: 216 }), g = cv.getContext("2d", { alpha: false });
  let cw = 0, ch = 0, lag = 0, heldAt = null;      // hold：戰鬥放招時雲先停住（畫面正暗、看不出來），把力氣留給魔法；放完從停住的地方接著飄
  const fit = () => {
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.max(1, Math.round((cv.clientWidth || 384) * dpr)), H = Math.max(1, Math.round((cv.clientHeight || 216) * dpr)), k = Math.min(1, 1600 / H);   // 太大的螢幕：畫布最多 1600 高
    const tw = Math.round(W * k), th = Math.round(H * k);
    if (tw !== cw || th !== ch) { cw = cv.width = tw; ch = cv.height = th; }
  };
  const draw = (now, ox) => {
    fit();
    const A = bake(), t = 20 + (now - lag) / 1000, sc = ch / 216, w = Math.round(TILE * sc);
    g.imageSmoothingEnabled = false; g.drawImage(A.sky, 0, 0, cw, ch);
    DAY.forEach((L, i) => {
      const im = A.layers[i]; if (!im) return;
      let x = Math.round(((((-(t * L.sp + ox * L.f)) % TILE) + TILE) % TILE) * sc) - w;                      // 位置取到螢幕像素：移動很細、不糊
      for (; x < cw; x += w) if (x + w > 0) g.drawImage(im, x, Math.round(L.y * sc), w, Math.round(im.height * sc));
    });
  };
  // 沒有滑動時一秒畫 30 次就夠：最快的雲每秒走二十幾個螢幕像素，每次還是只移動一點點；正在滑就跟著螢幕每一張都畫
  // 減少動畫：雲不飄、滑動時也不跟著動，只在圖載好、畫面大小變了的時候重畫一張
  let started = false, last = -99, lastOx = null, still = "";
  const loop = (now) => {
    if (!cv.isConnected) { if (started) return; }
    else {
      started = true;
      if (cv.hold) { heldAt ??= now; requestAnimationFrame(loop); return; }
      if (heldAt != null) { lag += now - heldAt; heldAt = null; }
      if (reduced()) { const k = `${cv.clientWidth}×${cv.clientHeight}`; if (k !== still) { draw(0, 0); still = baked ? k : ""; } }
      else { const ox = getOx?.() ?? 0; still = ""; if (ox !== lastOx || now - last > 30) { last = now; lastOx = ox; draw(now, ox); } }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  skyArt();
  return cv;
}
