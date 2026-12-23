// @ts-check
// 設定的預設值（純資料，不碰聲音和畫面；存檔和測試都會用到）。2026-11-30 從 settings.js 拆出來。

export const DEFAULT_SETTINGS = {
  // 聲音
  music: 70, sfx: 80, mute: false,
  // 遊戲
  // 限時、限時寬鬆度：2026-11-26 使用者取消（舊存檔留著的欄位不影響）
  magic: "full",            // 數學變魔法演出：full 完整、short 簡短
  bigText: false,           // 戰鬥文字放大
  voice: false,             // 自動朗讀題目（瀏覽器內建語音）
  // 操作
  lefty: false,             // 左手模式：答案按鈕左右鏡像
  // 畫面
  shake: "auto",            // 畫面晃動：auto 沒選過，裝置系統開了「減少動態效果」就不晃；on 玩家打開、false 玩家關掉（2026-12-23）
  flash: "full",            // full 閃光、soft 減弱
  motion: "auto",           // 介面動畫：auto 沒選過，照裝置系統的「減少動態效果」；on 玩家選完整、less 玩家選減少（開場、彈窗、數字跑動都不播；2026-11-30）
};

export function withDefaults(s) {
  const out = { ...DEFAULT_SETTINGS, ...(s ?? {}) };
  if (s && "sound" in s && !("mute" in s)) out.mute = !s.sound;   // 舊版只有「音效開關」
  delete out.sound;
  // 2026-12-23 以前的「完整」「晃動開」是寫死的預設，不是玩家選的，裝置系統的「減少動態效果」一直被它們蓋掉 → 當作沒選過
  if (out.motion === "full") out.motion = "auto";
  if (out.shake === true) out.shake = "auto";
  return out;
}
