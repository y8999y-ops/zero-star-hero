// 介面動態（2026-11-30 使用者選 B「魔法書打開」＋動態 UI 全做）：
//   彈窗開關動畫、統一的提示（從上面滑下來）、數字跑動、升級慶祝、「減少動畫」設定。
//   減少動畫：玩家在設定選「畫面 → 介面動畫：減少」；沒選過的人照裝置系統的「減少動態效果」（2026-12-23 使用者：「修它」）→ <html class="reducemo">，
//   CSS 的介面動畫都寫在 html:not(.reducemo) 底下；JS 的動畫先問 reduced()。
import { el } from "./ui.js";
import { uiFx } from "./ui-fx.js";
import { levelGlow } from "../fx/ui/reward-fx.js";

let pref = null;                       // 玩家自己選的："on" 完整、"less" 減少；null＝沒選過（或還沒讀到存檔），照裝置系統
const sys = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)"); } catch { return null; } })();
/** 裝置系統開了「減少動態效果」 */
export const sysReduced = () => !!sys?.matches;
export const reduced = () => (pref ? pref === "less" : sysReduced());
const mark = () => document.documentElement.classList.toggle("reducemo", reduced());
/** v＝存檔的 settings.motion（auto／on／less） */
export function setMotion(v) { pref = v === "on" || v === "less" ? v : null; mark(); }
try { sys?.addEventListener("change", mark); } catch {}          // 玩到一半去系統改設定，回來就照新的（太舊的瀏覽器沒有這個：下次打開才生效）

// ── 彈窗關掉時縮小淡出：遊戲裡關彈窗都是 back.remove()，這裡統一接手 ──
//   關的那一刻 class 就換掉（cloudback → cloudghost），程式再找 .cloudback 已經找不到，點擊也穿過去；動畫完才真的拿掉
const realRemove = Element.prototype.remove;
Element.prototype.remove = function () {
  if (!this.classList?.contains("cloudback") || !this.isConnected || reduced()) return realRemove.call(this);
  this.classList.replace("cloudback", "cloudghost");
  this.querySelector("iframe")?.remove();
  setTimeout(() => realRemove.call(this), 170);
};

// ── 統一的提示：從畫面上方滑下來，幾秒後往上收 ──
let toastBox = null;
export function toast(text, { kind = "", ms = 2800 } = {}) {
  const app = document.querySelector("#app");
  if (!app) return;
  if (!toastBox?.isConnected) { toastBox = el("div.toasts"); app.append(toastBox); }
  const t = el(`div.toast${kind ? "." + kind : ""}`, {}, text);
  toastBox.append(t);
  while (toastBox.children.length > 3) toastBox.firstChild.remove();
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), reduced() ? 0 : 260); }, ms);
}

// ── 數字跑動：0 → to（或 from → to），先快後慢 ──
export function countUp(node, to, { from = 0, ms = 700, fmt = (v) => String(v), delay = 0, onTick } = {}) {
  return new Promise((done) => {
    if (reduced() || to === from) { node.textContent = fmt(to); return done(); }
    node.textContent = fmt(from);
    let last = from;
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms), v = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
        if (v !== last) { last = v; node.textContent = fmt(v); onTick?.(v); }
        if (k < 1 && node.isConnected) requestAnimationFrame(step); else { node.textContent = fmt(to); done(); }
      };
      requestAnimationFrame(step);
    }, delay);
  });
}

// ── 升級慶祝：畫面中間一道光＋「升級！Lv N」＋往外噴的星星，1.6 秒後自己消失 ──
export function celebrate(text, sub = "") {
  const app = document.querySelector("#app");
  if (!app) return;
  const n = el("div.celebrate", {}, el("div.cbray"), el("div.cbtext", {}, text), sub ? el("div.cbsub", {}, sub) : null);
  if (!reduced()) for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2, d = 90 + (i * 37) % 60;
    n.append(el("i.cbstar", { style: { "--dx": `${Math.round(Math.cos(a) * d)}px`, "--dy": `${Math.round(Math.sin(a) * d * 0.7)}px`, "--d": `${(i % 4) * 40}ms` } }));
  }
  app.append(n);
  uiFx(levelGlow, n, { dy: Math.round(innerHeight * 0.13), host: n, scale: 2 });      // 字的後面：一圈光、一道光柱、星星往上（2026-12-01 第 5 批）
  setTimeout(() => n.remove(), reduced() ? 1400 : 1800);
}

// ── 換分頁：內容從換過去的那一邊滑進來（dir＝1 往右的分頁、-1 往左） ──
export function slideIn(node, dir = 1) {
  if (!node || reduced() || !dir) return;
  node.animate([{ opacity: 0, transform: `translateX(${dir * 18}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
}
