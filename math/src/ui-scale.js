// 大螢幕介面放大（2026-11-30 使用者：電腦 2560×1440 全螢幕時按鈕、字太小）
// 介面是照手機橫向（約 860×430）設計的 → 螢幕比這個大就整個等比例放大（CSS zoom），手機維持原樣。
// 最多放大 3 倍；每 0.05 一階（避免拉一點點視窗就一直變）。

const BASE_W = 860, BASE_H = 430, MAX = 3;
let cur = 1;

function apply() {
  const w = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-w")) || innerWidth;
  const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-h")) || innerHeight;
  const k = Math.max(1, Math.min(MAX, Math.floor(Math.min(w / BASE_W, h / BASE_H) * 20) / 20));
  if (k === cur && document.documentElement.style.getPropertyValue("--zoom")) return;
  cur = k;
  document.documentElement.style.setProperty("--zoom", String(k));
  document.documentElement.classList.toggle("uizoom", k > 1);
  dispatchEvent(new Event("mosu-zoom"));
}

export const uiZoom = () => cur;
export function uiScale() {
  apply();
  addEventListener("resize", () => requestAnimationFrame(apply));
}
