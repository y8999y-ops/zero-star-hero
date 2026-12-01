// @ts-check
// 自動魔法（2026-11-26 使用者：技能鈕刪掉，情況到了自己發動）。
// 2026-11-30 工程整理：從 battle.js 拆出來。「什麼時候發動」寫在 battle.js 各處（答錯、連擊、想太久…），
// 這裡只管「這場還能不能用」：每一招這場可以用幾次。
// 2026-12-01 起由帶出門的寵物施放（src/pets.js 的 petMagic 算好每招幾次：一般 1 次、王戰 2 次，進化、開心會多）。

import { BALANCE as B } from "../balance.js";
import { BRANCH_MAGIC } from "./branch-magic.js";

/** 發動條件一覽（給企劃和測試看；實際判斷在 battle.js） */
export const TRIGGERS = {
  heal: "答錯後只剩 1 顆心",
  shield: "答錯一次之後",
  double: `連擊到 ${B.autoMagic.doubleAtCombo}`,
  cut: `一題想了 ${B.autoMagic.cutAfterSec} 秒還沒選`,
  hint: `一題想了 ${B.autoMagic.hintAfterSec} 秒還沒選`,
  retry: "選錯的那一下",
  slow: "答對但不夠快（沒有完美詠唱）",
};

/**
 * 這場的自動魔法
 * @param {{ b: string, uses: number }[]} list 會的招式（branch id）與這場能用幾次
 * @param {(name: string, fx: string) => void} [onCast] 發動時（跳字、特效、音效）
 */
export function createAutoMagic(list, onCast) {
  const learned = list.map((m) => m.b);
  /** @type {Record<string, number>} */
  const uses = Object.fromEntries(list.map((m) => [m.b, m.uses]));
  return {
    /** 有這招而且還有次數就發動，回傳 true @param {string} fx */
    use(fx) {
      const b = learned.find((k) => /** @type {any} */ (BRANCH_MAGIC)[k]?.fx === fx && uses[k] > 0);
      if (!b) return false;
      uses[b]--;
      onCast?.(/** @type {any} */ (BRANCH_MAGIC)[b].name, fx);
      return true;
    },
    /** 還剩幾次 @param {string} fx */
    left(fx) {
      const b = learned.find((k) => /** @type {any} */ (BRANCH_MAGIC)[k]?.fx === fx);
      return b ? uses[b] : 0;
    },
  };
}
