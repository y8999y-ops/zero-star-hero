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
