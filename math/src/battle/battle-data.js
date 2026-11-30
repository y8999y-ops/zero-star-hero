// 戰鬥用的固定資料：教學關的題目、屬性組合技的名字、技能跳字。
// 2026-11-30 工程整理：從 battle.js 拆出來（怪物個性的數值在 src/balance.js 的 traits）。

import { el } from "../ui.js";
import { withChoices } from "../questions/pool.js";
import { ATTRS } from "../data.js";

// 第一場戰鬥（教學，企劃書 3.6）：5 題一年級加減法，頁頁一題教一件事。glow：要發光的地方
export const TUT_Q = [[2, 3, "+"], [4, 4, "+"], [6, 3, "+"], [5, 5, "+"], [7, 2, "-"]];
// 2026-11-25 使用者：學系能力取消，五種屬性只差造型和攻擊特效
const TUT_ATTR = (attr) => ({ text: `你是${ATTRS[attr]?.school ?? "赤焰系"}，每次施法都有不同變化喔！`, glow: "combo" });
export function tutorialQuestions(attr) {
  const rnd = Math.random;
  return TUT_Q.map(([a, b, op], i) => {
    const r = op === "+" ? a + b : a - b;
    const q = withChoices({
      kind: "calc", grade: "g1", branch: "big", type: op === "+" ? "add10" : "sub10", typeKey: op === "+" ? "add10" : "sub10",
      text: `${a} ${op === "+" ? "＋" : "－"} ${b} ＝ ？`, answer: `${r}`, wrong: [`${r + 1}`, `${Math.max(0, r - 1)}`, `${r + 2}`],
      explain: `${a}${op === "+" ? "＋" : "－"}${b}＝${r}`, math: { op: op === "+" ? "+" : "-", a, b },
    }, rnd);
    q.tut = [
      { text: "墨水怪頭上就是題目，點下面四個答案施法！", glow: "answers" },
      { text: "算式成立就會化作魔法！再來一題！", glow: "answers" },
      { text: "連續答對會累積連擊，魔法會越變越華麗！", glow: "combo" },
      TUT_ATTR(attr),
      { text: "最後一題！算錯也只是咒語散掉，我們再算一次就好。", glow: "answers" },
    ][i];
    return q;
  });
}

// 屬性組合技（有副屬性時，連擊每 3 下）：兩個屬性合成一招
const COMBO_NAME = { "fire+water": "沸騰蒸氣", "fire+ice": "冰火交響", "fire+forest": "燎原花火", "fire+thunder": "爆炎雷", "water+ice": "冰晶浪潮",
  "water+forest": "春雨新芽", "water+thunder": "雷雨漩渦", "ice+forest": "霜花森林", "ice+thunder": "冰雷閃光", "forest+thunder": "雷鳴森羅" };
export const comboName = (a, b) => COMBO_NAME[`${a}+${b}`] ?? COMBO_NAME[`${b}+${a}`] ?? "雙屬性魔法";

// 技能發動的專屬跳字（2026-11-26 使用者：所有技能發動時都要有專屬跳字特效提示）：每種技能自己的顏色、圖示、動畫
const SKILL_ICON = { heal: "✚", shield: "◆", block: "◆", double: "✦", cut: "✕", retry: "↺", slow: "◷", hint: "◉", combo: "✧", ult: "✦" };
export function skillPop(parent, name, kind, sub = "") {
  parent.querySelector(`.skpop.k-${kind}`)?.remove();
  const n = el(`div.skpop.k-${kind}`, {}, el("i.sico", {}, SKILL_ICON[kind] ?? "✧"), el("b.sname", {}, ...[...name].map((c, i) => el("span", { style: { animationDelay: `${i * 45}ms` } }, c))), sub ? el("small.ssub", {}, sub) : null);
  parent.append(n);
  setTimeout(() => n.remove(), kind === "ult" ? 2400 : 1700);
}

// 估算視覺字寬（全形＝2、半形＝1），用來決定題目不換行或答案字體縮小
export const visLen = (s) => [...String(s ?? "")].reduce((n, c) => n + (c.charCodeAt(0) > 127 ? 2 : 1), 0);

/** 預知：把詳解裡的最後答案藏起來，只留想法 */
export function hintOf(q) {
  const e = String(q.explain);
  const cut = e.lastIndexOf("＝");
  return cut > 0 ? e.slice(0, cut + 1) + "？" : "把題目一句一句畫出來看看。";
}
