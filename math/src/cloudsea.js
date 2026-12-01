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

/** 大廳、花園戰鬥的天空＋雲海（白天版，2026-12-01 使用者：遊戲裡的天空也要雲海、背景建築取消）。
 *  2026-12-01 使用者：雲海要順、不要一頓一頓 → 畫布用螢幕的實際解析度（最多 3 倍），每層雲各自一張、用小數位置貼，
 *  每一張畫面都更新（跟著螢幕），雲可以一次移動不到一格。像素圖本身不變（一格還是一格，只是位置更細）。
 *  getOx：大廳左右滑時給捲動量（遊戲格數），每層照遠近跟著動 */
const canvasOf = (px, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const im = new ImageData(w, h); new Uint32Array(im.data.buffer).set(px); c.getContext("2d").putImageData(im, 0, 0); return c; };
export function cloudSeaLayer(spec = "canvas.sealayer", { theme = "day", sky = true, getOx = null } = {}) {
  const cv = el(spec, { width: 384, height: 216 });
  const g = cv.getContext("2d");
  let s = null, art = null, cw = 0, ch = 0;
  const fit = () => {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const W = Math.max(1, Math.round((cv.clientWidth || 384) * dpr)), H = Math.max(1, Math.round((cv.clientHeight || 216) * dpr));
    const k = Math.min(1, 1600 / H);                                  // 太大的螢幕：畫布最多 1600 高（夠細了）
    const tw = Math.round(W * k), th = Math.round(H * k);
    if (tw !== cw || th !== ch) { cw = cv.width = tw; ch = cv.height = th; }
    const w = Math.round((216 * (cv.clientWidth || 384)) / (cv.clientHeight || 216));
    if (s && Math.abs(s.w - w) < 2) return;
    s = createCloudSea({ w, theme, sky });
    const P = s.parts;
    art = {
      sky: canvasOf(P.sky, s.w, s.h),
      layers: P.layers.map((L) => ({ ...L, c: canvasOf(L.px, s.w, s.h), fogC: L.fog ? (() => {
        const f = document.createElement("canvas"); f.width = 1; f.height = s.h; const fg = f.getContext("2d");
        L.fog.forEach((a, y) => { if (a > 0) { fg.fillStyle = `rgba(${P.mist[0]},${P.mist[1]},${P.mist[2]},${a})`; fg.fillRect(0, y, 1, 1); } });
        return f;
      })() : null })),
      wisps: P.wisps.map((w) => ({ ...w, c: canvasOf(w.px, w.w, w.h) })),
    };
  };
  const draw = (now) => {
    fit();
    const t = 20 + now / 1000, ox = getOx?.() ?? 0, W = s.w, sc = ch / s.h;
    g.imageSmoothingEnabled = false;
    g.drawImage(art.sky, 0, 0, cw, ch);
    // 用「每一層的小數位置 × 放大倍數」再四捨五入到螢幕像素：移動很細、不糊
    const tile = (img, x, y, w, h) => {
      let dx = ((x % W) + W) % W;
      for (let k = -1; k <= 1; k++) { const X = Math.round((dx + k * W) * sc); if (X + w * sc > 0 && X < cw) g.drawImage(img, X, Math.round(y * sc), Math.round(w * sc), Math.round(h * sc)); }
    };
    for (const w of art.wisps) tile(w.c, w.x - t * w.sp - ox * 0.05, w.y, w.w, w.h);
    for (const L of art.layers) {
      const o = t * L.sp + ox * L.f;
      tile(L.c, -o, 0, W, s.h);
      if (L.fogC) g.drawImage(L.fogC, 0, 0, 1, s.h, 0, 0, cw, ch);
    }
  };
  let started = false, drawn = false;
  const loop = (now) => {
    if (!cv.isConnected) { if (started) return; }
    else { started = true; if (!(reduced() && drawn)) { draw(now); drawn = true; } }
    if (!(reduced() && drawn)) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return cv;
}
