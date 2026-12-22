// 亂針鐘（刻度鐘塔雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/chaos-clock.js，使用者通過），動作是把手畫圖層搬位置：
//   兩隻腳輪流踏、整顆鐘左右搖、頂上的環慢半拍甩；指針一格一格亂跳（不會遮到眼睛），錶面上的墨水慢慢往下流。
// 姿勢：idle 走路、hurt 錶冠的彈簧彈出來、指針亂指＋＞＜。原點＝腳底中央。
import { drawn, Cel, eye, tick, memo } from "./_drawn.js";
import art from "./art/chaos-clock.js";

const D = drawn(art), FR = 28, OX = 33, OY = 89, CX = 37, CY = 54;
const STEP = [0, 2, 4, 4, 3, 1, 0], TILT = [0, 1, 2, 2, 2, 1, 0];
// 指針的角度（0＝往上，順時針，度）：[長針, 短針]。第一組是原圖自己的指針，其他是同一支針轉到別的方向（只在右半邊和上下，不碰眼睛）
const HANDS = [null, null, [18, 170], [62, 150], [40, 196], [118, 20], [150, 60], null, null, [84, 176], [30, 120], [170, 84], [100, 12], [14, 200]];

/** 一支針：根部粗、中間彎一下、尖端一個小三角（形狀照原圖的針量的），轉到 deg 度 */
function hand(c, deg, len, dx, dy) {
  const a = (deg * Math.PI) / 180, s = Math.sin(a), k = Math.cos(a), at = (u, v) => [CX + dx + u * k + v * s, CY + dy + u * s - v * k];
  const seg = (p, q, w) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2); for (let i = 0; i <= n; i++) { const x = Math.round(p[0] + ((q[0] - p[0]) * i) / n - w / 2 + 0.5), y = Math.round(p[1] + ((q[1] - p[1]) * i) / n - w / 2 + 0.5); for (let m = 0; m < w; m++) for (let l = 0; l < w; l++) c.set(x + m, y + l, "v"); } };
  seg(at(0, 0), at(-1, len * 0.55), 2); seg(at(-1, len * 0.55), at(2, len * 0.72), 3); seg(at(2, len * 0.72), at(0, len), 2);
}

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", k = f % 7, side = Math.floor(f / 7) % 2 ? 1 : -1;
  const up = hurt ? 0 : STEP[k], T = hurt ? 3 : TILT[k] * side, dy = hurt ? 1 : up >= 4 ? -1 : 0;
  const lean = (y) => Math.round((T * (86 - y)) / 60), row = (y) => [lean(y), y];
  const c = new Cel(D, { l: 7, r: 7, t: 14, b: 1 });
  // 環：比身體多甩一點（慢兩格）；受傷時被彈簧頂上去
  const ring = hurt ? 0 : TILT[(f + 5) % 7] * (Math.floor(((f + 26) % 28) / 7) % 2 ? 1 : -1);
  if (hurt) c.put(["環", "錶冠"], { dx: lean(20) + 2, dy: -9 }).stamp(34 + lean(20), 18, ["yyyyyyyy", "yyyyyyyy", "_gggggg_", "_gggggg_", "yyyyyyyy", "yyyyyyyy", "_gggggg_", "_gggggg_", "yyyyyyyy"]);   // 錶冠彈起來，露出彈簧
  else c.put("環", { dy, row: (y) => [lean(y) + Math.round((ring * (20 - y)) / 12), y] });
  c.put("腳", { dy: side < 0 ? -up : 0, only: (x) => x < 32 }).put("腳", { dy: side > 0 ? -up : 0, only: (x) => x >= 32 });
  c.put(hurt ? "錶殼" : ["錶殼", "錶冠"], { dy, row }).put(["錶面", "上刻度", "右刻度", "下刻度"], { dy, row });
  const H = hurt ? [150, 24] : HANDS[Math.floor(f / 2) % HANDS.length], hx = lean(CY);
  // 墨水在指針下面：從錶面流下來，一點一點變長，流到底再重來
  const flow = hurt ? 99 : f < 20 ? 66 + f : 86;
  c.put("墨", { dy, row, only: (x, y) => y <= flow });
  if (H) { hand(c, H[0], 18, hx, dy); hand(c, H[1], 14, hx, dy); c.put("指針", { dy, dx: hx, only: (x, y) => x >= 34 && x <= 39 && y >= 52 && y <= 57 && "ygo".includes(D.set.get("指針").at(x, y)) }); }
  else c.put("指針", { dy, dx: hx });
  if (hurt) c.stamp(11 + hx, 49 + dy, eye("gt", "n")).stamp(22 + hx, 49 + dy, eye("lt", "n"));
  else if (f === 12 || f === 13) c.stamp(10 + hx, 53 + dy, eye("shut", "n")).stamp(21 + hx, 53 + dy, eye("shut", "n"));
  else c.put("眼", { dx: hx, dy });
  c.put(["嘴", "腮紅"], { dx: hx, dy });
  return c.smooth().finish(OX, OY);
});

export function chaosClockFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
