// 男女主角的新動作（2026-12-23）：用使用者通過的逐格手畫圖（fx/art/hero-*.js，113 格高）搬圖層做出來。
// ※ 還沒接進遊戲：要等換裝（帽子、斗篷、魔杖、飾品）也重畫好，一起換掉 hero.js、hero-walk.js，不然買過的衣服會消失。
//
// 側面（battle）：idle 待機、charge 蓄力（往後蹲、杖舉高）、cast 出手（往前跨、杖往前刺）、recover 收招、hurt 受傷、win 勝利（跳起來）、walk 走路
// 正面 front、背面 back：idle、walk（腳輪流抬、手前後擺、馬尾慢半拍）
// heroCel(look, view, pose, t, attr) → { w, h, ox, oy, px, colors, k, glow }（原點＝腳底中央；glow＝杖頭水晶的位置）
// 眼睛優先：頭、眼睛、嘴、帽子永遠整塊搬。帽子披肩用 U M D 三個代號，跟著屬性換色。
import { drawn, Cel, rowMap, tick, memo } from "./_drawn.js";
import { mixHex } from "./_grid.js";
import girlSide from "./art/hero-girl-side.js";
import girlFront from "./art/hero-girl.js";
import girlBack from "./art/hero-girl-back.js";
import boySide from "./art/hero-boy-side.js";
import boyFront from "./art/hero-boy.js";
import boyBack from "./art/hero-boy-back.js";

export const HERO_K = 0.5;
const ART = { girl: { side: drawn(girlSide, HERO_K), front: drawn(girlFront, HERO_K), back: drawn(girlBack, HERO_K) }, boy: { side: drawn(boySide, HERO_K), front: drawn(boyFront, HERO_K), back: drawn(boyBack, HERO_K) } };
const R = Math.round, PAD = { l: 12, r: 18, t: 14, b: 1 };
export const LOOP = { idle: 24, walk: 16, charge: 4, cast: 1, recover: 1, hurt: 1, win: 16 };

/** 帽子、披肩、水晶的三階屬性色。森的亮綠跟草地太像，衣服改用翠玉綠（跟舊的 hero.js 一樣） */
export function tones(attr) {
  attr = attr.toLowerCase();
  if (attr === "#8a7cff") return null;      // 還沒選屬性：就是通過的那張的紫色
  if (attr === "#6fd46a") attr = "#1f9e78";
  const D = attr === "#ff7a2f" ? "#a02f2c" : mixHex(attr, "#1a1048", 0.52);      // 火：帽簷底下用紅的，不然跟咖啡色頭髮分不開
  return { U: mixHex(attr, "#ffffff", 0.42), M: mixHex(attr, "#2a1a50", 0.1), D };
}

// ── 手寫的新手臂（座標照女主角側面那張；男主角整組往左 3、往下 1） ──
const THRUST = {
  sleeve: [40, 55, ["____VVVVVVV", "__VVNNNNNNN", "_VVNNNNNNNN", "_VNNNNNNNNN", "_VNNNNNNNNN", "_VNNNNNNNNN", "VVVNNNNNNN_", "VVVVVVVVV__"]],
  cuff: [50, 54, ["_www", "wwww", "wwww", "wwww", "wwww", "wwww", "mwww", "mmmw", "_mmm"]],
  wand: [62, 55, ["_____________WWWU__", "__________y_WWWWUU_", "cccccccccyygWWWUUUM", "bbbbbbbbbgggUUUUUMM", "__________g_UUUMMM_", "_____________MMMM__"]],
  fist: [54, 54, ["__nnnn___", "_nnnnnn__", "Vnnnnnnn_", "Vnnaaaann", "Vnnnnnnnn", "Vpnaaaann", "Vppnnnnn_", "_Vpppnn__", "__VVVV___"]],
  glow: [77, 57],
};
const RAISE = {
  sleeve: [40, 49, ["__________VV__", "________VVNNV_", "______VVNNNNN_", "____VVNNNNNNN_", "___VNNNNNNNN__", "__VNNNNNNNN___", "_VNNNNNNNN____", "_VNNNNNNN_____", "VNNNNNNN______", "VNNNNNN_______", "VNNNNN________", "VVVVV_________"]],
  cuff: [51, 45, ["__www__", "_wwwww_", "wwwwwww", "mwwwwww", "_mmwwww", "___mmww", "_____mm"]],
  wand: [56, 14, ["___WW__", "__WWWU_", "_WWWWUU", "_WWWUUU", "_WWUUUM", "_UUUUMM", "__UUMM_", "___UM__", "__yyyg_", "__gggg_", "___gg__", ...Array(14).fill("___cb__")]],
  fist: [55, 37, ["__nnnn___", "_nnnnnn__", "nnnaaann_", "nnnnnnnn_", "nnnaaannp", "nnnnnnnpp", "pnnaannp_", "_ppnnpp__", "__pppp___"]],
  glow: [60, 18],
};
// ── 表情（遠近兩隻眼；near 9 格寬、far 5 格寬） ──
const NEAR = { shut: [0, 5, ["a_______", "aaaaaaaa", "_aaaaaa_"]], ow: [1, 2, ["aa_____", "_aaa___", "___aaa_", "_____aa", "___aaa_", "_aaa___", "aa_____"]], joy: [0, 3, ["___aa___", "__aaaa__", "_aa__aa_", "aa____aa"]] };
const FAR = { shut: [0, 6, ["aaaaa", "_aaa_"]], ow: [0, 3, ["___aa", "_aaa_", "aa___", "_aaa_", "___aa"]], joy: [0, 4, ["__a__", "_aaa_", "aa_aa"]] };
const WIDE = { shut: [1, 6, ["aaaaaaa", "_aaaaa_"]], joy: [1, 4, ["__aaa__", "_aa_aa_", "aa___aa"]] };
const MOUTH = { open: ["aaaaa", "apppa", "_aaa_"], ouch: ["_aaa_", "apppa", "apppa", "_aaa_"] };

const FIG = {
  girl: { side: { ox: 31, dx: 0, dy: 0, near: [28, 35], far: [40, 35], mouth: [36, 46], tail: ["馬尾"], cloth: ["衣服", "釦子", "腰帶"], cape: ["領子和脖子", "左披肩", "右披肩", "胸針"], head: ["頭", "髮圈"], hat: ["帽身", "帽簷", "帽帶", "星"], legs: [["後腿", "後靴"], ["前腿", "前靴"]] },
    front: { ox: 29.5, eyes: [[17, 34], [33, 34]], mouth: [27, 46], tail: ["馬尾左", "馬尾右"], legs: [["腿左", "靴子左"], ["腿右", "靴子右"]], cloth: ["衣服", "裙摺左", "裙摺右", "蝴蝶結", "釦子"], arms: ["手臂左", "手臂右"], cape: ["披肩左", "披肩右", "領子左", "領子右", "脖子後", "脖子", "胸針"], head: ["頭左", "頭右"], ties: ["髮圈左", "髮圈右"], hat: ["帽身", "帽簷左", "帽簷右", "帽帶", "星"], face: true },
    back: { ox: 28, tail: ["馬尾左", "馬尾右"], legs: [["腿左", "靴子左"], ["腿右", "靴子右"]], cloth: ["衣服左", "衣服右"], arms: ["手臂左", "手臂右"], cape: ["披肩左", "披肩右", "領子左", "領子右"], head: ["頭髮左", "頭髮右"], ties: ["髮圈左", "髮圈右"], hat: ["帽身", "帽簷左", "帽簷右", "帽帶"], tailTop: true } },
  boy: { side: { ox: 29, dx: -3, dy: 1, near: [26, 35], far: [38, 35], mouth: [34, 46], tail: [], cloth: ["外套", "皮帶扣", "釦子"], cape: ["領子和脖子", "左披肩", "右披肩", "星"], head: ["頭"], hat: ["帽身", "帽簷", "帽帶", "扣環邊", "扣環"], legs: [["後腿", "後靴"], ["前腿", "前靴"]] },
    front: { ox: 29, eyes: [[17, 35], [32, 35]], mouth: [26, 46], tail: [], legs: [["褲子左", "靴子左"], ["褲子右", "靴子右"]], cloth: ["外套", "皮帶扣", "釦子"], arms: ["手臂左", "手臂右"], cape: ["披肩左", "披肩右", "領子左", "領子右", "脖子", "星"], head: ["頭"], ties: [], hat: ["帽身", "帽簷", "帽帶", "扣環邊", "扣環"], face: true },
    back: { ox: 27, tail: [], legs: [["褲子左", "靴子左"], ["褲子右", "靴子右"]], cloth: ["衣服左", "衣服右"], arms: ["手臂左", "手臂右"], cape: ["披肩左", "披肩右", "領子左", "領子右"], head: ["頭髮"], ties: [], hat: ["帽身", "帽簷", "帽帶", "扣環邊", "扣環"] } },
};
const wave = (f, n, late = 0) => Math.sin(((f - late) / n) * Math.PI * 2);

/** 走路的一條腿：從裙子（外套）底下的胯接到靴子，靴子用「前腳」那隻；遠的那條腿暗一階 */
function leg(c, look, u, hop, far) {
  const G = look === "girl", x = R(Math.cos(u * Math.PI * 2) * 11), up = R(Math.max(0, -Math.sin(u * Math.PI * 2)) * 5) + hop, hip = (G ? 32 : 29) + (far ? 1 : -1), cuff = G ? 47 : 43, foot = (G ? 32 : 29) + x, y0 = 84, y1 = (G ? 97 : 98) - up;
  const row = G ? (far ? "apppppa" : "annnnpa") : (far ? "VVNNNNNNNNVV" : "VNNNNNNNNNNV"), w = row.length / 2;
  for (let y = y0; y <= y1; y++) c.stamp(R(hip + ((foot - hip) * (y - y0)) / (y1 - y0) - w), y, [row]);
  c.put("前靴", { dx: foot - cuff, dy: -up, ink: far ? (k) => (k === "c" ? "b" : k) : null });
}
/** 釦子一顆一顆搬，身體傾斜時不會被扯歪：回傳每一排該跟哪一排走 */
function lumps(L) { const m = new Map(); let a = -1; for (let j = 0; j <= L.h; j++) { const on = j < L.h && L.cells.subarray(j * L.w, j * L.w + L.w).some(Boolean); if (on && a < 0) a = j; if (!on && a >= 0) { for (let i = a; i < j; i++) m.set(L.y + i, L.y + ((a + j - 1) >> 1)); a = -1; } } return m; }

// ── 側面 ──
// lean 上半身往前（+）往後（−）幾格（越上面越多）；sink 身體往下沉；hop 跳；back、front 兩隻腳各往右幾格、抬幾格；arm 哪一組手臂；tip 帽尖上下；trail 馬尾往後甩
const SIDE = {
  idle: (f) => ({ sink: f % 24 < 12 ? 0 : 1, tip: R(wave(f, 24, 4) * 1.4), trail: R(wave(f, 24, 5)), armY: f % 24 < 12 ? 0 : 1, eye: f === 18 || f === 19 ? "shut" : null }),
  charge: (f) => ({ lean: -4, sink: 3, arm: RAISE, armY: f % 2 ? 1 : 0, armX: -1, tip: 1, trail: 1, back: [-2, 0], front: [-1, 0], mouth: null }),
  cast: () => ({ lean: 5, sink: 2, arm: THRUST, armX: 1, tip: -2, trail: -4, front: [6, 0], back: [-2, 0], mouth: "open" }),
  recover: () => ({ lean: 2, sink: 1, armX: 1, armY: 3, tip: 1, trail: -1, front: [3, 0] }),
  hurt: () => ({ lean: -7, sink: 1, armX: -2, armY: 5, tip: -2, trail: 3, eye: "ow", mouth: "ouch", front: [-2, 3] }),
  win: (f) => { const hop = [0, 0, 3, 6, 8, 9, 9, 8, 6, 3, 0, 0, 0, 0, 0, 0][f], sq = [2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 3, 2, 1, 0, 0, 1][f]; return { hop, sink: sq, arm: RAISE, armX: -1, armY: hop ? -2 : 0, tip: hop > 4 ? -2 : sq > 1 ? 2 : 0, trail: hop > 4 ? -1 : 0, eye: "joy", mouth: "open", back: hop ? [5, 0] : [0, 0], front: hop ? [-6, 2] : [0, 0] }; },
  // 走路：一步 8 格。腳踩著往後推、離地往前收；兩腳併攏時身體高 1 格；手跟腳相反
  walk: (f) => { const a = Math.cos((f / 16) * Math.PI * 2); return { lean: 1, sink: Math.abs(a) > 0.6 ? 1 : 0, walk: f / 16, near: [R(-a * 3), R(Math.abs(a))], armX: R(a * 2), armY: 5, tip: R(wave(f, 8, 2)), trail: R(wave(f, 8, 3)) }; },
};

function side(look, pose, f, over) {
  const F = FIG[look].side, D = ART[look].side, q = SIDE[pose](f), lean = q.lean ?? 0, hop = q.hop ?? 0, sink = (q.sink ?? 0) - hop;
  const c = new Cel(D, PAD), at = (y) => R((lean * (112 - y)) / 62), H = at(46), row = (y) => [at(y), y];
  const A = q.arm, ax = H + (q.armX ?? 0), ay = sink + (q.armY ?? 0), put = ([x, y, r]) => c.stamp(x + F.dx + ax, y + F.dy + ay, r);
  let glow;
  // 遠的那隻手和法杖（在身體後面）；舉杖時杖和拳頭畫在帽簷前面
  if (A) { put(A.sleeve); put(A.cuff); if (A === THRUST) { put(A.wand); put(A.fist); } else c.put("斗篷裡", { dx: H, dy: sink }); glow = [A.glow[0] + F.dx + ax, A.glow[1] + F.dy + ay]; }
  else { c.put(["法杖", "斗篷裡", "袖子", "袖口", "手"], { dx: ax, dy: ay }); glow = [66 + (look === "boy" ? -4 : 0) + ax, 45 + (look === "boy" ? 1 : 0) + ay]; }
  // 馬尾：下面那頭甩比較多
  if (F.tail.length) c.put(F.tail, { dy: sink, row: (y) => [H + R(((q.trail ?? 0) * (y - 50)) / 12), y] });
  const [bx, by] = q.back ?? [0, 0], [fx, fy] = q.front ?? [0, 0];
  if (q.walk != null) { leg(c, look, q.walk + 0.5, hop, true); leg(c, look, q.walk, hop, false); }
  else c.put(F.legs[0], { dx: bx, dy: -hop - by }).put(F.legs[1], { dx: fx, dy: -hop - fy });
  for (const n of [...F.cloth, ...F.cape]) {
    const L = D.set.get(n), whole = ["皮帶扣", "胸針", "星"].includes(n), g = n === "釦子" ? lumps(L) : null;
    c.put(n, { dy: sink, row, ...(whole ? { row: null, dx: at(L.y + (L.h >> 1)) } : g ? { row: (y) => [at(g.get(y) ?? y), y] } : {}) });
  }
  const [nx, ny] = q.near ?? [0, 0];
  c.put(["袖子2", "袖口2", "拳頭"], { dx: at(70) + nx, dy: sink + ny });
  c.put(F.head, { dx: H, dy: sink }).put(F.hat[0], { dx: H, dy: sink, col: (x) => [x, x < 14 ? R(((q.tip ?? 0) * (14 - x)) / 11) : 0] }).put(F.hat.slice(1), { dx: H, dy: sink });
  if (A === RAISE) { put(A.wand); put(A.fist); }
  if (q.eye) for (const [T, [x, y]] of [[NEAR, F.near], [FAR, F.far]]) { const [i, j, r] = T[q.eye]; c.stamp(x + i + H, y + j + sink, r); }
  else c.put("眼", { dx: H, dy: sink });
  c.put("腮紅", { dx: H, dy: sink });
  if (q.mouth) c.stamp(F.mouth[0] + H, F.mouth[1] - 1 + sink, MOUTH[q.mouth]); else c.put("嘴", { dx: H, dy: sink });
  return done(c, F.ox, glow, over);
}
const done = (c, ox, glow, over) => { const f = c.plug(24, "V").smooth(1).tidy().finish(Math.floor(ox), 112, true, over); f.glow = glow ? [glow[0] + PAD.l, glow[1] + PAD.t] : null; return f; };

// ── 正面、背面 ──
function facing(look, view, pose, f, over) {
  const F = FIG[look][view], D = ART[look][view], walk = pose === "walk", n = walk ? 16 : 24, s = walk ? wave(f, 16) : 0;
  const joy = pose === "joy", sink = walk ? (Math.abs(s) > 0.6 ? 0 : 1) : f % 24 < 12 ? 0 : 1, tail = R(wave(f, n / (walk ? 2 : 1), 3)), c = new Cel(D, PAD), up = [walk ? R(Math.max(0, s) * 5) : 0, walk ? R(Math.max(0, -s) * 5) : 0];
  const tails = () => F.tail.forEach((t, i) => c.put(t, { dy: sink, row: (y) => [R(((i ? tail : tail) * (y - 50)) / 12), y] }));
  if (!F.tailTop) tails();
  F.legs.forEach((l, i) => c.put(l, { dy: -up[i] }));
  const swing = [R(s * 3), R(-s * 3)], arms = () => F.arms.forEach((a, i) => c.put(a, { dy: sink + swing[i] }));
  c.put(F.cloth, { dy: sink }); arms(); c.put(F.cape, { dy: sink });
  if (F.tailTop) tails();
  c.put(F.head, { dy: sink }).put(F.ties, { dy: sink }).put(F.hat, { dy: sink });
  if (F.face) {
    const e = joy ? "joy" : !walk && (f === 18 || f === 19) ? "shut" : null;
    if (e) for (const [x, y] of F.eyes) { const [i, j, r] = WIDE[e]; c.stamp(x + i, y + j + sink, r); } else c.put("眼", { dy: sink });
    c.put(["嘴", "腮紅"], { dy: sink });
  }
  return done(c, F.ox, null, over);
}

const frame = memo((look, view, pose, f, attr) => (view === "side" ? side(look, pose, f, tones(attr)) : facing(look, view, pose, f, tones(attr))));
export function heroCel(look, view = "side", pose = "idle", t = 0, attr = "#8a7cff") {
  if (view !== "side" && pose !== "walk") pose = "idle";
  if (!SIDE[pose]) pose = "idle";
  const f = tick(t, LOOP[pose]);
  return frame([look, view, pose, f, attr].join(), look, view, pose, f, attr);
}
