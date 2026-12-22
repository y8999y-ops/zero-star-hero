// 塗鴉蝙蝠（圖書館、鐘塔、禁書庫雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/doodle-bat.js，使用者通過），動作是把手畫圖層搬位置：
//   翅膀從身體那端開始一欄一欄錯開＝往上舉、往下拍；往下拍的時候身體往上一點、耳朵慢半拍；偶爾滴一滴墨水。
// 姿勢：idle 拍翅膀、hurt 翅膀垂下來＋＞＜。原點＝腳下地面（牠飛在空中）。
import { drawn, Cel, eye, DROP, tick, memo } from "./_drawn.js";
import art from "./art/doodle-bat.js";

const D = drawn(art), FR = 32, OX = 48, OY = 86, TAU = Math.PI * 2;
//            舉高 ───→ 用力往下拍 → 慢慢收上來
const WING = [-13, -10, 3, 12, 13, 9, 1, -8];

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", k = f % 8, w = hurt ? 15 : WING[k];
  const by = hurt ? 4 : Math.round(3 * Math.sin((f / FR) * TAU)) + [1, 1, 0, -2, -2, -1, 0, 1][k];
  const ear = hurt ? 2 : [0, -1, -1, 0, 1, 1, 0, 0][k];
  const c = new Cel(D, { l: 1, r: 1, t: 18, b: 33 });
  // 翅膀：根部跟著身體，越外面上下移越多；拍到底的時候往內收一點
  const wing = (root, dir) => (x) => { const d = (x - root) * dir; if (d <= 0) return [x, by]; const pull = Math.abs(w) > 11 ? 1 + 0.1 * (d / 32) : 1; return [Math.round(root + dir * d * pull), by + Math.round(w * (d / 32) ** 1.35)]; };
  c.put(["左翅", "左翅塗鴉"], { col: wing(33, -1) });
  c.put(["右翅", "右翅塗鴉"], { col: wing(64, 1) }).smooth();
  c.put(["左耳", "右耳"], { dy: by, row: (y) => [Math.round((ear * Math.max(0, 15 - y)) / 11), y] });
  c.put(["身體", "右下反光", "反光", "小反光"], { dy: by });
  if (hurt) c.stamp(31, 27 + by, eye("gt", "w")).stamp(41, 27 + by, eye("lt", "w"));
  else if (f === 21 || f === 22) c.stamp(29, 30 + by, eye("shutS", "w")).stamp(40, 30 + by, eye("shut", "w"));
  else c.put("眼", { dy: by });
  c.put("牙", { dy: by });
  const d = f % 16; if (!hurt && d < 9) c.stamp(52, 55 + by + Math.round(d * d * 0.32), DROP);
  return c.smooth().finish(OX, OY);
});

export function doodleBatFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
