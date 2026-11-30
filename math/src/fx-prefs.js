// 特效的玩家偏好（設定裡的「畫面晃動」「閃光效果」）。
// 戰鬥（stage.js）、轉場（transition.js）、劇情演出（cutscene.js）都讀這裡，設定才會到處生效。
// settings.js 的 applySettings 會更新它。

export const fxPrefs = { shake: true, softFlash: false };

/** 全螢幕閃光最亮可以到多少（0～1）。2026-11-30 使用者：玩家是中年級小朋友，閃光整體降低 */
export const flashCap = () => (fxPrefs.softFlash ? 0.12 : 0.26);

export function setFxPrefs(st) {
  fxPrefs.shake = st.shake !== false;
  fxPrefs.softFlash = st.flash === "soft";
}
