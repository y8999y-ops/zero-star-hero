// 五座學院的室內（2026-12-23）：點進學院，左邊是那座學院裡面，主角站在代表它的教具旁邊；右邊的練習清單不變。
//   每座三張圖（assets/academy/<學院>/，照 art/1-參考原圖/battle/academy-* 重畫）：
//     back 720×324 室內（左右接得起來，中心在正中間）、ground 720×324 前面的地面（上面透明）、prop 教具（腳底貼地）
//   2026-12-23 使用者：「場景不夠精緻，多給 50% 大小，重畫」→ 1 格＝舞台的 2/3 格（舞台＝畫面高 / 216），跟主角的像素差不多細
//   主角用戰鬥時的大小（HERO_K）
import { css } from "./inject-css.js";
import { reduced } from "./motion.js";
import { uiZoom } from "./ui-scale.js";
import { ATTRS } from "./data.js";
import { heroWalkFrame, HERO_K } from "../fx/hero.js";

css("academy-room", `
.acroom, .achero { position: absolute; image-rendering: pixelated; pointer-events: none; }
.acroom { inset: 0; width: 100%; height: 100%; }
.ac2.inroom > .mbg, .ac2.inroom > .acbuild { display: none; }
.ac2.inroom { background: var(--room, #2a2340); }          /* 圖還沒載好時先是那座學院的底色 */
`);
const FLOOR = 191;                                          // 主角、教具的腳底在舞台第幾列（舞台 216 列高）
const BASE = { fire: "#a4606a", water: "#7fd6dc", ice: "#b7b9ec", forest: "#5c4636", thunder: "#3b3a86" };
const IMG = {};
const load = (a) => (IMG[a] ??= Promise.all(["back", "ground", "prop"].map(async (n) => { const im = new Image(); im.src = new URL(`../assets/academy/${a}/${n}.png`, import.meta.url).href; await im.decode(); return im; })).catch(() => { delete IMG[a]; return null; }));

/** 先把五座的圖載好（大廳閒下來的時候） */
export const academyArt = () => Promise.all(Object.keys(BASE).map(load));
/** root＝.acscr；look、attr＝主角的樣子 */
export async function academyRoom(root, academy, { look = "girl", attr = null } = {}) {
  root.style.setProperty("--room", BASE[academy]); root.classList.add("inroom");
  const A = await load(academy);
  if (!A) { root.classList.remove("inroom"); return; }                    // 載不到：退回建築外觀
  if (!root.isConnected) return;
  const [back, ground, prop] = A, cv = document.createElement("canvas"), hero = document.createElement("canvas"); cv.className = "acroom"; hero.className = "achero";
  root.prepend(cv, hero);
  const g = cv.getContext("2d", { alpha: false }), hg = hero.getContext("2d"), col = ATTRS[attr]?.color ?? "#8a7cff";
  let u = 1, z = 1, hx = 0;
  const layout = () => {
    z = Math.min(3, devicePixelRatio || 1) * uiZoom(); const W = Math.round(root.clientWidth * z), H = Math.round(root.clientHeight * z); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    u = H / 216; g.imageSmoothingEnabled = false;
    // 主角站在清單旁邊空出來的那一塊：平常在左邊；最窄的手機清單靠左，就站右邊；兩邊都不夠就只畫室內
    const panel = root.querySelector(".acpanel"), l = panel ? (panel.offsetLeft * z) / u : W / u, r = panel ? ((panel.offsetLeft + panel.offsetWidth) * z) / u : 0, onLeft = l >= W / u - r;
    const room = onLeft ? l : W / u - r, cx = onLeft ? l / 2 : r + room / 2, gap = Math.min(40, room / 4.4), fits = room > 90;
    const s = 216 / back.height, bw = Math.round(back.width * s * u);          // s：圖上一格是舞台幾格
    for (const im of [back, ground]) for (let x = Math.round(cx * u - bw / 2) - bw; x < W; x += bw) if (x + bw > 0) g.drawImage(im, x, 0, bw, H);
    hero.style.visibility = fits ? "" : "hidden"; if (!fits) return;
    g.drawImage(prop, Math.round((cx - gap * 0.75 - (prop.width * s) / 2) * u), Math.round((FLOOR + 3 - prop.height * s) * u), Math.round(prop.width * s * u), Math.round(prop.height * s * u));
    hx = cx + gap; g.fillStyle = "#11102e33"; g.beginPath(); g.ellipse(hx * u, (FLOOR - 0.5) * u, 13 * u, 2.6 * u, 0, 0, 7); g.fill();
    draw(0);
  };
  let key = "";
  const draw = (t) => {
    const f = heroWalkFrame(look, "down", "idle", t, col), k = HERO_K * u; if (hero.width !== f.w || hero.height !== f.h) { hero.width = f.w; hero.height = f.h; key = ""; }
    hg.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
    const s = `${f.w}|${f.ox}|${u}|${hx}`; if (s !== key) { key = s; Object.assign(hero.style, { width: `${(f.w * k) / z}px`, height: `${(f.h * k) / z}px`, left: `${(hx * u - f.ox * k) / z}px`, top: `${(FLOOR * u - f.oy * k) / z}px` }); }
  };
  const ro = new ResizeObserver(() => (root.isConnected ? layout() : ro.disconnect())); ro.observe(root); layout();
  let last = -1; const loop = (now) => { if (!root.isConnected) return; const k = Math.floor((now / 1000) * 12); if (!reduced() && k !== last) { last = k; draw(k / 12); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
