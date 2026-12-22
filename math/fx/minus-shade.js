// 負號影（地下禁書庫雜兵）。2026-12-22 換成逐格手畫的圖（fx/art/minus-shade.js，使用者通過），動作是把手畫圖層搬位置：
//   整條像水草一樣緩緩起伏、上下飄，下面五根鬚各自晃（越下面晃越多）；偶爾眨眼。
// 姿勢：idle 飄、hurt 中間往下凹（負號彎掉）＋＞＜。原點＝腳下地面（牠浮在空中）。
import { drawn, Cel, eye, tick, memo } from "./_drawn.js";
import art from "./art/minus-shade.js";

const D = drawn(art), FR = 36, OX = 49, OY = 60, TAU = Math.PI * 2;

const frame = memo((pose, f) => {
  const hurt = pose === "hurt", a = (f / FR) * TAU, bob = hurt ? 2 : Math.round(3 * Math.sin(a));
  const wave = (x) => bob + (hurt ? Math.round((1 - ((x - 49) / 47) ** 2) * 7) : Math.round(1.6 * Math.sin(a * 2 - x * 0.075)));
  const c = new Cel(D, { l: 4, r: 4, t: 7, b: 12 });
  c.put("觸手", { from: (x, y) => {
    const k = Math.max(0, y - bob - 36), i = Math.floor(x / 16);
    const dx = Math.round(Math.sin(a * 2 - k * 0.28 - i * 1.3) * Math.min(3, k * 0.24) * (hurt ? 1.4 : 1));
    return [x - dx, y - wave(16 * i + 8)];
  } });
  c.put("身體", { col: (x) => [x, wave(x)] }).smooth(1);
  const fy = wave(69);
  if (hurt) c.stamp(57, 15 + fy, eye("gt", "y")).stamp(73, 15 + fy, eye("lt", "y"));
  else if (f === 20 || f === 21) c.stamp(56, 19 + fy, eye("shut", "y")).stamp(73, 19 + fy, eye("shut", "y"));
  else c.put("眼", { dy: fy });
  c.put("嘴", { dy: fy });
  return c.smooth().finish(OX, OY);
});

export function minusShadeFrame(pose = "idle", t = 0) { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose}${f}`, pose, f); }
