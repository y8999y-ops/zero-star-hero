// 墨水大王的另外四個樣子（企劃書：每區的王是墨水大王把那一區的東西黏在身上）。2026-12-22 換成逐格手畫的圖（fx/art/ink-king-*.js，使用者通過）。
//   書頁：頭上的書一開一合、羽毛筆和紙頁飄；齒輪：背後的大齒輪和身上的小齒輪一直轉、錶針跟著走；
//   晶刺：光一道一道掃過水晶、裂紋一亮一暗；真身：斗篷下襬飄、皇冠上的齒輪轉、花和水晶跟著晃。
//   姿勢：idle、hurt（壓扁、往後仰、＞＜）。骨架在 fx/_king.js。原點＝腳底中央（墨水灘中間）。
import { drawn, memo } from "./_drawn.js";
import { rig, wave, gear, glint, kingFrame, FR } from "./_king.js";
import pageArt from "./art/ink-king-page.js";
import gearArt from "./art/ink-king-gear.js";
import crystalArt from "./art/ink-king-crystal.js";
import trueArt from "./art/ink-king-true.js";

const R = Math.round;

// ───────── 書頁鎧甲 ─────────
const P = drawn(pageArt);
const page = memo((hurt, f) => {
  const K = rig(P, f, hurt, { cuts: [119, 121], crush: [97, 118, 119, 120, 121], top: 30, base: 112, pud: [64, 88], amp: 1.6 });
  const w = (late, turns = 1) => (hurt ? 2 : wave(f, late, turns)), sway = w(4) * 2, lift = hurt ? -4 : R(wave(f, 2) * 1.4);
  K.puddle().soft("身體").soft("領子影").face([[42, 72], [62, 72]], [52, 86]);
  // 裙子的紙頁：外面那一頭上下飄
  K.soft("裙影").hard("左頁", 112, R(-w(3)), 0).hard("右頁", 112, R(w(8)), 0).soft(["旗飾影", "旗飾", "旗星"]);
  K.hard("後飾帶", 100, R(w(6)), 0).hard(["領帶", "徽章影", "徽章"], 95);
  // 羽毛筆：握著的地方不動，越上面晃越多
  K.hard("羽毛", 80, 0, lift, { row: (y) => [R((sway * (74 - y)) / 30), y] }).hard(["筆桿", "左手"], 80, 0, lift);
  const b = hurt ? 2 : R(wave(f, 12));
  K.hard("右手", 95, 0, b).hard(["書影", "紅書", "紅書星", "紫書", "紫書星", "厚書"], 80, hurt ? 2 : 0, b);
  // 頭上的書：整本跟著頭晃，書皮一開一合（左右各抬一格），書籤下面那頭晃
  const open = hurt ? 2 : Math.max(0, R(wave(f, 6) * 1.4)), hy = hurt ? 3 : 0;
  K.hard("勾勾", 20, R(w(3) * 1.5), hy).hard("後書角", 48, 0, hy).hard(["頁影", "左頁2", "書縫", "右頁2"], 48, 0, hy);
  K.hard("書籤", 58, 0, hy, { row: (y) => [R((w(8) * 2 * Math.max(0, y - 54)) / 11), y] });
  K.hard("左書皮", 48, 0, hy, { col: (x) => [x, -R((open * Math.max(0, 62 - x)) / 25)] }).hard(["右書皮", "大星", "右角扣"], 48, 0, hy, { col: (x) => [x, -R((open * Math.max(0, x - 84)) / 25)] });
  K.hard("中間扣", 48, 0, hy);
  return K.done(77, 126);
});
export function inkKingPageFrame(pose = "idle", t = 0) { return kingFrame(page, pose, t); }

// ───────── 齒輪型 ─────────
const G = drawn(gearArt);
const gears = memo((hurt, f) => {
  const K = rig(G, f, hurt, { cuts: [112, 114], crush: [110, 111, 112, 113, 114], top: 25, base: 110, pud: [40, 66], amp: 1.6, pad: { l: 7, r: 12, t: 10 } }), { c, drop, lean } = K;
  const turn = Math.floor(f / 3) * 3;                                                      // 每 3 格走一小步：看得清楚、又不會糊
  gear(c, 74 + lean(55), 55 + drop, { R: 53, r: 44, tw: 8.5, n: 8, ri: 35.2, spoke: 4.5, hub: 13, b: 2, low: 22, rot: hurt ? 14 : (turn / FR) * 45 });
  K.hard("輪心", 55, 0, 0, { only: (x, y) => y >= 43 });
  K.puddle().soft(["身體", "底線"]);
  K.hard(["指針影", "指針"], 48, 0, hurt ? 4 : R(wave(f, 5)));
  K.hard(["鐘影", "鐘"], 78);
  // 錶針：一格一格往前走（一圈 12 格）
  if (hurt) K.hard("鐘針", 78);
  else {
    const a = (45 + Math.floor(f / 3) * 30) * (Math.PI / 180), X = 49 + lean(78), Y = 78 + drop, dot = (x, y) => { c.set(x, y, "e"); c.set(x + 1, y, "e"); c.set(x, y + 1, "e"); c.set(x + 1, y + 1, "e"); };
    for (let i = 0; i <= 8; i += 0.5) dot(R(X + Math.sin(a) * i), R(Y - Math.cos(a) * i));
    c.stamp(X - 1, Y - 1, ["_ee_", "ebbe", "ebbe", "_ee_"]);
  }
  K.face([[13, 75]], [24, 90]);
  K.hard(["皮帶影", "皮帶", "釘子", "釘子右", "帶扣"], 108).hard(["上背帶影", "上背帶", "下背帶影", "下背帶", "齒輪帶"], 85);
  K.hard(["鍊影", "鍊子"], 85, 0, hurt ? 1 : 0);
  const gx = lean(109), spin = hurt ? 20 : (turn / FR) * 90;
  // 兩顆小齒輪互相咬著反方向轉；先墊一圈黑邊再畫
  const cog = (x, y, o) => { gear(c, x + gx, y + drop, { ...o, R: o.R + 1, r: o.r + 1, tw: o.tw + 1, flat: "v" }); gear(c, x + gx, y + drop, o); };
  cog(64.5, 109.5, { R: 13.4, r: 10.3, tw: 2.6, n: 8, hole: 4.6, low: 4.5, rot: -spin });
  cog(81.5, 116.5, { R: 7.7, r: 5.6, tw: 1.6, n: 6, hole: 2.1, low: 2.5, rot: spin * 2 + 30 });
  K.hard("左手", 100, 0, hurt ? -9 : R(wave(f, 0, 2) * 1.5));
  return K.done(60, 129);
});
export function inkKingGearFrame(pose = "idle", t = 0) { return kingFrame(gears, pose, t); }

// ───────── 晶刺型 ─────────
const C = drawn(crystalArt);
const crystal = memo((hurt, f) => {
  const K = rig(C, f, hurt, { cuts: [113, 119], crush: [111, 113, 115, 117, 119, 121], top: 12, base: 112, pud: [50, 74] });
  // 光從左上掃到右下（前 20 格），其他時候休息；裂紋慢慢亮起來再暗下去
  const shine = { ink: hurt ? (k) => (k === "g" ? "b" : k) : glint("tGgba", f * 10 - 10, 6) }, p = hurt ? 1 : wave(f, 9), crack = { ink: (k) => (k !== "g" ? k : p > 0.75 ? "a" : p > 0.15 ? "b" : "g") };
  const jolt = hurt ? 2 : 0, arm = hurt ? 9 : R(wave(f, 0, 2) * 1.5);
  K.hard(["晶影", "晶一", "晶二", "晶三"], 70, jolt, 0, shine);        // 背上的水晶：先墊一份在身體後面，搖的時候不會跟身體分開
  K.puddle().soft("身體", (y) => (y < 34 ? R((wave(f, 3) * 1.5 * (34 - y)) / 22) : 0));
  K.soft("上裂", null, crack).soft("下裂", null, crack).soft("右裂", null, crack);
  K.hard(["晶影", "晶一", "晶二", "晶三"], 70, jolt, 0, shine);
  K.hard(["晶影2", "中晶", "左晶", "最左晶", "前晶影", "前左晶", "前右晶"], 28, 0, jolt, shine);
  K.hard(["晶影3", "左手晶"], 90, 0, -arm, { ...shine, only: (x) => x < 40 }).hard(["晶影3", "右手晶一", "右手晶二"], 90, 0, hurt ? -9 : arm, { ...shine, only: (x) => x >= 40 });
  K.hard("左手", 96, 0, -arm).hard("右手", 96, 0, hurt ? -9 : arm);
  K.face([[28, 60], [49, 60]], [39, 75]);
  return K.done(62, 131);
});
export function inkKingCrystalFrame(pose = "idle", t = 0) { return kingFrame(crystal, pose, t); }

// ───────── 真身 ─────────
const T = drawn(trueArt);
const real = memo((hurt, f) => {
  const K = rig(T, f, hurt, { cuts: [121, 126], crush: [119, 121, 123, 125, 126], top: 34, base: 122, pud: [60, 90], amp: 1.6 });
  const flap = hurt ? 1.5 : 1 + wave(f, 6), out = (side) => (y) => (y > 100 ? R((side * flap * (y - 100)) / 30) : 0);
  K.puddle().soft("身體", (y) => (y < 60 ? R((wave(f, 3) * 1.5 * (60 - y)) / 26) : 0)).soft("底影");
  K.soft(["巾影", "左巾", "中巾", "右巾"], (y) => (y > 108 ? R((wave(f, 8) * (y - 108)) / 14) : 0));
  K.soft("裡層斗篷", out(0.5)).soft(["左斗篷", "左領邊"], out(-1)).soft(["右斗篷", "右斗篷影", "右領邊"], out(1)).soft("領影");
  const arm = hurt ? -8 : R(wave(f, 0, 2) * 1.5);
  K.hard("左手", 106, 0, arm).hard("右手", 106, 0, hurt ? -8 : -arm).hard(["扣影", "星扣"], 98);
  K.face([[38, 70], [60, 70]], [50, 84]);
  // 皇冠：整頂跟著頭，花往後慢半拍晃，齒輪轉，水晶閃
  const y = 48, hy = hurt ? 3 : 0, w = hurt ? 2 : R(wave(f, 5) * 1.4);
  K.hard(["花梗", "葉子"], y, 0, hy, { row: (yy) => [R((w * (34 - yy)) / 20), yy] }).hard("水晶", y, 0, hy, { ink: glint("txbW", 60 + f * 5, 4) }).hard(["花影", "花"], y, w, hy);
  K.hard(["右紙", "小紙", "大紙"], y, 0, hy);
  gear(K.c, 77 + K.lean(y), 33 + K.drop + hy, { R: 10.4, r: 7.6, tw: 2.2, n: 7, hole: 2.8, low: 4, rot: hurt ? 20 : (Math.floor(f / 3) / 12) * (360 / 7) });
  K.hard("冠圈", y, 0, hy);
  return K.done(74, 139);
});
export function inkKingTrueFrame(pose = "idle", t = 0) { return kingFrame(real, pose, t); }
