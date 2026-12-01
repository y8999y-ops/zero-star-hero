// 遊戲在哪裡跑（2026-11-30 純軟體版）：網頁、Android App（Capacitor）、Windows 軟體（Electron）。
// App 版的遊戲檔案內建在 App 裡（網址是 https://localhost 或 app://mosu），後台要連完整的網址。

const SERVER = "https://mosu-academy.y8999y.workers.dev";

/** Windows 軟體（Electron 的 preload 放的）或 Android App（Capacitor） */
export const APP = (() => {
  if (window.mosuApp) return window.mosuApp;                               // { platform: "windows", shell, version… }
  const cap = window.Capacitor;
  if (cap?.isNativePlatform?.()) return { platform: cap.getPlatform?.() ?? "android", shell: Number(document.querySelector('meta[name="mosu-shell"]')?.getAttribute("content") ?? 1) };
  return null;
})();
export const isApp = !!APP;

/** 後台的網址：網頁版用同一個網站；App 版連正式伺服器（打包時可用 <meta name="mosu-api"> 改） */
export const API_BASE = document.querySelector('meta[name="mosu-api"]')?.getAttribute("content") ?? (isApp ? SERVER : "");
export const api = (path) => API_BASE + path;
export const GAME_URL = `${SERVER}/math/`;

/** 用系統瀏覽器打開（App 裡不要把遊戲畫面換掉） */
export function openExternal(url) {
  if (window.mosuApp?.openExternal) return window.mosuApp.openExternal(url);
  if (isApp) return window.open(url, "_blank");
  location.href = url;
}

/** 退出遊戲（2026-11-30 使用者：標題頁要有退出遊戲）：Windows 關掉軟體、Android 關掉 App；網頁版試著關分頁，關不掉就回傳 false */
export async function quitGame() {
  if (window.mosuApp?.quit) { window.mosuApp.quit(); return true; }
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp?.exitApp) { await capApp.exitApp(); return true; }
  try { window.close(); } catch {}
  await new Promise((r) => setTimeout(r, 300));
  return window.closed;
}

/**
 * 系統返回鍵（2026-12-02 第 11 批）：fn() 回傳 Promise／任何值都行，遊戲自己決定要關視窗、回上一層或問要不要離開。
 *   Android App（Capacitor）：@capacitor/app 的 backButton 事件。有人接這個事件時，Capacitor 就不會自己關掉 App
 *     （build-app.mjs 已經裝了 @capacitor/app@6，外殼不用改）。回傳 true＝接到了。
 *   Windows 軟體：沒有返回鍵，用 Esc（main.js 自己接鍵盤）。
 *   網頁版、舊的 TWA 外殼：沒有事件可以接，main.js 用 history.pushState＋popstate 攔返回。
 *   ※ 如果之後換外殼、Capacitor 沒有 App 外掛：外殼要補「返回鍵 → 呼叫 window.mosuBack()」，main.js 已經掛好這個函式。
 */
export function onBackButton(fn) {
  const capApp = window.Capacitor?.Plugins?.App;
  if (isApp && capApp?.addListener) {
    try { capApp.addListener("backButton", () => { fn(); }); return true; } catch (e) { console.warn("backButton", e); }
  }
  return false;
}
