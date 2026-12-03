// 引導：功能一步一步開（企劃書 8b.4，v1.5 第 5 批，2026-12-01）
// 只有規則、不碰畫面；大廳（scenes/hub.js）照這裡畫小鎖、「新」字、上方的「下一步」。
//
// ── 功能解鎖表（照 data.js 的 LEVEL_REWARDS 與大廳現有設施整理）──
// | 功能（在哪）              | 什麼時候開                              | 舊玩家用過就算開（不會被鎖住）
// |---------------------------|-----------------------------------------|------------------------------------------
// | 共鳴之井、院長、浮空船碼頭 | 一直開（入學典禮在井）                  | —
// | 星芽花園（主線）           | 入學後                                  | —
// | 寵物（廣場上的寵物）         | 拿到第一顆蛋（入學後頁頁就送）           | 有蛋或寵物
// | 學院商店、宿舍（家園）     | 打完星芽花園第 1 關                     | 買過東西、有寵物食物、換過衣服／佈置過房間
// | 五座學院（學院練習）       | 打完星芽花園第 2 關；最晚 Lv8           | 練習過、拿過學院的蛋
// |                           |   LEVEL_REWARDS 的「Lv8 開放練習場」＝學院練習：一般照主線進度會更早開，Lv8 是保底
// | 委託（布告欄）             | 打完星芽花園第 3 關                     | 領過委託
// | 千頁圖書館                 | 打完星芽花園第 3 關（下一區上層書庫在這）| 看過圖鑑、上過課、二年級區有星星
// | 分晶溫室、刻度鐘塔         | 淨化星芽花園（打倒墨水大王）             | 種過盆栽／升過階、玩過挑戰、三四年級區有星星；可以升階考核時鐘塔也會開
// | 寵物食物（商店，教一次）   | 第一隻寵物孵出來                         | 買過食物
// | 挑戰模式（鐘塔，教一次）   | Lv15                                    | 玩過挑戰
// | 副屬性（共鳴之井，教一次） | Lv20                                    | 選過副屬性
// ※ 家園的陽台（企劃書寫「第一隻寵物孵化開陽台」）：家園那一批做好陽台後，在 STEPS 加一筆 at: "b_dorm" 的教學就好。
//
// 「看過了」記在 s.flags.guide.seen（陣列）。看過的永遠算開著，不會再鎖回去。
// 上方「下一步」的順序（hub 照 nextStep）：還沒入學 → 新開、還沒去過的功能 → 蛋可以孵 → 可以升階考核 → 主線。

import { GRADES } from "./data.js";
import { petsOf, eggReady } from "./pets.js";
import { rankExamReady } from "./growth.js";
import { PET_IDS } from "../fx/pets.js";

const st = (s, k) => (s.stars?.[k] ?? 0) > 0;
const g1 = (s, n) => st(s, `g1-${n}`) || st(s, "g1-boss");
const anyStar = (s, g) => Object.keys(s.stars ?? {}).some((k) => k.startsWith(`${g}-`) && s.stars[k] > 0);
const hasPet = (s) => Object.keys(petsOf(s).have).length > 0;
const keys = (o) => Object.keys(o ?? {}).length;
const ACAD = ["fire", "water", "ice", "forest", "thunder"];

/**
 * at：在哪裡亮「新」、點哪裡會教（大廳的建築 id；"pets" 是廣場上的寵物、"quest" 是布告欄）。
 * locks：這個功能沒開時，這些地方顯示小鎖（點了說 when）。
 * open(s)：照進度開；used(s)：舊存檔用過的證據（用過就算開、而且不再教）。
 */
export const STEPS = [
  { id: "pets", name: "寵物", at: "pets", locks: ["pets"],
    open: (s) => !!s.attr && (keys(petsOf(s).eggs) + keys(petsOf(s).have) > 0),
    used: (s) => keys(petsOf(s).eggs) + keys(petsOf(s).have) > 0,          // 頁頁送蛋時已經說過了
    when: "入學以後，頁頁會送你一顆寵物蛋。", teach: [] },
  { id: "shop", name: "學院商店", at: "b_shop", locks: ["b_shop"],
    open: (s) => g1(s, 1),
    used: (s) => (s.owned?.length ?? 0) > 0 || keys(petsOf(s).food) > 0 || keys(s.outfit) > 0,
    when: "打完星芽花園的第 1 關，商店就會開門！",
    teach: ["學院商店開門了！", "用晶幣可以買帽子、斗篷和家具。"] },
  { id: "dorm", name: "宿舍", at: "b_dorm", locks: ["b_dorm"],
    open: (s) => g1(s, 1),
    used: (s) => Array.isArray(s.room) || s.home != null,
    when: "打完星芽花園的第 1 關，就能回宿舍休息。",
    teach: ["這是你的房間。", "商店買的家具，可以擺在這裡。"] },
  { id: "academy", name: "五座學院", at: "b_fire", also: ACAD.map((k) => `b_${k}`), locks: ACAD.map((k) => `b_${k}`),
    open: (s) => g1(s, 2) || s.lv >= 8,
    used: (s) => keys(s.practice) > 0 || (s.daily?.practice ?? 0) > 0 || PET_IDS.some((id) => id !== petsOf(s).giftId && (petsOf(s).eggs[id] != null || petsOf(s).have[id])),
    when: "打完星芽花園的第 2 關，五座學院就會開。",
    teach: ["五座學院開了！每座可以練兩種數學。", "第一次去練習，還會拿到那座學院的寵物蛋喔！"] },
  { id: "quest", name: "今日委託", at: "quest", also: ["board"], locks: ["quest", "board"],
    open: (s) => g1(s, 3),
    used: (s) => (s.daily?.claimed?.length ?? 0) > 0,
    when: "打完星芽花園的第 3 關，布告欄就會貼出委託。",
    teach: ["布告欄每天都有新的委託。", "做完按「完成」，就能領晶幣！"] },
  { id: "library", name: "千頁圖書館", at: "library", locks: ["library"],
    open: (s) => g1(s, 3),
    used: (s) => keys(s.dex) > 0 || s.libpage != null || (s.daily?.lesson ?? 0) > 0 || anyStar(s, "g2") || anyStar(s, "jh"),
    when: "打完星芽花園的第 3 關，圖書館就會開門。",
    teach: ["千頁圖書館有魔法教室和墨水圖鑑。", "下一區的入口，也在圖書館裡面。"] },
  { id: "greenhouse", name: "分晶溫室", at: "b_greenhouse", locks: ["b_greenhouse"],
    open: (s) => st(s, "g1-boss"),
    used: (s) => s.plant != null || anyStar(s, "g56"),
    when: "淨化星芽花園以後，溫室就會開。",
    teach: [`分晶溫室是通往${GRADES.g56.name}區域的入口。`, "數晶盆栽在宿舍的陽台喔！"] },
  { id: "clock", name: "刻度鐘塔", at: "b_clock", locks: ["b_clock"],
    open: (s) => st(s, "g1-boss") || rankExamReady(s),
    used: (s) => (s.rank ?? 0) > 0 || s.challengeBest != null || anyStar(s, "g34"),
    when: "淨化星芽花園以後，鐘塔就會開。",
    teach: ["刻度鐘塔開了！", "等級夠了，可以在這裡參加升階考核。"] },
  { id: "food", name: "寵物食物", at: "b_shop", needs: "shop",
    open: (s) => hasPet(s),
    used: (s) => keys(petsOf(s).food) > 0,
    teach: ["寵物孵出來了！商店多了寵物食物。", "餵牠吃東西，牠會開心，也會長大喔。"] },
  // 陽台（企劃書 8b.2：第一隻寵物孵出來開）：宿舍開了才算；到過陽台記在 s.home.balconySeen
  { id: "balcony", name: "陽台", at: "b_dorm", needs: "dorm",
    open: (s) => hasPet(s),
    used: (s) => !!s.home?.balconySeen || s.plant != null,
    teach: ["寵物孵出來了！宿舍多了一個陽台。", "陽台有寵物的食盆和數晶盆栽，在房間按「陽台」就到了。"] },
  { id: "challenge", name: "挑戰模式", at: "b_clock", needs: "clock",
    open: (s) => s.lv >= 15,
    used: (s) => s.challengeBest != null,
    teach: ["Lv15 了！鐘塔開放挑戰模式。", "一直答下去，答錯就結束，看你能連對幾題！"] },
  { id: "subattr", name: "副屬性", at: "well",
    open: (s) => s.lv >= 20,
    used: (s) => !!s.subAttr,
    teach: ["Lv20 了！共鳴之井可以選副屬性。", "連擊三下，就會放出雙屬性的組合技！"] },
];
const BY = Object.fromEntries(STEPS.map((x) => [x.id, x]));

export const guideOf = (s) => {
  s.flags ??= {};
  if (!s.flags.guide || typeof s.flags.guide !== "object") s.flags.guide = { seen: [] };
  const g = s.flags.guide;
  if (!Array.isArray(g.seen)) g.seen = [];     // 壞掉或別的格式的舊資料：當成沒看過（用過的功能 syncGuide 會補回來）
  return g;
};
const seen = (s, id) => guideOf(s).seen.includes(id);

/** 這個功能開了沒（照進度開、舊存檔用過、看過的都算） */
export function isOpen(s, id) {
  const x = BY[id];
  if (!x) return true;
  if (x.needs && !isOpen(s, x.needs)) return false;
  return seen(s, id) || x.open(s) || !!x.used?.(s);
}
/** 開了、還沒去過（亮「新」字、點的時候教一次） */
export const isNew = (s, id) => !!BY[id] && isOpen(s, id) && !seen(s, id) && !!BY[id].teach?.length;

/** 引導上線前就在玩的人（大廳第一次看到引導、已經打過關）：現在開著的功能直接算看過，不會一次亮一堆「新」字。大廳在 syncGuide 前呼叫 */
export function adoptLegacy(s) {
  if (s.flags?.guide && typeof s.flags.guide === "object") return false;
  const old = !!s.seenIntro && Object.values(s.stars ?? {}).some((v) => v > 0);
  const g = guideOf(s);
  if (old) g.seen = STEPS.filter((x) => (!x.needs || isOpen(s, x.needs)) && x.open(s)).map((x) => x.id);
  return old;
}

/** 回到大廳時：舊存檔「用過」的功能直接記成看過（不再亮新字、不再教） */
export function syncGuide(s) {
  const g = guideOf(s);
  for (const x of STEPS) if (!g.seen.includes(x.id) && x.used?.(s) && (!x.needs || isOpen(s, x.needs))) g.seen.push(x.id);
  return g;
}
export function markSeen(s, ids) {
  const g = guideOf(s);
  for (const id of ids) if (!g.seen.includes(id)) g.seen.push(id);
}

/** 這個地方（建築 id、"pets"、"quest"、"board"）被哪個沒開的功能鎖住；沒鎖回傳 null */
export function lockAt(s, place) {
  if (!s.attr) return null;                      // 還沒入學時大廳另外有強制引導（只能點共鳴之井）
  return STEPS.find((x) => x.locks?.includes(place) && !isOpen(s, x.id)) ?? null;
}
/** 這個地方有哪些剛開、還沒教過的功能 */
export function newAt(s, place) {
  if (!s.attr) return [];
  return STEPS.filter((x) => (x.at === place || x.also?.includes(place)) && isNew(s, x.id));
}

/** 主線：照順序淨化五區（原本寫在 hub.js 的 mainQuest） */
const MAIN = [["g1", "toGarden"], ["g2", "library"], ["g34", "b_clock"], ["g56", "b_greenhouse"], ["jh", "library"]];
export function mainQuest(s) {
  if (!s.attr) return { text: "到共鳴之井參加入學典禮", target: "well" };
  for (const [g, target] of MAIN) {
    if (st(s, `${g}-boss`)) continue;
    const n = [1, 2, 3].filter((k) => st(s, `${g}-${k}`)).length;
    return { text: `淨化${GRADES[g].area}${n < 3 ? `：墨水怪 ${n}/3` : "：打倒墨水大王"}`, target };
  }
  return { text: "主線完成！", target: null };
}

// 五座學院新開：箭頭指向還沒拿到蛋的第一座（頁頁送的蛋就是自己那座，去了拿不到新蛋，教學說的「拿到那座的蛋」會落空）
const academyTarget = (s) => `b_${ACAD.find((k) => petsOf(s).eggs[k] == null && !petsOf(s).have[k]) ?? ACAD.find((k) => k !== s.attr) ?? "fire"}`;

/**
 * 上方提示列「下一步」：{ kind, label, text, target, step? }
 * kind：main（主線）、new（新開的功能）、egg（蛋可以孵）、exam（升階考核）
 * target：大廳建築 id，或 "pets"（廣場上的寵物）、"quest"（布告欄）
 */
export function nextStep(s) {
  if (!s.attr) return { kind: "main", label: "主線", ...mainQuest(s) };
  const nw = STEPS.find((x) => isNew(s, x.id));
  if (nw) return { kind: "new", label: "新開放", text: nw.id === "food" ? "商店有寵物食物了" : nw.id === "challenge" ? "鐘塔有挑戰模式了" : nw.id === "subattr" ? "共鳴之井能選副屬性了" : `去看看${nw.name}`, target: nw.id === "academy" ? academyTarget(s) : nw.at, step: nw.id };
  if (PET_IDS.some((id) => eggReady(s, id))) return { kind: "egg", label: "寵物", text: "蛋要孵出來了！", target: "pets" };
  if (rankExamReady(s) && isOpen(s, "clock")) return { kind: "exam", label: "升階", text: "到鐘塔參加升階考核", target: "b_clock" };
  return { kind: "main", label: "主線", ...mainQuest(s) };
}

// 小鎖的像素圖（介面用，6 色；外輪廓黑；鎖環直接接到鎖身、中間不畫黑線；鑰匙孔用鎖身暗金、不用黑）
// K 黑外框、S 鎖環銀、s 鎖環暗面、Y 鎖身金、H 亮點、D 鎖身暗金。畫→看→修四輪（2026-12-02）：
//   1 整塊方形看不出是鎖 → 2 鎖環比鎖身窄、底部圓角 → 3 鎖環接鎖身的暗線拿掉（看起來像 H 字）→ 4 鎖環右邊加暗面
// 大廳用 2 倍整數放大（14×20 CSS 像素），image-rendering: pixelated
export const LOCK_ART = [
  "..KKK..",
  ".KSSsK.",
  ".KSKsK.",
  ".KSKsK.",
  "KKYKYKK",
  "KHYYYYK",
  "KYYDYYK",
  "KYYDYYK",
  "KDDDDDK",
  ".KKKKK.",
];
export const LOCK_PAL = { K: "#000000", S: "#d4d0e8", s: "#8e88ac", Y: "#f2c24a", H: "#fff3b0", D: "#a8741e" };
