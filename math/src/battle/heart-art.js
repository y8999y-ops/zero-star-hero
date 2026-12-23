// 魔力愛心碎成兩半的圖（2026-12-24）。
// 以前用 CSS 把愛心剪成兩半再放大、加陰影：第一次播放瀏覽器要現場準備，每場第一次答錯整個畫面會停 0.4～0.6 秒。
// 改成先畫好三張小圖（左半、右半、閃一下的白愛心），播放時只移動圖片，樣子跟原本一樣。
const HEART = [[50, 100], [0, 40], [15, 5], [50, 25], [85, 5], [100, 40]], CUT = [[50, 25], [56, 45], [44, 62], [54, 80], [50, 100]];
const LEFT = [[50, 100], [0, 40], [15, 5], ...CUT.slice(0, -1)], RIGHT = [[50, 100], [100, 40], [85, 5], ...CUT.slice(0, -1)];
/** 圖比愛心每邊多 3 點（放黑框），K＝畫細幾倍 */
const W = 27, H = 24, PAD = 3, K = 3;
function draw(shape, white = false) {
  const c = document.createElement("canvas"); c.width = (W + PAD * 2) * K; c.height = (H + PAD * 2) * K; const g = c.getContext("2d"); g.scale(K, K); g.translate(PAD, PAD);
  g.beginPath(); shape.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"]((x / 100) * W, (y / 100) * H)); g.closePath(); g.lineJoin = "round"; g.strokeStyle = "#11102e"; g.lineWidth = 2.4;
  g.save(); g.translate(0, 1.6); g.stroke(); g.restore(); g.stroke();      // 黑框＋往下一點點的影子
  if (white) g.fillStyle = "#fff"; else { const r = g.createRadialGradient(W * 0.32, H * 0.3, 0, W * 0.32, H * 0.3, 24); for (const [k, v] of [[0, "#ffd0da"], [0.14, "#ffd0da"], [0.15, "#ff5a7a"], [0.62, "#ff5a7a"], [0.63, "#d8304f"], [1, "#d8304f"]]) r.addColorStop(+k, String(v)); g.fillStyle = r; }
  g.fill(); return `url(${c.toDataURL()})`;
}
let made = null;
/** 三張圖：左半、右半、整顆白的 */
export const heartArt = () => (made ??= { left: draw(LEFT), right: draw(RIGHT), white: draw(HEART, true) });
