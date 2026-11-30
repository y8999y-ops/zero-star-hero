// 遊戲設定（企劃書 3.4）：預設值、套用到畫面與聲音。
// 存在存檔的 settings 裡；舊存檔少了的欄位會用預設值補上。

import { setSound, setVolume } from "./audio.js";
import { setMusic } from "./music.js";
import { setMotion } from "./motion.js";
import { setFxPrefs } from "./fx-prefs.js";

export { DEFAULT_SETTINGS, withDefaults } from "./settings-data.js";
import { DEFAULT_SETTINGS, withDefaults } from "./settings-data.js";


/** 套用到整個遊戲：聲音、文字大小、左手模式 */
export function applySettings(st) {
  setSound(!st.mute);
  setVolume(st.sfx / 100);
  setMusic(st.music / 100, st.mute);
  const app = document.querySelector("#app");
  app.classList.toggle("bigtext", !!st.bigText);
  app.classList.toggle("lefty", !!st.lefty);
  setMotion(st.motion);
  setFxPrefs(st);
}
