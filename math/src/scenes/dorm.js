// 宿舍・家園（企劃書 3.7、8.8、8b.2）：一間房間＋陽台。
//   房間：地板 8×3 格、牆上 3 個掛位，家具自由擺（點家具→點亮起來的格子放下；點擺好的→轉方向、收起、點別的空格搬過去）；
//         換壁紙、地板（各五種，免費、馬上換）；帶出門的寵物在房間走來走去、偶爾睡覺、點牠會開心冒愛心；
//         休息一下（頁頁說今天的進度）、換裝、去商店買家具、離開。獎盃架（打倒的王＝金獎盃）是牆上裝飾，可以搬。
//   陽台：數晶盆栽（跟大廳分晶溫室同一套規則，src/home.js）、寵物食盆（點食物餵帶出門的寵物，牠會從門跑出來吃）、
//         其他孵出來的寵物在陽台走來走去。
// 版面（2026-12-02 決定）：手機橫放時畫面左右分，左邊是房間畫布（16:9，盡量大），右邊一欄放按鈕與家具卡，
//   兩邊不會互相蓋住；上面一條是「房間／陽台」分頁和一句提示。
// 畫面：房間座標 320×180，畫布用整數倍放大（看螢幕多大），牆、地板、床、小物件是程式畫的像素（home-art.js），
//   商店家具是原圖（assets/hub/p，平滑縮小），人物、寵物是像素。

import { el, show } from "../ui.js";
import { coinTag } from "../ui-icons.js";
import { sfx } from "../audio.js";
import { writeSave } from "../save.js";
import { talk } from "../world/talk.js";
import { reduced, toast } from "../motion.js";
import { uiZoom } from "../ui-scale.js";
import { css } from "../inject-css.js";
import { heroWalkFrame, OUTFIT } from "../../fx/hero.js";
import { pagepageFrame } from "../../fx/pagepage.js";
import { petFrame, petBox } from "../../fx/pets.js";
import { ATTRS } from "../data.js";
import { pagePageLevel, addExp } from "../growth.js";
import { petsOf, formOf, feed, FOODS, petName, PET } from "../pets.js";
import {
  ROOM, BED, WALL_SLOTS, WALL_ITEMS, WALLS, FLOORS, HERO_CELL, itemOf, isWall, ownedItems, homeOf, canPlace, itemAt,
  placeItem, removeItem, flipItem, freeWallSlot, nearestFree, findPath, roomFree, blockedCell,
  plantStage, plantLeft, okTotal, PLANT_LOOK, useFurniture,
} from "../home.js";
import { SHOP } from "./shop.js";
import { markSeen } from "../guide.js";
import { drawWall, drawFloor, swatch, bed, windowArt, doorArt, trophyArt, frameArt, plantArt, bowlArt, heartArt, zArt, drawBalcony } from "../home-art.js";

const { W, H } = ROOM;
const TROPHY = ["g1", "g2", "g34", "g56", "jh"];
// 家具在房間裡畫多高（房間座標）＝圖的格數，1 個像素＝房間 1 格；寬度照原圖比例，最寬 46
const FURN_H = { f_books: 34, f_urn: 38, f_crystal: 42, f_scope: 40, f_lamp: 48, f_planter: 32 };
// 陽台：木頭地板 8×2 格（給寵物走），盆栽在左下、食盆在右下
const BAL = { cols: 8, rows: 2, x0: 40, y0: 106, cw: 34, rh: 36, pot: { x: 0, y: 1 }, bowl: { x: 7, y: 1 } };       // 食盆在最右邊：寵物不會站到它後面擋住
const DOOR = { x: 264, y: 18, w: 32, h: 56 };         // 房間右邊牆上的陽台門
const BDOOR = { x: 4, y: 48, w: 32, h: 56 };          // 陽台左邊回房間的門

const imgCache = {};
const artURL = (art) => new URL(`../../assets/hub/p/${art}.png`, import.meta.url).href;
const loadImg = (art) => (imgCache[art] ??= new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = artURL(art); }));
const toCanvas = (f) => { const c = document.createElement("canvas"); c.width = f.w; c.height = f.h; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); return c; };
const cellX = (x) => ROOM.x0 + x * ROOM.cw + ROOM.cw / 2;
const cellFoot = (y) => ROOM.y0 + y * ROOM.rh + ROOM.rh - 3;
const bx = (x) => BAL.x0 + x * BAL.cw + BAL.cw / 2;
const bfoot = (y) => BAL.y0 + y * BAL.rh + BAL.rh - 4;

css("home", `
.screen.home { height: 100%; padding: 8px 12px calc(8px + env(safe-area-inset-bottom)); gap: 6px; position: relative; overflow: hidden; }
.hometop { display: flex; align-items: center; gap: 8px; flex: none; min-height: 34px; }
.hometop .btn { min-width: 64px; }
.homehint { flex: 1; min-width: 0; font-size: 13px; line-height: 1.3; color: var(--dim, #b8b0d8); }
.homehint b { color: var(--gold); }
.homecoins { flex: none; color: var(--gold); font-weight: 700; font-size: 14px; white-space: nowrap; }
.homebody { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) clamp(192px, 28vw, 250px); gap: 10px; }
@media (max-width: 720px) { .homebody { grid-template-columns: minmax(0, 1fr) 184px; gap: 8px; } .screen.home { padding-left: 8px; padding-right: 8px; } .homeside .homegrid .btn { font-size: 13px; padding-left: 2px; padding-right: 2px; } .homegrid { gap: 5px; } }
.homestage { position: relative; min-width: 0; min-height: 0; display: flex; align-items: center; justify-content: center; }
.homestage canvas { display: block; image-rendering: pixelated; border-radius: 8px; box-shadow: 0 0 0 2px var(--line); cursor: pointer; touch-action: manipulation; }
.homeside { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 6px; background: var(--panel); border: 2px solid var(--line); border-radius: 10px; padding: 8px; }
.homeside h3 { margin: 0; font-size: 15px; color: var(--gold); line-height: 1.2; }
.homeside .btn { font-size: 14px; padding: 8px 4px; min-height: 40px; line-height: 1.15; white-space: nowrap; min-width: 0; }
.homeside .btn.small { font-size: 13px; padding: 6px 6px; min-height: 36px; }
.homegrid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.homegrid .wide { grid-column: 1 / -1; }
.homescroll { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 2px; }
.homefoot { flex: none; display: flex; gap: 6px; }
.homefoot .btn { flex: 1; }
.homeseg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; flex: none; }
.homeside .homeseg .btn { min-height: 34px; padding: 4px 2px; font-size: 13px; white-space: nowrap; min-width: 0; }
.homecards { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.homecard { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; background: var(--panel2); border: 2px solid transparent; border-radius: 8px; padding: 4px 2px; font: inherit; color: var(--text, #fff); font-size: 12px; font-weight: 700; line-height: 1.2; cursor: pointer; min-height: 64px; }
.homecard img, .homecard canvas { height: 32px; width: auto; max-width: 100%; object-fit: contain; image-rendering: auto; }
.homecard canvas.px { image-rendering: pixelated; height: 32px; width: auto; max-width: 100%; object-fit: contain; }
.homecard .st { font-size: 11px; font-weight: 400; color: var(--dim, #b8b0d8); }
.homecard.on .st { color: #9cf0a0; }
.homecard.sel { border-color: var(--gold); background: #4a3e72; }
.homesel { flex: none; display: flex; flex-direction: column; gap: 6px; background: var(--panel2); border-radius: 8px; padding: 6px; }
.homesel .nm { font-weight: 700; font-size: 14px; }
.homesel .row { display: flex; gap: 6px; }
.homesel .row .btn { flex: 1; }
.homedot { position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; border-radius: 9px; background: var(--red); color: #fff; font-size: 11px; line-height: 18px; text-align: center; padding: 0 4px; }
.homebtnwrap { position: relative; display: flex; }
.homebtnwrap .btn { flex: 1; }
.homeinfo { font-size: 13px; line-height: 1.4; }
.homeinfo small { color: var(--dim, #b8b0d8); font-size: 12px; }
.homebar { height: 8px; border-radius: 4px; background: #1a1430; overflow: hidden; }
.homebar i { display: block; height: 100%; background: #7ae0ff; }
.homefoods { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.homeside .homefoods .btn { white-space: nowrap; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px 2px; font-size: 12px; min-height: 44px; }
.homefoods .btn small { font-size: 11px; font-weight: 400; }
.homesec { display: flex; flex-direction: column; gap: 4px; }
.homepop { position: absolute; transform: translate(-50%, -100%); font-weight: 800; font-size: 15px; color: #fff0b0; text-shadow: 0 2px 0 #000, 0 0 4px #000; pointer-events: none; white-space: nowrap; z-index: 6; }
html:not(.reducemo) .homepop { animation: homepop 1.6s ease-out forwards; }
@keyframes homepop { 0% { opacity: 0; margin-top: 8px; } 15% { opacity: 1; margin-top: 0; } 75% { opacity: 1; } 100% { opacity: 0; margin-top: -18px; } }
html:not(.reducemo) .homeflash { animation: homeflash .9s ease-out 2; }
@keyframes homeflash { 50% { box-shadow: 0 0 0 3px var(--gold); } }
@media (max-height: 400px) { .homeside .btn { min-height: 38px; } .homeside { padding: 6px; gap: 5px; } }
`);

export async function dormScene(game) {
  const s = game.save;
  useFurniture(SHOP.furniture);
  const Hm = homeOf(s);
  const P = petsOf(s);
  writeSave(s, { silent: true });
  // 先把用得到的原圖載進來（畫的時候就不用等）
  const imgs = {};
  await Promise.all([...ownedItems(s).filter((f) => f.art).map(async (f) => { imgs[f.id] = await loadImg(f.art); })]);

  let tab = "room", editing = false, editTab = "furn", sel = null;   // sel：選到的家具 id（還沒擺的＝要放；擺好的＝可以轉、收、搬）
  const cv = el("canvas"), c = cv.getContext("2d");
  const stage = el("div.homestage", {}, cv);
  const side = el("div.homeside");
  // 2026-12-03 介面重新設計第 5 批（docs/介面設計規範.md 2b「能直接點圖的就不放按鈕」）：
  //   ・上面：左上角「回大廳」、緞帶（宿舍・房間／陽台）、右上角晶幣。「房間／陽台」兩顆分頁鈕拿掉 → 點畫面上的門。
  //   ・房間：「休息一下、換裝、去陽台、買家具、離開」五顆鈕拿掉 → 點床＝休息、點自己＝換裝、點門＝去陽台；右欄只剩一張提示紙條和「佈置房間」。買家具收進佈置裡。
  //   ・陽台：「種下種子／收成、三顆食物、回房間、離開」拿掉 → 點盆栽、點食盆（跳出食物讓你選）、點門。
  //   ・可以點的東西上面有小名牌（也可以點名牌）。
  const hint = el("div.ui-slip.homehint");
  const coins = el("span.homecoins.mcoins");
  const title = el("span.ui-ribbon", {}, "宿舍");
  // 2026-12-03 排版調整：按鈕拿掉之後右欄只剩一張提示和一顆鈕、空一大塊 → 平常不要右欄，房間畫面放中間、放到最大；
  //   「佈置房間」移到右上角晶幣旁邊；提示拿掉（名牌已經寫了）。佈置的時候右欄才出來。
  const editWrap = el("div.homebtnwrap");
  const leave = () => { sfx("click"); if (editing) { endEdit(); return; } writeSave(s); game.go("map", { from: "dorm" }); };
  const root = el("div.screen.home.home2", {},
    el("button.btn.ui-back", { onclick: leave }, "回大廳"),
    el("div.mtop", {}, title),
    el("div.hometr", {}, editWrap, coins),
    el("div.homebody", {}, stage, side));
  new ResizeObserver(() => { if (cv.isConnected) drawTags(); }).observe(cv);   // 畫面大小變了：名牌跟著畫布重新排
  show(root);

  // ── 畫布大小：照可用空間取 16:9，內部解析度是房間座標的整數倍（像素整格） ──
  let K = 3;
  function fit() {
    const aw = stage.clientWidth, ah = stage.clientHeight;
    if (!aw || !ah) return;
    const w = Math.floor(Math.min(aw, (ah * W) / H)), h = Math.floor((w * H) / W);
    const f = (window.devicePixelRatio || 1) * uiZoom();
    K = Math.max(2, Math.round((w * f) / W));
    if (cv.width !== W * K) { cv.width = W * K; cv.height = H * K; }
    cv.style.width = `${w}px`; cv.style.height = `${h}px`;
    frame(performance.now(), true);
    drawTags();
  }
  const ro = new ResizeObserver(() => fit());
  ro.observe(stage);
  addEventListener("mosu-zoom", fit);

  // ── 寵物：房間只有帶出門的那隻，陽台是其他孵出來的 ──
  const pets = { room: [], balcony: [] };
  const mkPet = (id, where, cell) => ({ id, where, cell: { ...cell }, x: 0, y: 0, path: [], state: "idle", until: performance.now() + 800 + Math.random() * 1500, flip: Math.random() < 0.5, happyUntil: 0, hearts: [], zs: 0 });
  const place = (p) => { if (p.where === "room") { p.x = cellX(p.cell.x); p.y = cellFoot(p.cell.y); } else { p.x = bx(p.cell.x); p.y = bfoot(p.cell.y); } };
  const balFree = (x, y) => x !== BAL.pot.x && !(x === BAL.bowl.x && y === BAL.bowl.y);   // 盆栽很高，它後面那格也不站，才不會被葉子蓋住
  // 食盆旁邊（吃東西的那格和它後面那一排）留給吃東西的寵物：別隻不會走去那裡站著，愛心和「經驗＋10」才不會被蓋住（2026-12-02 審查）
  const FEED = { x: BAL.bowl.x - 1, y: BAL.bowl.y };
  const nearBowl = (x, y) => (x === FEED.x && y === FEED.y) || (y === FEED.y - 1 && x >= FEED.x);
  const balStand = (x, y) => balFree(x, y) && !nearBowl(x, y);
  function setupPets() {
    pets.room = []; pets.balcony = [];
    const ids = Object.keys(P.have ?? {});
    if (P.active && P.have[P.active]) {
      const cell = nearestFree(Hm, "f_books", 5, 1) ?? { x: 5, y: 1 };
      const p = mkPet(P.active, "room", cell); place(p); pets.room.push(p);
    }
    ids.filter((id) => id !== P.active).forEach((id, i) => {
      const want = { x: 1 + ((i * 2) % 8), y: i % 2 ? 1 : 0 };
      const p = mkPet(id, "balcony", balCellNear(want.x, want.y) ?? want);
      place(p); pets.balcony.push(p);
    });
  }
  // 陽台上離 (x, y) 最近、可以站、沒有別隻站著（或正要走去）的格子
  function balCellNear(x, y, except = null) {
    let best = null, bd = Infinity;
    for (let yy = 0; yy < BAL.rows; yy++) for (let xx = 0; xx < BAL.cols; xx++) {
      if (!balStand(xx, yy) || pets.balcony.some((q) => q !== except && ((q.cell.x === xx && q.cell.y === yy) || (q.path.at(-1)?.x === xx && q.path.at(-1)?.y === yy)))) continue;
      const d = (xx - x) ** 2 + (yy - y) ** 2;
      if (d < bd) { bd = d; best = { x: xx, y: yy }; }
    }
    return best;
  }
  setupPets();
  root._pets = pets;          // 測試用：截圖腳本找寵物的位置
  // 家具搬動後：寵物站的那格被佔了就移到最近的空格
  function fixRoomPets() {
    const free = roomFree(Hm);
    for (const p of pets.room) if (!free(p.cell.x, p.cell.y)) { const n = nearestFree(Hm, "f_books", p.cell.x, p.cell.y); if (n) { p.cell = n; place(p); p.path = []; p.state = "idle"; } }
  }
  function wander(p, now) {
    const room = p.where === "room";
    const cols = room ? ROOM.cols : BAL.cols, rows = room ? ROOM.rows : BAL.rows, free = room ? roomFree(Hm) : balFree, stand = room ? free : balStand;
    p.onArrive = null; p.rush = false;
    if (reduced()) { p.state = "idle"; p.until = now + 5000; return; }       // 減少動畫：寵物待在原地
    if (Math.random() < 0.22) { p.state = "sleep"; p.until = now + 6000 + Math.random() * 5000; return; }
    for (let k = 0; k < 8; k++) {
      const t = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
      if ((t.x === p.cell.x && t.y === p.cell.y) || !stand(t.x, t.y)) continue;
      if (pets[p.where].some((q) => q !== p && (q.cell.x === t.x || q.path.at(-1)?.x === t.x))) continue;   // 不跟別隻站同一直行（前後排會疊在一起）
      const path = findPath(cols, rows, free, p.cell, t);
      if (path && path.length > 1) { p.path = path.slice(1); p.state = "walk"; return; }
    }
    p.state = "idle"; p.until = now + 2000;
  }
  function stepPet(p, now, dt) {
    if (now < p.happyUntil) return;
    if (p.state === "walk") {
      const n = p.path[0];
      if (!n) { p.state = "idle"; p.until = now + 1500 + Math.random() * 2500; p.rush = false; const f = p.onArrive; p.onArrive = null; f?.(); return; }
      const room = p.where === "room", tx = room ? cellX(n.x) : bx(n.x), ty = room ? cellFoot(n.y) : bfoot(n.y);
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = (p.rush ? 64 : 16) * dt;   // 跑去吃東西比較快
      if (Math.abs(dx) > 0.5) p.flip = dx < 0;
      if (d <= v) { p.x = tx; p.y = ty; p.cell = n; p.path.shift(); } else { p.x += (dx / d) * v; p.y += (dy / d) * v; }
      return;
    }
    if (now > p.until) wander(p, now);
  }
  // 開心：走路走到一半的先停下來開心，開心完再走完（不會停在兩格中間、跑去吃東西的也不會忘記要吃）
  function petHappy(p, now) {
    p.happyUntil = now + 1500;
    if (p.state !== "walk") { p.state = "idle"; p.until = now + 1800; }
    for (let i = 0; i < 4; i++) p.hearts.push({ dx: (i - 1.5) * 7 + Math.round(Math.random() * 4 - 2), t0: now + i * 140 });
    sfx("good");
  }
  const petPose = (p, now) => (now < p.happyUntil ? "happy" : p.state === "walk" ? "walk" : p.state === "sleep" ? "sleep" : "idle");
  const petForm = (id) => formOf(P.have[id]?.lv ?? 1);
  // 每隻寵物這一格的圖（同一個 pose、同一個 12 分之一秒就不重算）
  const petCache = new Map();
  function petSprite(p, now) {
    const pose = petPose(p, now), t = Math.floor(now / 83) / 12, key = `${p.id}${petForm(p.id)}${pose}${t}`;
    let e = petCache.get(p);
    if (!e || e.key !== key) { const f = petFrame(p.id, petForm(p.id), pose, t); e = { key, f, cv: toCanvas(f) }; petCache.set(p, e); }
    return e;
  }

  // 主角、頁頁的圖：每 12 分之一秒才換一張，同一個時間點就不重做 canvas（手機上每格做新 canvas 很耗電）
  const sprCache = {};
  const cached = (k, key, make) => { const e = sprCache[k]; if (e && e.key === key) return e; const f = make(); return (sprCache[k] = { key, f, cv: toCanvas(f) }); };
  // ── 背景（牆、地板、窗、門、床）：換壁紙地板時才重畫 ──
  let bgKey = "", bgCv = null;
  function roomBg() {
    const won = TROPHY.map((g) => ((s.stars?.[`${g}-boss`] ?? 0) > 0 ? 1 : 0));
    const key = `${Hm.wall}|${Hm.floor}|${won.join("")}`;
    if (key === bgKey) return bgCv;
    bgKey = key; bgCv = document.createElement("canvas"); bgCv.width = W; bgCv.height = H;
    const g = bgCv.getContext("2d");
    drawWall(g, Hm.wall, W, ROOM.wallH);
    g.fillStyle = "#6e4a2e"; g.fillRect(0, ROOM.wallH - 4, W, 6); g.fillStyle = "#8a5a36"; g.fillRect(0, ROOM.wallH - 4, W, 1);   // 牆腳
    drawFloor(g, Hm.floor, ROOM.wallH + 2, W, H);
    g.drawImage(windowArt(), 129, 10);
    g.drawImage(doorArt(), DOOR.x - 1, DOOR.y - 1);
    return bgCv;
  }
  const wallItemArt = (id) => {
    if (id === "w_trophy") return trophyArt(TROPHY.map((g) => ((s.stars?.[`${g}-boss`] ?? 0) > 0 ? 1 : 0)));
    if (id === "w_frame") return frameArt();
    return null;
  };
  // 家具的位置（房間座標）：{ x, y, w, h }（左上角、寬高）；給畫圖和點擊用
  function itemBox(it) {
    if (it.y === -1) {
      const cx = WALL_SLOTS[it.x], a = wallItemArt(it.id);
      if (a) return { x: Math.round(cx - a.width / 2), y: Math.round(33 - a.height / 2), w: a.width, h: a.height };
      const im = imgs[it.id], h = 38, w = im ? Math.round((im.width / im.height) * h) : 30;
      return { x: Math.round(cx - w / 2), y: 14, w, h };
    }
    const im = imgs[it.id], h = FURN_H[it.id] ?? 36, w = Math.min(46, im ? (im.width / im.height) * h : 30);
    const hh = im ? (w / im.width) * im.height : h;
    return { x: Math.round(cellX(it.x) - w / 2), y: Math.round(cellFoot(it.y) + 2 - hh), w, h: hh };
  }
  function drawItem(it) {
    const b = itemBox(it), a = it.y === -1 ? wallItemArt(it.id) : null, im = a ?? imgs[it.id];
    if (!im) return;
    c.save();
    if (it.flip) { c.translate(b.x * 2 + b.w, 0); c.scale(-1, 1); }
    c.drawImage(im, b.x, b.y, b.w, b.h);
    c.restore();
  }
  // 寵物的圖比房間細一倍：1 格大約房間的半格。取「畫布像素」的整數倍，眼睛才不會一格寬一格窄
  const petScale = () => Math.max(1, Math.round(K * 0.55)) / K;
  function drawPet(p, now) {
    const e = petSprite(p, now), f = e.f, q = petScale();
    c.fillStyle = "#00000040"; c.fillRect(Math.round(p.x) - 9, Math.round(p.y) - 1, 18, 3); c.fillRect(Math.round(p.x) - 6, Math.round(p.y) + 2, 12, 1);
    c.save();
    const X = Math.round(p.x), Y = Math.round(p.y);
    if (p.flip) { c.translate(X * 2, 0); c.scale(-1, 1); }
    c.drawImage(e.cv, X - f.ox * q, Y + 1 - f.oy * q, f.w * q, f.h * q);
    c.restore();
  }
  // 睡覺的 z、開心的愛心：所有寵物、家具畫完才畫（才不會被後面走過來的寵物蓋住）
  function drawPetFx(p, now) {
    const X = Math.round(p.x), Y = Math.round(p.y), top = Y - Math.round(petBox(p.id, petForm(p.id)).top * petScale()) + 2;
    // 睡覺的 z、開心的愛心（整格往上飄、最後閃一閃）
    if (petPose(p, now) === "sleep") {
      const z = zArt(), k = Math.floor(now / 700) % 3;
      for (let i = 0; i <= k; i++) c.drawImage(z, X + 6 + i * 5, top - 4 - i * 6);
    }
    p.hearts = p.hearts.filter((h) => now - h.t0 < 1300);
    for (const h of p.hearts) {
      const a = (now - h.t0) / 1300;
      if (a < 0 || (a > 0.75 && Math.floor(now / 90) % 2)) continue;
      const rise = reduced() ? 6 : Math.round(a * 22);
      c.drawImage(heartArt(), X + h.dx - 4, top - 6 - rise);
    }
  }
  function petHit(list, lx, ly, now) {
    for (const p of [...list].sort((a, b) => b.y - a.y)) {
      const f = petSprite(p, now).f, q = petScale(), x0 = p.x - (p.flip ? f.w - f.ox : f.ox) * q;   // 左右翻的圖，框也要翻
      if (lx > x0 + 2 && lx < x0 + f.w * q - 2 && ly > p.y - (petBox(p.id, petForm(p.id)).top + 4) * q && ly < p.y + 3) return p;
    }
    return null;
  }

  // ── 陽台：盆栽、食盆 ──
  let bowlFood = null, bowlUntil = 0;
  const potBox = () => { const a = plantArt(plantStage(s)); return { x: bx(BAL.pot.x) - a.width / 2, y: bfoot(BAL.pot.y) + 2 - a.height, w: a.width, h: a.height, a }; };
  const bowlBox = () => { const a = bowlArt(performance.now() < bowlUntil ? bowlFood : null); return { x: bx(BAL.bowl.x) - a.width / 2, y: bfoot(BAL.bowl.y) - a.height + 1, w: a.width, h: a.height, a }; };

  // ── 每一格 ──
  let last = performance.now(), raf = 0, blink = 0;
  function frame(now, once = false) {
    if (!cv.isConnected && !once) { ro.disconnect(); removeEventListener("mosu-zoom", fit); return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now; blink = Math.floor(now / 400) % 2;
    c.setTransform(K, 0, 0, K, 0, 0); c.imageSmoothingEnabled = false;
    if (tab === "room") drawRoom(now, dt); else drawBal(now, dt);
    if (!once) raf = requestAnimationFrame(frame);
  }
  function drawRoom(now, dt) {
    c.drawImage(roomBg(), 0, 0);
    for (const it of Hm.layout.filter((i) => i.y === -1)) drawItem(it);
    c.drawImage(bed(), 23, 120);
    if (editing) drawGrid();
    for (const p of pets.room) stepPet(p, now, dt);
    // 地板上的東西照腳底 y 由後往前畫：家具、寵物、主角
    const hx = cellX(HERO_CELL.x), hy = cellFoot(HERO_CELL.y) + 1;
    const list = [
      ...Hm.layout.filter((i) => i.y >= 0).map((it) => ({ y: cellFoot(it.y) + 0.1, draw: () => drawItem(it) })),
      ...pets.room.map((p) => ({ y: p.y, draw: () => drawPet(p, now) })),
      { y: hy, draw: () => { const tq = Math.floor(now / 83) / 12, look = s.look ?? "girl", col = ATTRS[s.attr]?.color ?? "#8a7cff"; const e = cached("hero", `${look}${col}${JSON.stringify(s.outfit ?? {})}${tq}`, () => heroWalkFrame(look, "down", "idle", tq, col)); const q = petScale(); c.drawImage(e.cv, hx - e.f.ox * q, hy - e.f.oy * q, e.f.w * q, e.f.h * q); } },
    ].sort((a, b) => a.y - b.y);
    for (const e of list) e.draw();
    // 頁頁飄在主角左邊、床尾板上面
    const tq = Math.floor(now / 83) / 12, pe = cached("page", `${pagePageLevel(s)}${tq}`, () => pagepageFrame("idle", tq, pagePageLevel(s))), pf = pe.f, bob = reduced() ? 0 : Math.round(Math.sin(now / 500) * 2);
    c.drawImage(pe.cv, 114 - pf.ox, 140 + bob - pf.oy);
    for (const p of pets.room) drawPetFx(p, now);
    if (editing && sel) { const it = Hm.layout.find((i) => i.id === sel); if (it) selBox(itemBox(it)); }
  }
  // 編輯模式：格子。選到東西時，能放的格子亮綠色
  function drawGrid() {
    const wantWall = sel ? isWall(sel) : null;
    for (let y = 0; y < ROOM.rows; y++) for (let x = 0; x < ROOM.cols; x++) {
      if (blockedCell(x, y)) continue;
      const X = ROOM.x0 + x * ROOM.cw, Y = ROOM.y0 + y * ROOM.rh, ok = sel && wantWall === false && canPlace(Hm, sel, x, y) && !itemAt(Hm, x, y);
      if (ok) { c.fillStyle = blink ? "#9cf0a066" : "#9cf0a040"; c.fillRect(X + 1, Y + 1, ROOM.cw - 2, ROOM.rh - 2); }
      dashRect(X + 1, Y + 1, ROOM.cw - 2, ROOM.rh - 2, ok ? "#c8ffd0" : "#ffffff70");
    }
    WALL_SLOTS.forEach((cx, i) => {
      const ok = sel && wantWall === true && canPlace(Hm, sel, i, -1) && !itemAt(Hm, i, -1);
      if (ok) { c.fillStyle = blink ? "#9cf0a066" : "#9cf0a040"; c.fillRect(cx - 22, 10, 44, 46); }
      dashRect(cx - 22, 10, 44, 46, ok ? "#c8ffd0" : "#ffffff70");
    });
  }
  function dashRect(x, y, w, h, col) {
    c.fillStyle = col;
    for (let i = 0; i < w; i += 4) { c.fillRect(x + i, y, 2, 1); c.fillRect(x + i, y + h - 1, 2, 1); }
    for (let i = 0; i < h; i += 4) { c.fillRect(x, y + i, 1, 2); c.fillRect(x + w - 1, y + i, 1, 2); }
  }
  function selBox(b) {
    const x = Math.floor(b.x) - 2, y = Math.floor(b.y) - 2, w = Math.ceil(b.w) + 4, h = Math.ceil(b.h) + 4;
    c.fillStyle = blink ? "#f2c24a" : "#fff0b0";
    c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h);
  }
  function drawBal(now, dt) {
    drawBalcony(c, W, H, reduced() ? 0 : now / 1000);
    c.drawImage(doorArt(), BDOOR.x - 1, BDOOR.y - 1);
    for (const p of pets.balcony) stepPet(p, now, dt);
    const pb = potBox(), bb = bowlBox();
    const list = [
      { y: bfoot(BAL.pot.y), draw: () => c.drawImage(pb.a, Math.round(pb.x), Math.round(pb.y)) },
      { y: bfoot(BAL.bowl.y) - 0.5, draw: () => c.drawImage(bb.a, Math.round(bb.x), Math.round(bb.y)) },
      ...pets.balcony.map((p) => ({ y: p.y, draw: () => drawPet(p, now) })),
    ].sort((a, b) => a.y - b.y);
    for (const e of list) e.draw();
    for (const p of pets.balcony) drawPetFx(p, now);
    // 盆栽可以收成：果實旁邊一閃一閃
    if (plantStage(s) === 4 && blink && !reduced()) { c.fillStyle = "#e0fbff"; c.fillRect(Math.round(pb.x) + 30, Math.round(pb.y) + 4, 1, 3); c.fillRect(Math.round(pb.x) + 29, Math.round(pb.y) + 5, 3, 1); }
  }

  // ── 點畫布 ──
  cv.addEventListener("click", (e) => {
    if (stage.querySelector(".homefoodpop")) { stage.querySelector(".homefoodpop").remove(); return; }   // 食物的小視窗開著：點旁邊＝關掉
    const r = cv.getBoundingClientRect(), lx = ((e.clientX - r.left) / r.width) * W, ly = ((e.clientY - r.top) / r.height) * H, now = performance.now();
    const inBox = (b) => lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h;
    if (tab === "balcony") {
      const p = petHit(pets.balcony, lx, ly, now);
      if (p) { petHappy(p, now); return; }
      if (inBox(potBox())) { plantAction(); return; }
      if (inBox(bowlBox())) { foodPop(); return; }
      if (inBox(BDOOR)) { setTab("room"); return; }
      return;
    }
    if (!editing) {
      const p = petHit(pets.room, lx, ly, now);
      if (p) { petHappy(p, now); return; }
      if (inBox(DOOR)) { setTab("balcony"); return; }
      { const hx = cellX(HERO_CELL.x), hy = cellFoot(HERO_CELL.y) + 1; const hh = Math.round(114 * petScale()); if (inBox({ x: hx - 16, y: hy - hh, w: 32, h: hh + 2 })) { wardrobe(); return; } }   // 點自己＝換裝
      if (inBox({ x: 23, y: 120, w: 98, h: 52 }) || inBox({ x: 96, y: 112, w: 64, h: 66 })) { rest(); return; }       // 點床（或頁頁）＝休息一下
      return;
    }
    // 編輯模式：先看有沒有點到擺好的東西（前面的先），再看點到哪一格
    const hit = [...Hm.layout].sort((a, b) => b.y - a.y).find((it) => inBox(itemBox(it)));
    // 牆上的掛位是 y 10～56；地板格子從 y0 開始。中間的牆腳不算任何一格（以前會被當成掛位）
    const cell = ly < ROOM.wallH - 4 ? { x: ly >= 8 && ly <= 58 ? WALL_SLOTS.findIndex((cx) => Math.abs(lx - cx) <= 22) : -1, y: -1 }
      : ly >= ROOM.y0 && lx >= ROOM.x0 ? { x: Math.floor((lx - ROOM.x0) / ROOM.cw), y: Math.floor((ly - ROOM.y0) / ROOM.rh) } : { x: -1, y: 0 };
    const empty = cell.x >= 0 && !itemAt(Hm, cell.x, cell.y);
    if (sel && empty && canPlace(Hm, sel, cell.x, cell.y)) {          // 放下／搬過去
      const moved = Hm.layout.some((i) => i.id === sel);
      placeItem(Hm, sel, cell.x, cell.y); fixRoomPets(); writeSave(s); sfx("good");
      if (!moved) sel = null;
      drawSide(); setHint(); return;
    }
    if (hit) { sel = sel === hit.id ? null : hit.id; sfx("click"); drawSide(); setHint(); return; }
    if (sel) {
      sfx("hurt");
      if (cell.y >= 0 && cell.x >= 0 && blockedCell(cell.x, cell.y)) setHint("床、門口和你站的地方不能放喔。");
      else if (cell.x >= 0 && isWall(sel) !== (cell.y === -1)) setHint(isWall(sel) ? "這個要掛在牆上的框框裡。" : "這個要放在地板的格子上。");
    }
  });

  // ── 右邊一欄 ──
  const unplaced = () => ownedItems(s).filter((f) => !f.wall && !Hm.layout.some((i) => i.id === f.id)).length;
  function drawSide() {
    coins.replaceChildren(coinTag(s.coins ?? 0));          // 2026-12-10：晶幣用圖示
    title.textContent = editing ? "佈置房間" : tab === "balcony" ? "宿舍・陽台" : "宿舍・房間";
    root.classList.toggle("editing", editing);
    drawTags();
    editWrap.replaceChildren();
    if (tab === "balcony") return side.replaceChildren();
    if (!editing) {
      const n = unplaced();
      editWrap.replaceChildren(...[el("button.btn.homeedit", { onclick: () => startEdit() }, "佈置房間"), n ? el("span.homedot", {}, n) : null].filter(Boolean));
      side.replaceChildren();
      return;
    }
    const seg = el("div.homeseg", {}, ...[["furn", "家具"], ["wall", "壁紙"], ["floor", "地板"]].map(([k, t]) => el(`button.btn.small${editTab === k ? ".gold" : ""}`, { onclick: () => { editTab = k; sel = null; drawSide(); setHint(); } }, t)));
    let body;
    if (editTab === "furn") {
      const items = ownedItems(s);
      const it = sel && Hm.layout.find((i) => i.id === sel);
      const selPanel = it ? el("div.homesel", {}, el("div.nm", {}, itemOf(sel).name),
        el("div.row", {},
          el("button.btn.small", { onclick: () => { flipItem(Hm, sel); writeSave(s); sfx("click"); } }, "轉方向"),
          el("button.btn.small", { onclick: () => { removeItem(Hm, sel); sel = null; writeSave(s); sfx("click"); drawSide(); setHint(); } }, "收起"))) : null;
      body = el("div.homescroll", {}, selPanel,
        el("div.homecards", {}, ...items.map((f) => {
          const on = Hm.layout.some((i) => i.id === f.id);
          const thumb = f.art ? el("img", { src: artURL(f.art), alt: "" }) : (() => { const a = wallItemArt(f.id), t = el("canvas.px"); t.width = a.width; t.height = a.height; t.getContext("2d").drawImage(a, 0, 0); return t; })();
          return el(`button.homecard${on ? ".on" : ""}${sel === f.id ? ".sel" : ""}`, { onclick: () => pickCard(f.id) }, thumb, el("span", {}, f.name), el("span.st", {}, on ? "擺好了" : f.wall ? "掛牆上" : "還沒擺"));
        })),
        items.some((f) => !f.wall) ? null : el("div.homeinfo", {}, el("small", {}, "商店可以買家具喔。")));
    } else {
      const list = editTab === "wall" ? WALLS : FLOORS, cur = editTab === "wall" ? Hm.wall : Hm.floor;
      body = el("div.homescroll", {}, el("div.homecards", {}, ...list.map((o) => {
        const sw = swatch(editTab, o.id); sw.className = "px";
        return el(`button.homecard${cur === o.id ? ".sel" : ""}`, { onclick: () => { if (editTab === "wall") Hm.wall = o.id; else Hm.floor = o.id; writeSave(s); sfx("click"); drawSide(); } }, sw, el("span", {}, o.name));
      })));
    }
    side.replaceChildren(hint, seg, body, el("div.homefoot", {},
      el("button.btn", { onclick: () => { writeSave(s); game.go("shop", { tab: "furniture", back: "dorm" }); } }, "買家具"),
      el("button.btn.gold", { onclick: () => endEdit() }, "佈置好了")));
  }
  function pickCard(id) {
    sfx("click");
    if (sel === id) { sel = null; drawSide(); setHint(); return; }
    sel = id;
    const on = Hm.layout.some((i) => i.id === id);
    // 牆上的東西沒有空的掛位、地板沒有空格：提示要先收起別的
    if (!on) {
      const room = isWall(id) ? freeWallSlot(Hm) >= 0 : !!nearestFree(Hm, id, 4, 1);
      if (!room) { setHint(isWall(id) ? "牆上掛滿了，先收起一個吧。" : "地板放滿了，先收起一件吧。"); drawSide(); return; }
    }
    drawSide(); setHint();
  }
  function startEdit() { editing = true; editTab = "furn"; sel = null; sfx("click"); drawSide(); setHint(); }
  function endEdit() { editing = false; sel = null; writeSave(s); sfx("good"); drawSide(); setHint(); }
  function setHint(text) {
    if (text) { hint.textContent = text; return; }
    if (tab === "balcony") { hint.replaceChildren("點盆栽、點食盆、點寵物摸摸牠。"); return; }
    if (!editing) { hint.replaceChildren(pets.room.length ? "點床休息、點自己換裝、點寵物摸摸牠。" : "點床休息、點自己換裝、點門去陽台。"); return; }
    if (editTab !== "furn") { hint.replaceChildren(`點一種${editTab === "wall" ? "壁紙" : "地板"}，馬上換上去。`); return; }
    if (!sel) { hint.replaceChildren("點一件家具，或點房間裡擺好的家具。"); return; }
    const on = Hm.layout.some((i) => i.id === sel);
    hint.replaceChildren(on ? el("b", {}, "點別的空格可以搬過去。") : el("b", {}, isWall(sel) ? "點牆上亮起來的框框掛上去。" : "點地板上亮起來的格子放下。"));
  }
  function setTab(t) {
    if (editing || tab === t) return;
    tab = t; sfx("click");
    if (t === "balcony" && !s.home.balconySeen) { s.home.balconySeen = true; markSeen(s, ["balcony"]); writeSave(s); }   // 引導：到過陽台就不再亮「新」
    // 回房間時，跑來陽台吃東西的寵物也回房間
    if (t === "room") { pets.balcony = pets.balcony.filter((p) => p.id !== P.active); }
    drawSide(); setHint(); frame(performance.now(), true);
  }

  // ── 畫面上的小名牌（可以點的東西上面各一個；點名牌跟點那個東西一樣）──
  function drawTags() {
    stage.querySelectorAll(".hometag").forEach((n) => n.remove());
    if (editing || !cv.offsetWidth) return;
    const tag = (text, lx, ly, fn, cls = "") => {
      const n = el(`button.hometag${cls}`, { onclick: fn }, text);
      n.style.left = `${cv.offsetLeft + (lx / W) * cv.offsetWidth}px`; n.style.top = `${cv.offsetTop + (ly / H) * cv.offsetHeight}px`;
      stage.append(n);
    };
    if (tab === "room") {
      const hx = cellX(HERO_CELL.x), hy = cellFoot(HERO_CELL.y) + 1;
      tag("休息", 62, 122, () => rest());
      tag("換裝", hx, hy - Math.round((OUTFIT.hat ? 126 : 114) * petScale()), () => wardrobe());
      tag("陽台", DOOR.x + DOOR.w / 2, DOOR.y + 2, () => setTab("balcony"));
    } else {
      const st = plantStage(s), pb = potBox(), bb = bowlBox();
      tag(st < 0 ? "種下種子" : st === 4 ? "可以收成！" : `再答對 ${plantLeft(s)} 題長大`, pb.x + pb.w / 2, pb.y - 2, () => plantAction(), st < 0 || st === 4 ? ".go" : "");
      tag("餵食", bb.x + bb.w / 2, bb.y - 2, () => foodPop());
      tag("房間", BDOOR.x + BDOOR.w / 2 + 6, BDOOR.y + 2, () => setTab("room"));
    }
  }
  // ── 點食盆：跳出食物讓你選（沒有帶寵物、沒有食物就說怎麼辦）──
  function foodPop() {
    stage.querySelector(".homefoodpop")?.remove();
    const A = P.active && P.have[P.active] ? P.active : null, bb = bowlBox();
    if (!A) { sfx("tick"); pop(Object.keys(P.have ?? {}).length ? "先帶一隻寵物出門" : "孵出寵物就能餵牠", bb.x - 10, bb.y - 26); return; }
    sfx("click");
    const none = FOODS.every((f) => !(P.food?.[f.id] > 0));
    const n = el("div.ui-page.homefoodpop", {},
      el("div.hfh", {}, `餵${petName(A, P.have[A].lv)}吃什麼？`),
      none ? el("button.btn.gold", { onclick: () => { writeSave(s); game.go("shop", { tab: "pet", back: "dorm" }); } }, "去商店買食物")
        : el("div.homefoods", {}, ...FOODS.map((f) => {
          const k = P.food?.[f.id] ?? 0;
          return el(`button.btn${k ? ".gold" : ""}`, { disabled: !k, onclick: () => { n.remove(); doFeed(f.id); } }, f.name, el("small", {}, `${k} 個`));
        })));
    stage.append(n);
  }
  function pop(text, lx, ly) {
    const n = el("div.homepop", { style: { left: `${(lx / W) * 100}%`, top: `${(ly / H) * 100}%` } }, text);
    // 用 offset*（排版用的 px）算：大螢幕 #app 有 CSS zoom，getBoundingClientRect 是放大後的 px，
    // 直接拿來設 left/top 會被放大兩次，「經驗＋10」跑到右欄按鈕上（整合檢查 1280×720 抓到）
    n.style.left = `${cv.offsetLeft + (lx / W) * cv.offsetWidth}px`; n.style.top = `${cv.offsetTop + (ly / H) * cv.offsetHeight}px`;
    stage.append(n); setTimeout(() => n.remove(), 1700);
  }
  function plantAction() {
    const st = plantStage(s), pb = potBox();
    if (st < 0) { s.plant = { base: okTotal(s) }; writeSave(s); sfx("good"); pop("種下了！", pb.x + pb.w / 2, pb.y + 20); }
    else if (st === 4) { addExp(s, 30); s.plant = { base: okTotal(s) }; writeSave(s); sfx("level"); pop("經驗＋30！", pb.x + pb.w / 2, pb.y + 6); }
    else { sfx("click"); pop(`再 ${plantLeft(s)} 題`, pb.x + pb.w / 2, pb.y + 6); }
    drawSide();
  }
  function doFeed(foodId) {
    const id = P.active, r = feed(s, id, foodId);
    if (!r) return;
    writeSave(s); sfx("level");
    bowlFood = foodId; bowlUntil = performance.now() + 5000;
    const msg = r.evolved != null ? `進化成${PET[id].names[r.evolved]}！` : r.ups.length ? `升到 Lv${r.ups.at(-1)}！` : `經驗＋${r.food.exp}`;
    // 帶出門的寵物從門跑出來吃（已經在陽台就直接走過去）
    let p = pets.balcony.find((q) => q.id === id);
    if (!p) { p = mkPet(id, "balcony", { x: 0, y: 0 }); place(p); p.x = BDOOR.x + 20; pets.balcony.push(p); }
    const target = FEED;
    // 站在食盆旁邊（或正要走去）的別隻先讓開
    for (const q of pets.balcony) {
      const end = q.path.at(-1);
      if (q === p || !(nearBowl(q.cell.x, q.cell.y) || (end && nearBowl(end.x, end.y)))) continue;
      const to = balCellNear(q.cell.x - 2, q.cell.y, q), path = to && !reduced() ? findPath(BAL.cols, BAL.rows, balFree, q.cell, to) : null;
      if (path && path.length > 1) { q.path = path.slice(1); q.state = "walk"; q.onArrive = null; }
      else if (to) { q.cell = to; q.path = []; q.state = "idle"; place(q); }
    }
    const done = () => { p.flip = false; petHappy(p, performance.now()); const b = bowlBox(); pop(msg, b.x + 12, b.y - 30); };
    const path = reduced() ? null : findPath(BAL.cols, BAL.rows, balFree, p.cell, target);
    if (path && path.length > 1) { p.path = path.slice(1); p.state = "walk"; p.happyUntil = 0; p.rush = true; p.onArrive = done; }
    else { p.cell = { ...target }; p.path = []; p.state = "idle"; place(p); done(); }
    drawSide();
  }

  async function wardrobe() {
    sfx("click");
    try {
      const m = await import("./wardrobe.js");
      m.openWardrobe(game, () => { drawSide(); });
    } catch {
      toast("換裝室還在整理中，晚點再來！");
    }
  }
  async function rest() {
    sfx("good");
    const d = s.diary?.[(await import("../today.js")).localDate()];      // 當地日期（第 11 批）
    writeSave(s);
    const cups = TROPHY.filter((g) => (s.stars?.[`${g}-boss`] ?? 0) > 0).length;
    const todayMsg = d ? `今天已經答對 ${d.ok} 題${d.ok >= 10 ? "，超認真！" : "！"}` : "休息夠了再去練幾題吧！";
    const cupMsg = cups === 5 ? "五座獎盃全集齊了！" : cups ? `獎盃架上已經有 ${cups} 座獎盃囉。` : "";
    // 寵物也睡一下（走到一半的先走到下一格再睡，不會停在兩格中間）
    for (const p of pets.room) {
      const nap = () => { p.state = "sleep"; p.until = performance.now() + 8000; };
      if (p.state === "walk" && p.path.length) { p.path = p.path.slice(0, 1); p.onArrive = nap; } else { p.path = []; nap(); }
    }
    await talk(root, [{ who: "page", name: "頁頁", text: `呼～躺一下好舒服。${todayMsg}${cupMsg}` }]);
  }

  drawSide(); setHint();
  fit();
  raf = requestAnimationFrame(frame);
}
