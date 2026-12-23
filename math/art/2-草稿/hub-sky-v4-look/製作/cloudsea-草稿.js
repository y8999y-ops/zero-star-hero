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
 *  2026-12-23 使用者：「大廳天空雲海」→ 換成手排雲瓣的大朵雲（assets/hub/sky/，稿在 art/2-草稿/hub-sky-v4-look）：
 *    高空小雲 → 遠方大積雲 → 中間雲海 → 近處雲海，越遠越接近天色、飄得越慢，層與層之間隔一層霧；每朵造型不同、沒有橫直線、沒有建築。
 *  畫布用螢幕的實際解析度（最多 3 倍），每層用小數位置貼、跟著螢幕更新，慢慢飄不會一頓一頓（2026-12-01 使用者）。
 *  getOx：大廳左右滑時給捲動量（遊戲格數），每層照遠近跟著動 */
const TILE = 840, SKY = ["#6fb0ee", "#9cc9f3", "#d4e6fa"], MIST = [226, 237, 251];
// y 圖貼在第幾列；sp 每秒飄幾格；f 跟著鏡頭動多少；fog [從第幾列開始, 幾列後到最濃, 多濃]：蓋在這一層前面
const DAY = [
  { n: "hi", y: 4, sp: 0.9, f: 0.04 },
  { n: "big", y: 0, sp: 1.5, f: 0.1, fog: [72, 44, 0.42] },
  { n: "mid", y: 60, sp: 2.6, f: 0.2, fog: [106, 30, 0.34] },
  { n: "near", y: 72, sp: 4.4, f: 0.34, fog: [130, 26, 0.3] },
];
const IMG = {};
let ready = null;
const load = async (n) => { for (let i = 0; i < 3 && !IMG[n]; i++) try { const im = new Image(); im.src = new URL(`../assets/hub/sky/${n}.png`, import.meta.url).href; await im.decode(); IMG[n] = im; } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); } };
export const skyArt = () => (ready ??= Promise.all(DAY.map((L) => load(L.n))).then(() => { if (DAY.some((L) => !IMG[L.n])) ready = null; }));
export function cloudSeaLayer(spec = "canvas.sealayer", { getOx = null } = {}) {
  const cv = el(spec, { width: 384, height: 216 }), g = cv.getContext("2d");
  let cw = 0, ch = 0, back = null, fogs = [];
  const fit = () => {
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.max(1, Math.round((cv.clientWidth || 384) * dpr)), H = Math.max(1, Math.round((cv.clientHeight || 216) * dpr)), k = Math.min(1, 1600 / H);   // 太大的螢幕：畫布最多 1600 高
    const tw = Math.round(W * k), th = Math.round(H * k);
    if (tw === cw && th === ch) return;
    cw = cv.width = tw; ch = cv.height = th; const sc = ch / 216;
    back = g.createLinearGradient(0, 0, 0, 112 * sc); SKY.forEach((c, i) => back.addColorStop(i / 2, c));
    fogs = DAY.map(({ fog }) => { if (!fog) return null; const q = g.createLinearGradient(0, fog[0] * sc, 0, (fog[0] + fog[1]) * sc), c = MIST.join(","); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(1, `rgba(${c},${fog[2]})`); return q; });
  };
  const draw = (now) => {
    fit();
    const t = 20 + now / 1000, ox = getOx?.() ?? 0, sc = ch / 216, w = Math.round(TILE * sc);
    g.imageSmoothingEnabled = false; g.fillStyle = back; g.fillRect(0, 0, cw, ch);
    DAY.forEach((L, i) => {
      const im = IMG[L.n]; if (!im) return;
      let x = Math.round(((((-(t * L.sp + ox * L.f)) % TILE) + TILE) % TILE) * sc) - w;                      // 位置取到螢幕像素：移動很細、不糊
      for (; x < cw; x += w) if (x + w > 0) g.drawImage(im, x, Math.round(L.y * sc), w, Math.round(im.height * sc));
      if (fogs[i]) { g.fillStyle = fogs[i]; g.fillRect(0, Math.floor(L.fog[0] * sc), cw, ch); }
    });
  };
  let started = false, done = false;                         // 減少動畫：圖載好之後畫一張不動的
  const loop = (now) => {
    if (!cv.isConnected) { if (started) return; } else { started = true; if (!done) draw(now); }
    if (!done) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  skyArt().then(() => { if (reduced()) { if (cv.isConnected) draw(performance.now()); done = true; } });
  return cv;
}
