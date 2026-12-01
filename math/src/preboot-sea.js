// 一打開的載入畫面（index.html 的 #preboot）的背景。
// 2026-12-01 使用者：下載、有新版本的畫面也統一用標題頁那個畫面 → 這裡直接換成標題頁的背景（scenes/title-bg.js 共用的那一張畫布），
// 之後的啟動畫面、標題頁都接著用同一張，雲的時間不會重來。
import { sharedTitleBg } from "./scenes/title-bg.js";

const old = document.getElementById("preboot-sea");
if (old) old.replaceWith(sharedTitleBg().cv);
