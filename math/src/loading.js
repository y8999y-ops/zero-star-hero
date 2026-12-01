// 載入畫面（2026-11-30 使用者：遊戲開啟時與載入中都要有對應的過場跑條與小提示，要好看）
//   進度條：像素風的金色格子條（有光掃過）；不知道確切進度時會慢慢往 90% 跑，做完才跳滿
//   小提示：遊戲玩法、數學小撇步，每 3.5 秒換一則
import { el } from "./ui.js";

export const TIPS = [
  "答得又快又對，會觸發「完美詠唱」，魔法升一級！",
  "連續答對會累積連擊，連擊越高，魔法越華麗。",
  "答對一題集一顆數晶，集滿 3 顆，下一題答對自動放大招。",
  "答錯的題目會記在錯題本，結算時按「錯題講解」可以看算法。",
  "錯題本裡的題目連續答對幾次，就會「畢業」。",
  "每個單元練到 ★3，就會學會那個單元的戰鬥魔法。",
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

/** 做一個載入條（可以放在任何容器裡）：{ el, set(0～1), auto(), done(), tip(), stop() } */
export function loadingBar({ label = "載入中…", tips = true, firstTip = null } = {}) {
  const fill = el("i"), shine = el("b");
  const pct = el("span.ldpct", {}, "0%");
  const msg = el("div.ldmsg", {}, label);
  const tip = tips ? el("div.ldtip", {}, el("span.ldtipk", {}, "小提示"), el("span.ldtipt", {}, firstTip || randomTip())) : null;
  const root = el("div.loader", {}, msg, el("div.ldbar", {}, fill, shine), pct, tip);
  let k = 0, target = 0, autoT = null, raf = 0, tipT = null;
  const paint = () => { fill.style.width = `${(k * 100).toFixed(1)}%`; pct.textContent = `${Math.round(k * 100)}%`; };
  const step = () => {
    if (autoT !== null) target = Math.max(target, 0.9 - 0.9 * Math.exp(-(performance.now() - autoT) / 2500));   // 不知道進度：慢慢靠近 90%
    k += (target - k) * 0.18;
    if (Math.abs(target - k) < 0.002) k = target;
    paint();
    if (root.isConnected) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  if (tip) tipT = setInterval(() => { const t = tip.lastChild; t.classList.add("out"); setTimeout(() => { t.textContent = randomTip(); t.classList.remove("out"); }, 250); }, 3500);
  return {
    el: root,
    label(t) { msg.textContent = t; },
    set(v) { target = Math.max(target, Math.min(1, v)); },
    auto() { autoT = performance.now(); },
    async done() { autoT = null; target = 1; await new Promise((r) => setTimeout(r, 260)); },
    stop() { cancelAnimationFrame(raf); clearInterval(tipT); },
  };
}

/** 蓋住整個畫面的載入畫面（換場景、進戰鬥時），等 work() 做完；很快就做完（＜250ms）的話不顯示 */
export async function withLoading(work, { label = "載入中…", delay = 250 } = {}) {
  let ov = null, bar = null;
  const timer = setTimeout(() => {
    bar = loadingBar({ label });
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
