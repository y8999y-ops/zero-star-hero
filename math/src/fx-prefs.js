// 特效的玩家偏好（設定裡的「畫面晃動」「閃光效果」）。
// 戰鬥（stage.js）、轉場（transition.js）、劇情演出（cutscene.js）都讀這裡，設定才會到處生效。
// settings.js 的 applySettings 會更新它。

const sys = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)"); } catch { return null; } })();
/** 裝置系統開了「減少動態效果」（介面動畫、畫面晃動：玩家沒自己選過的，都照這個） */
export const sysReduced = () => !!sys?.matches;
/** 玩到一半去系統改了這個設定 → 叫 fn（太舊的瀏覽器沒有這個：下次打開才生效） */
export const onSysReduced = (fn) => { try { sys?.addEventListener("change", fn); } catch {} };

let shakePick = "auto";       // 存檔的 settings.shake：auto 沒選過、on 玩家打開、false 玩家關掉
export const fxPrefs = {
  /** 畫面能不能晃。2026-12-23 使用者：「一起關掉」→ 沒選過的人，裝置開了「減少動態效果」就不晃 */
  get shake() { return shakePick === "on" || (shakePick !== false && !sysReduced()); },
  softFlash: false,
};

/** 全螢幕閃光最亮可以到多少（0～1）。2026-11-30 使用者：玩家是中年級小朋友，閃光整體降低 */
export const flashCap = () => (fxPrefs.softFlash ? 0.12 : 0.26);

export function setFxPrefs(st) {
  shakePick = st.shake;
  fxPrefs.softFlash = st.flash === "soft";
}
