// 五座學院的室內（2026-12-23）：點進學院，左邊是那座學院裡面，主角站在代表它的教具旁邊；右邊的練習清單不變。
//   圖在 assets/academy/<學院>/（照 art/1-參考原圖/battle/academy-* 逐一量過再重畫，2026-12-23 使用者：「開始逐一檢查重畫」→「全部通過」）：
//     back 720×324 室內（左右接得起來，中心在正中間）、ground 720×324 前面的地面（上面透明）、prop 教具（腳底貼地）、mask 每一格是什麼材質、有的還有 sky 天空和 leaf 葉子層
//   2026-12-23 使用者：「場景不夠精緻，多給 50% 大小，重畫」→ 1 格＝舞台的 2/3 格（舞台＝畫面高 / 216），跟主角的像素差不多細
//   2026-12-23 使用者：「讓室內動起來」→ 火、水、雪、葉子、星象儀……由 fx/academy/ 一格一格畫，每樣東西的快慢和時刻都不同；大動作一次一個，中間休息幾秒。火一定往上燒，不左右擺。
//     「減少動畫」時只畫一張。手機太吃力就自動改成一秒畫 7 次。
//   主角用戰鬥時的大小（HERO_K）
import { css } from "./inject-css.js";
import { reduced } from "./motion.js";
import { uiZoom } from "./ui-scale.js";
import { ATTRS } from "./data.js";
import { heroWalkFrame, HERO_K } from "../fx/hero.js";
import { ROOMS } from "../fx/academy/index.js";
import { Room, Prop, W as TW, H as TH, mod } from "../fx/academy/kit.js";

css("academy-room", `
.acroom, .achero { position: absolute; image-rendering: pixelated; pointer-events: none; }
.acroom { left: 0; top: 0; height: 100%; }
.ac2.inroom > .mbg, .ac2.inroom > .acbuild { display: none; }
.ac2.inroom { background: var(--room, #2a2340); }          /* 圖還沒載好時先是那座學院的底色 */
`);
const FLOOR = 191;                                          // 主角、教具的腳底在舞台第幾列（舞台 216 列高）
const BASE = { fire: "#a4606a", water: "#8fdde4", ice: "#b0b5ec", forest: "#604a34", thunder: "#2c338f" };
const IMG = {};
const load = (a) => (IMG[a] ??= Promise.all(ROOMS[a].art.map(async (n) => { const im = new Image(); im.src = new URL(`../assets/academy/${a}/${n}.png`, import.meta.url).href; await im.decode(); return [n, im]; })).then(Object.fromEntries).catch(() => { delete IMG[a]; return null; }));

/** 先把五座的圖載好（大廳閒下來的時候） */
export const academyArt = () => Promise.all(Object.keys(BASE).map(load));
/** root＝.acscr；look、attr＝主角的樣子 */
export async function academyRoom(root, academy, { look = "girl", attr = null } = {}) {
  root.style.setProperty("--room", BASE[academy]); root.classList.add("inroom");
  const A = await load(academy);
  if (!A) { root.classList.remove("inroom"); return; }                    // 載不到：退回建築外觀
  if (!root.isConnected) return;
  const F = ROOMS[academy], room = new Room(A, F.pal), prop = new Prop(room, F.pal, F.pad), next = turns(F.events);
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, cv = mk(1, TH), hero = mk(1, 1), tile = mk(TW, TH), pc = mk(prop.w, prop.h); cv.className = "acroom"; hero.className = "achero";
  root.prepend(cv, hero);
  const g = cv.getContext("2d", { alpha: false }), hg = hero.getContext("2d"), tg = tile.getContext("2d", { alpha: false }), pg = pc.getContext("2d"), ti = new ImageData(room.bytes, TW, TH), pi = new ImageData(prop.bytes, prop.w, prop.h), col = ATTRS[attr]?.color ?? "#8a7cff";
  let now = 6.3, u = 1, z = 1, hx = 0, off = 0, px = 0, fits = true, seen = "", ready = false;
  const C = TH / 216;                                    // 舞台一格是圖上幾格；now 一開始的 6.3 秒＝減少動畫時停住的那一格
  const layout = () => {
    z = Math.min(3, devicePixelRatio || 1) * uiZoom(); const w = Math.round(root.clientWidth * z), h = Math.round(root.clientHeight * z); if (!w || !h) return;
    u = h / 216; const s = h / TH, cols = Math.ceil(w / s); if (cv.width !== cols) cv.width = cols; cv.style.width = `${(cols * s) / z}px`;
    // 主角站在清單旁邊空出來的那一塊：平常在左邊；最窄的手機清單靠左，就站右邊；兩邊都不夠就只畫室內
    const panel = root.querySelector(".acpanel"), l = panel ? (panel.offsetLeft * z) / u : w / u, r = panel ? ((panel.offsetLeft + panel.offsetWidth) * z) / u : 0, onLeft = l >= w / u - r;
    const free = onLeft ? l : w / u - r, cx = onLeft ? l / 2 : r + free / 2, gap = Math.min(40, free / 4.4); fits = room.propOn = free > 90;
    off = Math.round(TW / 2 - cx * C);
    // 教具和主角一定要隔開（平板比較窄）：先照比例站，不夠寬就往兩邊推，但不超出空出來的那一塊
    const w2 = prop.base.w / 2, d = Math.max(gap * 1.75 * C, w2 + 26), x0 = (onLeft ? 0 : r) * C; let q = cx * C - d * 0.43; q = Math.max(x0 + w2 + 3, Math.min(q, x0 + free * C - 25 - d));
    px = Math.round(q - w2); hx = (q + d) / C; hero.style.visibility = fits ? "" : "hidden";
    // 被清單蓋住的格子不用算
    const k = (v) => (v * z) / s, B = panel ? [k(panel.offsetLeft) + 6, k(panel.offsetTop) + 6, k(panel.offsetLeft + panel.offsetWidth) - 6, k(panel.offsetTop + panel.offsetHeight) - 6] : [0, 0, 0, 0], key = [off, cols, ...B].map(Math.round).join();
    if (key !== seen) { seen = key; const show = (c, y) => c < cols && !(c > B[0] && c < B[2] && y > B[1] && y < B[3]); room.see((x, y) => { const c = mod(x - off, TW); return show(c, y) || show(c + TW, y); }); }
    ready = true; paint(now); draw(now);
  };
  // 室內：底圖 → 會動的 → 葉子 → 地面；教具另外一張，蓋在上面
  const paint = (t, e = null) => {
    room.begin(); F.back(room, t, e); room.floor(); F.front(room, t, e); tg.putImageData(ti, 0, 0);
    for (let x = -mod(off, TW); x < cv.width; x += TW) g.drawImage(tile, x, 0);
    if (!fits) return;
    prop.begin(); F.prop(prop, t, e); prop.outline(); F.over?.(prop, t, e); pg.putImageData(pi, 0, 0); g.drawImage(pc, px - prop.ox, Math.round((FLOOR + 3) * C) - prop.base.h - prop.oy);
    g.fillStyle = "#11102e33"; for (let y = -4; y <= 4; y++) { const w = Math.round(19.5 * Math.sqrt(Math.max(0, 1 - (y / 4.4) ** 2))); g.fillRect(Math.round(hx * C) - w, Math.round((FLOOR - 0.5) * C) + y, w * 2, 1); }      // 主角腳下的影子
  };
  let key = "";
  const draw = (t) => {
    const f = heroWalkFrame(look, "down", "idle", t, col), k = HERO_K * u; if (hero.width !== f.w || hero.height !== f.h) { hero.width = f.w; hero.height = f.h; key = ""; }
    hg.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
    const s = `${f.w}|${f.ox}|${u}|${hx}`; if (s !== key) { key = s; Object.assign(hero.style, { width: `${(f.w * k) / z}px`, height: `${(f.h * k) / z}px`, left: `${(hx * u - f.ox * k) / z}px`, top: `${(FLOOR * u - f.oy * k) / z}px` }); }
  };
  let due = 0, cost = 0, held = false; const t0 = performance.now() - Math.random() * 60000;          // 每次進來從不同的時刻開始
  const ro = new ResizeObserver(() => (root.isConnected ? layout() : ro.disconnect())); ro.observe(root); layout();
  root.fxAt = (t, e) => { held = true; now = t; paint(t, e); draw(t); };      // 開發用：停在某一秒（截圖、做動畫檔）
  const loop = (ms) => {
    if (!root.isConnected) return; requestAnimationFrame(loop); if (held || !ready || reduced() || ms < due) return;
    const c0 = performance.now(); now = (ms - t0) / 1000; paint(now, next(ms / 1000)); draw(now); cost += (performance.now() - c0 - cost) * 0.1; due = ms + (cost > 13 ? 140 : 80) - 6; cv.dataset.stat = cost.toFixed(1);
  };
  requestAnimationFrame(loop);
}

/** 大動作輪流：一次一個，剛做過的不馬上再做，中間休息 2.5～6 秒 */
function turns(list, rand = Math.random) {
  let on = null, at = null, prev = -1, k = Math.floor(rand() * 50);
  return (t) => {
    at ??= t + 1 + rand() * 2;
    if (on) { const p = t - on.at; if (p < on.dur) return { id: on.id, p, k }; on = null; at = t + 2.5 + rand() * 3.5; return null; }
    if (t < at) return null;
    let i = Math.floor(rand() * list.length); if (list.length > 1 && i === prev) i = (i + 1) % list.length; prev = i; k++; on = { id: list[i][0], dur: list[i][1], at: t }; return { id: on.id, p: 0, k };
  };
}
