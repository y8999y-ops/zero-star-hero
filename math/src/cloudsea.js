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

/** 只有雲的一層（白天版），疊在大廳、花園戰鬥的天空圖上（2026-12-01 使用者：遊戲裡的天空也要雲海）。
 *  畫布高 216、寬照實際比例（像素是正方形）；畫面大小變了就重新產生。getOx：大廳左右滑時給捲動量（遊戲格數） */
//  sky：true＝連天空一起畫（2026-12-01 使用者：背景建築取消 → 天空不用原圖了）
export function cloudSeaLayer(spec = "canvas.sealayer", { theme = "day", sky = false, getOx = null } = {}) {
  const cv = el(spec, { width: 384, height: 216 });
  const g = cv.getContext("2d");
  let s = null, img = null, px = null;
  const fit = () => {
    const w = Math.round((216 * (cv.clientWidth || 384)) / (cv.clientHeight || 216));
    if (s && Math.abs(s.w - w) < 2) return;
    s = createCloudSea({ w, theme, sky });
    cv.width = s.w; img = new ImageData(s.w, s.h); px = new Uint32Array(img.data.buffer);
  };
  const draw = (now) => { fit(); s.frame(20 + now / 1000, px, getOx?.() ?? 0); g.putImageData(img, 0, 0); };
  let last = 0, started = false;
  const loop = (now) => {
    if (!cv.isConnected) { if (started) return; }
    else { started = true; if (now - last >= 50 || reduced() && !last) { last = now; draw(now); } }   // 20 張／秒（雲很慢，夠順）
    if (!(reduced() && last)) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return cv;
}
