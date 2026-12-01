// @ts-check
// 《魔數學院》戰鬥數值表（2026-11-30 工程整理：原本寫死在 battle.js 裡，搬來這裡）
// ─────────────────────────────────────────────────────────────
// 只改數字就好，不用動程式。改完跑 `npm test` 檢查。
// 之後「線上遊戲基礎」那一批會讓後台可以下發這張表（不用改版就能調平衡）：applyBalance(後台給的物件)。

export const BALANCE = {
  // ── 怪物血量 ──
  // 每一下的份量（unit）照區域；血量＝要打幾下 × unit × 怪物種類倍率
  hpUnit: { g1: 40, g2: 55, g34: 70, g56: 85, jh: 100 },
  kindMul: { ink: 1, flower: 1.1, pages: 0.9, bat: 0.95, tick: 1.05, bug: 1.25, shade: 1.15 },
  /** 一隻怪要打幾下：照「這一場還剩幾題」（3、5、10 題＝3／3＋2／3＋3＋2＋2，最後一隻剛好打完） */
  hitsByRemaining: { 1: 1, 2: 2, 4: 2, other: 3 },

  // ── 傷害 ──
  /** 魔法等級 0～4 的傷害倍率 */
  tierMul: [1, 1, 1.15, 1.35, 1.6],
  /** 每一下傷害的隨機起伏（±8%） */
  damageJitter: 0.08,
  /** 碎晶蟲第一下打在水晶盾上：傷害 × 0.5 */
  shieldHitMul: 0.5,
  /** 大招、組合技：至少打掉 unit × 3.2（通常一次打倒） */
  ultMinUnits: 3.2,
  /** 王的一格護盾＝區域 unit × 2.2；大招打王再 × 2 */
  bossUnitMul: 2.2,
  bossUltMul: 2,
  /** 跳字段數：魔法第 1～4 級＝等級＋1 段；分身多 2 段；組合技 6 段；大招 8 段；最多 7 段（大招除外） */
  segments: { perTierPlus: 1, double: 2, combo: 6, ult: 8, max: 7 },

  // ── 完美詠唱（答得快：魔法升一級、多經驗、傷害 × 1.25；畫面上不顯示時間條） ──
  perfect: { calcSec: 4, wordSec: 9, exp: 5, damageMul: 1.25, slowFlowMul: 2 },

  // ── 自動魔法（分支魔法 ★2 學會，情況到了自己發動） ──
  autoMagic: {
    /** 每招每場能用幾次 */
    usesPerBattle: 1,
    usesPerBoss: 2,
    /** 想了幾秒還沒選：消去（劈掉一個錯的選項）、預知（說出第一步） */
    cutAfterSec: 8,
    hintAfterSec: 12,
    /** 連擊到幾發動分身 */
    doubleAtCombo: 3,
  },

  // ── 王 ──
  /** 王的題數：護盾格數 + 6（答錯的會多出一題補上） */
  bossExtraQuestions: 6,

  // ── 怪物個性（第一次遇到時頁頁會講 line） ──
  //   hp：至少要答對幾題；combo：要「連續」答對（答錯就黏回去）；shield：第一下只打破盾
  traits: {
    pages: { hp: 2, combo: true, line: "散頁怪要「連續」答對兩題才會散開，答錯它會黏回去！" },
    shade: { hp: 2, line: "負號影有一個分身，要答對兩題！" },
    bug: { hp: 2, shield: true, line: "碎晶蟲身上有水晶盾，第一題先打破盾！" },
    // 2026-11-26 使用者：選項換位置、選項塗黑會干擾作答 → 取消（亂針鐘、塗鴉蝙蝠只剩外型和台詞）
    tick: { line: "亂針鐘的指針轉個不停，別被滴答聲嚇到，慢慢算！" },
    bat: { line: "塗鴉蝙蝠在亂飛，專心看題目就打得到！" },
  },

  // ── 升階考核、挑戰模式 ──
  exam: { count: 10, pass: 7 },
  challenge: { count: 60 },

  // ── 結算 ──
  /** 星星：答對率 ≥ 0.9 → 3 星、≥ 0.6 → 2 星，有打完至少 1 星 */
  stars: { three: 0.9, two: 0.6 },
  /** 晶幣：一般關卡 10 + 星星 × 7、學院訓練 5 + 星星 × 4；再乘題數倍率；挑戰 = 答對 × 2（最多 40） */
  coins: { stageBase: 10, stagePerStar: 7, practiceBase: 5, practicePerStar: 4, challengePerRight: 2, challengeMax: 40 },
  /** 題數倍率：王 1.5、10 題以上 2.5、5 題以上 1.5、其他 1 */
  coinLenMul: { boss: 1.5, ten: 2.5, five: 1.5, other: 1 },
};

/** 後台下發的數值表蓋過預設值（只蓋有給的欄位） */
export function applyBalance(patch) {
  for (const [k, v] of Object.entries(patch ?? {})) {
    if (!(k in BALANCE)) continue;
    const cur = /** @type {any} */ (BALANCE)[k];
    if (v && typeof v === "object" && !Array.isArray(v) && cur && typeof cur === "object" && !Array.isArray(cur)) Object.assign(cur, v);
    else /** @type {any} */ (BALANCE)[k] = v;
  }
}
