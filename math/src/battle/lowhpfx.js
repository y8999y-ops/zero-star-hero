// 低血量警告——從《零星勇者》game/src/lowhpfx.js 搬來改的（2026-12-01）。
//   只剩 1 顆魔力愛心時：畫面四角往暗紅染（兩階、用抖動網點過渡，不用柔邊漸層，保持像素感），跟著心跳一下一下脈動。
// 跟原版的差別：原版直接改畫面上的顏色；魔數學院的背景是另外幾層圖，所以這裡畫成一張半透明的圖層疊上去（算好的存起來重複用）。
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const RED = [[160, 18, 26], [86, 6, 14]];   // 外圈、最角落
const cache = new Map();
/** 回傳一張 W×H 的 canvas。danger＝0～1（越大紅得越往中間）、pulse＝0～1 的脈動（剛跳的瞬間 1，慢慢退） */
export function lowHpLayer(W, H, danger, pulse) {
  const q = Math.round(pulse * 6), key = `${W}x${H}:${danger}:${q}`;
  let c = cache.get(key);
  if (c) return c;
  pulse = q / 6;
  c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H), D = new Uint32Array(img.data.buffer);
  const reach = Math.max(0.6, 0.93 - 0.22 * danger - 0.1 * pulse), amt = 0.3 + 0.3 * danger + 0.4 * pulse, cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / cx, dy = (y - cy) / (H / 2), d = Math.sqrt(dx * dx * 0.7 + dy * dy) / Math.sqrt(1.7) * 1.3;
    const v = (d - reach) / (1 - reach) * amt;
    if (v <= 0) continue;
    const th = BAYER[((y & 3) << 2) | (x & 3)] / 16, step = v > 0.82 + th * 0.18 ? 2 : v > th ? 1 : 0;
    if (!step) continue;
    const [r, gg, b] = RED[step - 1], a = Math.round((step === 1 ? 0.38 : 0.62) * 255);
    D[y * W + x] = ((a << 24) | (b << 16) | (gg << 8) | r) >>> 0;
  }
  g.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}
/** 心跳的脈動曲線：phase 0～1 一拍；兩下（咚、咚）各一個快速上升、慢慢退的尖峰 */
export function beat(phase) {
  const p1 = phase < 0.5 ? Math.exp(-phase * 14) : 0, p2 = phase > 0.18 && phase < 0.7 ? 0.6 * Math.exp(-(phase - 0.18) * 14) : 0;
  return Math.min(1, p1 + p2);
}
