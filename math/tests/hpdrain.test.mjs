// 扣血的節奏（src/battle/hpdrain.js）：先讓特效演完，再一截一截扣，扣掉的那截停一下再縮掉
import test from "node:test";
import assert from "node:assert/strict";
import { HpDrain, splitDamage, HOLD, SHRINK } from "../src/battle/hpdrain.js";

const DT = 1 / 60;
/** 一直走到 stop 成立（或 5 秒），回傳走了幾秒 */
const run = (d, stop, cover = () => 0) => { let t = 0; while (!stop() && t < 5) { d.update(DT, cover(t)); t += DT; } return t; };

test("扣血：拆成幾段，加起來剛好等於總傷害，每段至少 1", () => {
  for (const [n, hits] of [[60, 3], [132, 8], [17, 5], [7, 3], [5, 1], [3, 2]]) {
    const p = splitDamage(n, hits); assert.equal(p.reduce((a, b) => a + b, 0), n); assert.ok(p.every((v) => v >= 1)); assert.ok(p.length === hits || p.length === 1);
  }
});

test("扣血：特效還蓋著就先等，散開了才扣；一直蓋著最多等到 max", () => {
  const a = new HpDrain([10, 20], { min: 0.4, max: 1.3 }), t = run(a, () => a.on, (u) => (u < 0.9 ? 1 : 0)); assert.ok(t > 0.88 && t < 0.96, `散開才扣：${t}`);
  const b = new HpDrain([10, 20], { min: 0.4, max: 1.3 }), t2 = run(b, () => b.on, () => 1); assert.ok(t2 > 1.28 && t2 < 1.36, `最多等到 max：${t2}`);
  const c = new HpDrain([10, 20], { min: 0.4, max: 1.3 }), t3 = run(c, () => c.on); assert.ok(t3 > 0.38 && t3 < 0.46, `沒蓋住也要等 min：${t3}`); assert.equal(c.show > 0.5, false);
});

test("扣血：紅色先掉、亮色那截留著，停一下才縮；每段叫一次，最後剛好扣完", () => {
  const d = new HpDrain([10, 20, 30], { min: 0.2, max: 0.2 }), hits = []; let ends = 0; d.onHit = (v, i, last, from, to) => hits.push([v, i, last, from, to]); d.onEnd = () => ends++;
  run(d, () => d.on); run(d, () => d.i === 3); assert.deepEqual(hits.map((h) => h[0]), [10, 20, 30]); assert.equal(hits[2][2], true); assert.equal(hits[2][4], 1); assert.equal(hits[1][3], hits[0][4]);
  let show = 0, lag = 0, gapSeen = 0; const t = run(d, () => { assert.ok(d.show >= show - 1e-9 && d.lag >= lag - 1e-9 && d.lag <= d.show + 1e-9, "只會往下掉，亮色那截跟在紅色後面"); show = d.show; lag = d.lag; if (d.show > 0.95 && d.lag === 0) gapSeen++; return d.done; });
  assert.ok(gapSeen * DT > HOLD * 0.6, "看得到扣掉的那截"); assert.ok(Math.abs(t - (HOLD + SHRINK)) < 0.08); assert.equal(d.lag, 1); assert.equal(ends, 1); assert.ok(d.free);
});

test("扣血：中途直接結束，沒跳的段數一次補完，只結束一次", () => {
  const d = new HpDrain([5, 5, 5, 5]); let n = 0, ends = 0; d.onHit = () => n++; d.onEnd = () => ends++; d.finish(); d.finish(); d.update(1); assert.equal(n, 4); assert.equal(ends, 1); assert.equal(d.show, 1);
});
