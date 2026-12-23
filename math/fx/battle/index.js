// 戰鬥特效的總表：SPELLS[屬性][級數 0～3] ＝ { name, hit 第幾秒打中, life 全部多久, make(舞台的數字) }
import { FIRE } from "./fire.js";
import { WATER } from "./water.js";
import { ICE } from "./ice.js";
import { FOREST } from "./forest.js";
import { THUNDER } from "./thunder.js";
import { ULTS } from "./ult.js";
export { MONSTER, MON_TIME, bumpPose, bumpTo, sinkPose } from "./monster.js";
export { Light, TINT, ELEMENTS } from "./light.js";
export { warm } from "./core.js";
export const SPELLS = { fire: FIRE, water: WATER, ice: ICE, forest: FOREST, thunder: THUNDER };
export { ULTS };
/** 某個屬性的第幾級；5＝大招 */
export const defOf = (attr, tier) => (tier === 5 ? ULTS[attr] : SPELLS[attr]?.[tier - 1]);
/** 被打中後身上的痕跡：c 顏色 0～1、a 多濃；0.7 秒後慢慢退掉（燒黑、濕掉、結霜、沾孢子、帶電）；jitter 抖幾秒 */
export const MARK = { fire: { c: [0.16, 0.08, 0.1], a: 0.42 }, water: { c: [0.13, 0.32, 0.74], a: 0.36 }, ice: { c: [0.66, 0.87, 1], a: 0.5 }, forest: { c: [0.5, 0.86, 0.3], a: 0.17 }, thunder: { c: [0.82, 0.7, 1], a: 0.24, jitter: 0.8 } };

/**
 * 暖機：第一次放招會頓一下（顯示卡和程式都還沒熱）。先偷偷跑最小和最大的一招，畫到看不見的地方，之後就不會頓。
 * 一次只做一小步，外面每一格叫一次 next()。L 打光、attr 屬性、g 舞台的數字（跟 make 一樣）、actors 之後會出現的角色圖（可以不給）
 */
export function* primeSteps(L, attr, g, actors = [], tiers = [1, 4]) {
  for (const i of tiers) { const fx = defOf(attr, i).make(g), c = fx.c; for (let t = 0; t < fx.life; t += 0.1) { for (let k = 0; k < 3; k++) fx.update(0.1 / 3); if (c.shared) { c.back.clear(); c.front.clear(); } fx.draw(); L.render({ amb: c.amb, lights: c.lights, back: c.back, front: c.front, waves: c.waves, look: c.look, tint: c.tint, actors, hidden: true }); yield; } }
}
/** 暖機一次做完（中間會讓畫面喘口氣） */
export async function prime(...a) { let n = 0; for (const _ of primeSteps(...a)) if (++n % 3 === 0) await new Promise((r) => setTimeout(r)); }
