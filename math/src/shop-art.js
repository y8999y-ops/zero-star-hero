// 學院商店的室內（2026-12-23）：上面一整排層架擺商品，左邊是試衣間（藏青絨布簾、金桿、星星吊燈、地毯），主角站在裡面。換裝室左半邊也是同一個試衣間。
//   圖都是逐格手畫的（assets/shop/，原稿 art/2-草稿/室內/shop-*-v4-look；牆和地板跟宿舍共用 assets/home/）。
//   只負責排位置：量畫面上主角站在哪，照「主角 1 格：房間 1.5 格」的比例（跟宿舍一樣）把零件排進去，直的東西（布簾、柱子、牆）照高度接長。
import { css } from "./inject-css.js";
import { uiZoom } from "./ui-scale.js";

const ART = {}, FILES = { a: "shop/shelf-a", b: "shop/shelf-b", hats: "shop/hats", pillar: "shop/pillar", cap: "shop/cap", curtain: "shop/curtain", swag: "shop/swag", lantern: "shop/lantern", rug: "shop/rug", wall: "home/wall-cream", floor: "home/floor-wood" };
let ready = null;
async function load(k) {
  for (let i = 0; i < 3 && !ART[k]; i++) try { const im = new Image(); im.src = new URL(`../assets/${FILES[k]}.png`, import.meta.url).href; await im.decode(); ART[k] = im; } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
}
export const shopArt = () => (ready ??= Promise.all(Object.keys(FILES).map(load)).then((r) => { if (Object.keys(FILES).some((k) => !ART[k])) ready = null; return r; }));

css("shop-art", `
.shopart { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; pointer-events: none; }
.shop2.inroom { background: #3b1a30; }                                           /* 圖還沒載好時先是深木頭色 */
.shop2.inroom .shopleft2 { position: relative; background: none !important; border: 0 !important; border-image: none !important; box-shadow: none; justify-content: flex-end; padding: 0; }
.shop2.inroom .shoppv { margin-bottom: 48px; }                                   /* 下面留給名牌：名牌換成「試穿中」時主角不會跳 */
.shop2.inroom .shopme { position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); max-width: calc(100% - 22px); }
.shop2.inroom .shopme.hang { padding: 1px 10px; }
.shop2.inroom .shopme:not(.hang) { bottom: 12px; padding: 3px 8px; }
.wardrobe .wleft.inroom { position: relative; overflow: hidden; background: #3b1a30; }
.wardrobe .wleft.inroom > :not(.shopart) { position: relative; }
.wardrobe .wleft.inroom .wnote { padding: 2px 10px; background: #2a2244e6; border-radius: 6px; }      /* 字在木地板上看得清楚 */
`);

const im = (g, k, x, y) => ART[k] && g.drawImage(ART[k], x, y);
const part = (g, k, sx, sy, w, h, x, y) => ART[k] && w > 0 && h > 0 && g.drawImage(ART[k], sx, sy, w, h, x, y, w, h);
// 牆：下面護牆板（圖的 54～71 列），上面條紋（13～36 列，24 列一輪）往上接
function wall(g, x, y0, w, floorY) {
  const sx = 40; part(g, "wall", sx, 54, w, 18, x, floorY - 18);
  for (let y = floorY - 18; y > y0; y -= 24) { const h = Math.min(24, y - y0); part(g, "wall", sx, 37 - h, w, h, x, y - h); }
}
function curtain(g, x, y0, floorY, flip) {
  const h = floorY + 4 - y0; g.save(); if (flip) { g.translate(x + 21, 0); g.scale(-1, 1); } else g.translate(x, 0);
  for (let y = y0; y < y0 + h - 94; y += 20) part(g, "curtain", 0, 4, 21, Math.min(20, y0 + h - 94 - y), 0, y);
  part(g, "curtain", 0, Math.max(0, 94 - h), 21, Math.min(94, h), 0, y0 + h - Math.min(94, h)); g.restore();
}
/** 試衣間：x、y、w、h＝範圍（格）；cx、foot＝主角腳底；hats＝掛帽架的中心 x（沒有就不掛）；rug＝[地毯中心, 寬] */
export function drawBooth(g, x, y, w, h, cx, foot, hats = null, rug = [cx, 76]) {
  const floorY = foot - 9; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  wall(g, x, y, w, floorY); for (let i = floorY; i < y + h; i += 108) part(g, "floor", 0, 0, w, Math.min(108, y + h - i), x, i);
  g.fillStyle = "#3b1a3022"; g.fillRect(x, y, w, 24);                                          // 垂幔下面的影子
  if (hats != null) {                                        // 掛帽架：不要被左邊的布簾切到；離主角太近（手機）只掛兩頂，試穿大帽子才不會蓋到
    const l = Math.max(hats - 29, x + 24), hy = Math.max(y + 24, foot - 88), n = cx - l > 100 ? 58 : 39;
    part(g, "hats", 0, 0, n, 34, l, hy); if (n < 58) part(g, "hats", 55, 0, 3, 34, l + n, hy);
    hats = l + n / 2;
  }
  const top = y + 3, ly = Math.min(foot - 84 - 24 - 19, top + 60);                             // 吊燈：最高的帽子上面還有空位、不會碰到掛帽架才掛
  if (foot - 84 - (top + 14) >= 23 && (hats == null || cx - hats > 40)) { const y1 = Math.max(top + 14, ly); g.fillStyle = "#11102e"; g.fillRect(cx - 1, top + 8, 3, y1 - top - 8); g.fillStyle = "#f8b63e"; g.fillRect(cx, top + 8, 1, y1 - top - 7); im(g, "lantern", cx - 9, y1); }
  const [rx, rw] = rug, r0 = Math.round(rx - rw / 2); part(g, "rug", 0, 0, 38, 18, r0, foot - 9); for (let i = r0 + 38; i < r0 + rw - 38; i++) part(g, "rug", 37, 0, 1, 18, i, foot - 9); part(g, "rug", 38, 0, 38, 18, r0 + rw - 38, foot - 9);
  curtain(g, x + 1, top, floorY, false); curtain(g, x + w - 22, top, floorY, true);
  const n = Math.ceil(w / 24); for (let i = 0; i < n; i++) im(g, "swag", Math.round(x + w / 2 - (n * 24) / 2) + i * 24 - 1, top);
  g.fillStyle = "#11102e"; g.fillRect(x, top - 2, w, 5); g.fillStyle = "#ffe875"; g.fillRect(x, top - 1, w, 1); g.fillStyle = "#f8b63e"; g.fillRect(x, top, w, 1); g.fillStyle = "#cf8423"; g.fillRect(x, top + 1, w, 1);
  g.restore();
}
const pillar = (g, x, y0, y1) => { for (let y = y1; y > y0; y -= 40) { const h = Math.min(40, y - y0); part(g, "pillar", 0, 40 - h, 12, h, x, y - h); } im(g, "cap", x - 2, y0); im(g, "cap", x - 2, y1 - 9); };

// 畫布大小＝元素大小；S＝房間 1 格是幾個螢幕像素（主角 1 格的 1.5 倍，取整數）
//   換裝室打開時整個面板有縮放動畫，getBoundingClientRect 會跟著縮 → 除以 a（現在的縮放）換回排版用的大小再算
function fit(host, cv, hero) {
  const R = host.getBoundingClientRect(), H = hero.getBoundingClientRect(), a = R.width / host.offsetWidth, z = (devicePixelRatio || 1) * uiZoom();
  if (!(a > 0)) return null;
  const cell = Math.max(1, Math.round(((H.width / a) * z) / hero.width)), S = Math.max(2, Math.floor(cell * 1.5)), W = Math.ceil((host.offsetWidth * z) / S), h = Math.ceil((host.offsetHeight * z) / S);
  if (!W || !h) return null;
  if (cv.width !== W || cv.height !== h) { cv.width = W; cv.height = h; }
  cv.style.width = `${(W * S) / z}px`; cv.style.height = `${(h * S) / z}px`;
  const to = (v, o) => Math.round((((v - o) / a) * z) / S), g = cv.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, h);
  return { g, W, h, X: (v) => to(v, R.left), Y: (v) => to(v, R.top), H };
}
// 畫一次就好（不會動）；畫面大小、主角的位置變了才重畫
function keep(host, cv, hero, draw) {
  const ro = new ResizeObserver(() => (cv.isConnected ? draw() : ro.disconnect()));
  for (const n of [host, hero, hero.parentElement]) ro.observe(n);
  shopArt().then(() => cv.isConnected && draw());
  if (cv.isConnected) draw();
}

/** 商店整個畫面的背景。root＝.shop2 */
export function shopRoom(root) {
  const cv = document.createElement("canvas"); cv.className = "shopart"; root.prepend(cv); root.classList.add("inroom");
  const hero = root.querySelector(".shoppv"), left = root.querySelector(".shopleft2"), page = root.querySelector(".shopright");
  keep(root, cv, hero, () => {
    const f = fit(root, cv, hero); if (!f) return; const { g, W, h, X, Y, H } = f, L = left.getBoundingClientRect(), P = page.getBoundingClientRect();
    const foot = Y(H.top + (H.height * 130) / 134), cx = X(H.left + H.width / 2), top = Y(L.top) - 2, x0 = X(L.left), x1 = X(L.right), floorY = foot - 9;
    for (let y = top - 28, i = 0; y < floorY; y += 30, i++) for (let x = i % 2 ? -52 : -8; x < W; x += 160) im(g, i % 2 ? "b" : "a", x, y);
    for (let x = 0; x < W; x += 280) { part(g, "wall", 0, 54, 280, 18, x, floorY - 18); part(g, "floor", 0, 0, 280, 108, x, floorY); }
    g.fillStyle = "#17122a66"; g.fillRect(0, 0, W, h);                                          // 店裡暗一點，清單和按鈕才清楚；試衣間是亮的
    drawBooth(g, x0, top, x1 - x0, h - top, cx, foot);
    pillar(g, x0 - 7, top - 1, h); pillar(g, x1 - 5, top - 1, h);
  });
}
/** 換裝室左半邊。left＝.wleft */
export function wardRoom(left) {
  const cv = document.createElement("canvas"); cv.className = "shopart"; left.prepend(cv); left.classList.add("inroom");
  const c = left.querySelector(".wstage canvas");
  keep(left, cv, c, () => { const f = fit(left, cv, c); if (!f) return; const { g, W, h, X, Y, H } = f, k = H.width / c.width, pet = c.width > 120;          // 有帶寵物：寵物在左（49 格）、主角在右（135 格）；沒有就主角站中間
    drawBooth(g, 0, 0, W, h, X(H.left + (pet ? 135 : 50) * k), Y(H.top + (H.height * 132) / 134), pet ? X(H.left + 49 * k) : null, pet ? [W / 2, Math.max(76, W - 26)] : undefined); });
}
