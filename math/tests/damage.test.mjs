// 戰鬥數值（src/battle/damage.js、src/balance.js）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { seededRand } from "./setup.mjs";
import { hitsFor, monsterHp, monsterDamage, bossDamage, segmentsFor, perfectSecFor, starsFor, coinsFor, rollDamage } from "../src/battle/damage.js";
import { BALANCE, applyBalance } from "../src/balance.js";

/** 一場 n 題，照「剩幾題」一隻一隻分下去，最後一隻剛好打完 */
function split(n, kind = "ink") {
  const out = [];
  for (let left = n; left > 0;) { const h = monsterHp("g1", kind, left).hits; out.push(h); left -= h; }
  return out;
}

test("一場的怪物分配：3 題＝3、5 題＝3＋2、10 題＝3＋3＋2＋2", () => {
  assert.deepEqual(split(3), [3]);
  assert.deepEqual(split(5), [3, 2]);
  assert.deepEqual(split(10), [3, 3, 2, 2]);
  assert.equal(hitsFor(1), 1);
});

test("怪物血量＝要打幾下 × unit（區域 × 種類）", () => {
  const m = monsterHp("g34", "bug", 3);
  assert.equal(m.unit, Math.round(70 * 1.25));
  assert.equal(m.hp, m.hits * m.unit);
  // 散頁怪至少要 2 下
  assert.equal(monsterHp("g1", "pages", 2).hits, 2);
});

test("分給這隻的最後一題一定打倒", () => {
  const r = monsterDamage({ unit: 40, hp: 999, maxHp: 999, qLeft: 1 }, { tier: 1, perfect: false, double: false, ult: false, comboTech: false, rand: seededRand(3) });
  assert.equal(r.dmg, 999);
});

test("碎晶蟲第一下打在盾上只有一半", () => {
  const hit = { tier: 1, perfect: false, double: false, ult: false, comboTech: false };
  const full = monsterDamage({ unit: 100, hp: 300, maxHp: 300, qLeft: 3 }, { ...hit, rand: () => 0.5 });
  const half = monsterDamage({ unit: 100, hp: 300, maxHp: 300, qLeft: 3 }, { ...hit, shieldTrait: true, rand: () => 0.5 });
  assert.equal(half.shieldHit, true);
  assert.equal(half.dmg, Math.round(full.dmg * 0.5));
});

test("大招至少打掉 unit × 3.2", () => {
  const r = monsterDamage({ unit: 50, hp: 30, maxHp: 150, qLeft: 3 }, { tier: 4, perfect: true, double: false, ult: true, comboTech: false });
  assert.equal(r.dmg, Math.round(50 * 3.2));
});

test("傷害隨機起伏在 ±8% 內，完美詠唱 × 1.25", () => {
  for (const v of [0, 0.5, 0.999]) {
    const d = rollDamage(100, 0, false, () => v);
    assert.ok(d >= 92 && d <= 108, `${d}`);
  }
  assert.equal(rollDamage(100, 0, true, () => 0.5), 125);
});

test("王：一題打掉一格護盾，大招和分身多打一格（最後一格不會被多打掉）", () => {
  const hit = { tier: 1, perfect: false, double: false, ult: false, comboTech: false, rand: () => 0.5 };
  assert.equal(bossDamage("g1", 5, hit).shieldLeft, 4);
  assert.equal(bossDamage("g1", 5, { ...hit, ult: true }).shieldLeft, 3);
  assert.equal(bossDamage("g1", 2, { ...hit, ult: true }).shieldLeft, 1);
  assert.equal(bossDamage("g1", 1, { ...hit, double: true }).shieldLeft, 0);
  assert.ok(bossDamage("g1", 5, hit).dmg > 0);
});

test("跳字段數：第 1～4 級 2～5 段、分身 +2、組合技 6、大招 8", () => {
  assert.equal(segmentsFor(1, false, false, false), 2);
  assert.equal(segmentsFor(4, false, false, false), 5);
  assert.equal(segmentsFor(4, true, false, false), 7);
  assert.equal(segmentsFor(1, false, false, true), 6);
  assert.equal(segmentsFor(1, false, true, false), 8);
});

test("完美詠唱秒數：計算 4、應用 9，慢流 × 2", () => {
  assert.equal(perfectSecFor(false, false), 4);
  assert.equal(perfectSecFor(true, false), 9);
  assert.equal(perfectSecFor(false, true), 8);
});

test("星星：3 題全對才 3 星、10 題可錯 1 題；沒打完 0 星；打完至少 1 星", () => {
  assert.equal(starsFor({ right: 3, wrong: 0, hp: 3, cleared: true }), 3);
  assert.equal(starsFor({ right: 3, wrong: 1, hp: 3, cleared: true }), 2);
  assert.equal(starsFor({ right: 9, wrong: 1, hp: 3, cleared: true }), 3);
  assert.equal(starsFor({ right: 1, wrong: 3, hp: 1, cleared: true }), 1);
  assert.equal(starsFor({ right: 3, wrong: 3, hp: 0, cleared: true }), 0);
  assert.equal(starsFor({ right: 4, wrong: 0, hp: 3, cleared: false }), 0);
});

test("晶幣：題目越多越多；考核 0；挑戰最多 40", () => {
  assert.equal(coinsFor({ mode: "stage", stars: 3, right: 3, total: 3 }), 31);
  assert.equal(coinsFor({ mode: "stage", stars: 3, right: 10, total: 10 }), Math.round(31 * 2.5));
  assert.equal(coinsFor({ mode: "practice", stars: 3, right: 3, total: 3 }), 17);
  assert.equal(coinsFor({ mode: "exam", stars: 0, right: 7, total: 10 }), 0);
  assert.equal(coinsFor({ mode: "challenge", stars: 0, right: 50, total: 60 }), 40);
});

test("applyBalance：只蓋有給的欄位", () => {
  const old = BALANCE.hpUnit.g1, oldKind = BALANCE.kindMul.ink;
  applyBalance({ hpUnit: { g1: 99 }, nope: 1 });
  assert.equal(BALANCE.hpUnit.g1, 99);
  assert.equal(BALANCE.kindMul.ink, oldKind);
  assert.equal(/** @type {any} */ (BALANCE).nope, undefined);
  applyBalance({ hpUnit: { g1: old } });
});
