// 墨水滴（第 1 章雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/ink-drop.js，使用者通過），動作是把手畫圖層搬位置：
//   壓低 → 跳起來（身體拉長、勾勾慢半拍甩過去）→ 落地壓扁、旁邊兩滴墨水濺開 → 彈回來；跳兩下眨一次眼。
// 姿勢：idle 原地跳、hurt 壓扁＋＞＜。原點 (ox, oy)＝腳底中央。
import { drawn, Cel, rowMap, colMap, eye, tick, memo } from "./_drawn.js";
import art from "./art/ink-drop.js";

const D = drawn(art), FR = 28, OX = 30, OY = 63;
//          壓低     跳起來拉長              落地          彈回來
const HOP = [2, 4, -2, -3, -2, -1, 0, -1, 5, 4, 2, -1, 0, 0];      // 身體矮幾格（負的＝拉長）
const LIFT = [0, 0, 5, 12, 16, 17, 14, 7, 0, 0, 0, 0, 0, 0];       // 離地幾格
const TIP = [0, 1, 2, 2, 1, 0, -1, -2, -2, 0, 1, 1, 0, 0];         // 勾勾往哪邊甩
const CUT = [52, 27, 54, 29, 50, 31];                              // 變矮時抽掉哪幾排（避開眼睛、嘴巴）

const frame = memo((pose, f) => {
  const k = f % 14, hurt = pose === "hurt", sq = hurt ? 6 : HOP[k], lift = hurt ? 0 : LIFT[k], tip = hurt ? 2 : TIP[k];
  const rows = rowMap(D.h, sq >= 0 ? { cut: CUT.slice(0, sq) } : { dup: CUT.slice(0, -sq) });
  // 身體最底一排固定在地上：抽掉或重複的那幾排在身體裡，水灘不動
  const cols = colMap(9, 42, sq >= 4 ? 2 : sq >= 2 ? 1 : sq <= -2 ? -1 : 0);
  const from = (x, y) => { const sy = rows(y); return [cols(x) - (sy < 19 ? Math.round((tip * (19 - sy)) / 15) : 0), sy]; };
  const c = new Cel(D, { l: 6, r: 6, t: 22, b: 1 });
  const fy = rows.move(38) - lift, splash = !hurt && (k === 8 || k === 9) ? 2 : hurt ? 3 : 0;
  c.put("身體", { dy: -lift, from });
  // 離地時底下鼓起來一點（站著的時候這裡被水灘蓋住）
  if (lift) c.stamp(17, 58 - lift, ["IIIIIIiiiiiiiiiiiiiddddddd"]).stamp(21, 59 - lift, ["IIIiiiiiiiidddddd"]);
  c.put("水灘").put("左墨點", { dx: -splash, dy: -splash }).put("右墨點", { dx: splash, dy: -splash });
  c.put(["反光", "小反光", "勾子反光", "右下反光"], { dy: -lift, from }).put("水灘反光");
  if (hurt) c.stamp(12, 34 + fy, eye("gt", "w")).stamp(22, 34 + fy, eye("lt", "w"));
  else if (f === 24 || f === 25) c.stamp(10, 37 + fy, eye("shutS", "w")).stamp(21, 37 + fy, eye("shut", "w"));
  else c.put("眼", { dy: fy });
  c.put("嘴", { dy: fy });
  return c.smooth().finish(OX, OY);
});

export function inkDropFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
