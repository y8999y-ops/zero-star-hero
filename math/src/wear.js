// 換裝的資料（企劃書 8b.3）：五個欄位的衣物、套裝、把一組穿搭放到主角身上。
// 不碰畫面（Node 測試、tools/check-outfits.mjs 也能用）；商店（scenes/shop.js）、換裝室（scenes/wardrobe.js）都從這裡拿。
// 決定寫在 scenes/shop.js 開頭的註解。
import { OUTFIT } from "../fx/hero.js";

export const WEAR = {
  hat: [
    { id: "h_night", name: "星夜尖帽", shape: "witch", color: "#2a3a8a", price: 30 },
    { id: "h_sakura", name: "櫻花貝雷帽", shape: "beret", color: "#f08ab0", price: 30 },
    { id: "h_leaf", name: "森之花冠", shape: "crown", color: "#3f9a4a", price: 50 },
    { id: "h_gold", name: "星星睡帽", shape: "star", color: "#e8b830", price: 60 },
    { id: "h_silver", name: "白銀圓帽", shape: "round", color: "#c8d0e0", price: 60 },
    { id: "h_obsidian", name: "大魔女帽", shape: "wide", color: "#3a2e48", price: 80 },
  ],
  robe: [
    { id: "r_wine", name: "酒紅長袍", color: "#7a2440", pattern: "hem", price: 40 },
    { id: "r_forest", name: "深林長袍", color: "#2a5a3a", pattern: "buttons", price: 40 },
    { id: "r_sakura", name: "櫻花長袍", color: "#fde4ec", pattern: "petal", price: 60 },
    { id: "r_snow", name: "雪白長袍", color: "#c8cce0", pattern: "frost", price: 70 },
    { id: "r_ink", name: "星夜長袍", color: "#221c30", pattern: "stars", price: 90 },
  ],
  cape: [
    { id: "k_night", name: "星夜斗篷", color: "#5b4ab8", price: 60 },
    { id: "k_petal", name: "櫻花斗篷", color: "#c8466e", price: 60 },
    { id: "k_frost", name: "冰霜斗篷", color: "#5aa8e0", price: 60 },
    { id: "k_acorn", name: "橡果斗篷", color: "#a0683a", price: 60 },
    { id: "k_red", name: "勇氣紅斗篷", color: "#c8384a", price: 80 },
  ],
  wand: [
    { id: "w_moon", name: "月亮杖", kind: "moon", price: 50 },
    { id: "w_flower", name: "雛菊杖", kind: "flower", price: 50 },
    { id: "w_ice", name: "冰晶杖", kind: "ice", price: 50 },
    { id: "w_leaf", name: "新芽杖", kind: "leaf", price: 50 },
    { id: "w_star", name: "星星杖", kind: "star", price: 70 },
  ],
  acc: [
    { id: "a_scarf", name: "金黃圍巾", kind: "scarf", price: 25 },
    { id: "a_bow", name: "大蝴蝶結", kind: "bow", price: 25 },
    { id: "a_clip", name: "星星髮夾", kind: "clip", price: 20 },
    { id: "a_glasses", name: "圓眼鏡", kind: "glasses", price: 30 },
  ],
};
/** 換裝的五個欄位（順序＝換裝室、商店分頁的順序） */
export const WEAR_SLOTS = ["hat", "robe", "cape", "wand", "acc"];
export const SLOT_NAME = { hat: "帽子", robe: "衣服", cape: "斗篷", wand: "魔杖", acc: "飾品" };
/** 套裝：穿齊 pieces 的四件，身邊有光點（spark：光點用主角的哪幾個色位） */
export const SETS = [
  { id: "night", name: "星夜套裝", pieces: { hat: "h_night", robe: "r_ink", cape: "k_night", wand: "w_moon" }, spark: ["gold", "white"] },
  { id: "sakura", name: "櫻花套裝", pieces: { hat: "h_sakura", robe: "r_sakura", cape: "k_petal", wand: "w_flower" }, spark: ["hatL", "white"] },
  { id: "frost", name: "白霜套裝", pieces: { hat: "h_silver", robe: "r_snow", cape: "k_frost", wand: "w_ice" }, spark: ["cape", "white"] },
  { id: "forest", name: "森林套裝", pieces: { hat: "h_leaf", robe: "r_forest", cape: "k_acorn", wand: "w_leaf" }, spark: ["gold", "hatL"] },
];
export const wearItem = (slot, id) => WEAR[slot]?.find((x) => x.id === id) ?? null;
/** 穿著的是哪一套（穿齊四件才算） */
export const setOf = (outfit = {}) => SETS.find((st) => Object.entries(st.pieces).every(([k, id]) => outfit[k] === id)) ?? null;

/** 把一組穿搭（{ hat: id, … }）放到主角身上。存檔的、換裝室試穿的都用這個 */
export function wearOutfit(o = {}) {
  const it = (k) => wearItem(k, o[k]);
  const h = it("hat"), r = it("robe"), c = it("cape"), w = it("wand"), a = it("acc");
  OUTFIT.hat = h ? { shape: h.shape, color: h.color } : null;
  OUTFIT.robe = r ? { color: r.color, pattern: r.pattern } : null;
  OUTFIT.cape = c ? { color: c.color } : null;
  OUTFIT.wand = w ? { kind: w.kind } : null;
  OUTFIT.acc = a ? { kind: a.kind } : null;
  OUTFIT.spark = setOf(o)?.spark ?? null;
}
/** 依存檔套用外觀（開遊戲、買了、換了的時候） */
export function applyOutfit(s) { wearOutfit(s.outfit ?? {}); }

