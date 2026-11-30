// 畫面大小固定（2026-11-30 使用者：手機叫出上面、下面的狀態列時畫面會亂跳）
// 全螢幕時從邊緣滑出系統列，瀏覽器會把畫面縮小一點 → 遊戲跟著重新排版、亂跳。
// 改成像一般手機遊戲：同一個方向（橫／直）時，畫面「小一點點」（15% 以內）就當作系統列蓋在上面，遊戲大小不變；
// 變大、轉方向、或縮很多（分割畫面、跳出鍵盤）才跟著改。只在觸控裝置上做，電腦拉視窗照常跟著變。

const touchy = matchMedia("(pointer: coarse)").matches;
const SHRINK_OK = 0.15;
let cur = null;

function apply() {
  const w = innerWidth, h = innerHeight, o = w >= h ? "land" : "port";
  const keep = cur && cur.o === o && w <= cur.w && h <= cur.h && w >= cur.w * (1 - SHRINK_OK) && h >= cur.h * (1 - SHRINK_OK);
  if (!keep) cur = { w, h, o };
  const s = document.documentElement.style;
  s.setProperty("--app-w", `${cur.w}px`);
  s.setProperty("--app-h", `${cur.h}px`);
}

export function stableViewport() {
  if (!touchy) return;
  document.documentElement.classList.add("stablevp");
  apply();
  addEventListener("resize", apply);
  screen.orientation?.addEventListener?.("change", () => setTimeout(apply, 50));
}
