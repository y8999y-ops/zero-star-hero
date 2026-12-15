// @ts-check
// 戰鬥的數值計算（純函式，不碰畫面）：怪物血量、傷害、跳字段數、星星、晶幣。
// 2026-11-30 工程整理：從 battle.js 拆出來，數字都在 src/balance.js。

import { BALANCE as B } from "../balance.js";

/** 一隻怪要打幾下（照這一場還剩幾題） @param {number} remaining */
export function hitsFor(remaining) {
  const t = /** @type {Record<string, number>} */ (B.hitsByRemaining);
  return t[remaining] ?? t.other;
}

/**
 * 叫出一隻怪時的血量
 * @param {string} gradeId 區域（g1、g2…）
 * @param {string} kind 怪物種類（ink、flower…）
 * @param {number} remaining 這一場還剩幾題
 * @returns {{ unit: number, hits: number, hp: number }}
 */
export function monsterHp(gradeId, kind, remaining) {
  const trait = /** @type {Record<string, {hp?: number}>} */ (B.traits)[kind];
  const hits = remaining >= 2 ? Math.max(trait?.hp ?? 1, hitsFor(remaining)) : 1;
  const unit = Math.round((/** @type {Record<string, number>} */ (B.hpUnit)[gradeId] ?? 50) * (/** @type {Record<string, number>} */ (B.kindMul)[kind] ?? 1));
  return { unit, hits, hp: hits * unit };
}

/** 一下的基本傷害：unit × 魔法等級 × 完美詠唱 × 隨機起伏 @param {number} unit @param {number} tier @param {boolean} perfect @param {() => number} [rand] */
export function rollDamage(unit, tier, perfect, rand = Math.random) {
  const j = B.damageJitter;
  return Math.round(unit * (B.tierMul[tier] ?? 1) * (perfect ? B.perfect.damageMul : 1) * (1 - j + rand() * j * 2));
}

/**
 * 打一般怪物的傷害
 * @param {{ unit: number, hp: number, maxHp: number, qLeft: number }} mon
 * @param {{ tier: number, perfect: boolean, double: boolean, ult: boolean, comboTech: boolean, shieldTrait?: boolean, rand?: () => number }} hit
 * @returns {{ dmg: number, shieldHit: boolean }}
 */
export function monsterDamage(mon, hit) {
  let dmg = rollDamage(mon.unit, hit.tier, hit.perfect, hit.rand) * (hit.double ? 2 : 1);
  const shieldHit = !!hit.shieldTrait && mon.hp === mon.maxHp;
  if (shieldHit) dmg = Math.round(dmg * B.shieldHitMul);
  if (hit.ult || hit.comboTech) dmg = Math.max(Math.round(mon.unit * B.ultMinUnits), mon.hp);
  else if (mon.qLeft <= 1) dmg = Math.max(dmg, mon.hp);          // 分給這隻的最後一題：一定打倒
  return { dmg, shieldHit };
}

/**
 * 打王：一題打掉幾格護盾、跳多少傷害
 * @param {string} gradeId
 * @param {number} shieldLeft 打之前剩幾格
 * @param {{ tier: number, perfect: boolean, double: boolean, ult: boolean, comboTech: boolean, rand?: () => number }} hit
 * @returns {{ shieldLeft: number, dmg: number }}
 */
export function bossDamage(gradeId, shieldLeft, hit) {
  let left = shieldLeft - 1;
  if ((hit.ult || hit.comboTech) && left > 1) left--;
  if (hit.double && left > 1) left--;
  const bu = Math.round((/** @type {Record<string, number>} */ (B.hpUnit)[gradeId] ?? 50) * B.bossUnitMul);
  const dmg = (shieldLeft - Math.max(0, left)) * rollDamage(bu, hit.tier, hit.perfect, hit.rand) * (hit.ult ? B.bossUltMul : 1);
  return { shieldLeft: left, dmg };
}

/** 跳字要拆成幾段 @param {number} tier @param {boolean} double @param {boolean} ult @param {boolean} comboTech */
export function segmentsFor(tier, double, ult, comboTech) {
  const S = B.segments;
  return ult ? S.ult : comboTech ? S.combo : Math.min(S.max, tier + S.perTierPlus + (double ? S.double : 0));
}

/** 完美詠唱的秒數 @param {boolean} isWord 應用題 @param {boolean} slowFlow 慢流發動過 */
export const perfectSecFor = (isWord, slowFlow) => (isWord ? B.perfect.wordSec : B.perfect.calcSec) * (slowFlow ? B.perfect.slowFlowMul : 1);

/**
 * 星星：答對率決定，有打完至少 1 星
 * @param {{ right: number, wrong: number, hp: number, cleared: boolean }} r cleared＝王的護盾打光（一般關卡填 true）
 */
export function starsFor({ right, wrong, hp, cleared }) {
  if (hp <= 0 || !cleared) return 0;
  const asked = right + wrong, acc = asked ? right / asked : 0;
  return acc >= B.stars.three ? 3 : acc >= B.stars.two ? 2 : 1;
}

/**
 * 學院練習的單元星星（第 12 批「要精熟才算通過」，2026-12-15）：題數決定最多拿得到幾顆，答對率要夠
 *   基礎 3 題：答對 6 成以上 ★；進階 5 題：答對 8 成以上 ★★；精熟 10 題：答對 9 成以上 ★★★
 *   沒到那一級就往下看（10 題答對 8 題＝★★、答對 6 題＝★）；firstRight＝第一次就選對的題數（回流第二次才對的不算）
 * @param {{ asked: number, firstRight: number, hp: number }} r
 */
export function practiceStars({ asked, firstRight, hp }) {
  if (hp <= 0 || !asked) return 0;
  const acc = firstRight / asked;
  if (asked >= 10 && acc >= 0.9) return 3;
  if (asked >= 5 && acc >= 0.8) return 2;
  return acc >= 0.6 ? 1 : 0;
}
/** 練幾題最多拿得到幾顆星（學院「一次練多少」的鈕上畫出來） */
export const practiceCap = (n) => (n >= 10 ? 3 : n >= 5 ? 2 : 1);

/**
 * 晶幣
 * @param {{ mode: string, stars: number, right: number, total: number }} r mode：stage／boss／practice／challenge／exam
 */
export function coinsFor({ mode, stars, right, total }) {
  const C = B.coins, L = B.coinLenMul;
  if (mode === "exam") return 0;
  if (mode === "challenge") return Math.min(C.challengeMax, right * C.challengePerRight);
  const lenMul = mode === "boss" ? L.boss : total >= 10 ? L.ten : total >= 5 ? L.five : L.other;
  return Math.round((mode === "practice" ? C.practiceBase + stars * C.practicePerStar : C.stageBase + stars * C.stagePerStar) * lenMul);
}
