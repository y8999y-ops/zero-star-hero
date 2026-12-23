// 學院商店（企劃書 3.7、8.8、8b.3）：用晶幣買衣物（帽子、衣服、斗篷、魔杖、飾品）、宿舍家具、寵物食物。買了的衣物可以隨時換（換裝室 scenes/wardrobe.js）。
// 衣物畫在主角身上（fx/hero.js 的 OUTFIT，圖和穿法在 fx/hero-cel.js），家具擺在宿舍房間（scenes/dorm.js）。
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
import { heroWalkFrame } from "../../fx/hero.js";
import { ATTRS } from "../data.js";
import { FOODS, petsOf } from "../pets.js";
import { openWardrobe, itemIcon, crisp, heroOn } from "./wardrobe.js";
import { icon, coinTag, tabFace } from "../ui-icons.js";
import { WEAR, WEAR_SLOTS, SLOT_NAME, SETS, wearOutfit, wearItem, setOf } from "../wear.js";
export { WEAR_SLOTS, SLOT_NAME, SETS, wearOutfit, wearItem, setOf };
import { css } from "../inject-css.js";
import { shopRoom } from "../shop-art.js";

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
  const c = el("canvas.shoppv", { width: 92, height: 134 }), g = c.getContext("2d");
  const col = ATTRS[s.attr]?.color ?? "#8a7cff", t0 = performance.now();
  const draw = (t) => heroOn(g, heroWalkFrame(s.look ?? "girl", "down", "idle", t, col), 46, 130);
  draw(0); crisp(c, 128);           // 一格整數個螢幕像素（大螢幕 #app 有 zoom）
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
// 2026-12-10 介面減字：分頁只放圖示（選到的那一頁才寫名字）、價錢是晶幣圖示＋數字、食物和家具有自己的圖
const TAB_ICON = { hat: "hat", robe: "robe", cape: "cape", wand: "wand", acc: "acc", furniture: "chair", pet: "cookie" };
const furnURL = (art) => new URL(`../../assets/hub/p/${art}.png`, import.meta.url).href;
// 商店自己的樣式：分頁多了（七個），窄螢幕自動換行；衣物的圖示是小小的主角穿上那一件（不是色塊）
css("shop-wear", `
.shoptabs { flex-wrap: wrap; row-gap: 6px; }
.shophead { align-items: center; gap: 8px; }
.shophead .shopwr { margin-left: auto; }
.shopitem .wicon { width: 40px; height: 40px; flex: none; image-rendering: pixelated; background: #0003; border-radius: 6px; }
.shopitem .iname small { display: block; opacity: .75; font-size: 12px; }
.shop2 .shopitem .swatch.fimg { display: grid; place-items: center; border: 0; }
.shop2 .shopitem .swatch.fimg img { max-width: 48px; max-height: 48px; image-rendering: pixelated; }
.shop2 .shopitem .swatch.fimg .uicon { width: 36px; height: 36px; }
.shop2 .shopitem .fstat { display: flex; gap: 10px; margin-top: 2px; font-size: 14px; font-weight: 800; color: #6a4a2a; }
.shop2 .shopitem .fstat span { display: inline-flex; align-items: center; gap: 3px; }
.shop2 .shopitem .fhave { position: absolute; right: -4px; bottom: -4px; min-width: 22px; padding: 0 5px; border-radius: 999px; background: #2a2244; color: #fff3b0; font-size: 13px; font-weight: 800; text-align: center; border: 2px solid #f2c24a; }
.shop2 .shopitem .swatch.fimg { position: relative; }
.shop2 .shopitem .btn .coinv { gap: 5px; }
.shop2 .scoins.coinv { gap: 6px; }
.shop2 .sstate .uicon { margin: 0 auto; }
.shop2 .shopme.hang { padding: 4px 10px; display: inline-flex; }
@media (max-width: 760px) { .shop2 .shoptabs .ui-tab.itab { padding-left: 2px !important; padding-right: 2px !important; } .shop2 .shoptabs .itab .itname { display: none; } }
/* 2026-12-15：窄螢幕原本清單變一欄、六樣要往下捲 → 維持兩欄，圖和價錢鈕縮小一點 */
@media (max-width: 800px) {
  .shop2 .shoplist { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 6px; }
  .shop2 .shopitem { gap: 4px; min-height: 58px; }
  .shop2 .shopitem .wicon, .shop2 .shopitem .swatch { width: 44px !important; height: 44px !important; }
  .shop2 .shopitem .swatch.fimg.furn { height: 48px !important; }      /* 家具照原尺寸放（最高 48），縮小像素會不整齊 */
  .shop2 .shopitem .swatch.fimg .uicon { width: 36px; height: 36px; }
  .shop2 .shopitem .iname { font-size: 14px; }
  .shop2 .shopitem .btn { min-width: 0; padding-left: 4px; padding-right: 4px; }
  .shop2 .shopitem .btn .coinv { gap: 3px; }
  .shop2 .shopitem .fstat { gap: 6px; font-size: 13px; }
}
/* 小手機：「櫻花貝雷帽」五個字放得下 */
/* 小手機：寵物食物的「經驗、心情」排成上下兩行，數字才不會被切掉（2026-12-23） */
@media (max-width: 700px) { .shop2 .shopitem .fstat { flex-direction: column; gap: 0; margin-top: 0; font-size: 13px; line-height: 1.3; } }
@media (max-width: 700px) { .shop2 .shopitem .iname { font-size: 13px; } .shop2 .shopitem .sstate:not(.on) { min-width: 0; font-size: 12px; } }
@media (max-width: 760px) { .shoptabs { gap: 4px; } .shoptabs .btn.small { padding-left: 3px; padding-right: 3px; } }
`);

// back：從哪裡來就回哪裡（宿舍的「買家具」「去商店買食物」帶 back: "dorm"，離開鈕變成「回宿舍」；整合檢查補的）。
// 2026-12-03 簡化（「能直接點圖的就不放按鈕」）：
//   ・點一樣還沒買的衣物＝先試穿（左邊的主角換上，還沒花錢）；價錢鈕才是買。
//   ・已經有的衣物：點那一張紙條＝穿上／脫下（不再有「穿上」「脫下」按鈕）。
//   ・點左邊的主角＝進換裝室（不再有「換裝室」按鈕）。
//   tryId：現在試穿的那一件（只在這一頁，離開、換分頁就換回原本的）。
export function shopScene(game, { tab = "hat", from = null, did = null, was = null, back = "map", tryId = null } = {}) {
  const s = game.save;
  s.owned ??= []; s.outfit ??= {};
  if (!SHOP_TABS.includes(tab)) tab = "hat";
  applyOutfit(s);
  const wear = WEAR_SLOTS.includes(tab);
  if (!wear || s.owned.includes(tryId)) tryId = null;
  if (tryId) wearOutfit({ ...s.outfit, [tab]: tryId });
  game.leaveHook = () => applyOutfit(s);          // 不管怎麼離開商店（返回鍵也算），試穿的那一件都會換回原本的
  const tabs = el("div.ui-tabs.shoptabs", {}, ...SHOP_TABS.map((k) => el(`button.ui-tab.itab${k === tab ? ".on" : ""}`, { "aria-label": TAB_NAME[k], title: TAB_NAME[k], onclick: () => { if (k !== tab) shopScene(game, { tab: k, from: tab, back }); } }, ...tabFace(TAB_ICON[k], TAB_NAME[k], 36))));
  const item = (it) => {
    if (it.food) {
      const P = petsOf(s), n = P.food[it.id] ?? 0;
      return el(`div.shopitem${it.id === did ? ".got" : ""}`, {}, el("span.swatch.fimg", { title: n ? `有 ${n} 個` : "" }, icon(it.id, { size: 36 }), n ? el("span.fhave", {}, String(n)) : null),
        el("span.iname", {}, it.name, el("span.fstat", {}, el("span", { title: "寵物經驗" }, icon("exp", { size: 18 }), `+${it.exp}`), el("span", { title: "寵物心情" }, icon("heart", { size: 18 }), `+${it.mood}`))),
        el("button.btn.small.gold", { "aria-label": `買${it.name}，${it.price} 晶幣`, disabled: s.coins < it.price, onclick: () => { const was = s.coins; s.coins -= it.price; P.food[it.id] = n + 1; writeSave(s); sfx("level"); shopScene(game, { tab, did: it.id, was, back }); } }, coinTag(it.price)));
    }
    const own = s.owned.includes(it.id);
    const worn = wear && s.outfit[tab] === it.id;
    const swatch = wear ? itemIcon(s, tab, it.id) : it.art ? el("span.swatch.fimg.furn", {}, el("img", { src: furnURL(it.art), alt: "" })) : el("span.swatch", { style: { background: it.color } });
    const st = wear ? SETS.find((x) => Object.values(x.pieces).includes(it.id)) : null;
    const trying = it.id === tryId;
    const buy = el("button.btn.small.gold", { disabled: s.coins < it.price, onclick: (e) => { e.stopPropagation(); const was = s.coins; s.coins -= it.price; s.owned.push(it.id); if (wear) s.outfit[tab] = it.id; writeSave(s); sfx("level"); shopScene(game, { tab, did: it.id, was, back }); } }, coinTag(it.price));
    const side = !own ? buy : !wear ? el("span.sstate", { title: "已經有了", "aria-label": "已經有了" }, icon("check", { size: 36 })) : el(`span.sstate${worn ? ".on" : ""}`, {}, worn ? "穿著中" : "點一下穿上");
    const tap = !wear ? null : own
      ? () => { s.outfit[tab] = worn ? null : it.id; writeSave(s); sfx("click"); shopScene(game, { tab, did: worn ? null : it.id, back }); }
      : () => { sfx("click"); shopScene(game, { tab, back, tryId: trying ? null : it.id }); };
    const sub = trying ? "試穿中" : null;          // 套裝名字不寫出來（點整套穿齊會有光點）；放在提示裡
    return el(`div.shopitem${it.id === did ? ".got" : ""}${trying ? ".try" : ""}${worn ? ".worn" : ""}${tap ? ".tap" : ""}`, tap ? { role: "button", tabindex: "0", title: st ? st.name : "", "aria-label": own ? (worn ? `脫下${it.name}` : `穿上${it.name}`) : `試穿${it.name}`, onclick: tap } : {},
      swatch, el("span.iname", {}, it.name, sub ? el("small", {}, sub) : null), side);
  };
  // 2026-12-03 介面重新設計（docs/介面設計規範.md）：左上角統一的返回鈕；店名是緞帶；
  //   左邊是試衣間（試穿的主角），右邊的清單是一張書頁、上面接著索引標籤；每一樣東西是一張紙條（圖 56 點、價錢是金色的鈕）
  show(el("div.screen.shop.shop2", {},
    el("button.btn.ui-back", { onclick: () => { sfx("click"); applyOutfit(s); game.go(back === "dorm" ? "dorm" : "map"); } }, back === "dorm" ? "回宿舍" : "回大廳"),
    el("div.shophead", {}, el("span.ui-ribbon.stitle", {}, "學院商店"), el("span.shopr", {}, coinTag(s.coins, { size: 18, cls: "scoins" }))),
    el("div.shopbody", {},
      el("button.ui-page.shopleft2", { "aria-label": "換裝室", onclick: () => { sfx("click"); applyOutfit(s); openWardrobe(game, () => shopScene(game, { tab, back })); } },
        preview(s), tryId ? el("div.shopme", {}, `試穿中：${SHOP[tab].find((x) => x.id === tryId)?.name ?? ""}`) : el("div.shopme.hang", { title: "換裝室" }, icon("hanger", { size: 36 }))),
      el("div.shopright", {}, tabs, el("div.ui-page.shoppage", {}, el("div.shoplist", {}, ...SHOP[tab].map(item)))))));
  shopRoom(document.querySelector("#app .shop2"));          // 2026-12-23：背景是手畫的店裡，主角站在試衣間（shop-art.js）
  // 買了、穿上的那一下（2026-12-01 第 5 批）：那一格亮一下、色塊上爆一圈光點（商品的顏色），試穿的角色彈一下；買的話晶幣數字往下跑
  if (did) {
    const row = document.querySelector("#app .shopitem.got"), it = SHOP[tab].find((x) => x.id === did);
    sparkAt(row?.querySelector(".swatch, .wicon"), ramp8(it?.color ?? "#f5b92c"));
    document.querySelector("#app .shoppv")?.classList.add("pop");
    if (was != null) { const c = document.querySelector("#app .scoins"); c.classList.add("pop"); countUp(c.querySelector("b"), s.coins, { from: was, ms: 500, fmt: (v) => `${v}` }); }
  }
  if (from) slideIn(document.querySelector("#app .shoplist"), Math.sign(SHOP_TABS.indexOf(tab) - SHOP_TABS.indexOf(from)));
}

export { ALL as SHOP_ALL };
