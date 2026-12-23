// 扣血的節奏（2026-12-23 使用者：「特效圖層要放到最上面」「血條要像遊戲那樣有扣血動畫、看得到扣多少」）
//   ① 等：特效還蓋著怪物的頭就先不扣，讓特效完整演完（最少等 min 秒、最多等 max 秒）
//   ② 扣：傷害拆成幾段就扣幾次，紅色一截一截往左掉，掉的那截留在原地變成亮色（這就是「扣了多少」）
//   ③ 縮：停一下，亮色那截再往左縮到底
//   ④ 打倒的話，縮完才散開（stage.js 的 purify）
// 這裡只算時間和比例（0＝還沒扣、1＝這一下全部扣完），怎麼畫在 stage.js；王的血條在網頁上，也照這個走。
import { smooth } from "../../fx/battle/core.js";

/** 跳完之後停多久、亮色那截縮多久（秒） */
export const HOLD = 0.22, SHRINK = 0.3;
/** 蓋住不到這個比例就算看得見了 */
export const CLEAR = 0.3;

/** 總傷害拆成幾段：每段差不多但有一點起伏，最後一段比較大（收尾那一下）。太小拆不開就一段 */
export function splitDamage(n, hits, rnd = Math.random) {
  if (hits <= 1 || n < hits * 2) return [n];
  const w = Array.from({ length: hits }, (_, i) => 0.8 + rnd() * 0.4 + (i === hits - 1 ? 0.6 : 0)), sum = w.reduce((a, b) => a + b, 0);
  const parts = w.map((v) => Math.max(1, Math.floor((n * v) / sum)));
  parts[hits - 1] += n - parts.reduce((a, b) => a + b, 0);
  return parts;
}

export class HpDrain {
  /** @param {number[]} parts 每一段扣多少 */
  constructor(parts, { min = 0.3, max = 0.9, speed = 1 } = {}) {
    this.parts = parts; this.total = Math.max(1, parts.reduce((a, b) => a + b, 0));
    this.min = min; this.max = max; this.speed = speed;
    this.gap = Math.min(0.1, 0.5 / parts.length);      // 段數多的跳快一點
    this.t = 0; this.i = 0;
    /** 開始扣了嗎 */ this.on = false;
    /** 全部演完了嗎 */ this.done = false;
    /** 這一刻應該扣到哪、紅色畫到哪、亮色那截縮到哪（0～1） */
    this.goal = 0; this.show = 0; this.lag = 0;
    /** 每扣一段叫一次 (這一段多少, 第幾段, 是不是最後一段, 之前扣到哪, 現在扣到哪) @type {((v: number, i: number, last: boolean, from: number, to: number) => void) | null} */
    this.onHit = null;
    /** 演完叫一次 @type {(() => void) | null} */
    this.onEnd = null;
  }
  /** 最後一段是開始扣之後幾秒 */
  get last() { return (this.parts.length - 1) * this.gap; }
  /** 數字都跳完了，亮色那截正要縮（沒打倒的話可以準備下一題了） */
  get free() { return this.done || (this.on && this.t >= this.last + HOLD); }

  /** 扣下一段 */
  step() {
    const i = this.i++, v = this.parts[i], from = this.goal, last = i === this.parts.length - 1;
    this.goal = last ? 1 : Math.min(1, from + v / this.total); this.onHit?.(v, i, last, from, this.goal);
  }
  /** 走一小步。covered＝特效蓋住怪物頭上多少（0～1） */
  update(dt, covered = 0) {
    if (this.done) return; this.t += dt * this.speed;
    if (!this.on) { if (this.t < this.min || (this.t < this.max && covered > CLEAR)) return; this.on = true; this.t = 0; }
    while (this.i < this.parts.length && this.t >= this.i * this.gap - 1e-6) this.step();
    this.show += (this.goal - this.show) * Math.min(1, dt * this.speed * 22); if (this.goal - this.show < 0.004) this.show = this.goal;
    const u = (this.t - this.last - HOLD) / SHRINK; if (u > 0) { this.show = 1; this.lag = smooth(0, 1, Math.min(1, u)); }
    if (u >= 1) this.finish();
  }
  /** 直接跳到最後（又挨一下、或畫面要換了） */
  finish() {
    if (this.done) return; this.on = true;
    while (this.i < this.parts.length) this.step();
    this.show = this.lag = 1; this.done = true; this.onEnd?.();
  }
}
