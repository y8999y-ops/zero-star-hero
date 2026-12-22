// 歪瓣花（第 1 章雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/crooked-flower.js，使用者通過），動作是把手畫圖層搬位置：
//   兩隻腳輪流抬起來走、莖像鞭子一樣左右彎、頭慢半拍跟著搖、葉子上下搧、花瓣一片一片輕輕晃、染到墨水的兩瓣一直滴。
// 姿勢：idle 走路、hurt 頭往下垂＋＞＜。原點＝腳底中央。
import { drawn, Cel, eye, DROP, tick, memo } from "./_drawn.js";
import art from "./art/crooked-flower.js";

const D = drawn(art), FR = 28, OX = 29, OY = 84, TAU = Math.PI * 2;
const STEP = [0, 2, 4, 4, 2, 0, 0];                    // 抬腳的高度（7 格一步）

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", a = (f / FR) * TAU;
  const S = hurt ? 4 : Math.round(3 * Math.sin(a));                 // 頭往左右偏幾格
  const step = Math.floor(f / 7) % 2, up = hurt ? 0 : STEP[f % 7], bob = hurt ? 5 : up >= 4 ? -1 : 0;
  const bend = (y) => Math.round(S * Math.max(0, (78 - y) / 32) ** 2);
  const c = new Cel(D, { l: 8, r: 12, t: 5, b: 4 });
  c.put("左腳", { dx: step ? 0 : -Math.round(up / 2), dy: step ? 0 : -up }).put("右腳", { dx: step ? Math.round(up / 2) : 0, dy: step ? -up : 0 });
  c.put("莖", { row: (y) => [bend(y), y < 74 ? y - bob : y] });
  const leaf = hurt ? 2 : Math.round(1.4 * Math.sin(a * 2 - 1)), ld = bend(66);
  // 葉子：根部不動、葉尖上下搧
  c.put("左葉", { col: (x) => [x - ld, Math.round((leaf * Math.max(0, 24 - x + ld)) / 12) + Math.min(0, bob)] });
  c.put("右葉", { col: (x) => [x - ld, Math.round((leaf * Math.max(0, x - ld - 34)) / 12) + Math.min(0, bob)] });
  const petal = (i) => (hurt ? 1 : Math.round(0.5 + 0.5 * Math.sin(a * 2 - i * 1.25)));       // 花瓣往外 0～1 格，一片接一片
  c.put("上瓣", { dx: S, dy: bob - petal(0) + (hurt ? 3 : 0) }).put("左瓣", { dx: S - petal(1), dy: bob + (hurt ? 2 : 0) });
  c.put("左下瓣", { dx: S - petal(2), dy: bob + petal(2) }).put("右下瓣", { dx: S + petal(3), dy: bob + petal(3) });
  // 染到墨水的兩瓣：下緣那條墨水慢慢變長（重複同一排），長到底就掉一滴
  const u = (f % 14) / 14, v = ((f + 6) % 14) / 14, la = hurt ? 2 : Math.min(3, Math.floor(u * 5)), lb = hurt ? 2 : Math.min(3, Math.floor(v * 5));
  const longer = (y0, n) => (y) => [0, y > y0 + n ? y - n : y > y0 ? y0 : y];
  const [ax, ay, bx, by] = [S + petal(4), bob + (hurt ? 2 : 0), S + petal(3), bob + (hurt ? 1 : 0)];
  c.put("右上瓣", { dx: ax, dy: ay, row: longer(27, la) }).put("右下墨", { dx: bx, dy: by, row: longer(55, lb) });
  c.put("反光", { dx: ax, dy: ay, only: (x, y) => y < 34 }).put("反光", { dx: bx, dy: by, only: (x, y) => y >= 34 });
  if (!hurt && u > 0.64) c.stamp(51 + ax, 35 + Math.round((u - 0.64) * 50), DROP);
  if (!hurt && v > 0.64) c.stamp(54 + bx, 63 + Math.round((v - 0.64) * 40), DROP);
  c.put("花心", { dx: S, dy: bob });
  if (hurt) c.stamp(18 + S, 26 + bob, eye("gt", "n")).stamp(28 + S, 26 + bob, eye("lt", "n"));
  else if (f === 10 || f === 11) c.stamp(19 + S, 29 + bob, eye("shutS", "n")).stamp(28 + S, 29 + bob, eye("shutS", "n"));
  else c.put("眼", { dx: S, dy: bob });
  c.put("嘴", { dx: S, dy: bob });
  return c.smooth().finish(OX, OY);
});

export function crookedFlowerFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
