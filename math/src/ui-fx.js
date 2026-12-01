// 介面上的像素特效（2026-12-01 特效優化第 5 批）：在某個按鈕、圖示的位置疊一張小畫布播一個 pixelfx 特效，播完自己拿掉。
// 一格像素的大小跟戰鬥畫面一樣（畫面高 ÷ 216），所以介面上的特效和戰鬥裡的看起來是同一套。
// 「介面動畫：減少」時不播；「閃光效果：減弱」時光暈調弱。
import { createFrame, clearFrame, createFx, composite } from "../../pixelfx/src/core/index.js";
import { reduced } from "./motion.js";
import { fxPrefs } from "./fx-prefs.js";
import * as treasureChest from "../fx/loot/treasure-chest.js";
import { CHEST_TIERS } from "../fx/loot/chest-tiers.js";
import * as collectBurst from "../../pixelfx/src/fx/pickups/collect-burst.js";

/** 一圈光點爆開（拿到東西、亮起來的那一下）。palette：八階色票（ramp8(顏色)）。特效自己的中心在原點上方 30 格，這裡幫忙對準 */
export const sparkAt = (at, palette, o = {}) => uiFx(collectBurst, at, { scale: 2, lift: -30, ...o, opts: { palette } });

/** at：畫面上的元素（播在它的正中央）或 { x, y }（螢幕座標）。o：{ opts 特效選項, speed, dx, dy 位移（螢幕像素）, scale, z, lift 特效的中心在原點上方幾格, host } */
export function uiFx(mod, at, { opts = {}, speed = 1, dx = 0, dy = 0, scale = null, z = 96, lift = 0, host = null, shrink = 0 } = {}) {
  if (reduced() || !at || typeof document === "undefined") return;
  const r = at.getBoundingClientRect?.();
  if (r && !r.width && !r.height) return;
  const app = document.querySelector("#app")?.getBoundingClientRect();
  const k = scale ?? Math.max(2, Math.round((app?.height || innerHeight) / 216) - shrink);      // shrink：比一般小一級（大張的特效用，免得蓋掉半個畫面）
  const cx = (r ? r.left + r.width / 2 : at.x) + dx, cy = (r ? r.top + r.height / 2 : at.y) + dy;
  const [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h; cv.className = "uifx";
  Object.assign(cv.style, { position: "fixed", left: `${Math.round(cx - ox * k)}px`, top: `${Math.round(cy - (oy + lift) * k)}px`, width: `${w * k}px`, height: `${h * k}px`, zIndex: z, pointerEvents: "none", imageRendering: "pixelated" });
  // host：放進這個元素裡、對準它的正中央、墊在它的內容後面（例如升級的字後面）；沒有就蓋在整個畫面上
  if (host) { Object.assign(cv.style, { position: "absolute", left: `calc(50% - ${ox * k}px)`, top: `calc(50% + ${Math.round(dy - (oy + lift) * k)}px)`, zIndex: "" }); host.prepend(cv); }
  else document.body.append(cv);
  const ctx = cv.getContext("2d"), frame = createFrame(w, h), img = new ImageData(w, h), inst = createFx(mod, { ...opts, x: ox, y: oy });
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    inst.update(dt * speed);
    if (inst.done() || !cv.isConnected) return cv.remove();
    clearFrame(frame); inst.draw(frame);
    composite(frame, img.data, null, fxPrefs.softFlash ? 0.55 : 1);
    ctx.putImageData(img, 0, 0);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, k) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, "0")).join("");
/** 一個顏色 → 由暗到亮的八階色票（特效的 palette 選項用） */
export const ramp8 = (c) => [mixHex(c, "#000000", 0.85), mixHex(c, "#000000", 0.65), mixHex(c, "#000000", 0.4), mixHex(c, "#000000", 0.15), c, mixHex(c, "#ffffff", 0.4), mixHex(c, "#ffffff", 0.75), "#ffffff"];

/** 開寶箱（從《零星勇者》搬來的四級寶箱）：tier 0 木箱、1 鐵箱、2 紅漆金箱、3 星箱。at＝箱子的腳下。原本 4.6 秒，這裡播快一點 */
export function chestAt(at, tier = 0, o = {}) {
  const T = CHEST_TIERS[Math.max(0, Math.min(3, tier))];
  // 光和金幣一律用金色（原版鐵箱透藍光、星箱透紫光，金幣會跟著變成藍的、紫的；原版的錢是另外生的所以沒差，這裡要看得出是金幣）
  uiFx(treasureChest, at, { speed: 1.7, shrink: 1, ...o, opts: { tier, wood: T.wood, palette: CHEST_TIERS[0].palette, coins: T.coins, gems: T.gems } });
}
