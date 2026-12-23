// 學院全景（使用者 2026-11-25：改成 2D 橫版、不要大地圖、點選就好；背景、建築、小物件用 AI 原圖）。
// 一張可以左右滑的學院橫幅：天空（會比前景慢一點，有遠近感）→ 樹籬 → 建築一排 → 石板路。
// 點建築、點人、點地上的東西就觸發：許願、院長、書頁、寶箱、墨水小點、布告欄、溫室盆栽；五座學院點了直接進去練數學（scenes/academy.js）。
// 版面單位：畫面高 270 格（跟以前的地圖畫面一樣），1 格＝畫面高 / 270。建築是逐格重畫的像素（2026-12-22，1 個像素＝1 格，會動，見 hub-live.js）；小物件是原圖平滑縮小；人物、怪物是程式畫的像素（放大、方方的）。

import { cloudSeaLayer } from "../cloudsea.js";
import { hubLive } from "../hub-live.js";
import { countUp, celebrate } from "../motion.js";
import { uiFx, sparkAt, chestAt, ramp8 } from "../ui-fx.js";
import { drawObjGlow } from "../objglow.js";
import * as questDone from "../../fx/ui/quest-complete-zh.js";
import { createFrame, clearFrame, composite } from "../../../pixelfx/src/core/index.js";
import { reduced } from "../motion.js";
import { coinBurst } from "../../fx/ui/reward-fx.js";
import { purify as purifyFx } from "../../fx/spells/monster-fx.js";
import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { ATTRS, RANKS, GRADES, MAX_LV, expToNext } from "../data.js";
import { profilePanel } from "./profile.js";
import { petPanel, petNotice } from "./pet-panel.js";
import { petsOf, giveEgg, EGG_NEED, formOf, eggReady, eggNeed } from "../pets.js";
import { petFrame, eggFrame, PET_K } from "../../fx/pets.js";
import { ACADEMIES } from "../practice.js";
import { rankExamReady, addExp } from "../growth.js";
import { deanFrame, DEAN_K } from "../../fx/dean.js";
import { pageFrame } from "../../fx/pickups.js";
import { PAGES, CHESTS, todayQuests, questTick, riddleFor, daily } from "../world/island-life.js";
import { confirmBox } from "../confirm.js";
import { writeSave } from "../save.js";
import { getStudent, isCloudAvailable, isTeacher, openLoginModal } from "../cloud.js";
import { talk, evenChoices } from "../world/talk.js";
import { css } from "../inject-css.js";
import { icon, coinTag } from "../ui-icons.js";
import { shopArt } from "../shop-art.js";
import { academyArt } from "../academy-room.js";
// 2026-12-10 介面減字（docs/介面設計規範.md）：晶幣、帳號、選單、委託用圖示
css("hub-icons", `
.wpcoin .uicon { margin-top: 3px; }
.wpacct.no { padding: 2px 8px 2px 6px; }
.wpacct .uicon { width: 27px; height: 27px; }
button.wmitem { display: flex; align-items: center; justify-content: center; gap: 10px; }
@media (max-height: 420px) { .wmlist { grid-template-columns: 1fr 1fr 1fr !important; } .panel.cloudmodal.wmenu { width: min(92%, 560px) !important; } button.wmitem { flex-direction: column; gap: 2px; min-height: 84px; font-size: 16px; } }
.qcard .qicon { flex: none; }
.qcard .qst { flex: none; }
.qcard .qreward .coinv { color: #8a5a10; font-size: 16px; }
.qcard .qside { align-items: center; }
`);
import { mainQuest, nextStep, lockAt, newAt, markSeen, syncGuide, adoptLegacy, isOpen, LOCK_ART, LOCK_PAL } from "../guide.js";
export { mainQuest };

const U = 270;                 // 畫面高幾格
const GY = 214;                // 建築站的線（石板廣場的後緣）；下面一直到畫面底都是地面（石板廣場→草地），不會空
// 2026-11-26 使用者：建築往下 15%（192 → 232），建築之間的間隔加 15%（所有東西的 x 乘 SP）
// 2026-12-01 使用者：鏡頭往下移一點、建築在畫面中間（232 → 214）；建築放大 20%、間隔也放大 20%（SP 1.15 → 1.38）
const SP = 1.38;
const A = (n) => new URL(`../../assets/hub/${n}`, import.meta.url).href;
const BHD = (n) => new URL(`../../assets/battle-hd/garden/${n}`, import.meta.url).href;

// 建築：由左到右（浮空船碼頭上岸 → 生活區 → 廣場 → 千頁圖書館 → 五座學院 → 溫室 → 鐘塔 → 花園入口）
// 2026-11-25 使用者：太擠 → 建築之間留 60～110 格的空地，小物件減少，只放有理由的
// x：建築中心；w、h：寬高幾格（＝圖的像素，照放大 20% 後的大小重畫的）；dy：往下沉幾格（圖的底部有地基、草地）
// 建築大小分三級（2026-12-01 使用者：大小沒有平衡）：地標（圖書館、鐘塔）約 160～170；五座學院約 112～128（細高的塔高一點、寬的矮一點，看起來一樣大）；
//   小建築（宿舍、商店、井、溫室、碼頭）約 98～104（以上是放大 20% 前的高度）
const BUILDINGS = [
  { id: "ship", art: "dock.png", name: "浮空船碼頭", x: 100, w: 157, h: 125, dy: 14 },
  { id: "b_dorm", art: "dorm.png", name: "宿舍", x: 257, w: 111, h: 120, dy: 8 },
  { id: "b_shop", art: "shop.png", name: "學院商店", x: 385, w: 110, h: 120, dy: 8 },
  { id: "well", art: "well.png", name: "共鳴之井", x: 520, w: 99, h: 118, dy: 16 },
  { id: "library", art: "library.png", name: "千頁圖書館", x: 750, w: 229, h: 192, dy: 10 },
  { id: "b_fire", art: "fire.png", name: "大數運算", x: 935, w: 94, h: 154, dy: 8 },
  { id: "b_water", art: "water.png", name: "分數與小數", x: 1070, w: 165, h: 139, dy: 10 },
  { id: "b_ice", art: "ice.png", name: "除法與四則", x: 1222, w: 146, h: 139, dy: 10 },
  { id: "b_forest", art: "forest.png", name: "圖形與測量", x: 1380, w: 165, h: 134, dy: 10 },
  { id: "b_thunder", art: "thunder.png", name: "估算與規律", x: 1530, w: 103, h: 151, dy: 8 },
  { id: "b_greenhouse", art: "greenhouse.png", name: "分晶溫室", x: 1670, w: 140, h: 118, dy: 10 },
  { id: "b_clock", art: "clock.png", name: "刻度鐘塔", x: 1810, w: 94, h: 202, dy: 8 },
  { id: "toGarden", art: "p/rosearch.png", name: "星芽花園", x: 1930, h: 96, dy: 4 },
];
const PW = 2010;               // 橫幅全長（格）。2026-11-25 使用者：房子靠近一點、無關的小裝飾拿掉
const DECOR = [];
// 人：只有院長在井旁（2026-11-25 使用者：導師、同學的對話全部取消；學院點了直接進去練習）
// 布告欄、寵物站的位置（格）
const BOARD_X = 596, PET_X = 318;
const NPCS = [
  { id: "dean", name: "圓周院長", x: 452, fn: (t) => deanFrame("idle", t) },
];
// 書頁、寶箱、墨水小點藏的地方（有理由：書頁卡在樹下、長椅底下、攤車旁……）
const PAGE_AT = [182, 322, 600, 868, 1002, 1146, 1300, 1458, 1600, 1742, 1872, 1990];
const CHEST_AT = [20, 1455, 1985];
const INK_AT = [[985, "p/ink-3.png"], [1300, "p/ink-1.png"], [1745, "p/ink-0.png"]];

// 主線任務（2026-11-25 使用者：主線任務太不明顯）：規則搬到 src/guide.js（mainQuest、nextStep）。
// 2026-12-02 引導（企劃書 8b.4）：上方提示列改成「下一步」——新開的功能 → 蛋可以孵 → 升階考核 → 主線；
//   還沒開的設施名牌旁有小鎖（點了頁頁說什麼時候開、不進去）；剛開的名牌亮「新」，第一次點進去前頁頁教一次。

// 小鎖：guide.js 的像素圖，2 倍整數放大
let lockCanvas = null;
function lockIcon() {
  if (!lockCanvas) {
    const h = LOCK_ART.length, w = LOCK_ART[0].length;
    lockCanvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const g = lockCanvas.getContext("2d");
    LOCK_ART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = LOCK_PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  }
  const c = el("canvas.glock", { width: lockCanvas.width, height: lockCanvas.height, "aria-hidden": "true" });
  c.getContext("2d").drawImage(lockCanvas, 0, 0);
  return c;
}

css("hub-guide", `
/* 上方一排：個人卡｜下一步｜寵物・委託・選單（2026-12-02：改成格子排版，互相不會蓋到；窄畫面時「下一步」放到第二排） */
.hubscr .whud { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 8px; row-gap: 4px; align-items: start; justify-content: stretch; }
.hubscr .whud > .wpcol { grid-column: 1; grid-row: 1 / span 2; min-width: 0; }
.hubscr .whud > .questbar { grid-column: 2; grid-row: 1; justify-self: center; max-width: 100%; margin: 2px 0 0; }
.hubscr .whud > .whudr { grid-column: 3; grid-row: 1; }
.hubscr .whud .wpmain { flex: none; min-width: max-content; }
.hubscr .whud .wpname { overflow: visible; }
@media (max-width: 780px) {
  .hubscr .whud > .questbar { grid-column: 2 / span 2; grid-row: 2; justify-self: end; margin: 0; }
}
.questbar .qlabel { white-space: nowrap; }
.questbar.gnewbar .qlabel { background: #ff8a5b; }
/* 小鎖、新字 */
canvas.glock { width: 14px; height: 20px; image-rendering: pixelated; flex: none; display: block; }
.hubname.gname { display: inline-flex; align-items: center; gap: 4px; }
.hubname .glock { width: 14px; height: 20px; margin: -3px 0 -3px -4px; }
.gnew { flex: none; display: inline-block; font-size: 11px; line-height: 15px; font-weight: 800; color: #fff; background: #e0565b; padding: 0 4px; border-radius: 4px; box-shadow: 0 0 0 2px #1b1433; text-shadow: none; }
.hubname .gnew { margin-right: -4px; }
html:not(.reducemo) .gnew { animation: gnewpop 1.1s ease-in-out infinite alternate; }
@keyframes gnewpop { to { transform: scale(1.15); } }
.hubb.glocked img { filter: saturate(.5) brightness(.9) drop-shadow(0 4px 3px rgba(20, 14, 40, .35)); }
.hubb.glocked .hublive { filter: saturate(.5) brightness(.9); }
.hubb.glocked:hover img, .hubb.glocked:active img, .hubb.glocked:hover .hublive, .hubb.glocked:active .hublive { filter: saturate(.6) brightness(.95) drop-shadow(0 0 4px #c9bdf0); }
.hubb.glocked .hubname { color: #c9bdf0; }
/* 點建築時上方的名字：窄畫面「下一步」在第二排，名字往下放，不疊到提示列（審查 2026-12-02，667 寬長句會疊到） */
@media (max-width: 780px) { .hubscr .hublabel { top: max(108px, calc(env(safe-area-inset-top) + 102px)); } }
.gdot { flex: none; display: inline-block; width: 9px; height: 9px; margin-right: -3px; background: #ff5a7a; box-shadow: 0 0 0 2px #1b1433; }
html:not(.reducemo) .gdot { animation: qdot 1s ease-in-out infinite alternate; }
.hubp.hubpet .hubname { bottom: -16px; }
.hubp.qtarget canvas { filter: drop-shadow(0 0 5px #ffe27a); }
button.questbar { font: inherit; color: inherit; cursor: pointer; text-align: left; }
button.questbar:disabled { cursor: default; opacity: 1; }
button.questbar:not(:disabled):active { filter: brightness(.9); }
.questbar .qchev { flex: none; color: #f2c24a; font-size: 13px; padding: 0 4px 0 2px; }
html:not(.reducemo) .questbar .qchev { animation: qchev 1s ease-in-out infinite alternate; }
@keyframes qchev { to { transform: translateX(3px); } }
html:not(.reducemo) .hubb.gflash img, html:not(.reducemo) .hubb.gflash .hublive { animation: gflash .5s ease-in-out 3; }
@keyframes gflash { 50% { filter: drop-shadow(0 0 14px #fff3b0) drop-shadow(0 0 6px #f2c24a) brightness(1.2); } }
html.reducemo .hubb.qtarget img, html.reducemo .hubb.qtarget .hublive { animation: none; filter: drop-shadow(0 0 8px #fff3b0) drop-shadow(0 0 3px #f2c24a); }
html.reducemo .qarrow { animation: none; }
`);

let current = null;

export function hubScene(game, { from } = {}) {
  current?.stop();
  const s = game.save;
  const app = document.querySelector("#app");
  const rank = RANKS[s.rank];
  const pan = el("div.hubpan");
  const world = el("div.hubworld");
  // 天空：四層手排的大朵雲（2026-12-23 重畫；2026-12-01 使用者：背景建築取消、雲海要有遠近層次與空氣感）；左右滑時每層照遠近跟著動
  const sky = cloudSeaLayer("canvas.sealayer.hubsea", { getOx: () => pan.scrollLeft / Math.max(1, app.clientHeight / 216) });
  // 遠近：天空（最慢、最淡）→ 遠處的花園樹籬（慢、淡、霧）→ 霧 → 建築和人（正常）→ 石板廣場 → 最前面的草地
  const far = el("div.hubfar", { style: { backgroundImage: `url(${BHD("mid.png")})` } });
  const haze = el("div.hubhaze");
  const floor = el("div.hubfloor", { style: { backgroundImage: `url(${A("floor.png")})` } });
  const label = el("div.hublabel", { hidden: true });
  // 狀態卡下面：登入的名稱或「未登入」（2026-11-26 使用者）；點了開登入
  const stu = getStudent();
  const acct = stu || isTeacher() || isCloudAvailable()
    ? el("button.wpacct" + (stu || isTeacher() ? "" : ".no"), { "aria-label": stu ? `學生 ${stu.name}` : isTeacher() ? "老師試玩中" : "未登入，點這裡登入", title: stu || isTeacher() ? "帳號" : "未登入，點這裡登入", onclick: () => { if (busy) return; busy = true; sfx("click"); openLoginModal(game, (changed) => { busy = false; if (changed) { leave(); game.go("title"); } }); } },
        stu ? [el("small", {}, "學生"), stu.name] : isTeacher() ? [el("small", {}, "老師"), "試玩中"] : [el("i"), icon("cloud", { size: 36 })])
    : null;
  // 2026-12-03 介面重新設計第 6 批（docs/介面設計規範.md 2b「能直接點圖的就不放按鈕」）：
  //   右上角的「寵物」「委託」兩顆鈕拿掉 → 點廣場上的寵物（或蛋）、點布告欄；兩個東西下面都有名牌，
  //   小鎖、「新」字、紅點（有蛋可以孵／有委託可以領）都掛在名牌上。右上角只剩「選單」。
  //   上面的「下一步」整條可以點（「前往」鈕拿掉）。
  let petHint = false;                // 頁頁剛送蛋：寵物的名牌亮紅點，打開過就不亮
  let boardTag = null, petSp = null;  // 名牌（東西擺好之後才有）
  const openPets = () => { busy = true; petHint = false; petPanel(s, () => { busy = false; placePet(); refreshGuide(); }); };
  const petDot = () => drawTags(), questDot = () => drawTags();
  adoptLegacy(s);                   // 引導上線前就打過關的人：開著的功能直接算看過
  syncGuide(s);                     // 舊存檔用過的功能直接算看過（不亮新字、不再教）
  const qbar = el("button.questbar", { onclick: () => { if (!Q.target) return; if (Q.target !== "pets" && Q.target !== "quest") sfx("click"); goTarget(); } });  // 「下一步」：整條可以點；內容在 refreshGuide() 填
  const hud = el("div.whud", {},
    el("div.wpcol", {},
    // 個人卡（2026-11-26 使用者：看不清楚 → 字放大、底色實一點；點了打開個人資料，錯題本也在裡面）
    el("button.wprof", { "aria-label": "個人資料", onclick: () => { if (busy) return; busy = true; sfx("click"); profilePanel(game, "me", (left) => { if (left) leave(); busy = false; }); } },
      ATTRS[s.attr] ? icon("attr", { variant: s.attr, size: 36, cls: "wpattr", alt: `${ATTRS[s.attr].name}屬性` }) : el("span.wpbadge", { style: { "--c": "#ccc" } }, "？"),
      el("span.wpmain", {},
        el("span.wpname", {}, rank.name, el("b", {}, ` Lv${s.lv}`)),
        el("span.wpexp", {}, el("i", { style: { width: s.lv >= MAX_LV ? "100%" : `${(100 * s.exp) / expToNext(s.lv)}%` } }))),
      el("span.wpcoin", { "aria-label": "晶幣" }, `${s.coins}`, icon("coin", { size: 18 })),
      Object.keys(s.review).length ? el("span.wpdot", {}, `${Object.keys(s.review).length}`) : null),
    acct),
    qbar,
    el("div.whudr", {}, el("button.btn.small.menuBtn", { onclick: () => menu() }, "選單")));
  world.append(floor);
  pan.append(world);
  // 左右兩邊的半透明大箭頭：提示可以左右滑（2026-11-26 使用者）；點了也會滑一段；滑到底那一邊就淡掉
  const arrowL = el("button.hubarrow.l", { "aria-label": "往左看", onclick: () => smoothScroll(pan.scrollLeft - app.clientWidth * 0.6, 500) }, "◀");
  const arrowR = el("button.hubarrow.r", { "aria-label": "往右看", onclick: () => smoothScroll(pan.scrollLeft + app.clientWidth * 0.6, 500) }, "▶");
  const root = el("div.screen.hubscr", {}, sky, far, haze, pan, arrowL, arrowR, hud, label);
  show(root);
  setTimeout(() => { if (root.isConnected) academyArt(); }, 2500);          // 五座學院的室內（共約 230 KB）：大廳畫好、閒下來再載
  shopArt();                     // 商店、換裝室的圖先載好（約 10 KB），第一次進去才不會閃一下

  // ── 擺東西（位置都用「格」，換成 CSS 像素在 layout()） ──
  const items = [];          // { node, x, y（底部）, h, w? }
  const put = (node, x, h, yBottom, z) => { node.style.zIndex = z; world.append(node); items.push({ node, x: x * SP, h, y: yBottom }); return node; };
  const img = (src, cls = "") => el(`img${cls}`, { src: A(src), alt: "", draggable: false });
  // 可以點的重要東西身上的發光粒子（2026-12-01，從《零星勇者》的 objglow 搬來）：一張小畫布疊在東西上面，1 格＝大廳的 1 格
  const glows = [], GW = 64, GH = 72, gframe = createFrame(GW, GH), gimg = new ImageData(GW, GH);
  const glow = (node, x, yBottom, z, kind, color) => {
    if (reduced()) return;
    const cv = el("canvas.hubglow", { width: GW, height: GH }); cv.dataset.w = GW;      // 版面用這個算寬度
    put(cv, x, GH, yBottom + 6, z + 1); glows.push({ cv, kind, color }); node._glow = cv;
  };
  const drawGlows = (t) => {
    for (const g of glows) {
      if (!g.cv.isConnected) continue;
      clearFrame(gframe); drawObjGlow(gframe, g.kind, GW / 2, GH - 6, t, g.color);
      composite(gframe, gimg.data, null); g.cv.getContext("2d").putImageData(gimg, 0, 0);
    }
  };
  for (const b of BUILDINGS) {
    const n = el("button.hubb", { "aria-label": b.name, "data-id": b.id }, img(b.art), el("span.hubname.gname", {}, b.name));
    n.addEventListener("click", (e) => tap(e, b));
    put(n, b.x, b.h, GY + b.dy, 10); b.node = n;
  }
  for (const [src, x, h, front] of DECOR) put(img(src, ".hubd"), x, h, GY + (front ? 16 : 2), front ? 30 : 5);

  // 像素人物、書頁：畫布放大（方方的像素），每秒 8 格的待機動畫
  const sprites = [];
  const sprite = (fn, x, scale, yBottom, z, onTap, name) => {
    const f0 = fn(0), cv = el("canvas.hubs", { width: f0.w, height: f0.h });
    const n = el("button.hubp", { "aria-label": name ?? "" }, cv);
    if (onTap) n.addEventListener("click", (e) => tap(e, onTap));
    const sh = el("div.hubshadow"); put(sh, x, 5, yBottom + 2, z - 1); sh.dataset.w = f0.w * scale * 0.55;   // 腳下的影子（不然像浮在空中）
    const it = put(n, x, f0.h * scale, yBottom + (f0.h - (f0.oy ?? f0.h)) * scale, z);
    sprites.push({ fn, cv, f0, it });
    return n;
  };
  const drawSprite = (sp, t) => {
    const f = sp.fn(t), c = sp.cv.getContext("2d");
    c.clearRect(0, 0, sp.cv.width, sp.cv.height);
    c.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
  };
  for (const n of NPCS) sprite(n.fn, n.x, DEAN_K, GY + 12, 40, { ...n, kind: "npc" }, n.name);
  s.pages ??= []; s.chests ??= [];
  PAGES.forEach((_, i) => { if (!s.pages.includes(i)) sprite((t) => pageFrame(t + i * 0.13), PAGE_AT[i % PAGE_AT.length] + (i >= PAGE_AT.length ? 30 : 0) + 22, 1, GY + 24, 35, { id: `page_${i}`, name: "發光的書頁" }, "發光的書頁")._gx = PAGE_AT[i % PAGE_AT.length] + (i >= PAGE_AT.length ? 30 : 0) + 22; });
  for (const it of [...items]) if (it.node._gx != null) glow(it.node, it.node._gx, GY + 24, 35, "stele", "#ffa818");      // 書頁：字一筆一筆浮起來
  CHESTS.forEach((_, i) => { if (!s.chests.includes(i)) { const n = img("p/chest.png", ".hubd.hubtap"); n.addEventListener("click", (e) => tap(e, { id: `chest_${i}`, name: "數字鎖寶箱" })); put(n, CHEST_AT[i], 26, GY + 22, 35); glow(n, CHEST_AT[i], GY + 22, 35, "chest", "#ffb428"); } });
  INK_AT.forEach(([x, src], i) => { if (!daily(s).ink.includes(i)) { const n = img(src, ".hubd.hubtap"); n.addEventListener("click", (e) => tap(e, { id: `ink_${i}`, name: "墨水小點" })); put(n, x, 16, GY + 30, 34); glow(n, x, GY + 30, 34, "fossil", "#9a7cff"); } });
  // 布告欄：點了看今日委託（跟建築一樣是一顆可以點的圖，下面有名牌）
  const boardImg = el("button.hubb.gboard", { "aria-label": "布告欄・今日委託" }, img("p/board.png"), boardTag = el("span.hubname.gname"));
  boardImg.addEventListener("click", (e) => tap(e, { id: "quest", name: "布告欄・今日委託" }));
  put(boardImg, BOARD_X, 44, GY + 4, 12);
  // 寵物：帶出門的那一隻（沒有就第一隻；還沒孵出來就是蛋）站在宿舍前面，點牠打開寵物面板。換了寵物、孵出來了就重新擺
  function placePet() {
    if (petSp) {
      for (const n of petSp.nodes) { n.remove(); const i = items.findIndex((it) => it.node === n); if (i >= 0) items.splice(i, 1); }
      const k = sprites.indexOf(petSp.sp); if (k >= 0) sprites.splice(k, 1);
      petSp = null;
    }
    const P = petsOf(s), id = P.active && P.have[P.active] ? P.active : Object.keys(P.have)[0] ?? Object.keys(P.eggs)[0];
    if (!s.attr || !id) return;
    const have = P.have[id];
    const fn = have ? (t) => petFrame(id, formOf(have.lv), "idle", t)
      : (t) => eggFrame(id, t, { shake: eggReady(s, id) ? (Math.floor(t * 1.2) % 2 ? 1 : 0) : 0, crack: Math.min(3, Math.floor((Math.min(eggNeed(s, id), P.eggs[id]) / eggNeed(s, id)) * 4)) });
    const n0 = items.length;
    const n = sprite(fn, PET_X, PET_K, GY + 22, 41, { id: "pets", name: "寵物" }, "寵物");
    n.classList.add("hubpet");
    const tag = el("span.hubname.gname"); n.append(tag);
    petSp = { sp: sprites.at(-1), nodes: items.slice(n0).map((it) => it.node), n, tag, top: (sprites.at(-1).f0.h - (have ? 20 : 6)) * PET_K };      // 頭頂高度（扣掉上面留給跳躍的空格）
    drawSprite(petSp.sp, 0);
  }
  placePet();
  // 名牌上的字：小鎖、「新」、紅點
  function drawTags() {
    if (!boardTag) return;
    const dot = () => el("i.gdot");
    const qlock = s.attr && !isTeacher() ? lockAt(s, "quest") : null, qnew = !qlock && newAt(s, "quest").length > 0;
    const claim = !!s.attr && isOpen(s, "quest") && todayQuests(s).some((q) => q.done(s) && !daily(s).claimed.includes(q.id));
    boardImg.classList.toggle("glocked", !!qlock);
    boardTag.replaceChildren(...(qlock ? [lockIcon()] : []), "今日委託", ...(qnew ? [el("span.gnew", {}, "新")] : []), ...(claim ? [dot()] : []));
    boardImg.setAttribute("aria-label", qlock ? "布告欄，還沒開放" : claim ? "布告欄・今日委託，有獎勵可以領" : "布告欄・今日委託");
    if (petSp) petSp.tag.replaceChildren("寵物", ...(petNotice(s) || petHint ? [dot()] : []));
  }

  // ── 版面：依畫面高算 1 格多大 ──
  let u = 1;
  function layout() {
    u = app.clientHeight / U;
    world.style.width = `${PW * SP * u}px`;
    Object.assign(far.style, { top: `${(GY - 58) * u}px`, height: `${56 * u}px`, backgroundSize: `auto ${56 * u}px` });
    // 地板是平的（2026-11-25 使用者：3D 透視會讓地板變形）；遠近感改用顏色：後面亮、前面暗一點（樣式在 .hubfloor::after）
    // 2026-12-01 使用者：只要白色地磚、不要草地；建築看起來浮空 → 地板往上移（GY-6 → GY-16），一路鋪到畫面最下面
    Object.assign(floor.style, { top: `${(GY - 16) * u}px`, height: "auto", bottom: "0", backgroundSize: `auto ${72 * u}px` });      // 2026-12-22 石板重畫：一張高 72 格，剛好從這裡鋪到畫面底（U＝270）
    for (const it of items) {
      const n = it.node, im = n.tagName === "IMG" ? n : n.querySelector("img, canvas");
      if (!im) { const w = Number(n.dataset.w) * u, h = it.h * u; Object.assign(n.style, { left: `${it.x * u - w / 2}px`, top: `${it.y * u - h}px`, width: `${w}px`, height: `${h}px` }); continue; }
      const ratio = im.tagName === "CANVAS" ? im.width / im.height : (im.naturalWidth || 1) / (im.naturalHeight || 1);
      const h = it.h * u, w = h * ratio;
      Object.assign(n.style, { left: `${it.x * u - w / 2}px`, top: `${it.y * u - h}px`, width: `${w}px`, height: `${h}px` });
    }
    parallax();
  }
  // 天空比前景慢（遠近感）
  function arrows() {
    const max = pan.scrollWidth - pan.clientWidth, locked = pan.classList.contains("locked");
    arrowL.classList.toggle("off", locked || pan.scrollLeft <= 4);
    arrowR.classList.toggle("off", locked || pan.scrollLeft >= max - 4);
  }
  function parallax() {
    arrows(); sky.style.backgroundPosition = `${-pan.scrollLeft * 0.15}px 0`; far.style.backgroundPosition = `${-pan.scrollLeft * 0.45}px 0`; }
  pan.addEventListener("scroll", () => { parallax(); s.hub = { x: Math.round(pan.scrollLeft / u) }; }, { passive: true });
  root.querySelectorAll("img").forEach((im) => { if (!im.complete) im.addEventListener("load", layout, { once: true }); });
  layout();
  // 一開始看哪裡：從哪裡回來就看哪裡；沒有的話是上次的位置；新生是碼頭
  const focus = { library: 750, garden: 1930, clock: 1810, shop: 385, dorm: 257, well: 520 }[from] ?? BUILDINGS.find((b) => b.id === `b_${from}`)?.x;
  const startX = !s.attr ? 100 * SP : focus != null ? focus * SP : s.hub?.x ?? 520 * SP;
  pan.scrollLeft = startX * u - app.clientWidth / 2;

  // ── 下一步（引導＋主線）：上方的提示列＋目標建築頭上的箭頭、建築發光 ──
  let Q = nextStep(s);
  const bNode = (id) => world.querySelector(`.hubb[data-id="${id}"]`);
  const scrollTo = (id, ms = 900) => { const b = BUILDINGS.find((x) => x.id === id); if (b) smoothScroll(b.x * SP * u - app.clientWidth / 2, ms); return b; };
  const goTarget = (smooth = true) => {
    if (Q.target === "pets") { smoothScroll(PET_X * SP * u - app.clientWidth / 2, 0); hudTap("pets", openPets); return; }
    if (Q.target === "quest") { smoothScroll(BOARD_X * SP * u - app.clientWidth / 2, 0); hudTap("quest", () => questPanel()); return; }
    const b = scrollTo(Q.target, smooth ? 900 : 0);
    // 捲到了讓建築閃三下（減少動畫時只有常亮的光）
    const n = b && bNode(b.id);
    if (n && smooth) { n.classList.remove("gflash"); setTimeout(() => { n.classList.add("gflash"); setTimeout(() => n.classList.remove("gflash"), 1600); }, 900); }
  };
  const arrow = el("div.qarrow", { hidden: true }, "▼");
  arrow.dataset.w = 16;
  put(arrow, 0, 16, 0, 45); const arrowIt = items.at(-1);
  // 名牌：小鎖、「新」字；右上角按鈕也一樣；提示列和箭頭跟著「下一步」換
  function refreshGuide() {
    for (const b of BUILDINGS) {
      const n = bNode(b.id); if (!n) continue;
      const lock = !isTeacher() && lockAt(s, b.id), nw = !lock && newAt(s, b.id).length > 0;
      n.classList.toggle("glocked", !!lock);
      n.querySelector(".hubname").replaceChildren(...(lock ? [lockIcon()] : []), b.name, ...(nw ? [el("span.gnew", {}, "新")] : []));
      n.setAttribute("aria-label", lock ? `${b.name}，還沒開放` : nw ? `${b.name}，新開放` : b.name);
    }
    drawTags();
    Q = nextStep(s);
    qbar.classList.toggle("gnewbar", Q.kind === "new");
    qbar.replaceChildren(el("span.qlabel", {}, Q.label), el("span.qtext", { title: Q.text }, Q.text), Q.target ? el("span.qchev", { "aria-hidden": "true" }, "▶") : null);
    qbar.disabled = !Q.target;
    world.querySelectorAll(".qtarget").forEach((n) => n.classList.remove("qtarget"));
    const tb = BUILDINGS.find((x) => x.id === Q.target);
    if (tb) { arrowIt.x = tb.x * SP; arrowIt.y = GY + tb.dy - tb.h - 2; bNode(tb.id)?.classList.add("qtarget"); }
    else if (Q.target === "quest") { arrowIt.x = BOARD_X * SP; arrowIt.y = GY + 4 - 44 - 2; boardImg.classList.add("qtarget"); }
    else if (Q.target === "pets" && petSp) { arrowIt.x = PET_X * SP; arrowIt.y = GY + 22 - petSp.top - 8; petSp.n.classList.add("qtarget"); }
    arrow.hidden = !(tb || Q.target === "quest" || (Q.target === "pets" && petSp));
    layout();
  }
  refreshGuide();
  function smoothScroll(to, ms) {
    const from = pan.scrollLeft, t0 = performance.now();
    if (!ms) { pan.scrollLeft = to; return; }
    const step = (now) => { const k = Math.min(1, (now - t0) / ms), e = k * k * (3 - 2 * k); pan.scrollLeft = from + (to - from) * e; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // 還沒入學：強制引導——不能左右滑，鏡頭從碼頭自動移到共鳴之井
  if (!s.attr) { pan.classList.add("locked"); setTimeout(() => goTarget(true), 900); }
  arrows();

  // 滑鼠拖曳也能捲（手機是原生捲動）；拖過就不算點
  let drag = null, dragged = false;
  pan.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; drag = { x: e.clientX, l: pan.scrollLeft }; dragged = false; });
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  function onMove(e) { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 6) dragged = true; pan.scrollLeft = drag.l - d; }
  function onUp() { drag = null; setTimeout(() => (dragged = false), 0); }

  // ── 動畫 ──
  let running = true, t = 0, last = performance.now(), acc = 0;
  const onResize = () => layout();
  window.addEventListener("resize", onResize);
  function frame(now) {
    if (!running || !root.isConnected) { stop(); return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; acc += dt;
    live(t);
    if (acc > 1 / 8) { acc = 0; for (const sp of sprites) drawSprite(sp, t); drawGlows(t); }
    requestAnimationFrame(frame);
  }
  for (const sp of sprites) drawSprite(sp, 0);
  // 十二棟建築的動態：各走各的時間、輪流做大動作（hub-live.js）
  const live = hubLive(BUILDINGS.filter((b) => b.w).map((b) => ({ node: b.node, art: b.art.slice(0, -4), x: b.x * SP, w: b.w })), { view: () => [pan.scrollLeft / u, (pan.scrollLeft + app.clientWidth) / u], still: reduced() });
  requestAnimationFrame(frame);
  function stop() { running = false; window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); if (current === api) current = null; }
  const api = { stop };
  current = api;
  function leave() { writeSave(s); stop(); sfx("door"); }

  // ── 點東西 ──
  let busy = false, lastSpot = null;
  async function tap(e, t) {
    if (dragged || busy) return;
    e.stopPropagation();
    t = { ...t, node: e.currentTarget };          // 撿到、打開的東西要從畫面上拿掉
    const r0 = e.currentTarget.getBoundingClientRect(), spot = { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 }, coins0 = s.coins;
    t.spot = lastSpot = spot; fxDone = false;
    busy = true; sfx("click");
    label.hidden = false; label.textContent = t.name;
    const fn = !s.attr ? (t.id === "well" || t.id === "dean" ? ceremony : remind) : EVENTS[t.id] ?? PREFIX[t.id.split("_")[0]];
    try {
      // 引導：還沒開 → 頁頁說什麼時候開、不進去；剛開 → 先教一次再進去
      if (s.attr && !(await guideGate(t.id))) return;
      await (fn ?? (() => {}))(t);
    } finally {
      busy = false; label.hidden = true;
      // 拿到晶幣（許願、領委託獎勵…）：從點的那個東西噴出幾枚金幣；已經自己放過特效的（寶箱、書頁…）不重複
      if (s.coins > coins0 && !fxDone) uiFx(coinBurst, spot, { opts: { count: Math.min(10, 4 + Math.floor((s.coins - coins0) / 5)) } });
      refreshCoins();
      if (root.isConnected) refreshGuide();
    }
  }
  const P = (text) => ({ who: "page", name: "頁頁", text });
  /** 引導關卡：place 是建築 id、"board"、"pets"、"quest"。回傳 true＝可以進去 */
  async function guideGate(place) {
    const lock = isTeacher() ? null : lockAt(s, place);
    if (lock) { sfx("tick"); await say([P(`${lock.name}還沒開放喔。${lock.when}`)]); return false; }
    const steps = newAt(s, place);
    if (!steps.length) return true;
    markSeen(s, steps.map((x) => x.id)); writeSave(s);
    await say(steps.flatMap((x) => x.teach.map(P)));
    refreshGuide();
    return true;
  }
  /** 從「下一步」或委託清單直接打開寵物、委託：跟點建築一樣先過引導 */
  async function hudTap(place, open) {
    if (busy) return;
    sfx("click");
    if (!s.attr) { busy = true; try { await remind(); } finally { busy = false; } return; }
    if ((!isTeacher() && lockAt(s, place)) || newAt(s, place).length) {
      busy = true;
      let ok = false;
      try { ok = await guideGate(place); } finally { busy = false; }
      if (!ok) return;
    }
    open();
  }
  // 晶幣、經驗變了：數字跑動、經驗條滑過去；升級時放慶祝（2026-11-30 動態介面）
  let shownCoins = s.coins, shownLv = s.lv, fxDone = false;
  const PAPER = ["#3a2c14", "#6a5228", "#a88848", "#d8c088", "#f0e2b8", "#fff6dc", "#ffffff", "#ffffff"];
  const burst = (t, palette) => { fxDone = true; sparkAt(t.spot, palette); };
  const feet = (t) => Math.round((t.node?.getBoundingClientRect().height ?? 0) / 2);      // 從東西的腳下開始播
  function refreshCoins() {
    const c = hud.querySelector(".wpcoin");
    if (c && shownCoins !== s.coins) { const tx = document.createTextNode(""); c.firstChild.replaceWith(tx); countUp(tx, s.coins, { from: shownCoins, ms: 600 }); shownCoins = s.coins; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
    const bar = hud.querySelector(".wpexp i"); if (bar) bar.style.width = s.lv >= MAX_LV ? "100%" : `${(100 * s.exp) / expToNext(s.lv)}%`;
    if (s.lv !== shownLv) { const lvb = hud.querySelector(".wpname b"); if (lvb) lvb.textContent = ` Lv${s.lv}`; if (s.lv > shownLv) { celebrate("升級！", `Lv${s.lv}`); sfx("level"); } shownLv = s.lv; }
  }
  const say = (lines, choices) => talk(root, lines, choices);
  const D = (text) => ({ who: "dean", name: "圓周院長", text });
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const EVENTS = {
    dean: async () => {
      const first = !s.flags?.metDean;
      s.flags = { ...(s.flags ?? {}), metDean: true }; writeSave(s);
      if (first) await say([D("歡迎來到魔數學院！我是圓周院長，圓周率是三點一四一五九二六五三五八九七九……"), { who: null, name: "", text: "你輕輕咳了一聲。" }, D("……咳！往右有圖書館、五門課程、溫室、鐘塔和星芽花園，隨意逛逛吧！")]);
      const r = await say([D(pick(["今天也要好好算喔。圓周率的下一位是……二六四三三八三二七九……", "你每算完一題，學院就會亮起一點顏色。", "累了就來共鳴之井坐坐。人會成長，想法也會變喔。"]))], ["好的院長！", "圓周率背到哪了？"]);
      if (r === 1) await say([D("五〇二八八四一九七一六九三九九三七五一〇五八二〇九七四九四四五九二三〇七八一六四〇六二八六二〇八九九八六二八〇三四八二五三四二一一七〇六七……"), { who: null, name: "", text: "你決定先去別的地方。" }]);
    },
    well: async () => {
      const d = daily(s);
      const opts = [d.wish ? "今天已許過願" : "許願", "重新共鳴儀式", "副屬性", "離開"];
      const r = await say([{ who: null, name: "共鳴之井", text: "井水輕輕泛起漣漪。" }], opts);
      if (r === 0 && !d.wish && s.coins >= 1) {
        s.coins -= 1; d.wish = true;
        const luck = [["井水亮了起來，湧出 15 枚晶幣！", () => (s.coins += 15)], ["一道光鑽進數晶：經驗＋20！", () => addExp(s, 20)], ["水面浮起一串泡泡，湧出 10 枚晶幣！", () => (s.coins += 10)], ["井水映出你認真算題的身影，拾得 3 枚晶幣！", () => (s.coins += 3)]];
        const [text, fn] = pick(luck); fn(); writeSave(s); sfx("restore");
        await say([{ who: null, name: "共鳴之井", text: `叮咚——${text}` }]);
      } else if (r === 0 && !d.wish) await say([{ who: null, name: "", text: "身上沒有晶幣……" }]);
      if (r === 1) { if (await confirmBox("要重新做共鳴儀式嗎？\n等級、星星、錯題本都會留著。", { ok: "重新共鳴", cancel: "先不要" })) { leave(); game.go("resonance", { retest: true }); } }
      else if (r === 2) {
        // 副屬性（Lv20 開放）：2026-11-25 學系能力取消後，副屬性只用在組合技（連擊每 3 下合成一招）
        if (s.lv < 20) { await say([{ who: null, name: "共鳴之井", text: "到 Lv20 時，數晶就能多共鳴一種副屬性。" }]); return; }
        const others = Object.keys(ATTRS).filter((k) => k !== s.attr);
        const c = await say([{ who: null, name: "共鳴之井", text: "選一種副屬性，每連擊 3 下就能放出雙屬性組合技。" }], [...others.map((k) => `${ATTRS[k].name}・${ATTRS[k].school}`), "不要副屬性"]);
        if (c == null) return;
        s.subAttr = c < others.length ? others[c] : null; writeSave(s); sfx("restore");
        await say([{ who: null, name: "共鳴之井", text: s.subAttr ? `數晶多了一道${ATTRS[s.subAttr].name}色的光！` : "數晶的光回到原本的顏色了。" }]);
      }
    },
    ship: async () => { await say([{ who: null, name: "浮空船", text: "載你來魔數學院的浮空船，船帆正隨著雲風輕輕晃動。" }]); },
    library: async () => { leave(); game.go("library"); },
    toGarden: async () => { leave(); game.go("area", { grade: "g1" }); },
    board: async () => { questPanel(); },
    quest: async () => { questPanel(); },
    pets: async () => { openPets(); },
  };

  const PREFIX = {
    b: async (t) => {
      const key = t.id.slice(2);
      if (key === "shop") { leave(); game.go("shop"); return; }
      if (key === "dorm") { questTick(s, "dorm"); writeSave(s); leave(); game.go("dorm"); return; }
      if (key === "greenhouse") { await planter(); return; }
      if (key === "clock") {
        const exam = rankExamReady(s);
        const opts = ["進去", ...(exam ? ["參加升階考核"] : []), "挑戰模式", "先不要"];
        const r = await say([{ who: null, name: "刻度鐘塔", text: exam ? "鐘塔亮起來了，可以參加升階考核！" : "大齒輪正滴答轉動。" }], opts);
        if (r === 0) { leave(); game.go("area", { grade: "g34" }); }
        else if (exam && r === 1) { leave(); game.go("battle", { grade: s.lastGrade ?? "g1", mode: "exam" }); }
        else if (r === (exam ? 2 : 1)) {
          if (s.lv < 15) { await say([{ who: null, name: "刻度鐘塔", text: "挑戰模式於 Lv15 開放：連答到底，答錯就結束！" }]); return; }
          leave(); game.go("battle", { grade: "g34", mode: "challenge" });
        }
        return;
      }
      // 學院：直接進去練習（每座學院兩種數學魔法）
      leave(); game.go("academy", { academy: key });
    },
    page: async (t) => {
      const i = Number(t.id.split("_")[1]); s.pages = [...new Set([...(s.pages ?? []), i])]; s.coins += 5; writeSave(s); sfx("good");
      burst(t, PAPER); tapped(t.node);
      await say([{ who: "page", name: "《萬題之書》的書頁", text: PAGES[i] }]);
      if (s.pages.length === PAGES.length) await say([{ who: "page", name: "頁頁", text: "所有散落的書頁都找齊了！" }]);
    },
    chest: async (t) => {
      const i = Number(t.id.split("_")[1]), C = CHESTS[i];
      const r = await say([{ who: null, name: "數字鎖寶箱", text: C.q }], [...C.o.map(String), "先不要"]);
      if (r == null || r === C.o.length) return;
      if (C.o[r] === C.a) { s.chests = [...(s.chests ?? []), i]; s.coins += 20; addExp(s, 20); writeSave(s); sfx("level"); fxDone = true; t.node.style.visibility = "hidden"; chestAt(t.spot, [1, 2, 0, 3][i % 4], { dy: feet(t) }); tapped(t.node); await say([{ who: null, name: "", text: "喀啦——鎖開了！獲得 20 晶幣。" }]); }
      else { sfx("hurt"); await say([{ who: null, name: "", text: "轉盤卡住了，再想想看！" }]); }
    },
    ink: async (t) => {
      const i = Number(t.id.split("_")[1]), q = riddleFor(s, { id: `ink${i}` });
      const r = await say([{ who: null, name: "墨水小點", text: q.text }], evenChoices(q.options.map(String)));   // 答案選項同色（金色會像在提示正確答案）
      if (r == null) return;
      daily(s).ink.push(i);
      questTick(s, "inkOk");          // 每日委託「幫 2 個墨水小點算算看」：答錯也算（每天只有 3 個，只算答對的話錯 2 個就做不完）
      writeSave(s);
      if (q.options[r] === q.answer) { fxDone = true; uiFx(purifyFx, t.spot, { dy: feet(t), opts: { w: 22, h: 26 } }); }      // 答對：跟戰鬥裡一樣的淨化光點
      tapped(t.node);
      if (q.options[r] === q.answer) { s.coins += 3; addExp(s, 6); writeSave(s); sfx(`cast_${s.attr}`); await say([{ who: "page", name: "頁頁", text: "淨化成功！" }]); }
      else { sfx("hurt"); await say([{ who: "page", name: "頁頁", text: `答案是 ${q.answer}，明天再來算它！` }, ...(q.explain ? [{ who: "page", name: "頁頁", text: q.explain }] : [])]); }
    },
  };
  function tapped(node) { node?._glow?.remove(); if (node) { node.style.transition = "opacity .4s"; node.style.opacity = 0; setTimeout(() => node.remove(), 400); } }
  // 分晶溫室：數晶盆栽（每答對 15 題長大一階，第 4 階收成）；深處通往五～六年級的區域
  async function planter() {
    const okTotal = Object.values(s.diary ?? {}).reduce((a, d) => a + (d.ok ?? 0), 0);
    const r0 = await say([{ who: null, name: "分晶溫室", text: "水晶葉在玻璃屋頂下閃著光。" }], ["數晶盆栽", "溫室深處", "離開"]);
    if (r0 === 1) { leave(); game.go("area", { grade: "g56" }); return; }
    if (r0 !== 0) return;
    // 數晶盆栽搬到宿舍的陽台了（企劃書 8b.2，2026-12-02）：同一棵、同一套規則（src/home.js）
    const r = await say([{ who: "page", name: "頁頁", text: "數晶盆栽搬到宿舍的陽台了！在房間按「陽台」就看得到。" }], ["去宿舍", "先不要"]);
    if (r === 0) { questTick(s, "dorm"); writeSave(s); leave(); game.go("dorm"); }
  }
  // 入學典禮：劇情動畫（scenes/story.js）→ 共鳴儀式
  async function ceremony() { leave(); game.go("ceremony"); }
  async function remind() { await say([D("新生，先點共鳴之井參加典禮吧！")]); }

  // 委託種類 → 圖示（名字、variant）
  function questIcon(kind) {
    return ({ answer: ["check"], combo: ["flame"], star: ["star"], review: ["notebook"], practice: ["tower"], lesson: ["book"], feed: ["cookie"], petfight: ["paw"], ink: ["ink"], wish: ["wish"], dorm: ["house"], challenge: ["area", "g34"] })[kind] ?? ["star"];
  }
  function questPanel() {
    busy = true;
    const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) close(); } });
    const list = el("div.qlist");
    const close = () => { back.remove(); busy = false; questDot(); refreshCoins(); refreshGuide(); };
    // 每次都重新拿今天的 daily：面板開著跨過午夜，也不會把新的一天的委託記到舊的那天
    const draw = () => {
      const qs = todayQuests(s), d = daily(s);
      list.replaceChildren(...qs.map((q) => {
        const [c, n] = q.progress(s), claimed = d.claimed.includes(q.id), done = q.done(s);
        // 2026-12-03 簡化：整列可以點（做完了＝領獎；還沒＝帶你去），每列的按鈕拿掉
        const go = claimed ? null
          : done ? (e) => {
              if (d !== daily(s) || d.claimed.includes(q.id)) { draw(); return; }
              d.claimed.push(q.id); s.coins += q.coins; writeSave(s); sfx("level");
              const r = e.currentTarget.getBoundingClientRect();
              uiFx(coinBurst, { x: r.right - 60, y: r.top + r.height / 2 }, { opts: { count: 8 } });
              uiFx(questDone, { x: innerWidth / 2, y: innerHeight * 0.36 }, { lift: -8, shrink: 1 });      // 「任務完成」的緞帶和金印章
              draw(); refreshCoins(); questDot();
            }
            : () => { if (q.go !== "pets") sfx("click"); close(); questGo(q.go); };
        // 2026-12-10 介面減字：前面放這種委託的圖示；只要做一次的不放進度條；獎勵是晶幣圖示；狀態是圖示（勾勾＝領過、箭頭＝帶你去），只有「領獎」寫字
        return el(`button.ui-slip.qcard${claimed ? ".claimed" : done ? ".on.ready" : ""}`, { disabled: claimed, title: q.tip, "aria-label": `${q.text}，${claimed ? "領過了" : done ? "點了領獎" : "點了前往"}`, onclick: go },
          (([ic, v]) => icon(ic, { variant: v ?? null, size: 36, cls: "qicon" }))(questIcon(q.kind)),
          el("span.qmain", {},
            el("span.qtitle", {}, q.text),
            n > 1 ? el("span.qprog", {}, el("span.qbar", {}, el("i", { style: { width: `${(100 * c) / n}%` } })), el("span.qnum", {}, `${c} / ${n}`)) : null),
          el("span.qside", {}, el("span.qreward", {}, coinTag(`+${q.coins}`)),
            claimed ? icon("check", { size: 36, cls: "qst" }) : done ? el("span.qstate", {}, "領獎") : icon("go", { size: 36, cls: "qst" })));
      }));
    };
    draw(); writeSave(s);              // 今天抽到的委託記進存檔（重新開遊戲也是這三個）
    back.append(el("div.panel.cloudmodal.questpanel", {},
      el("div.privhead", {}, el("div.ptitle", {}, "今日委託"), el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); close(); } }, "✕")),
      list));
    document.querySelector("#app").append(back);
  }

  // 委託的「前往」：建築就捲過去、閃三下；寵物、錯題本直接打開；墨水小點捲到還沒淨化的那一個
  function questGo(go) {
    if (go === "pets") { hudTap("pets", openPets); return; }
    if (go === "review") { busy = true; profilePanel(game, "review", (left) => { if (left) leave(); busy = false; }); return; }
    if (go === "library") { leave(); game.go("library"); return; }
    if (go === "ink") {
      const i = INK_AT.findIndex((_, k) => !daily(s).ink.includes(k));
      if (i >= 0) smoothScroll(INK_AT[i][0] * SP * u - app.clientWidth / 2, 900);
      else say([P("今天的墨水小點都點過了，明天會有新的！")]);
      return;
    }
    // 學院練習：先去自己屬性的那座學院
    const id = go === "b_fire" && BUILDINGS.some((b) => b.id === `b_${s.attr}`) ? `b_${s.attr}` : go;
    const b = scrollTo(id);
    const n = b && bNode(b.id);
    if (n) { n.classList.remove("gflash"); setTimeout(() => { n.classList.add("gflash"); setTimeout(() => n.classList.remove("gflash"), 1600); }, 900); }
  }

  function menu() {
    if (busy) return;
    busy = true; sfx("click");
    const st = getStudent();
    const close = () => { back.remove(); busy = false; };
    const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) close(); } });
    const item = (ic, text, fn) => el("button.ui-slip.wmitem", { onclick: () => { sfx("click"); fn(); } }, icon(ic, { size: 36 }), el("span", {}, text));
    back.append(el("div.panel.cloudmodal.wmenu", {},
      el("div.privhead", {}, el("div.ptitle", {}, "選單"), el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); close(); } }, "✕")),
      el("div.wmlist", {},
        // 2026-12-10：「登入」跟左上角的帳號鈕重複（同功能只放一處）→ 選單不放；每項前面一個圖示
        item("map", "學院島地圖", () => { back.remove(); leave(); game.go("menu"); }),
        item("gear", "設定", () => { back.remove(); leave(); game.go("settings", { from: "map" }); }),
        item("door", "回標題", () => { back.remove(); leave(); game.go("title"); }))));
    document.querySelector("#app").append(back);
  }

  // 入學後第一次回到大廳：頁頁送一顆寵物蛋（自己屬性的那座學院）；之前就玩過的人也會補送
  if (s.attr && s.seenIntro && !petsOf(s).giftId && !Object.keys(petsOf(s).have).length && ACADEMIES[s.attr]) {
    giveEgg(s, s.attr, { gift: true }); syncGuide(s); writeSave(s); placePet(); refreshGuide();
    busy = true;
    setTimeout(() => say([
      { who: "page", name: "頁頁", text: `等一下！剛才的戰鬥之後，${ACADEMIES[s.attr].place}的導師托我把這顆蛋交給你。` },
      { who: "page", name: "頁頁", text: `只要答對題目，蛋就會慢慢長大。答對 ${EGG_NEED.gift} 題就會孵出來，孵出來的寵物會跟著你一起戰鬥喔！` },
      { who: "page", name: "頁頁", text: "蛋就放在宿舍前面，點它可以看長得怎麼樣了。" },
    ]).finally(() => { busy = false; petDot(); petHint = true; refreshGuide(); }), 900);
  }

  // 剛下浮空船的新生：引導點共鳴之井（進學院後不再彈重複教學）
  if (!s.attr) {
    busy = true;
    setTimeout(() => say([{ who: "dean", name: "圓周院長", text: "新生到了！點共鳴之井開始入學典禮吧！" }]).finally(() => (busy = false)), 1900);
  }
}
