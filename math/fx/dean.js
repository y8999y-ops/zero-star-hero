// 圓周院長（NPC）：又圓又矮的老魔數師，圓帽頂一顆金球、圓眼鏡、長長的白鬍子，左手拿著金環法杖，講話停不下來（「三點一四一五九……」）。
// 2026-12-22 換成逐格手畫的圖（fx/art/dean.js 站著、dean-talk.js 說話，使用者通過）。
//   idle：慢慢呼吸（身體沉一格，法杖和腳不動）、鬍子尖左右晃、帽球慢半拍、偶爾眨眼；
//   talk：嘴巴開合、八字鬍跟著動、攤開的右手一上一下。第 0 格是張嘴的樣子（對話框的頭像用）。
// deanFrame(pose, t) → { w, h, ox, oy, px, colors, k }（原點＝腳底中央；k＝大廳裡 1 格畫多大，跟寵物一樣 0.5）
import { drawn, Cel, rowMap, tick, memo } from "./_drawn.js";
import idleArt from "./art/dean.js";
import talkArt from "./art/dean-talk.js";

export const DEAN_K = 0.5;
const I = drawn(idleArt, DEAN_K), T = drawn(talkArt, DEAN_K), FR = 36, TFR = 24, OX = 45, OY = 100;
const SINK = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const MOUTH = [2, 2, 1, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 2, 1, 0, 1, 2, 1, 0, 0, 0, 1, 1];      // 2 張大、1 半開、0 閉
const HALF = ["bbbbbbbbb", "bcccccccb", "_bcpppcb_", "__bbbbb__"], SMILE = ["_wwnnnww_", "bwwwwwwwb", "_bbwwwbb_", "___bbb___"];
const SHUT = ["b_____b", "bb___bb", "_bbbbb_"];

const frame = memo((talk, f) => {
  const D = talk ? T : I, sink = talk ? (f % 12 < 6 ? 0 : 1) : SINK[f % 18], late = talk ? (f % 12 < 7 ? 0 : 1) : SINK[(f + 16) % 18];
  const rows = rowMap(D.h, { cut: sink ? [79] : [] }), body = (y) => [0, rows(y)];
  const c = new Cel(D, talk ? { l: 2, r: 2, t: 2, b: 1 } : { l: 2, r: 8, t: 2, b: 1 }), up = (n, dy = 0, o = {}) => c.put(n, { ...o, dy: sink + dy });
  c.put(["杖後衣角", "左鞋", "右鞋"]).put(["袍底", "左袍", "右袍", "正面", "金邊", "珠子"], { row: body });
  up(["披肩線", "左披肩", "左珠", "右線", "右披肩", "右珠"]);
  const wave = talk ? [0, -1, -2, -2, -1, 0][Math.floor(f / 2) % 6] : 0;
  up(["袖線", "袖子"]); up(["袖口", "手"], wave);
  // 鬍子：越下面晃越多
  const wag = talk ? 0 : Math.sin((f / FR) * Math.PI * 2) * 1.6, sway = { row: (y) => [Math.round((wag * Math.max(0, y - 54)) / 14), y] };
  up(["鬍線", "右鬍線", "鬍", "右鬍"], 0, sway);
  const m = talk ? MOUTH[f] : 0;
  up(["髭", "右髭"], m === 2 ? 1 : 0); up(["皮膚", "右皮膚", "髮", "右髮", "眉", "右眉"], 0);
  up(["帽身", "帽簷", "帽帶"]); c.put("帽球", { dy: Math.min(late, sink) });
  const shut = talk ? f === 20 : f === 22 || f === 23;
  up(["鏡框", "右鏡框"]);
  if (shut) c.stamp(35, 35 + sink, SHUT).stamp(49, 35 + sink, SHUT); else up("眼睛");
  if (!talk || m === 2) up("嘴"); else c.stamp(41, 46 + sink, m ? HALF : SMILE);
  c.put(["杖線", "左袖口", "杖環", "杖身", "左手"]);
  return c.plug(8, "V").smooth().tidy().finish(OX, OY, true);
});

export function deanFrame(pose = "idle", t = 0) { const talk = pose === "talk", f = tick(t, talk ? TFR : FR); return frame(`${talk}${f}`, talk, f); }
