// 散頁怪（千頁圖書館雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/scatter-page.js，使用者通過），動作是把手畫圖層搬位置：
//   左右搖著一跳一跳過來（往哪邊倒就往哪邊跳），書頁一張一張輕輕掀起來，下面那滴墨水一直往下垂。
// 姿勢：idle、hurt 壓扁＋書頁散開＋＞＜。原點＝腳底中央。
import { drawn, Cel, rowMap, eye, tick, memo } from "./_drawn.js";
import art from "./art/scatter-page.js";

const D = drawn(art), FR = 28, OX = 32, OY = 63;
const LIFT = [0, 0, 3, 6, 8, 8, 6, 3, 0, 0, 0, 0, 0, 0], SQ = [1, 2, 0, 0, 0, 0, 0, 0, 3, 2, 1, 0, 0, 0], TILT = [0, 1, 2, 3, 3, 3, 2, 1, 0, 0, 0, 0, 0, 0];
const CUT = [50, 47, 53, 12];

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", k = f % 14, side = f < 14 ? -1 : 1, lift = hurt ? 0 : LIFT[k], sq = hurt ? 4 : SQ[k], tilt = hurt ? 0 : TILT[k] * side;
  const rows = rowMap(D.h, { cut: CUT.slice(0, sq) }), lean = (y) => Math.round((tilt * (60 - y)) / 50);
  const row = (y) => { const sy = rows(y); return [lean(sy), sy]; };
  const out = (i) => (hurt ? 2 : lift > 0 && (k + i) % 5 < 2 ? 1 : 0);       // 掀起來的那幾張
  const c = new Cel(D, { l: 7, r: 7, t: 13, b: 6 }), P = (n, dx = 0, dy = 0, only = null) => c.put(n, { dx, dy: dy - lift, row, only });
  if (hurt || lift) for (const n of ["左紙", "右上紙", "右下紙", "右紙", "上紙"]) P(n);        // 先墊一份不動的，紙掀起來才不會破洞
  P("左紙", -out(0), hurt ? 1 : 0); P("右上紙", out(1), -out(1)); P("右下紙", out(2), hurt ? 1 : 0);
  P("右紙", out(3)); P("右紙塗鴉", out(3)); P("上紙", -out(4), -out(4)); P("上紙塗鴉", -out(4), -out(4));
  P("墨心"); P("下紙"); P("下紙塗鴉"); P("頂上的墨"); P("右下的墨", out(2), hurt ? 1 : 0);
  // 垂下的墨：一格一格變長，長到底再縮回來
  const u = k / 14, len = hurt ? 0 : Math.min(3, Math.floor(u * 5));
  c.put("垂下的墨", { dx: out(2), dy: -lift, row: (y) => row(y > 58 + len ? y - len : y > 58 ? 58 : y) });
  P("墨點", -out(0), hurt ? 1 : 0); P("墨亮面", 0, 0, (x, y) => y < 55); P("反光");
  const fx = lean(31), fy = rows.move(31) - lift;
  if (hurt) c.stamp(16, 27 + fy, eye("gt", "w")).stamp(26, 27 + fy, eye("lt", "w"));
  else if (f === 24 || f === 25) c.stamp(15 + fx, 30 + fy, eye("shutS", "w")).stamp(24 + fx, 30 + fy, eye("shut", "w"));
  else c.put("眼", { dx: fx, dy: fy });
  c.put("嘴", { dx: fx, dy: fy });
  return c.smooth().finish(OX, OY);
});

export function scatterPageFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
