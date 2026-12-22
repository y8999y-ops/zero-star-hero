// 墨水大王・幼體（星芽花園的王）。2026-12-22 換成逐格手畫的圖（fx/art/ink-king-baby.js，使用者通過）。
//   慢慢呼吸、頭頂的尖勾和歪花跟著晃、兩隻墨水手輪流抬、偶爾眨眼；hurt：壓扁、＞＜、花被打歪。原點＝腳底中央（墨水灘中間）。
import { drawn, memo } from "./_drawn.js";
import { rig, wave, kingFrame } from "./_king.js";
import art from "./art/ink-king-baby.js";

const D = drawn(art), OX = 52, OY = 112;

const frame = memo((hurt, f) => {
  const K = rig(D, f, hurt, { cuts: [98, 101], crush: [95, 97, 98, 99, 101, 102], top: 1, base: 95, pud: [40, 66] });
  const tip = hurt ? 3 : wave(f, 3) * 2, arm = hurt ? 9 : Math.round(wave(f, 0, 2) * 2);
  K.puddle().soft("身體", (y) => (y < 22 ? Math.round((tip * (22 - y)) / 22) : 0));
  K.hard(["花影", "花瓣", "花心"], 34, hurt ? 4 : Math.round(wave(f, 4)), hurt ? 3 : Math.round(wave(f, 9)));
  K.hard("左手", 84, hurt ? -2 : 0, -arm).hard("右手", 84, hurt ? 2 : 0, hurt ? -9 : arm);
  K.face([[18, 58], [39, 58]], [29, 75]);
  return K.done(OX, OY);
});

export function inkKingBabyFrame(pose = "idle", t = 0) { return kingFrame(frame, pose, t); }
