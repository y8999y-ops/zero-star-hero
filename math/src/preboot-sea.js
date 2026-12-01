// 一打開的載入畫面（index.html 的 #preboot）的雲海：只載 fx/cloud-sea.js 兩個小檔，網路慢時遊戲程式還在下載，雲海就先動起來。
// 時間跟 src/cloudsea.js 用同一個算法（20 ＋ 開頁後幾秒），換到真正的啟動畫面、標題頁時雲接得上，不會跳。
import { createCloudSea } from "../fx/cloud-sea.js";

const cv = document.getElementById("preboot-sea");
if (cv) {
  const sea = createCloudSea(), g = cv.getContext("2d");
  const img = new ImageData(sea.w, sea.h), px = new Uint32Array(img.data.buffer);
  const still = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();
  let last = -1e9;
  const loop = (now) => {
    if (!cv.isConnected) return;
    if (now - last >= 33) { last = now; sea.frame(20 + now / 1000, px); g.putImageData(img, 0, 0); cv.classList.add("on"); }
    if (!still) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
