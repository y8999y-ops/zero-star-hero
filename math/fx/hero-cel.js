// 男女主角的動作和換裝（2026-12-23）：用使用者通過的逐格手畫圖（fx/art/hero-*.js 113 格高、換裝 fx/art/hero-wear.js）搬圖層做出來。遊戲各處從 fx/hero.js 呼叫。
//
// 側面（battle）：idle 待機、charge 蓄力（往後蹲、杖舉高）、cast 出手（往前跨、杖往前刺）、recover 收招、hurt 受傷、win 勝利（跳起來）、walk 走路
// 正面 front、背面 back：idle、walk（腳輪流抬、手前後擺、馬尾慢半拍）
// heroCel(look, view, pose, t, attr, wear) → { w, h, ox, oy, px, colors, k, glow }（原點＝腳底中央；glow＝杖頭水晶的位置）
// 眼睛優先：頭、眼睛、嘴、帽子永遠整塊搬。帽子披肩用 U M D 三個代號，跟著屬性換色。
import { drawn, Cel, tick } from "./_drawn.js";
import { mixHex } from "./_grid.js";
import girlSide from "./art/hero-girl-side.js";
import girlFront from "./art/hero-girl.js";
import girlBack from "./art/hero-girl-back.js";
import boySide from "./art/hero-boy-side.js";
import boyFront from "./art/hero-boy.js";
import boyBack from "./art/hero-boy-back.js";
import wearArt from "./art/hero-wear.js";

export const HERO_K = 0.625;      // 1 格＝戰鬥、入口畫面的幾格（主角 71 格高，跟以前差不多）
const ART = { girl: { side: drawn(girlSide, HERO_K), front: drawn(girlFront, HERO_K), back: drawn(girlBack, HERO_K) }, boy: { side: drawn(boySide, HERO_K), front: drawn(boyFront, HERO_K), back: drawn(boyBack, HERO_K) } };
const W = drawn(wearArt, HERO_K), WX = 14, WY = 26;       // 換裝：寫稿時整張往右 14、往下 26
const R = Math.round, PAD = { l: 24, r: 26, t: 26, b: 1 };
export const LOOP = { idle: 24, walk: 16, charge: 4, cast: 1, recover: 1, hurt: 1, win: 16 };

/** 帽子、披肩、水晶的三階屬性色。森的亮綠跟草地太像，衣服改用翠玉綠（跟舊的 hero.js 一樣） */
export function tones(attr) {
  attr = attr.toLowerCase();
  if (attr === "#8a7cff") return null;      // 還沒選屬性：就是通過的那張的紫色
  if (attr === "#6fd46a") attr = "#1f9e78";
  const D = attr === "#ff7a2f" ? "#a02f2c" : mixHex(attr, "#1a1048", 0.52);      // 火：帽簷底下用紅的，不然跟咖啡色頭髮分不開
  return { U: mixHex(attr, "#ffffff", 0.42), M: mixHex(attr, "#2a1a50", 0.1), D };
}

// ── 換裝 ──
const EYE_OF = { side: "側", front: "正", back: "背" };
const put = (c, names, o = {}) => c.put(names, { ...o, art: W, dx: (o.dx ?? 0) - WX, dy: (o.dy ?? 0) - WY });
const swap = (m) => (m ? (k) => m[k] ?? k : null);
/** 六頂帽子：brim＝帽簷（base 用通過的那頂、own 自己畫、沒有就是不戴寬邊帽，露出頭頂）；band＝帽帶換哪些顏色 */
const HATS = {
  witch: { brim: "base", band: { y: "g", g: "c" } }, round: { brim: "base", band: {} }, wide: { brim: "own", band: { y: "U", g: "M" } },
  beret: {}, star: { cuff: true }, crown: { bare: true },
};
/** 帽子底下：露出頭頂的帽子要先補頭頂的頭髮；寬邊帽只補帽簷縫裡看得到的那幾排 */
function hairTop(c, shape, view, at, look) {
  const H = HATS[shape], boy = look === "boy", ok = (x, y) => { x -= WX; y -= WY; return (!H.brim || y >= 22) && (!boy || view === "side" || (view === "back" ? x >= 9 && x < 46 : y < 24 || (y < 30 && x >= 12 && x < 47))); };
  put(c, `髮${EYE_OF[view]}`, { ...at, only: ok });
}
function hatOn(c, shape, view, at, tip) {
  const H = HATS[shape], v = EYE_OF[view], sway = view === "back" ? (x) => [x, x - WX > 45 ? R((tip * (x - WX - 45)) / 11) : 0] : (x) => [x, x - WX < 12 ? R((tip * (12 - x + WX)) / 11) : 0];
  if (H.brim && view === "back") put(c, "帽背底", at);
  if (!H.bare) put(c, `${shape}${v}`, { ...at, col: sway });
  if (H.brim === "base") c.put(view === "side" ? "帽簷" : ["帽簷左", "帽簷右"], { ...at, art: ART.girl[view] });
  else if (H.brim) put(c, view === "side" ? "wide側簷" : [`wide${v}簷左`, `wide${v}簷右`], at);
  if (H.cuff) { if (view === "back") put(c, "star背底", at); put(c, `star${v}口`, at); }
  if (H.band) { if (view === "back") c.put("帽帶", { ...at, art: ART.girl.back, ink: swap(H.band) }); else put(c, [`帶${v}線`, `帶${v}`], { ...at, ink: swap(H.band) }); }
  if (H.bare) put(c, `${shape}${v}`, at);
  if (W.set.has(`${shape}${v}飾`)) put(c, `${shape}${v}飾`, at);
}

/** 魔杖：把原本的水晶拿掉，換上別的杖頭；shaft＝杖身換色；up 直的、lie 斜的 */
const rowsOf = (n) => wearArt.layers.find((l) => l.n === n).rows;
const turn = (r) => [...r[0]].map((_, x) => r.map((_, y) => r[r.length - 1 - y][x]).join(""));      // 順時針轉 90 度
const flip = (r) => r.map((l) => [...l].reverse().join(""));
const WANDS = {
  moon: { up: "杖月" }, flower: { up: "杖花" }, star: { up: "杖星", shaft: { c: "y", b: "g" } },
  ice: { up: "杖冰直", lie: "杖冰斜", turns: true, shaft: { c: "w", b: "m" } }, leaf: { up: "杖葉直", lie: "杖葉斜", turns: true },
};
const NO_GEM = (k) => ("WUM".includes(k) ? "_" : k);
function headOn(c, kind, cx, cy, how) {
  const Q = WANDS[kind], r = how === "lie" ? rowsOf(Q.lie ?? Q.up) : how === "back" ? flip(rowsOf(Q.lie ?? Q.up)) : how === "thrust" && Q.turns ? turn(rowsOf(Q.up)) : rowsOf(Q.up);
  const bottom = how === "up" && Q.turns ? r.length - 5 : r.length >> 1, left = how === "thrust" && Q.turns ? 4 : how === "lie" && Q.lie ? 3 : how === "back" && Q.lie ? r[0].length - 4 : r[0].length >> 1, low = how === "lie" || how === "back" ? (Q.lie ? r.length - 4 : bottom) : bottom;
  c.stamp(cx - left, cy - low, r);
}

/** 衣服花紋：只畫在衣服本色的格子上（[x, y] 是花紋的左上角） */
const MOTIF = { stars: ["_W_", "WWW", "_W_"], petal: ["pp_", "ppp", "_pp"], buttons: ["yyg", "ygg", "ggg"] };
const SPOTS = {
  stars: { girl: { side: [[12, 86], [20, 79], [25, 89], [39, 81], [46, 88], [36, 90]], front: [[14, 86], [22, 79], [26, 89], [35, 81], [41, 88], [18, 91]], back: [[12, 85], [20, 78], [23, 90], [32, 80], [40, 87], [33, 91]] }, boy: { side: [[17, 80], [22, 84], [35, 79], [39, 84], [14, 90], [40, 91]], front: [[17, 80], [22, 84], [34, 79], [38, 84], [19, 91], [36, 91]], back: [[17, 78], [22, 83], [31, 79], [36, 83], [17, 91], [33, 91]] } },
};
SPOTS.petal = SPOTS.stars;
SPOTS.buttons = { girl: { side: [[25, 78], [25, 85], [37, 78], [37, 85]], front: [[21, 79], [21, 86], [35, 79], [35, 86]], back: [] }, boy: { side: [[21, 78], [35, 78]], front: [[20, 66], [20, 79], [36, 66], [36, 79]], back: [] } };
function pattern(c, kind, look, view, dx, dy) {
  const cloth = (x, y) => "NV".includes(c.get(x, y)), F = SPOTS[kind];
  if (F) { for (const [x, y] of F[look][view]) { const X = x + dx(y), Y = y + dy, m = MOTIF[kind]; if (m.every((r, j) => [...r].every((k, i) => k === "_" || cloth(X + i, Y + j)))) c.stamp(X, Y, m); } return; }
  // 沿著金色下襬往上：hem 多兩道金邊、frost 一排尖尖的霜花
  for (let x = 4; x < 60; x++) for (let y = 98; y > 74; y--) if ("gy".includes(c.get(x, y))) {
    if (kind === "hem") { if (cloth(x, y - 5)) c.set(x, y - 5, "g"); if (cloth(x, y - 6)) c.set(x, y - 6, "y"); }
    else { const h = [1, 2, 3, 4, 3, 2][x % 6]; for (let k = 3; k <= h + 2; k++) if (cloth(x, y - k)) c.set(x, y - k, k === h + 2 && h > 2 ? "W" : "U"); }
    break;
  }
}
/** 飾品：圍巾和領結在披肩上面；蝴蝶結、髮夾在頭髮上（戴帽子之後畫）；眼鏡在眼睛上 */
function neckwear(c, wear, look, view, on, trail) {
  const v = EYE_OF[view];
  if (wear.acc === "scarf") { put(c, `圍巾${v}尾`, { ...on, ...(view === "side" ? { col: (x) => [x, x - WX < 12 ? R((trail * (12 - x + WX)) / 14) : 0] } : {}) }); put(c, [`圍巾${v}`, `圍巾${v}紋`], on); }
  if (wear.acc === "bow" && look === "boy" && view !== "back") put(c, `領結${v}`, on);
}
function headwear(c, wear, look, view, on, shut) {
  const v = EYE_OF[view];
  if (wear.acc === "bow" && look === "girl") put(c, `結${v}`, { ...on, ink: swap({ U: "X", M: "X", D: "Y" }) });
  if (view === "back") return;
  if (wear.acc === "clip") put(c, `夾${v}`, { ...on, dx: (on.dx ?? 0) + (look === "boy" && view === "front" ? 4 : 0) });
  if (wear.acc === "glasses" && !shut) put(c, view === "side" ? ["鏡側腿", "鏡側"] : ["鏡正", "鏡正梁"], { ...on, dx: (on.dx ?? 0) + (look === "boy" ? (view === "side" ? -2 : 0) : 0), dy: on.dy + (look === "boy" && view === "front" ? 1 : 0) });
}

/** 同學的髮色：頭和馬尾的亮、中間兩階換成自己的顏色（最暗的髮線、眼睛、靴子不變） */
const HAIR = (k) => (k === "c" ? "h" : k === "b" ? "j" : k);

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

function side(look, pose, f, over, wear) {
  const F = FIG[look].side, D = ART[look].side, q = SIDE[pose](f), lean = q.lean ?? 0, hop = q.hop ?? 0, sink = (q.sink ?? 0) - hop;
  const c = new Cel(D, PAD), at = (y) => R((lean * (112 - y)) / 62), H = at(46), row = (y) => [at(y), y];
  const A = q.arm, ax = H + (q.armX ?? 0), ay = sink + (q.armY ?? 0), piece = ([x, y, r]) => c.stamp(x + F.dx + ax, y + F.dy + ay, r);
  let glow;
  // 斗篷在最後面，下襬往後飄
  if (wear.cape) { const flow = (q.trail ?? 0) + wave(f, LOOP[pose] > 4 ? LOOP[pose] : 24, 2); put(c, "斗篷側", { dy: sink, row: (y) => [at(y - WY) + R((flow * Math.max(0, y - WY - 58)) / 38), y] }); }
  // 遠的那隻手和法杖（在身體後面）；舉杖時杖和拳頭畫在帽簷前面
  const kind = wear.wand, shaft = kind ? WANDS[kind].shaft : null, stick = ([x, y, r]) => { const X = x + F.dx + ax, Y = y + F.dy + ay; if (!kind) return c.stamp(X, Y, r); c.stamp(X, Y, r.map((l) => [...l].map((k) => shaft?.[k] ?? NO_GEM(k)).join(""))); headOn(c, kind, A.glow[0] + F.dx + ax - (A === THRUST ? 1 : 1), A.glow[1] + F.dy + ay, A === THRUST ? "thrust" : "up"); };
  if (A) { piece(A.sleeve); piece(A.cuff); if (A === THRUST) { stick(A.wand); piece(A.fist); } else c.put("斗篷裡", { dx: H, dy: sink }); glow = [A.glow[0] + F.dx + ax, A.glow[1] + F.dy + ay]; }
  else {
    const S = D.set.get("法杖"), hx = look === "boy" ? -4 : 0, hy = look === "boy" ? 1 : 0;
    c.put("法杖", { dx: ax, dy: ay, ink: shaft ? swap(shaft) : null, only: kind ? (x, y) => !"WUM".includes(S.at(x, y)) : null });
    c.put(["斗篷裡", "袖子", "袖口", "手"], { dx: ax, dy: ay }); glow = [66 + hx + ax, 45 + hy + ay];
    if (kind) headOn(c, kind, 67 + hx + ax, 44 + hy + ay, "lie");
  }
  // 馬尾：下面那頭甩比較多
  const ink = wear.hair ? HAIR : null;
  if (F.tail.length) c.put(F.tail, { dy: sink, ink, row: (y) => [H + R(((q.trail ?? 0) * (y - 50)) / 12), y] });
  const [bx, by] = q.back ?? [0, 0], [fx, fy] = q.front ?? [0, 0];
  if (q.walk != null) { leg(c, look, q.walk + 0.5, hop, true); leg(c, look, q.walk, hop, false); }
  else c.put(F.legs[0], { dx: bx, dy: -hop - by }).put(F.legs[1], { dx: fx, dy: -hop - fy });
  for (const n of [...F.cloth, null, ...F.cape]) {
    if (!n) { if (wear.robe?.pattern) pattern(c, wear.robe.pattern, look, "side", at, sink); continue; }
    if (n === "星" && wear.acc === "bow") continue;      // 領結別在星星的位置
    const L = D.set.get(n), whole = ["皮帶扣", "胸針", "星"].includes(n), g = n === "釦子" ? lumps(L) : null;
    c.put(n, { dy: sink, row, ...(whole ? { row: null, dx: at(L.y + (L.h >> 1)) } : g ? { row: (y) => [at(g.get(y) ?? y), y] } : {}) });
  }
  const [nx, ny] = q.near ?? [0, 0];
  c.put(["袖子2", "袖口2", "拳頭"], { dx: at(70) + nx, dy: sink + ny });
  const on = { dx: H, dy: sink };
  neckwear(c, wear, look, "side", { dx: at(54), dy: sink }, q.trail ?? 0);
  if (wear.hat) hairTop(c, wear.hat.shape, "side", on, look);
  c.put(F.head, { ...on, ink });
  if (wear.hat) hatOn(c, wear.hat.shape, "side", on, q.tip ?? 0);
  else c.put(F.hat[0], { ...on, col: (x) => [x, x < 14 ? R(((q.tip ?? 0) * (14 - x)) / 11) : 0] }).put(F.hat.slice(1), on);
  if (A === RAISE) { stick(A.wand); piece(A.fist); }
  if (q.eye) for (const [T, [x, y]] of [[NEAR, F.near], [FAR, F.far]]) { const [i, j, r] = T[q.eye]; c.stamp(x + i + H, y + j + sink, r); }
  else c.put("眼", { dx: H, dy: sink });
  c.put("腮紅", { dx: H, dy: sink });
  headwear(c, wear, look, "side", on, !!q.eye);
  if (q.mouth) c.stamp(F.mouth[0] + H, F.mouth[1] - 1 + sink, MOUTH[q.mouth]); else c.put("嘴", { dx: H, dy: sink });
  return done(c, F.ox, glow, over);
}
/** 穿齊一整套：身邊五顆小光點輪流亮（點 → 十字 → 點），只畫在空格上，不蓋到角色 */
const SPARK = [[-24, -70, 0], [26, -96, 0.35], [30, -34, 0.6], [-27, -22, 0.8], [4, -118, 0.2]];
function sparkle(F, cols, u) {
  if (!cols) return F;
  const px = F.px.slice(), dot = (x, y, k) => { const i = y * F.w + x; if (x >= 0 && y >= 0 && x < F.w && y < F.h && !F.px[i]) px[i] = k; };
  SPARK.forEach(([dx, dy, p], i) => { const a = (u + p) % 1, x = F.ox + dx, y = Math.max(3, F.oy + dy), k = cols[i % cols.length]; if (a > 0.6) return; const n = a > 0.15 && a < 0.45 ? (a > 0.24 && a < 0.36 ? 2 : 1) : 0; for (let j = -n; j <= n; j++) { dot(x + j, y, k); dot(x, y + j, k); } if (n) dot(x, y, CREAM); });
  return { ...F, px };
}
const CREAM = 0xffdcf4ff;      // 光點中間的米白（主角身上本來就有的顏色，不多用一色）
const hexU = (h) => { const n = parseInt(h.slice(1), 16); return ((0xff << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const done = (c, ox, glow, over) => { const f = c.plug(24, "V").smooth(1).tidy().finish(Math.floor(ox), 112, true, over); f.glow = glow ? [glow[0] + PAD.l, glow[1] + PAD.t] : null; return f; };

// ── 正面、背面 ──
function facing(look, view, pose, f, over, wear) {
  const F = FIG[look][view], D = ART[look][view], walk = pose === "walk", n = walk ? 16 : 24, s = walk ? wave(f, 16) : 0;
  const joy = pose === "joy", sink = walk ? (Math.abs(s) > 0.6 ? 0 : 1) : f % 24 < 12 ? 0 : 1, tail = R(wave(f, n / (walk ? 2 : 1), 3)), c = new Cel(D, PAD), up = [walk ? R(Math.max(0, s) * 5) : 0, walk ? R(Math.max(0, -s) * 5) : 0];
  const ink = wear.hair ? HAIR : null, tails = () => F.tail.forEach((t, i) => c.put(t, { dy: sink, ink, row: (y) => [R(((i ? tail : tail) * (y - 50)) / 12), y] }));
  if (wear.cape && view === "front") put(c, "斗篷正", { dy: sink });
  if (!F.tailTop) tails();
  F.legs.forEach((l, i) => c.put(l, { dy: -up[i] }));
  const swing = [R(s * 3), R(-s * 3)], arms = () => F.arms.forEach((a, i) => c.put(a, { dy: sink + swing[i] }));
  c.put(F.cloth, { dy: sink });
  if (wear.robe?.pattern) pattern(c, wear.robe.pattern, look, view, () => 0, sink);
  if (wear.cape && view === "back") put(c, "斗篷背", { dy: sink, row: (y) => [R((wave(f, n, 2) * Math.max(0, y - WY - 70)) / 28), y] });
  // 換過魔杖才拿在手上（正面、背面原本是空手）：借側面那支，背面左右翻
  if (wear.wand) {
    const S = ART.girl.side.set.get("法杖"), K = WANDS[wear.wand], back = view === "back", i = back ? 0 : 1, dy = sink + swing[i] + 24, X = (look === "boy" ? 0 : 0), base = back ? 8 : 48;
    const o = { dy, ink: K.shaft ? swap(K.shaft) : null, art: ART.girl.side, only: (x, y) => !"WUM".includes(S.at(x, y)) };
    if (back) c.stamp(base - 13 + X, 41 + dy, flip(girlSide.layers.find((l) => l.n === "法杖").rows).map((r) => [...r].map((k) => K.shaft?.[k] ?? NO_GEM(k)).join(""))); else c.put("法杖", { ...o, dx: base - 57 + X });
    headOn(c, wear.wand, back ? base - 10 + X : base + 10 + X, 44 + dy, back ? "back" : "lie");
  }
  arms(); c.put(wear.acc === "bow" ? F.cape.filter((k) => k !== "星") : F.cape, { dy: sink });
  neckwear(c, wear, look, view, { dy: sink }, 0);
  if (F.tailTop) tails();
  const on = { dy: sink };
  if (wear.hat) hairTop(c, wear.hat.shape, view, on, look);
  c.put(F.head, { ...on, ink }).put(F.ties, on);
  if (wear.hat) hatOn(c, wear.hat.shape, view, on, R(wave(f, n, 4))); else c.put(F.hat, on);
  if (F.face) {
    const e = joy ? "joy" : !walk && (f === 18 || f === 19) ? "shut" : null;
    if (e) for (const [x, y] of F.eyes) { const [i, j, r] = WIDE[e]; c.stamp(x + i, y + j + sink, r); } else c.put("眼", { dy: sink });
    c.put(["嘴", "腮紅"], { dy: sink });
    headwear(c, wear, look, view, on, !!e);
  } else headwear(c, wear, look, view, on, true);
  return done(c, F.ox, null, over);
}

// 畫過的留著，最多 160 張（大約 10 MB）：換裝搭配很多，全部留著手機記憶體會不夠
const cache = new Map();
function kept(key, make) {
  let f = cache.get(key);
  if (f) cache.delete(key); else f = make();
  cache.set(key, f);
  if (cache.size > 160) cache.delete(cache.keys().next().value);
  return f;
}
function build(look, view, pose, f, attr, wear) {
  const over = { ...tones(wear.hat?.color ?? attr) }, light = (h) => [1, 3, 5].reduce((s, i) => s + parseInt(h.slice(i, i + 2), 16), 0) > 560, dark = (h) => (light(h) ? mixHex(h, "#4a3a80", 0.4) : mixHex(h, "#0a0818", 0.4));      // 淺色衣服的暗面帶一點紫，不要灰灰髒髒的
  if (wear.robe) Object.assign(over, { N: wear.robe.color, V: dark(wear.robe.color) });
  if (wear.cape) Object.assign(over, { C: wear.cape.color, S: dark(wear.cape.color) });
  if (wear.acc === "bow") Object.assign(over, wear.cape ? { X: wear.cape.color, Y: dark(wear.cape.color) } : { X: "#c8384a", Y: "#7a2038" });
  // 全身 16 色：多了斗篷（領結、同學的髮色）兩色，就把眼白併進米白、米白的暗面併進膚色
  if (wear.hair) Object.assign(over, { h: wear.hair[0], j: mixHex(wear.hair[0], wear.hair[1], 0.6) });
  if (wear.cape || over.X || wear.hair) Object.assign(over, { W: "#fff4dc", m: "#ffdcb8" });
  const F = view === "side" ? side(look, pose, f, over, wear) : facing(look, view, pose, f, over, wear);
  const tone = { gold: "#f8b63e", white: "#fff4dc", hatL: over.U ?? "#b9a8ff", cape: over.C ?? "#ffffff" };
  return sparkle(F, wear.spark?.map((k) => hexU(tone[k])), f / Math.max(LOOP[pose], 24));
}
export function heroCel(look, view = "side", pose = "idle", t = 0, attr = "#8a7cff", wear = {}) {
  if (view !== "side" && pose !== "walk") pose = "idle";
  if (!SIDE[pose]) pose = "idle";
  const f = tick(t, LOOP[pose]);
  // 待機有很多格其實一模一樣：用「這一格實際怎麼動」當鑰匙，不用重畫（斗篷、光點每格都在動，就照格數分）
  const same = pose !== "idle" || wear.cape || wear.spark ? f : view === "side" ? JSON.stringify(SIDE.idle(f)) : [f % 24 < 12, R(wave(f, 24, 3)), R(wave(f, 24, 4)), f === 18 || f === 19].join();
  return kept([look, view, pose, same, attr, JSON.stringify(wear)].join("|"), () => build(look, view, pose, f, attr, wear));
}
