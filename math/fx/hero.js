// 見習魔數師（玩家）：女生／男生兩種外觀，面向右（怪物在右邊）。
// 一格一格畫在小格子上：先填色（色票索引），最後自動描外框——外框只用黑色，內線用同色系的暗色（專案規則）。
// 光從左上來：左上亮、右下暗。帽子、披肩滾邊、魔杖水晶跟著屬性換色，其他顏色固定。
// 全身 16 色以內（黑外框＋15 色），含所有換裝（fx/hero-wear.js 的色位說明）。
//
// heroFrame(look, pose, t, attrHex) → { w, h, ox, oy, px: Uint32Array（0xAABBGGRR，0＝透明） , glow: [x, y]（水晶位置） }
// pose：idle 待機（呼吸、帽尖晃、眨眼）、charge 蓄力（往後收、舉杖）、cast 出手（往前送、杖指前）、recover 收招、hurt 受傷（往後仰、閉眼）、win 勝利（舉杖跳）

export const W = 32, H = 50, OX = 15, OY = 48;   // 格子大小與腳底原點

// ── 色票 ──
// 換裝（2026-12-02）：腮紅併進膚暗（偏粉一點）、男生衣領改用白，空出色位給斗篷，全身含所有換裝還是 16 色
const FIXED = {
  skin: "#ffd9b8", skinS: "#f0a08e", eye: "#2a2248", white: "#ffffff",
  robe: "#323a72", robeS: "#1f2550",
  gold: "#ffd35c", goldS: "#b9822e",          // 帽帶；goldS 也拿來當魔杖木頭
};
const HAIR = { girl: ["#a5563a", "#6e3326"], boy: ["#5a3f33", "#3a2822"] };   // 暗色也當鞋子

import { Grid, mixHex } from "./_grid.js";
import { OUTFIT, drawHat, drawWandTip, wandShaft, drawCapeSide, drawPattern, drawScarf, drawBow, drawBowTie, drawClip, drawGlassLens, drawSparkles } from "./hero-wear.js";
export { OUTFIT };

// 衣服用的屬性色：森的亮綠跟花園的草、樹叢太像，角色會融進背景，所以衣服改用偏藍的翠玉綠（施法、介面還是用原本的屬性色）
const COSTUME = { "#6fd46a": "#1f9e78" };

// 玩家穿的衣物在 OUTFIT（fx/hero-wear.js；shop.js 的 applyOutfit 依存檔設定）；同學（有 hairPair）不套用
const NO_CAPE = "#5b4ab8";        // 沒穿斗篷時斗篷色位用不到（不會畫出來，不算色數）

export function palette(look, attrHex, hairPair = null) {   // hairPair：別的同學換髮色用 [亮, 暗]
  const [hair, hairS] = hairPair ?? HAIR[look];
  attrHex = COSTUME[attrHex.toLowerCase()] ?? attrHex;
  const mine = !hairPair, O = mine ? OUTFIT : {};
  if (O.hat?.color) attrHex = O.hat.color;
  const robe = O.robe ? { robe: O.robe.color, robeS: mixHex(O.robe.color, "#0a0818", 0.4) } : {};
  const cape = O.cape?.color ?? NO_CAPE;
  return {
    ...FIXED, ...robe, hair, hairS,
    hat: attrHex, hatS: mixHex(attrHex, "#1a1030", 0.45), hatL: mixHex(attrHex, "#ffffff", 0.4),
    cape, capeS: mixHex(cape, "#0a0818", 0.42), cheek: FIXED.skinS, collar: FIXED.white,
  };
}
/** 這一格要穿什麼（同學沒有換裝；hatShape 沒戴帽子時是女生圓帽／男生尖帽） */
export function wearOf(look, mine = true) {
  const O = mine ? OUTFIT : {};
  return { hat: O.hat?.shape ?? look, pattern: O.robe?.pattern ?? null, cape: !!O.cape, wand: O.wand?.kind ?? null, acc: O.acc?.kind ?? null, spark: O.spark ?? null };
}

// ── 姿勢參數 ──
function poseOf(pose, t) {
  const ph = (t % 1.6) / 1.6;
  const q = { bob: 0, lean: 0, tip: 0, blink: false, eyesClosed: false, wand: "low", hop: 0, mouth: "smile" };
  if (pose === "idle") {
    q.bob = ph < 0.5 ? 0 : 1;                       // 吸氣時頭和帽子往上 1 格
    q.tip = Math.round(Math.sin(ph * Math.PI * 2 - 0.8));   // 帽尖慢半拍晃
    q.blink = ph > 0.86 && ph < 0.93;
  } else if (pose === "charge") {
    // 蓄力：身體往後收、頭壓低、魔杖往後上方舉（跟出手的方向相反），杖頭每格抖一下
    q.lean = -1; q.bob = -1; q.tip = -1; q.wand = Math.round(t * 12) % 2 ? "back2" : "back";
  } else if (pose === "cast") {
    // 出手：整個人往前送、魔杖直直指向前，帽尖來不及跟上往後甩
    q.lean = 2; q.tip = 2; q.wand = "thrust"; q.mouth = "open";
  } else if (pose === "recover") {
    // 收招：身體回正、魔杖放到一半，帽尖晃回來
    q.lean = 1; q.tip = -1; q.wand = "forward";
  } else if (pose === "hurt") {
    q.lean = -2; q.tip = 2; q.bob = -1; q.eyesClosed = true; q.wand = "low"; q.mouth = "ouch";
  } else if (pose === "win") {
    q.hop = ph < 0.5 ? -2 : 0; q.wand = "up"; q.tip = ph < 0.5 ? 1 : 0; q.mouth = "open";
  }
  return q;
}

export function heroFrame(look, pose = "idle", t = 0, attrHex = "#8a7cff") {
  const P = palette(look, attrHex);
  const q = poseOf(pose, t), w = wearOf(look);
  const g = new Grid(W, H, OX, OY);
  const L = q.lean, Y = q.hop;          // 整個上半身往前／往後、跳起
  const hy = -q.bob + Y;                // 頭與帽子的上下
  const girl = look === "girl";
  // 斗篷、圍巾尾巴往後飄的程度：出手時被往後甩、受傷時往前收；待機時下襬跟著呼吸一格一格擺
  const sw = pose === "cast" ? 2 : pose === "charge" ? 1 : pose === "hurt" ? -1 : pose === "win" ? (q.hop ? 1 : 0) : q.bob;
  const wave = Math.floor(t * 3) % 2;

  // ── 斗篷（最底層，從肩膀往後飄） ──
  if (w.cape) drawCapeSide(g, P, L, Y, sw, wave);

  // ── 後面的頭髮（雙馬尾／翹髮） ──
  if (girl) {
    // 雙馬尾：上下兩束，中間用屬性色髮圈隔開
    g.ellipse(-7 + L, -21 + hy, 2, 2.2, (nx, ny) => (nx < 0.1 && ny < 0.2 ? P.hair : P.hairS));
    g.ellipse(-8.5 + L, -16 + hy, 1.8, 2.6, (nx, ny) => (nx < 0 && ny < 0 ? P.hair : P.hairS));
    g.rect(-8 + L, -19 + hy, 2, 1, P.hat);
  }

  // ── 鞋子、袍子 ──
  g.rect(-5, -2 + Y, 4, 2, P.hairS);
  g.rect(1, -2 + Y, 4, 2, P.hairS);
  g.rect(-5, -2 + Y, 2, 1, P.hair);          // 鞋面受光
  g.rect(1, -2 + Y, 2, 1, P.hair);
  const top = -13 + Y;
  g.poly([[-5 + L, top], [5 + L, top], [7, -2 + Y], [-7, -2 + Y]], (x, y) => (x >= 4 + (y - top) * 0.15 ? P.robeS : P.robe));
  g.line(1 + L, top + 2, 1, -4 + Y, P.robeS);           // 前襟（內線用暗色，不用黑）
  drawPattern(g, P, w.pattern, Y);
  g.rect(-7, -3 + Y, 14, 1, P.hat);                     // 袍子下襬滾邊＝屬性色
  g.rect(-7, -3 + Y, 3, 1, P.hatL);

  // ── 披肩（女生）／斗篷領（男生） ──
  if (girl) {
    g.ellipse(L, -12 + Y, 6.5, 2.6, (nx, ny) => (ny > 0.35 ? P.hatS : nx < -0.2 ? P.hatL : P.hat));
    if (w.acc !== "scarf") { g.rect(-1 + L, -10 + Y, 2, 2, P.gold); g.set(L, -10 + Y, P.goldS); }   // 胸前蝴蝶結
  } else {
    g.poly([[-6 + L, -14 + Y], [6 + L, -14 + Y], [5 + L, -10 + Y], [-7 + L, -9 + Y]], (x) => (x < -3 + L ? P.hatL : x > 3 + L ? P.hatS : P.hat));
    g.rect(-2 + L, -13 + Y, 4, 1, P.collar);
    if (w.acc === "bow") drawBowTie(g, P, L, -12 + Y, w.cape);   // 男生：領結
  }
  if (w.acc === "scarf") drawScarf(g, P, "side", L, Y, sw);

  // ── 手與魔杖（在身體前面那隻手） ──
  let hx = 5 + L, hyHand = -7 + Y, tip;
  if (q.wand === "forward") { hx = 7 + L; hyHand = -10 + Y; tip = [13 + L, -12 + Y]; }
  else if (q.wand === "thrust") { hx = 8 + L; hyHand = -11 + Y; tip = [13 + L, -11 + Y]; }
  else if (q.wand === "back" || q.wand === "back2") { hx = 7 + L; hyHand = -13 + Y; tip = [11 + L, (q.wand === "back" ? -24 : -23) + Y]; }   // 杖舉在臉前面、高過帽簷（舉到頭後面會被帽子擋住）
  else if (q.wand === "up") { hx = 6 + L; hyHand = -13 + Y; tip = [9 + L, -21 + Y]; }
  else tip = [9 + L, -13 + Y];
  if (w.wand) tip[0] = Math.min(tip[0], 13);            // 換過的杖頭比較寬：往前指時收一格，才不會超出格子
  // 袖子：從肩膀接到手，手才不會飄在空中
  const sx = 3 + L, sy = -12 + Y;
  // 袖子用屬性色（跟披肩、斗篷同一塊布），在深色袍子上才看得到
  g.line(sx, sy, hx - 1, hyHand - 1, P.hat); g.line(sx, sy + 1, hx - 1, hyHand, P.hat);
  g.line(sx, sy + 2, hx - 1, hyHand + 1, P.hatS);
  g.set(hx - 1, hyHand - 1, P.hatL);
  g.line(hx, hyHand, tip[0], tip[1], wandShaft(P, w.wand));   // 杖身
  g.rect(hx - 1, hyHand - 1, 2, 2, P.skin);             // 小手
  g.set(hx, hyHand, P.skinS);
  drawWandTip(g, P, w.wand, tip[0], tip[1]);            // 杖頭

  // ── 頭 ──
  const cx = 0.5 + L, cy = -20 + hy;
  g.ellipse(cx, cy, 6, 5.6, (nx, ny) => (nx > 0.62 || ny > 0.72 ? P.skinS : P.skin));
  // 臉（面向右，五官偏右）
  if (q.eyesClosed) { // ＞＜ 閉眼
    g.set(cx - 0.5, cy - 0.5, P.eye); g.set(cx + 0.5, cy + 0.5, P.eye); g.set(cx - 0.5, cy + 1.5, P.eye);
    g.set(cx + 3.5, cy - 0.5, P.eye); g.set(cx + 2.5, cy + 0.5, P.eye); g.set(cx + 3.5, cy + 1.5, P.eye);
  } else if (q.blink) { g.rect(cx - 0.5, cy + 1, 2, 1, P.eye); g.rect(cx + 2.5, cy + 1, 2, 1, P.eye); }
  else {
    // 大眼睛：2×2，左上一格反光
    g.rect(cx - 0.5, cy - 0.5, 2, 2, P.eye); g.rect(cx + 2.5, cy - 0.5, 2, 2, P.eye);
    g.set(cx - 0.5, cy - 0.5, P.white); g.set(cx + 2.5, cy - 0.5, P.white);
  }
  g.set(cx - 2, cy + 2, P.cheek); g.set(cx + 4.5, cy + 2, P.cheek);
  if (q.mouth === "open") g.rect(cx + 1, cy + 3, 2, 1, P.cheek);
  else if (q.mouth === "ouch") g.rect(cx + 1, cy + 3, 2, 1, P.eye);
  else g.set(cx + 1.5, cy + 3, P.skinS);

  // ── 頭髮（瀏海） ──
  if (girl) {
    g.poly([[cx - 6, cy - 2], [cx - 5, cy - 5.5], [cx + 6, cy - 5.5], [cx + 6.5, cy - 3], [cx + 3, cy - 2.5], [cx + 1.5, cy - 1.5], [cx - 1, cy - 2.5], [cx - 5, cy + 2]],
      (x, y) => (y < cy - 4 && x < cx + 2 ? P.hair : P.hairS));
    g.ellipse(cx - 5.5, cy + 1, 1.2, 2.2, P.hairS);      // 鬢角
  } else {
    g.poly([[cx - 6, cy - 1], [cx - 5.5, cy - 5.5], [cx + 6, cy - 5.5], [cx + 6.5, cy - 2.5], [cx + 4, cy - 3], [cx + 2, cy - 1.8], [cx, cy - 3], [cx - 4, cy + 1.5]],
      (x, y) => (y < cy - 4 && x < cx + 2 ? P.hair : P.hairS));
    g.line(cx - 6, cy - 3, cx - 8.5, cy - 4.5, P.hair); // 翹髮
    g.set(cx - 8.5, cy - 5, P.hairS);
  }
  // ── 飾品（臉上、頭上） ──
  if (w.acc === "glasses" && !q.eyesClosed) { drawGlassLens(g, P, cx - 0.5, cy - 0.5); drawGlassLens(g, P, cx + 2.5, cy - 0.5); g.line(cx - 3, cy - 0.5, cx - 2, cy - 0.5, P.goldS); }
  if (w.acc === "clip") drawClip(g, P, cx - 4, cy - 2);   // 夾在耳朵上面的頭髮上
  if (w.acc === "bow" && girl) drawBow(g, P, cx - 6, cy);      // 綁在後腦的頭髮上

  // ── 帽子 ──
  drawHat(g, P, w.hat, cx, cy, q.tip, "side");

  g.outline();
  drawSparkles(g, P, w.spark, t);
  return { ...g.pixels(), glow: [tip[0] + OX, tip[1] + OY] };
}
