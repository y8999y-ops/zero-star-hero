// 學院商店（企劃書 3.7、8.8、8b.3）：用晶幣買衣物（帽子、衣服、斗篷、魔杖、飾品）、宿舍家具、寵物食物。買了的衣物可以隨時換（換裝室 scenes/wardrobe.js）。
// 衣物畫在主角身上（fx/hero.js、fx/hero-walk.js，一件一件的畫法在 fx/hero-wear.js 的 OUTFIT），家具擺在宿舍房間（scenes/dorm.js）。
//
// 換裝（8b.3，2026-12-02）決定：
//   ・五個欄位：hat 帽子（形狀＋顏色）、robe 衣服（身上的長袍：顏色＋花紋）、cape 斗篷（新的一層，畫在背後）、wand 魔杖（杖頭）、acc 飾品。每類 4～6 件。
//   ・舊存檔照舊能穿：帽子 h_* 跟原本同一個 id，多了各自的形狀；舊的「斗篷」r_* 其實是身上的袍子顏色 → 留在 robe 欄（s.outfit.robe 不用轉），改名「長袍」；
//     「墨黑斗篷」改叫「星夜長袍」（加星星花紋，收進星夜套裝）。
//   ・套裝 4 套（帽子＋衣服＋斗篷＋魔杖）：穿齊一整套，身邊有小光點繞著飄（純外觀，戰鬥、宿舍、商店都看得到）。飾品不算在套裝裡，可以自由搭。
//   ・顏色都挑過：每一套的帽子、衣服、斗篷彼此分得出來；主角全身含所有換裝 ≤16 色（tools/check-outfits.mjs 跑全部組合）。

import { slideIn, countUp, reduced } from "../motion.js";
import { uiFx, sparkAt, ramp8 } from "../ui-fx.js";
import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { writeSave } from "../save.js";
import { heroWalkFrame } from "../../fx/hero-walk.js";
import { ATTRS } from "../data.js";
import { FOODS, petsOf } from "../pets.js";
import { openWardrobe, itemIcon, crisp } from "./wardrobe.js";
import { WEAR, WEAR_SLOTS, SLOT_NAME, SETS, wearOutfit, wearItem, setOf } from "../wear.js";
export { WEAR_SLOTS, SLOT_NAME, SETS, wearOutfit, wearItem, setOf };
import { css } from "../inject-css.js";

export const SHOP = {
  ...WEAR,
  furniture: [
    { id: "f_books", name: "一疊魔法書", art: "books", price: 20 },
    { id: "f_urn", name: "花盆", art: "urn", price: 20 },
    { id: "f_crystal", name: "數晶台", art: "crystal", price: 50 },
    { id: "f_scope", name: "望遠鏡", art: "scope", price: 60 },
    { id: "f_lamp", name: "星星燈", art: "lamp", price: 40 },
    { id: "f_planter", name: "花台", art: "planter", price: 30 },
  ],
  // 寵物食物（企劃書 8b.1）：可以一直買，存在 s.pets.food；從「寵物」面板餵
  pet: FOODS.map((f) => ({ ...f, color: { cookie: "#e0a050", jelly: "#ff8ab0", cake: "#fff0f4" }[f.id], food: true })),
};
const ALL = [...WEAR_SLOTS.flatMap((k) => SHOP[k]), ...SHOP.furniture];   // 食物不算在「擁有」裡
/** 依存檔套用外觀（開遊戲、買了、換了的時候） */
export function applyOutfit(s) { wearOutfit(s.outfit ?? {}); }

// 試穿的主角：站著呼吸（穿齊套裝時光點會繞著飄）；畫面換掉就停
function preview(s) {
  const c = el("canvas.shoppv", { width: 32, height: 50 }), g = c.getContext("2d");
  const col = ATTRS[s.attr]?.color ?? "#8a7cff", t0 = performance.now();
  const draw = (t) => { const f = heroWalkFrame(s.look ?? "girl", "down", "idle", t, col); g.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); };
  draw(0); crisp(c, 96);           // 一格整數個螢幕像素（大螢幕 #app 有 zoom）
  if (!reduced()) {
    let last = -1;
    const tick = (now) => {
      if (!c.isConnected && now - t0 > 500) return;
      const t = (now - t0) / 1000, k = Math.floor(t * 12);
      if (k !== last) { last = k; draw(k / 12); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  return c;
}

const SHOP_TABS = ["hat", "robe", "cape", "wand", "acc", "furniture", "pet"];
const TAB_NAME = { ...SLOT_NAME, furniture: "家具", pet: "寵物食物" };
// 商店自己的樣式：分頁多了（七個），窄螢幕自動換行；衣物的圖示是小小的主角穿上那一件（不是色塊）
css("shop-wear", `
.shoptabs { flex-wrap: wrap; row-gap: 6px; }
.shophead { align-items: center; gap: 8px; }
.shophead .shopwr { margin-left: auto; }
.shopitem .wicon { width: 40px; height: 40px; flex: none; image-rendering: pixelated; background: #0003; border-radius: 6px; }
.shopitem .iname small { display: block; opacity: .75; font-size: 12px; }
@media (max-width: 760px) { .shoptabs { gap: 4px; } .shoptabs .btn.small { padding-left: 3px; padding-right: 3px; } }
`);

// back：從哪裡來就回哪裡（宿舍的「買家具」「去商店買食物」帶 back: "dorm"，離開鈕變成「回宿舍」；整合檢查補的）。
export function shopScene(game, { tab = "hat", from = null, did = null, was = null, back = "map" } = {}) {
  const s = game.save;
  s.owned ??= []; s.outfit ??= {};
  if (!SHOP_TABS.includes(tab)) tab = "hat";
  applyOutfit(s);
  const wear = WEAR_SLOTS.includes(tab);
  const tabs = el("div.ui-tabs.shoptabs", {}, ...SHOP_TABS.map((k) => el(`button.ui-tab${k === tab ? ".on" : ""}`, { onclick: () => { if (k !== tab) shopScene(game, { tab: k, from: tab, back }); } }, TAB_NAME[k])));
  const item = (it) => {
    if (it.food) {
      const P = petsOf(s), n = P.food[it.id] ?? 0;
      return el(`div.shopitem${it.id === did ? ".got" : ""}`, {}, el("span.swatch", { style: { background: it.color } }), el("span.iname", {}, it.name, el("small", {}, ` 經驗＋${it.exp}、心情＋${it.mood}${n ? `・有 ${n} 個` : ""}`)),
        el("button.btn.small.gold", { disabled: s.coins < it.price, onclick: () => { const was = s.coins; s.coins -= it.price; P.food[it.id] = n + 1; writeSave(s); sfx("level"); shopScene(game, { tab, did: it.id, was, back }); } }, `${it.price} 晶幣`));
    }
    const own = s.owned.includes(it.id);
    const worn = wear && s.outfit[tab] === it.id;
    const swatch = wear ? itemIcon(s, tab, it.id) : it.color ? el("span.swatch", { style: { background: it.color } }) : el("span.swatch.furn", {}, "🪑");
    const btn = own
      ? !wear ? el("button.btn.small", { disabled: true }, "已經有了")
        : el(`button.btn.small${worn ? "" : ".gold"}`, { onclick: () => { s.outfit[tab] = worn ? null : it.id; writeSave(s); sfx("click"); shopScene(game, { tab, did: worn ? null : it.id, back }); } }, worn ? "脫下" : "穿上")
      : el("button.btn.small.gold", { disabled: s.coins < it.price, onclick: () => { const was = s.coins; s.coins -= it.price; s.owned.push(it.id); if (wear) s.outfit[tab] = it.id; writeSave(s); sfx("level"); shopScene(game, { tab, did: it.id, was, back }); } }, `${it.price} 晶幣`);
    const st = wear ? SETS.find((x) => Object.values(x.pieces).includes(it.id)) : null;
    return el(`div.shopitem${it.id === did ? ".got" : ""}`, {}, swatch, el("span.iname", {}, it.name, st ? el("small", {}, st.name) : null), btn);
  };
  // 2026-12-03 介面重新設計（docs/介面設計規範.md）：背景是商店的圖；左上角統一的返回鈕；店名是緞帶；
  //   左邊一張書頁放試穿的主角（放大），右邊的清單是一張書頁、上面接著索引標籤；每一樣東西是一張紙條（圖 56 點、價錢是金色的鈕）
  const A = (q) => new URL(`../../assets/${q}`, import.meta.url).href;
  show(el("div.screen.shop.shop2", {},
    el("div.shopbg", { style: { backgroundImage: `url(${A("hub/shop.png")})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go(back === "dorm" ? "dorm" : "map"); } }, back === "dorm" ? "回宿舍" : "回大廳"),
    el("div.shophead", {}, el("span.ui-ribbon.stitle", {}, "學院商店"), el("span.shopr", {}, el("button.btn.shopwr", { onclick: () => openWardrobe(game, () => shopScene(game, { tab, back })) }, "換裝室"), el("span.scoins", {}, `${s.coins} 晶幣`))),
    el("div.shopbody", {},
      el("div.ui-page.shopleft2", {}, preview(s), el("div.shopme", {}, "試穿")),
      el("div.shopright", {}, tabs, el("div.ui-page.shoppage", {}, el("div.shoplist", {}, ...SHOP[tab].map(item)))))));
  // 買了、穿上的那一下（2026-12-01 第 5 批）：那一格亮一下、色塊上爆一圈光點（商品的顏色），試穿的角色彈一下；買的話晶幣數字往下跑
  if (did) {
    const row = document.querySelector("#app .shopitem.got"), it = SHOP[tab].find((x) => x.id === did);
    sparkAt(row?.querySelector(".swatch, .wicon"), ramp8(it?.color ?? "#f5b92c"));
    document.querySelector("#app .shoppv")?.classList.add("pop");
    if (was != null) { const c = document.querySelector("#app .scoins"); c.classList.add("pop"); countUp(c, s.coins, { from: was, ms: 500, fmt: (v) => `${v} 晶幣` }); }
  }
  if (from) slideIn(document.querySelector("#app .shoplist"), Math.sign(SHOP_TABS.indexOf(tab) - SHOP_TABS.indexOf(from)));
}

export { ALL as SHOP_ALL };
