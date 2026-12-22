// 換裝室（企劃書 8b.3）：浮在畫面上的面板（.cloudback／.cloudmodal 那一套），左邊大的試穿預覽、右邊六個分頁。
//   openWardrobe(game, onClose)：商店「換裝室」按鈕、宿舍（家園）都呼叫這個；關掉時呼叫 onClose（讓呼叫的畫面重畫）。
//
// 決定（2026-12-02）：
//   ・預覽：主角站在右邊、帶出門的寵物站在左邊（跟戰鬥時寵物在主角左後方一樣），同一個像素倍率；點主角轉一圈（正→右→背→左），點寵物牠會開心跳一下。
//   ・分頁：帽子、衣服、斗篷、魔杖、飾品、套裝。點有的衣物＝穿上（存檔）；再點一次＝脫下。第一格「不穿」＝脫下這一欄。
//   ・還沒買的也可以點：只在預覽裡試穿（不存檔），下面寫「試穿中・商店買得到」；關掉換裝室就換回原本的。
//   ・套裝分頁：每一套四件的小圖、有幾件；四件都有就能「整套穿上」，還沒齊可以「試穿」。穿齊一整套身邊有小光點。
//   ・寵物沒有孵出來的話，左邊只站主角（寫一句「孵出寵物會站在這裡」）。
//   ・減少動畫：預覽只畫一張不動的圖。

import { el } from "../ui.js";
import { sfx } from "../audio.js";
import { writeSave } from "../save.js";
import { reduced } from "../motion.js";
import { css } from "../inject-css.js";
import { icon, coinTag, tabFace } from "../ui-icons.js";
import { OUTFIT, palette } from "../../fx/hero.js";
import { drawWandTip, wandShaft } from "../../fx/hero-wear.js";
import { Grid } from "../../fx/_grid.js";
import { heroWalkFrame } from "../../fx/hero-walk.js";
import { petFrame } from "../../fx/pets.js";
import { petsOf, formOf, petName } from "../pets.js";
import { ATTRS } from "../data.js";
import { WEAR as SHOP, SETS, WEAR_SLOTS, SLOT_NAME, wearItem, wearOutfit, setOf } from "../wear.js";

css("wardrobe", `
.panel.cloudmodal.wardrobe { width: min(96%, 960px); height: min(94%, 600px); max-height: none; padding: 10px 12px; gap: 8px; text-align: left; }
.wardrobe .privhead .ptitle { white-space: nowrap; }
.wardrobe .wcoins { margin-left: auto; font-size: 14px; color: var(--gold); white-space: nowrap; }
.wbody { flex: 1; min-height: 0; display: flex; gap: 10px; }
.wleft { flex: 0 0 40%; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; background: var(--panel2); border-radius: 8px; padding: 6px; }
.wstage { flex: 1; min-height: 0; width: 100%; display: flex; align-items: flex-end; justify-content: center; overflow: hidden; }
.wstage canvas { image-rendering: pixelated; cursor: pointer; }
.wnote { font-size: 13px; line-height: 1.3; min-height: 2.6em; text-align: center; color: var(--dim); }
.wnote b { color: var(--gold); }
.wright { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; min-height: 0; }
.wtabs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; }
.wtabs .btn.small { padding-left: 0; padding-right: 0; font-size: 13px; white-space: nowrap; min-width: 0; }
.wlist { flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 6px; align-content: start; padding-right: 2px; }
.witem { display: flex; align-items: center; gap: 6px; padding: 4px 6px; min-width: 0; background: #120d22; border: 2px solid var(--line); border-radius: 8px; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.witem.on { border-color: var(--gold); background: var(--panel2); }
.witem.try { border-style: dashed; border-color: var(--dim); }
.witem.lock .wicon { opacity: .55; }
.wicon { width: 40px; height: 40px; flex: none; image-rendering: pixelated; background: #0003; border-radius: 6px; }
.wtxt { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.25; }
.wname { font-size: 14px; font-weight: 700; white-space: nowrap; }
.wstate { font-size: 12px; color: var(--dim); white-space: nowrap; }
.witem.on .wstate { color: var(--gold); }
.wnone { width: 40px; height: 40px; flex: none; display: grid; place-items: center; font-size: 20px; color: var(--dim); background: #0003; border-radius: 6px; }
.wset { grid-column: 1 / -1; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "n s b" "p p b"; align-items: center; column-gap: 8px; row-gap: 4px; padding: 6px 8px; background: #120d22; border: 2px solid var(--line); border-radius: 8px; }
.wset.on { border-color: var(--gold); background: var(--panel2); }
.wset .wsname { grid-area: n; font-weight: 700; font-size: 15px; white-space: nowrap; }
.wset .wspieces { grid-area: p; display: flex; gap: 4px; }
.wset .wspieces .wicon { width: 32px; height: 32px; }
.wset .wspieces .wicon.miss { opacity: .35; }
.wset .wsstate { grid-area: s; min-width: 0; font-size: 12px; color: var(--dim); white-space: nowrap; }
.wset .btn.small { grid-area: b; }
.wset .btn.small { flex: none; white-space: nowrap; }
.wardrobe .privhead .btn { height: auto; padding: 2px 14px 4px; }
/* 2026-12-10 介面減字：狀態是圖示（勾勾＝穿著、鎖頭＋晶幣＝商店的），不穿只有 ✕；說明字只在試穿、穿齊套裝時出現 */
.wardrobe .wstate { display: flex; align-items: center; gap: 4px; }
.wardrobe .wstate .uicon { width: 18px; height: 18px; }
.wardrobe .witem { min-height: 50px; }
.wardrobe .wnote:empty { display: none; }
.wardrobe .wtabs .ui-tab.itab { padding-left: 2px !important; padding-right: 2px !important; }
.wardrobe .wtabs .itab .itname { display: none !important; }
/* 衣物排成小圖卡（圖＋鎖頭晶幣），名字放在提示裡：一頁放得下，不用捲 */
.wardrobe .wlist { grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); grid-auto-rows: max-content; }
.wardrobe .witem { flex-direction: column; justify-content: center; gap: 2px; padding: 4px; min-height: 0; }
.wardrobe .witem .wtxt { flex: none; align-items: center; }
.wardrobe .witem .wname { display: none; }
.wardrobe .witem .wstate { min-height: 18px; justify-content: center; }
.wardrobe .witem .wnone { width: 40px; height: 40px; }
@media (max-height: 400px) { .wardrobe .wlist { gap: 3px; } .wardrobe .witem { padding: 1px 4px; gap: 0; } }
.wardrobe .wlist.sets { grid-template-columns: 1fr 1fr; }
.wardrobe .wlist.sets .wspieces { gap: 2px; }
@media (max-width: 700px) { .wardrobe .wlist.sets .wspieces .wicon { width: 28px; height: 28px; } }
.wardrobe .wset { grid-column: auto; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "n s" "p p"; padding: 6px 8px; }
.wardrobe .wset .wsstate { display: flex; align-items: center; font-size: 14px; font-weight: 800; color: var(--gold); }
.wardrobe .wset .wsstate .uicon { width: 18px; height: 18px; }
@media (max-height: 420px) {
  .panel.cloudmodal.wardrobe { height: 96%; padding: 6px 10px; gap: 6px; }
}
`);

// ── 衣物小圖：一個只穿那一件的小主角，裁出那一件的位置（20×20 格、放大 2 倍） ──
// 裁哪裡：跟「什麼都沒穿」的主角比，有變的格子圍起來的中心（花冠在頭頂、斗篷看背面、魔杖看杖頭，各自置中）
const ICON_DIR = { hat: "down", acc: "down", robe: "down", cape: "up", wand: "down" };
const snap = () => ({ ...OUTFIT });
const restore = (o) => Object.assign(OUTFIT, o);
const iconCache = new Map();
/** 螢幕實際像素／CSS 像素（#app 的 zoom × devicePixelRatio） */
export const pxRatio = () => (parseFloat(getComputedStyle(document.querySelector("#app") ?? document.body).zoom) || 1) * (devicePixelRatio || 1);
/** 小像素圖放大成大約 target 個 CSS 像素寬，但一格要是整數個螢幕像素（審查：40px 放 20 格在桌機 zoom 下、32px 放 20 格在手機上都不是整數倍，格子寬窄不一） */
export function crisp(c, target) {
  const z = pxRatio(), k = Math.max(1, Math.round((target * z) / c.width));
  c.style.width = `${(c.width * k) / z}px`; c.style.height = `${(c.height * k) / z}px`;
  return c;
}
export function itemIcon(s, slot, id, cls = "wicon", size = 40) {
  const look = s.look ?? "girl", col = ATTRS[s.attr]?.color ?? "#8a7cff", key = [look, col, slot, id].join("|");
  let pix = iconCache.get(key);
  if (!pix && slot === "wand") pix = wandPix(look, col, id);
  if (!pix) {
    const keep = snap(), dir = ICON_DIR[slot];
    wearOutfit({});
    const plain = heroWalkFrame(look, dir, "idle", 0, col);
    wearOutfit({ [slot]: id });
    const f = heroWalkFrame(look, dir, "idle", 0, col);
    restore(keep);
    let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.px[y * f.w + x] !== plain.px[y * f.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) { x0 = 6; y0 = 10; x1 = 25; y1 = 29; }
    const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
    const bx = Math.max(0, Math.min(f.w - 20, cx - 10)), by = Math.max(0, Math.min(f.h - 20, cy - 10));
    pix = new Uint32Array(400);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) pix[y * 20 + x] = f.px[(by + y) * f.w + bx + x];
    iconCache.set(key, pix);
  }
  const c = el(`canvas.${cls}`, { width: 20, height: 20 });
  const img = new ImageData(20, 20);
  new Uint32Array(img.data.buffer).set(pix);
  c.getContext("2d").putImageData(img, 0, 0);
  return crisp(c, size);
}

// 魔杖的小圖：只畫一支斜斜的杖（在身上太小看不清楚），用主角同一套色票
function wandPix(look, col, id) {
  const keep = snap();
  wearOutfit({ wand: id });
  const P = palette(look, col), kind = OUTFIT.wand?.kind ?? null;
  restore(keep);
  const g = new Grid(20, 20, 0, 0);
  g.line(5, 17, 12, 8, wandShaft(P, kind)); g.line(6, 17, 13, 8, wandShaft(P, kind) === P.goldS ? P.hairS : P.hatL);
  drawWandTip(g, P, kind, 14, 7);
  g.outline();
  return g.pixels().px;
}

const DIRS = ["down", "right", "up", "left"];

export function openWardrobe(game, onClose) {
  const s = game.save;
  s.owned ??= []; s.outfit ??= {};
  document.querySelector("#app .cloudback.wardback")?.remove();
  let tab = "hat", trial = { ...s.outfit }, dir = 0, happyAt = -9, raf = 0;
  const owns = (id) => s.owned.includes(id);
  const P = petsOf(s), petId = P.active && P.have[P.active] ? P.active : null;
  const petLv = petId ? P.have[petId].lv : 1;

  // ── 預覽：寵物（左）＋主角（右），腳底同一條線 ──
  // 畫布 1 格＝寵物 1 格；主角的圖比寵物粗一倍，1 格畫 2×2（寵物最寬 96 格、開心跳 11 格）
  const GW = 176, GH = 120, FOOT = 114;
  const cv = el("canvas", { width: GW, height: GH, title: "點主角轉一圈" });
  const g = cv.getContext("2d"), img = g.createImageData(GW, GH), u32 = new Uint32Array(img.data.buffer);
  const blit = (f, fx, fy, k = 1) => {
    for (let y = 0; y < f.h * k; y++) for (let x = 0; x < f.w * k; x++) {
      const p = f.px[Math.floor(y / k) * f.w + Math.floor(x / k)]; if (!p) continue;
      const X = fx - f.ox * k + x, Y = fy - f.oy * k + y;
      if (X >= 0 && Y >= 0 && X < GW && Y < GH) u32[Y * GW + X] = p;
    }
  };
  const HERO_X = petId ? 142 : 88, PET_X = 56;      // 寵物站在主角左邊
  const drawStage = (t) => {
    u32.fill(0);
    // 地上的影子（兩格高的暗橢圓，不畫外框）
    for (const [cx, rx] of [[HERO_X, 18], ...(petId ? [[PET_X, 26]] : [])]) for (let x = -rx; x <= rx; x++) for (const dy of [0, 1, 2, 3]) { if (dy > 1 && Math.abs(x) > rx - 6) continue; u32[(FOOT + dy) * GW + cx + x] = 0x40000000; }
    if (petId) blit(petFrame(petId, formOf(petLv), t - happyAt < 0.6 ? "happy" : "idle", t - happyAt < 0.6 ? t - happyAt : t), PET_X, FOOT + 1);
    blit(heroWalkFrame(s.look ?? "girl", DIRS[dir], "idle", t, ATTRS[s.attr]?.color ?? "#8a7cff"), HERO_X, FOOT + 2, 2);
    g.putImageData(img, 0, 0);
  };
  const stage = el("div.wstage", {}, cv);
  const fit = () => {
    // 用 clientWidth（不受彈窗打開時的縮放動畫影響）；整數倍才不會糊
    // 大螢幕的 #app 有 zoom（html.uizoom），再乘上 devicePixelRatio：倍率要算在「螢幕實際像素」上才是整數（審查：1280×720 時一格是 4.35 個像素，格子寬窄不一）
    const z = pxRatio();
    const k = Math.max(1, Math.floor(Math.min(stage.clientWidth * z / GW, stage.clientHeight * z / GH)));
    cv.style.width = `${GW * k / z}px`; cv.style.height = `${GH * k / z}px`;
  };
  let t0 = performance.now(), now = 0;
  const loop = (ms) => {
    if (!back.isConnected) return;
    now = (ms - t0) / 1000;
    drawStage(now);
    raf = requestAnimationFrame(loop);
  };
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect(), gx = ((e.clientX - r.left) / r.width) * GW;
    if (petId && gx < (PET_X + HERO_X) / 2) { happyAt = now; sfx("click"); }
    else { dir = (dir + 1) % 4; sfx("click"); }
    if (reduced()) drawStage(0);
  });

  const note = el("div.wnote");
  const tabs = el("div.wtabs.ui-tabs");
  const list = el("div.wlist");
  const coins = coinTag(s.coins ?? 0, { cls: "wcoins" });

  // 套上目前要顯示的（試穿或存檔的）、更新說明
  const refresh = () => {
    wearOutfit(trial);
    const tries = WEAR_SLOTS.filter((k) => trial[k] && trial[k] !== s.outfit[k] && !owns(trial[k]));
    const st = setOf(trial);
    // 2026-12-10：平常不放說明字（點主角轉一圈、寵物站旁邊，看就知道）；只在試穿、穿齊套裝時說一句
    note.replaceChildren(...(tries.length ? [el("span", {}, "試穿中・", el("b", {}, `${tries.length} 件`), "要去商店買")] : st ? [el("span", {}, "穿齊了 ", el("b", {}, st.name))] : []));
    if (reduced()) drawStage(0);
  };

  const wearIt = (slot, id) => {
    if (id && !owns(id)) { trial = { ...trial, [slot]: trial[slot] === id ? s.outfit[slot] ?? null : id }; sfx("click"); }
    else {
      // 再點一次才脫下：只有「存檔穿著、預覽也穿著」的那件才算（審查：試穿別件時點原本穿著的，要換回來，不是脫掉）
      s.outfit[slot] = id && !(s.outfit[slot] === id && trial[slot] === id) ? id : null;
      trial = { ...trial, [slot]: s.outfit[slot] };
      writeSave(s); sfx(id && s.outfit[slot] ? "level" : "click");
    }
    refresh(); renderList();
  };

  const renderTabs = () => tabs.replaceChildren(...[...WEAR_SLOTS, "set"].map((k) =>
    el(`button.ui-tab.itab${k === tab ? ".on" : ""}`, { "aria-label": k === "set" ? "套裝" : SLOT_NAME[k], title: k === "set" ? "套裝" : SLOT_NAME[k], onclick: () => { if (k !== tab) { sfx("click"); tab = k; renderTabs(); renderList(); list.scrollTop = 0; } } }, ...tabFace(k === "set" ? "medalStar" : k, k === "set" ? "套裝" : SLOT_NAME[k], 36))));

  const renderList = () => {
    list.classList.toggle("sets", tab === "set");
    if (tab === "set") { list.replaceChildren(...SETS.map(setCard)); return; }
    const none = el(`button.witem${!trial[tab] ? ".on" : ""}`, { "aria-label": "不穿", title: "不穿", onclick: () => wearIt(tab, null) }, el("span.wnone", {}, "✕"),
      el("span.wtxt", {}, el("span.wname", {}, "不穿"), el("span.wstate")));
    list.replaceChildren(none, ...SHOP[tab].map((it) => {
      const own = owns(it.id), on = trial[tab] === it.id, saved = s.outfit[tab] === it.id;
      const state = saved ? [icon("check", { size: 18 })] : own || on ? [] : [icon("lock", { size: 18 }), coinTag(it.price)];   // 試穿中＝虛線框
      return el(`button.witem${on ? ".on" : ""}${on && !saved ? ".try" : ""}${own ? "" : ".lock"}`, { "aria-label": `${it.name}${saved ? "，穿著" : own ? "" : `，商店 ${it.price} 晶幣`}`, title: it.name, onclick: () => wearIt(tab, it.id) },
        itemIcon(s, tab, it.id), el("span.wtxt", {}, el("span.wname", {}, it.name), el("span.wstate", {}, ...state)));
    }));
  };

  const setCard = (st) => {
    const ids = Object.entries(st.pieces), have = ids.filter(([, id]) => owns(id)).length;
    const worn = setOf(s.outfit)?.id === st.id;
    const all = have === ids.length;
    // 2026-12-03 簡化：整張套裝卡可以點（四件都有＝整套穿上；還沒齊＝試穿），不再有按鈕
    const go = worn ? null
      : all ? () => { for (const [k, id] of ids) s.outfit[k] = id; trial = { ...s.outfit }; writeSave(s); sfx("level"); refresh(); renderList(); }
        : () => { trial = { ...trial, ...st.pieces }; sfx("click"); refresh(); renderList(); };
    return el(`button.wset${worn ? ".on" : ""}`, { disabled: worn, onclick: go },
      el("span.wsname", {}, st.name),
      el("span.wspieces", {}, ...ids.map(([k, id]) => itemIcon(s, k, id, owns(id) ? "wicon" : "wicon.miss", 32))),
      el("span.wsstate", { title: worn ? "穿著中・身邊有小光點" : all ? "點一下整套穿上" : `有 ${have}／${ids.length} 件・點一下試穿` }, worn ? icon("check", { size: 18 }) : `${have}/${ids.length}`));
  };

  const close = () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", fit);
    wearOutfit(s.outfit);           // 試穿的換回來
    back.remove();
    onClose?.();
  };
  const box = el("div.panel.cloudmodal.wardrobe", { role: "dialog", "aria-label": "換裝室" },
    el("div.privhead", {}, el("span.ptitle", {}, "換裝室"), coins, el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); close(); } }, "✕")),
    el("div.wbody", {}, el("div.wleft", {}, stage, note), el("div.wright", {}, tabs, list)));
  const back = el("div.cloudback.wardback", { onclick: (e) => { if (e.target === back) close(); } }, box);
  (document.querySelector("#app") ?? document.body).append(back);
  renderTabs(); renderList(); refresh();
  fit(); addEventListener("resize", fit);
  drawStage(0);
  if (!reduced()) raf = requestAnimationFrame(loop);
  return { close };
}
