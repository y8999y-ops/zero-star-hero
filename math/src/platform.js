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
