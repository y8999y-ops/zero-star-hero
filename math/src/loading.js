// 載入畫面（2026-11-30 使用者：遊戲開啟時與載入中都要有對應的過場跑條與小提示，要好看）
// 2026-12-01 使用者：跑條改成有風格的——
//   voyage（打開遊戲、下載更新）：一小段雲海，頁頁從左邊飛到右邊，進度到哪牠飛到哪，身後留一道金色的光；終點是一座小塔，載完時頁頁飛進去、塔亮起來
//   crystals（進戰鬥等比較久時）：五顆數晶（火、水、冰、森、雷的顏色）從左到右一顆一顆被光注滿，每滿一顆彈一下；全滿一起閃
//   百分比留著；小提示每 3.5 秒換一則，樣子跟著跑條改（半透明深底、金色細邊）
//   不知道確切進度時會慢慢往 90% 跑，做完才跳滿；做完有一小段完成的演出（約 0.35 秒）
import { el } from "./ui.js";
import { ATTRS } from "./data.js";
import { pagepageFrame } from "../fx/pagepage.js";

export const TIPS = [
  "答得又快又對，會觸發「完美詠唱」，魔法升一級！",
  "連續答對會累積連擊，連擊越高，魔法越華麗。",
  "答對一題集一顆數晶，集滿 3 顆，下一題答對自動放大招。",
  "答錯的題目會記在錯題本，結算時按「錯題講解」可以看算法。",
  "錯題本裡的題目連續答對幾次，就會「畢業」。",
  "帶出門的寵物會在戰鬥中幫你放魔法；餵牠吃東西，牠會很開心。",
  "到圖書館的魔法教室，可以重新學每個單元的重點。",
  "學院裡的每座建築都能點，裡面有不同的課程訓練。",
  "大數加減：先把位數對齊，從個位開始算。",
  "乘法小撇步：先算 ×10 再減一次，可以算 ×9。",
  "除法算完可以用「商 × 除數 ＋ 餘數」檢查。",
  "分數比大小：分母一樣時，分子大的比較大。",
  "四則運算：先乘除、後加減，有括號先算括號。",
  "估算：先四捨五入成整十、整百，再算，就知道答案大概多少。",
  "周長是外面一圈的長度，面積是裡面有多大。",
  "登入後，進度會存在雲端，換一台裝置也能接著玩。",
  "宿舍可以擺商店買的家具，打怪拿的晶幣可以去商店逛逛。",
];
let tipStart = Math.floor(Math.random() * TIPS.length);
export const randomTip = () => TIPS[tipStart++ % TIPS.length];

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const still = () => document.documentElement.classList.contains("reducemo");

// ── 頁頁飛過雲海 ──（畫布 230×46 格，CSS 放大）
const VW = 230, VH = 46, X0 = 20, X1 = VW - 30;
function drawVoyage(g, t, k, fin, page) {
  g.clearRect(0, 0, VW, VH);
  const move = still() ? 0 : t;
  // 遠、近兩排雲（一團一團的雲頂，慢慢往左飄）
  for (const [y, r, sp, col, top] of [[37, 7, 4, "#7f8fd0", "#aab6ea"], [43, 10, 9, "#c4cdf2", "#ffffff"]]) {
    const n = Math.ceil(VW / (r * 1.3)) + 2, span = n * r * 1.3;
    for (let i = 0; i < n; i++) {
      const x = ((i * r * 1.3 - move * sp) % span + span) % span - r, rr = r * (0.75 + rnd(i + r) * 0.5), yy = y + rnd(i * 3 + r) * 3;
      for (let dy = -Math.ceil(rr); dy <= 0; dy++) { const w = Math.floor(Math.sqrt(rr * rr - dy * dy)); g.fillStyle = dy < -rr + 1.6 ? top : col; g.fillRect(Math.round(x - w), Math.round(yy + dy), w * 2, 1); }
    }
    g.fillStyle = col; g.fillRect(0, y + 3, VW, VH);
  }
  // 航線：整條淡淡的虛線；飛過的那一段是金色的光（越靠近頁頁越亮、微微起伏）
  const px = X0 + (X1 - X0) * k, wave = (x) => 20 + Math.sin(x * 0.11 + move * 3) * 2.2;
  g.fillStyle = "rgba(255,255,255,.28)"; for (let x = X0; x < X1; x += 5) g.fillRect(x, 21, 2, 1);
  for (let x = X0; x < px - 6; x += 1) { const d = (px - x) / 70, a = Math.max(0.25, 1 - d); g.fillStyle = d < 0.12 ? `rgba(255,255,255,${a})` : d < 0.5 ? `rgba(255,222,110,${a})` : `rgba(242,194,74,${a})`; g.fillRect(x, Math.round(wave(x)), 1, d < 0.55 ? 2 : 1); }
  for (let i = 0; i < 6; i++) { const sx = 12 + rnd(i + 40) * (VW - 50), sy = 4 + rnd(i + 60) * 12, tw = Math.sin(move * 2 + i * 1.9); if (tw > 0.2) { g.fillStyle = tw > 0.8 ? "#ffffff" : "#c9d4ff"; g.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }      // 天上幾顆一閃一閃的小星
  for (let i = 0; i < 5; i++) { const x = px - 10 - ((move * 30 + i * 13) % 46), y = wave(x) + (rnd(i) - 0.5) * 8; if (x > X0) { g.fillStyle = i % 2 ? "#fff3b0" : "#ffffff"; g.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  // 終點的小塔：平常窗戶是暗的；載完亮起來、塔頂冒星星
  const tx = VW - 18, lit = fin > 0;
  g.fillStyle = "#1c1533"; g.fillRect(tx - 6, 14, 12, 26);
  g.fillStyle = "#e9e2f0"; g.fillRect(tx - 5, 15, 10, 25); g.fillStyle = "#b9aed6"; g.fillRect(tx + 1, 15, 4, 25);
  g.fillStyle = "#e8b83c"; g.fillRect(tx - 6, 22, 12, 1);
  for (let y = 0; y < 10; y++) { const w = Math.round((y / 10) * 7); g.fillStyle = "#1c1533"; g.fillRect(tx - w - 1, 4 + y, w * 2 + 2, 1); g.fillStyle = y < 3 ? "#8fb0f0" : "#5878d0"; g.fillRect(tx - w, 4 + y, w * 2, 1); g.fillStyle = "#3a4ea0"; g.fillRect(tx + Math.floor(w / 2), 4 + y, Math.ceil(w / 2), 1); }
  g.fillStyle = "#fff0b0"; g.fillRect(tx - 1, 2, 2, 2);
  g.fillStyle = lit ? "#fff3b0" : "#39407e"; g.fillRect(tx - 2, 26, 4, 7);
  if (lit) { g.fillStyle = "rgba(255,215,106,.35)"; g.fillRect(tx - 4, 24, 8, 11); }
  // 頁頁（飛的時候上下輕輕浮；載完那一下縮進塔裡）
  if (page && fin < 0.6) {
    const s = fin > 0 ? 1 - fin / 0.6 : 1, bob = Math.sin(move * 5) * 1.5, w = Math.max(1, Math.round(page.width * s)), h = Math.max(1, Math.round(page.height * s));
    g.imageSmoothingEnabled = false;
    g.drawImage(page, Math.round(px + (tx - px) * (1 - s) - w / 2), Math.round(22 - h / 2 - 2 + bob * s), w, h);
  }
  if (lit) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.3, d = 4 + fin * 16, x = tx + Math.cos(a) * d, y = 14 + Math.sin(a) * d * 0.8; g.fillStyle = fin < 0.5 ? "#ffffff" : "#ffd76a"; g.fillRect(Math.round(x), Math.round(y), 1, 1); if (i % 2 === 0 && fin < 0.7) { g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); } }
}

// ── 五顆數晶 ──（畫布 150×34 格）
const CW = 150, CH = 34, CR = ["fire", "water", "ice", "forest", "thunder"].map((a) => ATTRS[a]?.color ?? "#f2c24a");
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, q) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * q)).join(",")})`;
function drawCrystals(g, t, k, fin) {
  g.clearRect(0, 0, CW, CH);
  for (let i = 0; i < 5; i++) {
    const f = Math.max(0, Math.min(1, k * 5 - i)), cx = 19 + i * 28, cy = 17, c = CR[i];
    const pop = f >= 1 ? Math.max(0, 1 - (k * 5 - i - 1) * 5) : 0, R = 11 + (fin > 0 ? Math.sin(fin * 3.14) * 2 : pop * 2), hw = 7 + (R - 11) * 0.6;
    // 菱形的數晶：深色外框、沒滿的部分是暗的、從底下往上被顏色注滿、左上亮右下暗
    for (let dy = -R; dy <= R; dy++) {
      const w = Math.round(hw * (1 - Math.abs(dy) / R) + 0.4), yy = cy + dy, fillY = cy + R - f * R * 2;
      g.fillStyle = "#11102e"; g.fillRect(cx - w - 1, yy, w * 2 + 2, 1);
      if (w < 1) continue;
      const on = yy >= fillY;
      g.fillStyle = on ? c : "#2c2650"; g.fillRect(cx - w, yy, w * 2, 1);
      g.fillStyle = on ? mix(c, "#ffffff", 0.55) : "#3c3568"; g.fillRect(cx - w, yy, Math.max(1, Math.ceil(w * 0.6)), 1);
      g.fillStyle = on ? mix(c, "#000000", 0.3) : "#211c40"; g.fillRect(cx + Math.floor(w * 0.45), yy, Math.ceil(w * 0.55), 1);
      if (on && Math.abs(yy - fillY) < 1 && f < 1) { g.fillStyle = "#ffffff"; g.fillRect(cx - w, yy, w * 2, 1); }      // 正在往上升的那一條亮線
    }
    g.fillStyle = "#11102e"; g.fillRect(cx - 1, cy - R - 1, 2, 1); g.fillRect(cx - 1, cy + R + 1, 2, 1);
    if (f >= 1) { g.fillStyle = "#ffffff"; g.fillRect(cx - 3, cy - 5, 1, 3); g.fillRect(cx - 2, cy - 6, 1, 1); }      // 滿的那一顆：一小塊反光
    if (pop > 0 || fin > 0) { const q = fin > 0 ? fin : 1 - pop; for (let s = 0; s < 4; s++) { const a = s * 1.57 + 0.78, d = R + 2 + q * 6; g.fillStyle = q < 0.5 ? "#ffffff" : c; g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1); } }
    if (fin > 0 && fin < 0.45) { g.fillStyle = `rgba(255,255,255,${0.7 * (1 - fin / 0.45)})`; for (let dy = -R; dy <= R; dy++) { const w = Math.round(hw * (1 - Math.abs(dy) / R) + 0.4); if (w > 0) g.fillRect(cx - w, cy + dy, w * 2, 1); } }
  }
}

/** 做一個載入條（可以放在任何容器裡）：{ el, set(0～1), auto(), done(), label(), stop() }。kind："voyage" 頁頁飛過雲海、"crystals" 五顆數晶 */
export function loadingBar({ label = "載入中…", tips = true, firstTip = null, kind = "voyage" } = {}) {
  const voy = kind !== "crystals";
  const cv = el(`canvas.ldcv.${voy ? "voy" : "cry"}`, { width: voy ? VW : CW, height: voy ? VH : CH }), g = cv.getContext("2d");
  const pct = el("span.ldpct", {}, "0%");
  const msg = el("div.ldmsg", {}, label);
  const tip = tips ? el("div.ldtip", {}, el("span.ldtipk", {}, "小提示"), el("span.ldtipt", {}, firstTip || randomTip())) : null;
  const root = el("div.loader", {}, msg, el(`div.ldstage.${voy ? "voy" : "cry"}`, {}, cv), pct, tip);
  let k = 0, target = 0, autoT = null, raf = 0, tipT = null, fin = 0, finT = null, pageCv = null, pageN = -1;
  const t0 = performance.now();
  const pageAt = (t) => {                                          // 頁頁每秒 12 格，換格才重畫
    const n = Math.floor((t % 1) * 12);
    if (n !== pageN) { pageN = n; const f = pagepageFrame("idle", n / 12, 0); pageCv ??= document.createElement("canvas"); pageCv.width = f.w; pageCv.height = f.h; pageCv.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); }
    return pageCv;
  };
  let lastDraw = 0;
  const step = (now) => {
    if (now - lastDraw < 30 || document.querySelector("#splash:not(.out)")) { if (root.isConnected || now - t0 < 500) raf = requestAnimationFrame(step); return; }   // 每秒 30 張；開場小動畫蓋著時不畫
    lastDraw = now;
    if (autoT !== null) target = Math.max(target, 0.9 - 0.9 * Math.exp(-(now - autoT) / 2500));   // 不知道進度：慢慢靠近 90%
    k += (target - k) * 0.32;
    if (Math.abs(target - k) < 0.002) k = target;
    if (finT !== null) fin = Math.min(1, (now - finT) / 350);
    const t = (now - t0) / 1000;
    pct.textContent = `${Math.round(k * 100)}%`;
    if (voy) drawVoyage(g, t, k, fin, pageAt(t)); else drawCrystals(g, t, k, fin);
    if (root.isConnected || now - t0 < 500) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  if (tip) tipT = setInterval(() => { const t = tip.lastChild; t.classList.add("out"); setTimeout(() => { t.textContent = randomTip(); t.classList.remove("out"); }, 250); }, 3500);
  return {
    el: root,
    label(t) { msg.textContent = t; },
    set(v) { target = Math.max(target, Math.min(1, v)); },
    auto() { autoT = performance.now(); },
    // 做完：跑到滿 → 完成的演出（頁頁飛進塔、塔亮；或五顆數晶一起閃）
    async done() { autoT = null; target = 1; await new Promise((r) => setTimeout(r, 240)); k = 1; finT = performance.now(); await new Promise((r) => setTimeout(r, still() ? 60 : 380)); },
    stop() { cancelAnimationFrame(raf); clearInterval(tipT); },
  };
}

/** 蓋住整個畫面的載入畫面（換場景、進戰鬥時），等 work() 做完；很快就做完（＜250ms）的話不顯示 */
export async function withLoading(work, { label = "載入中…", delay = 250 } = {}) {
  let ov = null, bar = null;
  const timer = setTimeout(() => {
    bar = loadingBar({ label, kind: "crystals" });
    bar.auto();
    ov = el("div.loadover", {}, bar.el);
    document.body.append(ov);
  }, delay);
  try { return await work(); }
  finally {
    clearTimeout(timer);
    if (bar) { await bar.done(); bar.stop(); ov.classList.add("out"); setTimeout(() => ov.remove(), 250); }
  }
}
