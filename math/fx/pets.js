// 寵物（企劃書 8b.1）：五座學院各一隻，三個樣子（0 幼年、1 成長、2 進化），還有五顆蛋。都面向右邊。
// 2026-12-22 換成逐格手畫的圖（fx/art/pet-*.js，使用者通過）；動作是把手畫圖層搬位置，眼睛和嘴永遠整塊搬，不變形。
//   fire 焰尾狐（尾巴 1→2→4 條火）、water 泡泡海豹（月亮花紋、水花皇冠）、ice 霜冠企鵝（冰晶冠、冰羽披肩）、
//   forest 六角龜（芽→葉→開花的樹）、thunder 雷紋貓（閃電尾巴、雲朵領口、雷球）
//
// petFrame(id, form, pose, t) → { w, h, ox, oy, px, colors, k }（原點＝腳底中央；同一隻同一個樣子每個姿勢都一樣大）
//   pose：idle 待機、happy 開心、cast 放魔法、walk 走路、sleep 睡覺、eat 吃東西（不認得的當 idle）
//   k＝0.5：1 格在 384×216 的戰鬥畫面、320×180 的房間裡都是半格（圖比以前細一倍，站在主角旁邊的大小跟以前差不多）
// eggFrame(id, t, { shake, crack }) → 同上。shake 0～2 搖多大、crack 0～3 裂幾道
//
// 節奏：每秒 12 格。起跳前壓低、一格就跳到半高、頂端停兩格、落地再壓低一下（快進慢出）。
// 特效只用那隻自己的顏色、而且很少：開心 4 顆、放魔法 6 顆，待機偶爾 1 顆。
import { drawn, Cel, rowMap, tick, memoSmall } from "./_drawn.js";
import f0 from "./art/pet-fire-0.js"; import f1 from "./art/pet-fire-1.js"; import f2 from "./art/pet-fire-2.js";
import w0 from "./art/pet-water-0.js"; import w1 from "./art/pet-water-1.js"; import w2 from "./art/pet-water-2.js";
import i0 from "./art/pet-ice-0.js"; import i1 from "./art/pet-ice-1.js"; import i2 from "./art/pet-ice-2.js";
import t0 from "./art/pet-forest-0.js"; import t1 from "./art/pet-forest-1.js"; import t2 from "./art/pet-forest-2.js";
import c0 from "./art/pet-thunder-0.js"; import c1 from "./art/pet-thunder-1.js"; import c2 from "./art/pet-thunder-2.js";
import ef from "./art/pet-fire-egg.js"; import ew from "./art/pet-water-egg.js"; import ei from "./art/pet-ice-egg.js"; import et from "./art/pet-forest-egg.js"; import ec from "./art/pet-thunder-egg.js";

export const PET_IDS = ["fire", "water", "ice", "forest", "thunder"];
export const PET_K = 0.5;
export const PET_FRAMES = { idle: 48, happy: 10, cast: 12, walk: 8, sleep: 36, eat: 12 };
/** 每個姿勢一個循環幾秒（家園、面板要算時間可以用） */
export const PET_LOOP = Object.fromEntries(Object.entries(PET_FRAMES).map(([k, v]) => [k, v / 12]));
/** 四邊多留的格子：跳起來、特效用 */
export const PET_PAD = { l: 9, r: 9, t: 20, b: 1 };

const TAU = Math.PI * 2, FACE = ["眼", "鼻子", "嘴", "腮紅", "鬍鬚", "眉"];
// 每張圖量好的位置。ox：腳底中央；eyes：每隻眼睛 [x, y, 寬, 高]；dup：吸氣時重複的那一排（脖子以下、腳以上）；cut：壓低時抽掉哪幾排（避開臉）；
// head：會跟著點頭的圖層；lie：睡覺趴下時抽掉腳的哪幾排；legs：四隻腳 [圖層, 左, 右, 從哪一排開始動, 哪一組]（同一組一起抬）
const ART = {
  fire: [
    { D: f0, ox: 27, eyes: [[28, 13, 6, 7], [37, 13, 5, 7]], dup: 31, cut: [31, 34, 37, 33, 36, 40], head: ["遠耳", "頭"], ear: "遠耳",
      tails: [{ n: ["尾巴", "火焰"], base: 41, top: 10, tip: 21 }] },
    { D: f1, ox: 36, eyes: [[47, 19, 9, 8]], dup: 41, cut: [39, 42, 45, 48, 41, 44], head: ["遠耳", "頭"], ear: "遠耳",
      tails: [{ n: ["尾巴", "火焰"], base: 35, top: 7, tip: 18 }, { n: ["尾巴2", "火焰2"], base: 44, top: 16, tip: 27 }],
      lie: [48, 49, 50, 51, 52, 53, 54, 55], legs: [["遠後腳", 28, 36, 49, 1], ["遠前腳", 47, 56, 47, 0], ["身體", 15, 28, 50, 0], ["身體", 38, 50, 50, 1]] },
    { D: f2, ox: 53, eyes: [[68, 26, 10, 9]], dup: 53, cut: [50, 54, 58, 62, 66, 52], head: ["遠耳", "頭"], ear: "遠耳",
      tails: [{ n: ["尾巴", "火焰"], base: 45, top: 1, tip: 17 }, { n: ["尾巴2", "火焰2"], base: 48, top: 11, tip: 25 }, { n: ["尾巴3", "火焰3"], base: 57, top: 26, tip: 40 }, { n: ["尾巴4", "火焰4"], base: 74, top: 51, tip: 62 }],
      lie: [64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74], legs: [["遠後腳", 44, 55, 67, 1], ["遠前腳", 67, 79, 66, 0], ["身體", 29, 42, 69, 0], ["身體", 56, 71, 69, 1]] },
  ],
  water: [
    { D: w0, ox: 27, eyes: [[31, 22, 5, 6], [40, 22, 5, 6]], dup: 35, cut: [34, 36, 38, 35, 37, 39], float: ["泡泡"], fluke: ["尾巴", 13, 1], flip: ["前鰭", 27, 14] },
    { D: w1, ox: 35, eyes: [[43, 27, 6, 7], [54, 27, 5, 7]], dup: 45, cut: [43, 47, 51, 54, 45, 49], float: ["泡泡"], fluke: ["尾巴", 15, 1], flip: ["前鰭", 40, 23] },
    { D: w2, ox: 41, eyes: [[50, 36, 7, 8], [63, 36, 6, 8]], dup: 58, cut: [54, 59, 64, 69, 57, 62], float: ["皇冠"], drops: "水滴", fluke: ["尾巴", 18, 2], flip: ["前鰭", 50, 26] },
  ],
  ice: [
    { D: i0, ox: 23, eyes: [[17, 17, 8, 8], [32, 16, 5, 6]], dup: 36, cut: [34, 37, 40, 43, 35, 38], head: ["冰冠"], crown: [1, 11], wing: ["翅膀", 18, 5, 31, 42], feet: 24 },
    { D: i1, ox: 29, eyes: [[23, 24, 9, 9], [40, 24, 5, 8]], dup: 52, cut: [46, 51, 56, 61, 48, 53], head: ["頭", "脖子線", "中冰", "左冰", "右冰"], crown: [2, 18], wing: ["翅膀", 25, 6, 42, 61], wing2: ["遠翅", 42, 49, 41, 58], feet: 30 },
    { D: i2, ox: 39, eyes: [[33, 37, 10, 10], [54, 37, 6, 10]], dup: 74, cut: [70, 75, 80, 85, 72, 78], head: ["頭", "中冰", "左冰", "左小冰", "右冰", "右小冰", "冠帶"], crown: [2, 32], wing: ["翅膀", 37, 16, 66, 85], wing2: ["遠翅", 58, 65, 66, 83], feet: 40 },
  ],
  forest: [
    { D: t0, ox: 21, eyes: [[35, 17, 7, 8]], dup: 30, cut: [30, 33, 32, 36, 31, 34], head: ["脖子", "頭", "斑點"], peek: 4, plant: [["芽"], 11, 1, 2],
      lie: [37, 38, 39], legs: [["遠腳", 30, 39, 36, 0], ["腳", 3, 14, 37, 0], ["腳", 20, 31, 37, 1]] },
    { D: t1, ox: 29, eyes: [[48, 26, 9, 9]], dup: 45, cut: [44, 47, 50, 53, 46, 49], head: ["脖子", "頭", "斑點"], peek: 5, plant: [["芽"], 17, 1, 3],
      lie: [53, 54, 55, 56, 57], legs: [["遠後腳", 17, 23, 57, 1], ["遠前腳", 44, 55, 52, 0], ["後腳", 5, 19, 53, 0], ["前腳", 27, 42, 53, 1]] },
    { D: t2, ox: 38, eyes: [[66, 55, 10, 10]], dup: 79, cut: [76, 80, 84, 88, 78, 82], head: ["脖子", "頭", "斑點"], peek: 5, plant: [["樹冠", "花", "花2", "花3", "花4", "小葉", "樹幹"], 45, 2, 3],
      lie: [86, 87, 88, 89, 90, 91, 92, 93], legs: [["遠後腳", 21, 29, 93, 1], ["遠前腳", 57, 72, 86, 0], ["後腳", 7, 24, 87, 0], ["前腳", 39, 57, 87, 1]] },
  ],
  thunder: [
    { D: c0, ox: 28, eyes: [[27, 15, 8, 8], [39, 14, 4, 6]], dup: 30, cut: [30, 32, 34, 36, 31, 33], head: ["遠耳", "頭"], ear: "遠耳", tails: [{ n: ["尾巴", "閃電"], base: 41, top: 22 }] },
    { D: c1, ox: 35, eyes: [[51, 20, 9, 9], [65, 20, 5, 9]], dup: 45, cut: [42, 46, 50, 54, 44, 48], head: ["遠耳", "頭"], ear: "遠耳", tails: [{ n: ["尾巴", "閃電"], base: 43, top: 11 }],
      lie: [54, 55, 56, 57, 58, 59], legs: [["遠後腳", 28, 39, 55, 1], ["遠前腳", 50, 63, 54, 0], ["身體", 13, 25, 57, 0], ["身體", 41, 55, 56, 1]] },
    { D: c2, ox: 51, eyes: [[62, 23, 10, 11], [78, 23, 5, 11]], dup: 67, cut: [64, 69, 74, 78, 66, 72], head: ["遠耳", "頭"], ear: "遠耳", tails: [{ n: ["尾巴", "閃電"], base: 86, top: 20 }], orb: true },
  ],
};
for (const id of PET_IDS) for (const A of ART[id]) { A.D = drawn(A.D, PET_K); A.foot = A.D.h - 1; A.head ??= []; A.neck = Math.min(...A.cut); }

// 眼睛閉起來（往下彎）和開心（往上彎）：照眼睛的寬度畫，兩端粗、中間圓
const arc = (w, up) => {
  const m = w >= 8 ? 2 : 1, rows = w >= 8
    ? ["ee" + "_".repeat(w - 4) + "ee", "eee" + "_".repeat(w - 6) + "eee", "_" + "e".repeat(w - 2) + "_", "_".repeat(m) + "e".repeat(w - 2 * m) + "_".repeat(m)]
    : ["e" + "_".repeat(w - 2) + "e", "e".repeat(w), "_" + "e".repeat(w - 2) + "_"];
  return up ? rows.reverse() : rows;
};

// 小特效：每隻一種（四角圓的小塊，外框自動補）
const BIT = {
  fire: ["_yy_", "yYYy", "yYYy", "_yy_"], water: ["_cc_", "cWcc", "cccc", "_cc_"], ice: ["_BB_", "BWWB", "BWWB", "_BB_"],
  forest: ["aa__", "aaF_", "_FFF", "__FF"], thunder: ["__yy", "_yyy", "yyy_", "yy__"],
};
BIT.water2 = BIT.water;

// ───────── 一格動作 ─────────
//               壓低 → 跳到半高 → 頂端 → 落下 → 落地壓低
const HAPPY = { sq: [3, -1, -2, 0, 0, 0, 0, -1, 4, 2], hop: [0, 5, 9, 11, 11, 10, 7, 3, 0, 0] };
const CAST = { sq: [1, 3, 4, -2, -2, 0, 0, 0, 0, 3, 2, 0], hop: [0, 0, 0, 5, 9, 11, 11, 9, 5, 0, 0, 0] };

/** 這個姿勢、這一格的身體：sq 壓低幾排（負的＝拉長）、hop 離地、lean 整隻往右歪幾格、eye 眼睛、nod 頭往下幾格、power 特效強度 */
function bodyOf(id, A, pose, n) {
  const B = { sq: 0, hop: 0, lean: 0, eye: "open", nod: 0, nodX: 0, power: 0, gait: -1 };
  if (pose === "happy") Object.assign(B, { sq: HAPPY.sq[n], hop: HAPPY.hop[n], eye: "smile", power: 1 });
  else if (pose === "cast") Object.assign(B, { sq: CAST.sq[n], hop: CAST.hop[n], eye: n === 1 || n === 2 ? "shut" : "open", power: n >= 3 && n <= 9 ? 2 : 1 });
  else if (pose === "sleep") Object.assign(B, { sq: n >= 10 && n < 26 ? 3 : 4, eye: "shut", power: -1 });
  else if (pose === "eat") {
    const d = [1, 3, 3, 1, 3, 3, 1, 0, 0, 0, 0, 0][n];
    if (A.head.length && id !== "ice") Object.assign(B, { nod: d, nodX: d ? 1 : 0, sq: d ? 1 : 0 }); else B.sq = d;
    if ([1, 2, 4, 5].includes(n)) B.eye = "shut"; else if (n >= 7) B.eye = "smile";
  } else if (pose === "walk") {
    B.gait = n / 8;
    if (id === "ice") B.lean = [0, 2, 2, 1, 0, -2, -2, -1][n];                                       // 企鵝左右搖
    else if (id === "water") Object.assign(B, { sq: [2, 3, 1, -1, -2, -1, 0, 1][n], hop: [0, 0, 1, 3, 3, 1, 0, 0][n] });  // 海豹一撲一撲
    else if (!A.legs) Object.assign(B, { sq: [3, 1, -1, 0, 0, 0, -1, 2][n], hop: [0, 2, 6, 8, 8, 5, 2, 0][n] });          // 坐著的：小步跳
    else B.hop = [0, 1, 1, 0, 0, 1, 1, 0][n];
  } else {
    const b = n % 24;
    B.sq = b >= 8 && b < 20 ? -1 : 0;                         // 一呼一吸
    if (n === 44 || n === 45) B.eye = "shut";                 // 眨眼
    if (id === "ice") B.lean = Math.round(1.4 * Math.sin((n / 48) * TAU * 2));
  }
  return B;
}

const make = memoSmall((id, form, pose, n) => {
  const A = ART[id][form], { D } = A, B = bodyOf(id, A, pose, n), c = new Cel(D, PET_PAD), slow = pose === "sleep" ? 0.5 : 1;
  const rows = rowMap(D.h, pose === "sleep" && A.lie ? { cut: A.lie.slice(0, A.lie.length - (B.sq === 3 ? 1 : 0)) } : B.sq >= 0 ? { cut: A.cut.slice(0, B.sq) } : { dup: Array(-B.sq).fill(A.dup) });
  // 整隻歪一邊：脖子以上整塊移（臉不變形），以下越靠近腳移越少
  const lean = (y) => (!B.lean ? 0 : y <= A.neck ? B.lean : Math.round((B.lean * (A.foot - y)) / (A.foot - A.neck)));
  const has = (nm) => D.set.has(nm);
  /** 放一層：先套整隻的動作（壓低、歪），再套這一層自己的（local(x, y) → 原本的 [x, y]） */
  const put = (names, local = null, hop = B.hop) => { for (const nm of [].concat(names)) if (has(nm)) if (drop.has(nm)) c.put(nm, { dy: drop.get(nm), from: local }); else c.put(nm, local ? { dy: -hop, from: (x, y) => { const s = rows(y); return local(x - lean(s), s); } } : { dy: -hop, row: (y) => { const s = rows(y); return [lean(s), s]; } }); };
  const phase = (n / PET_FRAMES[pose]) * TAU, wave = (k, off = 0) => Math.sin(phase * k + off);
  const loops = pose === "idle" ? 3 : pose === "sleep" ? 1 : pose === "walk" ? 1 : 2;

  // ── 每一層自己的動作 ──
  const local = new Map(), drop = new Map(), set = (names, fn) => { for (const nm of [].concat(names)) local.set(nm, fn); };
  const shift = (dx, dy) => (x, y) => [x - dx, y - dy];
  if (A.head.length && (B.nod || B.nodX)) set([...A.head, ...FACE], shift(B.nodX, B.nod));
  // 尾巴：根部不動，越往上擺越多；火焰的尖端再多晃一下、長短變化
  (A.tails ?? []).forEach((T, i) => {
    const amp = (form ? 2 : 1.4) + (B.power > 0 ? 1 : 0), s = wave(loops, i * 1.3) * amp * (T.base - T.top) / (24 + 16 * form), grow = T.tip ? Math.round(wave(loops * 4, i * 2.1) * 0.9 + (B.power > 0 ? B.power : B.power < 0 ? -1 : 0)) : 0;
    const f = (x, y) => {
      if (y >= T.base) return [x, y];
      const lick = T.tip && y < T.tip - 3 ? Math.round(wave(loops * 4, i * 2.1 + 1) * ((T.tip - 3 - y) / 6)) : 0;
      // 火變高：從火焰中間重複幾排；變矮：抽掉幾排
      const m = T.tip ? Math.round((T.top + T.tip) / 2) : 0, sy = !grow || y > m ? y : grow > 0 ? (y <= m - grow ? y + grow : m) : y + grow;
      return [x - Math.round((s * (T.base - y)) / (T.base - T.top)) - lick, sy];
    };
    // 趴下睡覺：尾巴不壓扁，整條往下放（最低放到地上）；rows 已經把上半身往下移了，這裡只補回被抽掉的部分
    if (pose === "sleep" && A.lie) { const low = Math.max(...T.n.map((q) => D.set.get(q)).map((l) => l.y + l.h - 1)), down = Math.min(rows.top, A.foot - 1 - low); drop.set(T.n[0], down); drop.set(T.n[1], down); }
    set(T.n, f);
  });
  if (A.float) set(A.float, shift(0, -Math.round(1.6 + 1.6 * wave(pose === "idle" ? 2 : 1, 1)) - (B.power > 1 ? 4 : 0)));
  if (A.drops) set(A.drops, (x, y) => [x, y + Math.round(1.2 + 1.4 * wave(pose === "idle" ? 2 : 1, 1 + Math.floor(x / 13)))]);
  if (A.fluke) { const [nm, x0, x1] = A.fluke, k = (B.power > 0 ? 4 : B.power < 0 ? 1 : 2.4) * wave(loops, 0.6); set(nm, (x, y) => [x, y + (x < x0 && y < A.neck + 10 ? Math.round((k * (x0 - x)) / (x0 - x1)) : 0)]); }
  // 前鰭：待機偶爾拍兩下
  if (A.flip) { const [nm, x0, x1] = A.flip, up = pose === "idle" ? { 27: 2, 28: 3, 29: 1, 31: 2, 32: 3, 33: 1 }[n] ?? 0 : pose === "happy" ? 3 : 0; if (up) set(nm, (x, y) => [x, y + (x < x0 ? Math.round((up * (x0 - x)) / (x0 - x1)) : 0)]); }
  // 企鵝翅膀：外側往外張開（待機偶爾、開心和放魔法一直拍）
  if (A.wing) {
    const open = pose === "idle" ? { 30: 2, 31: 3, 32: 2, 34: 2, 35: 3, 36: 1 }[n] ?? 0 : B.power > 0 ? (n % 2 ? 4 : 2) : pose === "walk" ? 2 : 0;
    for (const [W, dir] of [[A.wing, -1], [A.wing2, 1]]) if (W && open) { const [nm, , , y0, y1] = W; set(nm, (x, y) => [x - dir * Math.round((open * Math.max(0, y - y0)) / (y1 - y0)), y]); }
  }
  // 烏龜：殼上的植物隨風搖（越高搖越多）；頭偶爾縮回去再探出來
  if (A.plant) { const [nm, base, top, amp] = A.plant, s = (amp + (B.power > 0 ? 1.5 : 0)) * wave(loops) * (B.power < 0 ? 0.5 : 1); set(nm, (x, y) => [x - (y < base ? Math.round((s * (base - y)) / (base - top)) : 0), y]); }
  if (A.peek && pose === "idle") { const d = [0, 1, 3, 4, 4, 4, 4, 3, 1, 0][n - 28] ?? 0; if (d) set([...A.head, ...FACE], shift(-Math.min(d, A.peek), 0)); }
  if (A.peek && pose === "sleep") set([...A.head, ...FACE], shift(-A.peek, 1)), set(["遠前腳", form ? "" : "遠腳"], shift(-A.peek - 3, 0));
  if (A.ear && pose === "idle" && (n === 20 || n === 22)) set(A.ear, shift(0, 1));      // 遠耳抖兩下
  // 四隻腳：踩地的往後推、抬起來的往前跨
  const legs = B.gait >= 0 && A.legs ? A.legs.map(([nm, a, b, y0, g]) => { const p = (B.gait + g * 0.5) % 1, dx = Math.round((form ? 5 : 3) * Math.cos(p * TAU)), up = p > 0.5 ? Math.round((form ? 4 : 3) * Math.sin((p - 0.5) * TAU)) : 0; return { nm, a, b, y0, dx, up }; }) : [];
  for (const nm of new Set(legs.map((l) => l.nm))) {
    const L = legs.filter((l) => l.nm === nm);
    set(nm, (x, y) => {
      for (const l of L) if (y >= l.y0) { const sx = x - Math.round((l.dx * (y - l.y0)) / (A.foot - l.y0)); if (sx >= l.a && sx <= l.b) return [sx, y + l.up > A.foot ? -99 : y + l.up]; }
      return L.some((l) => y >= l.y0 && x >= l.a && x <= l.b) ? [-99, -99] : [x, y];
    });
  }
  // 企鵝的腳：歪右邊抬左腳
  if (A.feet && B.lean && pose === "walk") set("腳", (x, y) => { const up = (B.lean > 0) === (x < A.feet) ? 2 : 0; return [x, y + up > A.foot ? -99 : y + up]; });

  // ── 照原稿的前後順序放 ──
  const open = B.eye === "open", skip = new Set(open ? [] : ["眼"]);
  for (const nm of D.names) if (!skip.has(nm) && !(A.orb && /^(雷球|火花)/.test(nm))) put(nm, local.get(nm) ?? null, A.feet && nm === "腳" && pose === "walk" ? 0 : B.hop);
  // 冰冠一道亮光掃過
  if (A.crown && pose !== "sleep") { const [a, b] = A.crown, at = pose === "idle" ? (n - 10) * 5 : (n % 10) * 7; c.paint((x, y, ch) => ((ch === "b" || ch === "D") && Math.abs(x + (y + B.hop) - A.ox + 14 - at) < 2 ? "B" : null), a - 14, b - B.hop); }
  // 閃電尾巴偶爾亮一下（只有暗面變亮，不整條閃白）
  if (id === "thunder" && (B.power > 0 ? n % 2 : n === 9 || n === 11 || n === 33)) c.paint((x, y, ch) => (ch === "g" ? "y" : null));
  c.smooth(4);
  // 閉眼、笑眼：整塊蓋在眼睛的位置
  if (!open) for (const [x, y, w, h] of A.eyes) {
    const dx = local.has("眼") ? x - local.get("眼")(x, y)[0] : 0, dy = local.has("眼") ? y - local.get("眼")(x, y)[1] : 0;
    c.stamp(x + dx + lean(y), y + dy + rows.move(y) - B.hop + Math.round(h * (B.eye === "smile" ? 0.3 : 0.45)), arc(w, B.eye === "smile"));
  }
  // 雷球：上下飄，四顆小火花繞著它轉
  if (A.orb) {
    const by = Math.round(1.5 * wave(pose === "idle" ? 2 : 1)) - (B.power > 1 ? 2 : 0), fall = B.power < 0 ? 4 : 0;
    c.put("雷球", { dy: by - B.hop + fall });
    for (let i = 0; i < 4; i++) { const a = (n / PET_FRAMES[pose]) * TAU * (pose === "idle" ? 2 : 1) + (i * TAU) / 4; c.stamp(Math.round(87.5 + Math.cos(a) * 8), Math.round(13 + Math.sin(a) * 9.5) + by - B.hop + fall, ["yy", "yy"]); }
  }
  bits(c, id, A, pose, n, B);
  return c.finish(A.ox, A.foot, true);
});

// 小特效：開心時 4 顆往外蹦、放魔法時 6 顆繞一圈散開、待機偶爾飄 1 顆。只畫在空的地方：碰到身體或畫布邊就不畫
function bits(c0, id, A, pose, n, B) {
  const c = { stamp(x, y, rows) {
    if (!rows.length || x - 1 < -c0.l || y - 1 < -c0.t || x + 5 > c0.W - c0.l || y + rows.length + 1 > c0.H - c0.t) return;
    for (let j = -2; j <= rows.length + 1; j++) for (let i = -2; i <= 5; i++) if (c0.get(x + i, y + j) !== ".") return;
    c0.stamp(x, y, rows);
  } };
  const S = BIT[id], cx = A.ox - 2, mid = Math.round(A.D.h * 0.45), R = Math.round(Math.max(A.D.w, A.D.h) * 0.5);
  if (pose === "happy" && n >= 2 && n <= 7) for (let i = 0; i < 4; i++) { const a = -Math.PI * (0.12 + i * 0.253), r = R * (0.72 + (n - 2) * 0.08); c.stamp(Math.round(cx + Math.cos(a) * r), Math.round(mid + Math.sin(a) * r * 0.9 + (n - 2) * (n - 2) * 0.35), S); }
  if (pose === "cast" && n >= 3 && n <= 9) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + n * 0.22, r = R * (0.66 + (n - 3) * 0.07); c.stamp(Math.round(cx + Math.cos(a) * r), Math.round(mid - B.hop * 0.6 + Math.sin(a) * r * 0.8), S); }
  if (pose === "idle" && n >= 16 && n < 40) {
    const k = n - 16;
    if (id === "fire") { const T = A.tails.at(-1); c.stamp(Math.round((A.D.set.get(T.n[1]).x + 4) + 1.5 * Math.sin(k * 0.6)), T.top - 6 - Math.round(k * 0.5), k < 14 ? S : k < 20 ? ["YY", "YY"] : []); }
    if (id === "ice" || id === "forest") c.stamp(Math.round((id === "ice" ? A.D.w - 5 : 2) + 2.5 * Math.sin(k * 0.5)), Math.round(A.D.h * 0.25 + k * (A.D.h * 0.022)), k < 20 ? S : []);
  }
}

const pet = (id) => (ART[id] ? id : "fire");
export function petFrame(id = "fire", form = 0, pose = "idle", t = 0) {
  const i = pet(id), f = Math.max(0, Math.min(2, form | 0)), p = PET_FRAMES[pose] ? pose : "idle", n = tick(t, PET_FRAMES[p]);
  return make(`${i}${f}${p}${n}`, i, f, p, n);
}

/** 原圖本身（不含留邊、不含特效）的大小，單位是「格」：top＝頭頂外框比腳底高幾格、bw＝身體寬。
 *  戰鬥裡頁頁要站多高、影子多寬用這個（要乘 PET_K 才是畫面上的大小）；直接掃 petFrame 會掃到雪花、火星，頁頁會被抬高。 */
export function petBox(id = "fire", form = 0) {
  const { D } = ART[pet(id)][Math.max(0, Math.min(2, form | 0))];
  return { top: D.h - 1, bw: D.w };
}

// ───────── 蛋 ─────────
const EGG = Object.fromEntries(Object.entries({ fire: ef, water: ew, ice: ei, forest: et, thunder: ec }).map(([k, a]) => [k, drawn({ ...a, lines: "Kx", pal: { ...a.pal, x: "#7a5458" } }, PET_K)]));
// 裂痕：從蛋的上半部往下折，裂越多道越長、越多岔（用蛋殼的深色，不用黑）
const CRACK = [
  [[15, 7, 2], [14, 8, 2], [13, 9, 2], [14, 10, 2], [15, 11, 2], [16, 12, 2], [15, 13, 2]],
  [[14, 14, 2], [13, 15, 2], [12, 16, 2], [13, 17, 2], [14, 18, 2], [17, 13, 2], [18, 14, 2], [19, 15, 2], [18, 16, 2]],
  [[15, 19, 2], [16, 20, 2], [15, 21, 2], [11, 17, 2], [10, 18, 2], [9, 19, 2], [19, 17, 2], [20, 18, 2], [21, 19, 2], [20, 20, 2], [14, 22, 2]],
];
const egg = memoSmall((id, s, crack) => {
  const D = EGG[id], c = new Cel(D, { l: 6, r: 6, t: 6, b: 1 });
  const row = (y) => [Math.round((s * (D.h - 1 - y)) / (D.h - 1)), y];
  c.put(D.names, { row });
  for (const part of CRACK.slice(0, crack)) for (const [x, y, w] of part) c.stamp(x + row(y)[0], y, ["x".repeat(w)]);
  return c.smooth().finish(16, D.h - 1);
});
export function eggFrame(id = "fire", t = 0, { shake = 0, crack = 0 } = {}) {
  const s = shake > 0 ? Math.round(Math.sin(t * 22) * 2.6 * Math.min(2, shake)) : 0, n = Math.max(0, Math.min(3, crack | 0));
  return egg(`${pet(id)}${s}:${n}`, pet(id), s, n);
}
