// 戰鬥特效的總表：SPELLS[屬性][級數 0～3] ＝ { name, hit 第幾秒打中, life 全部多久, make(舞台的數字) }
import { FIRE } from "./fire.js";
export { Light, TINT, ELEMENTS } from "./light.js";
export { warm } from "./core.js";
export const SPELLS = { fire: FIRE };

/**
 * 暖機：第一次放招會頓一下（顯示卡和程式都還沒熱）。開打前的載入畫面蓋著的時候先偷偷跑最小和最大的一招，之後就不會頓。
 * L 打光、attr 屬性、g 舞台的數字（跟 make 一樣）、actors 之後會出現的角色圖（可以不給）
 */
export async function prime(L, attr, g, actors = [], tiers = [0, 3]) {
  for (const i of tiers) { const fx = SPELLS[attr][i].make(g), c = fx.c; for (let t = 0, n = 0; t < fx.life; t += 0.1) { for (let k = 0; k < 3; k++) fx.update(0.1 / 3); fx.draw(); L.render({ amb: c.amb, lights: c.lights, back: c.back, front: c.front, waves: c.waves, look: c.look, tint: c.tint, actors }); if (++n % 3 === 0) await new Promise((r) => setTimeout(r)); } }
}
