// 碎晶蟲（分晶溫室雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/crystal-bug.js，使用者通過），動作是把手畫圖層搬位置：
//   一節一節拱起來往前爬（波浪從尾巴傳到頭），拱起來的那一節腳離地；觸角前後擺、兩顆晶球慢半拍。
// 姿勢：idle 爬、hurt 縮成一團往後彈＋＞。原點＝腳底中央。
import { drawn, Cel, eye, tick, memo } from "./_drawn.js";
import art from "./art/crystal-bug.js";

const D = drawn(art), FR = 24, OX = 52, OY = 72, TAU = Math.PI * 2;
// 每一節：圖層、腳在哪幾欄（從頭到尾）
const SEG = [[["頭"], 10, 25], [["第二節", "小墨"], 26, 41], [["第三節"], 45, 60], [["第四節", "大墨"], 64, 80], [["尾節"], 83, 98]];

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", a = (f / FR) * TAU;
  // 波浪：尾巴先拱、傳到頭。拱起來往上 0～5 格、同時往前擠 1 格
  const at = (i) => { if (hurt) return [i * -4 + 6, i === 0 ? 1 : -3 - (i % 2) * 2]; const s = Math.sin(a - (4 - i) * 0.95); return [Math.round(-1.2 * Math.cos(a - (4 - i) * 0.95)), -Math.max(0, Math.round(5 * s))]; };
  const c = new Cel(D, { l: 6, r: 6, t: 9, b: 1 });
  for (let i = 4; i >= 1; i--) { const [dx, dy] = at(i); c.put(SEG[i][0][0], { dx, dy }); }
  for (let i = 4; i >= 1; i--) { const [dx, dy] = at(i); if (SEG[i][0][1]) c.put(SEG[i][0][1], { dx, dy }); }
  const [hx, hy0] = at(0), hy = Math.round(hy0 * 0.6), sway = hurt ? 4 : Math.round(2 * Math.sin(a - 0.6)), late = hurt ? 5 : Math.round(2 * Math.sin(a - 1.3));
  c.put("觸角", { dx: hx, dy: hy, row: (y) => [Math.round((sway * Math.max(0, 27 - y)) / 17), y] });
  // 晶球跟著觸角的尖端：左邊那顆低、右邊那顆高
  c.put("晶球", { dx: hx + late, dy: hy, only: (x, y) => x < 16 }).put("晶球", { dx: hx + late, dy: hy, only: (x, y) => x >= 16 });
  c.put(["頭", "觸角根"], { dx: hx, dy: hy });
  if (hurt) c.stamp(14 + hx, 37 + hy, eye("gt", "n"));
  else if (f === 15 || f === 16) c.stamp(13 + hx, 41 + hy, eye("shut", "n"));
  else c.put("眼", { dx: hx, dy: hy });
  c.put("嘴", { dx: hx, dy: hy });
  // 腳：拱起來的那一節，腳跟著離地
  SEG.forEach(([, x0, x1], i) => { const [dx, dy] = i ? at(i) : [hx, hy]; c.put("腳", { dx, dy, only: (x) => x >= x0 && x <= x1 }); });
  return c.smooth().finish(OX, OY);
});

export function crystalBugFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
