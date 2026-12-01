// 寵物（企劃書 8b.1）：蛋、孵化、等級與進化、心情、食物、戰鬥時放的分支魔法。只改存檔資料，畫面由呼叫的人處理。
// 存檔 s.pets = { eggs: { 學院: 已答對幾題 }, have: { 學院: { lv, exp, mood, moodAt } }, active: 學院 | null, food: { 食物: 個數 }, gift: true }

import { ACADEMIES } from "./practice.js";
import { BRANCH_MAGIC } from "./battle/branch-magic.js";
import { questTick } from "./world/island-life.js";

export const PET = {
  fire: { names: ["焰尾狐", "雙焰狐", "四焰狐"], line: "尾巴是一團小火，開心的時候火會燒得更旺。" },
  water: { names: ["泡泡海豹", "半月海豹", "潮冠海豹"], line: "頭上頂著一顆水泡，背上的月牙花紋每長大一次就多一個。" },
  ice: { names: ["霜絨企鵝", "霜冠企鵝", "冰晶企鵝"], line: "毛茸茸的，頭上的冰冠會越長越高。" },
  forest: { names: ["芽芽龜", "葉殼龜", "森塔龜"], line: "龜殼是一格一格的六角形，殼上的小芽會長成一棵樹。" },
  thunder: { names: ["雷紋貓", "雙紋雷貓", "雷雲貓"], line: "尾巴是一道閃電，背上的條紋一圈一圈很有規律。" },
};
export const FORM_LV = [1, 4, 8];             // 幾級變成長、進化
export const MAX_PET_LV = 10;
export const EGG_NEED = { gift: 10, other: 30 };   // 孵化要答對幾題（頁頁送的第一顆比較快）
export const FOODS = [
  { id: "cookie", name: "數字餅乾", price: 10, exp: 10, mood: 25 },
  { id: "jelly", name: "星星果凍", price: 25, exp: 30, mood: 35 },
  { id: "cake", name: "魔力蛋糕", price: 50, exp: 70, mood: 50 },
];
export const HAPPY = 80;                      // 心情幾分以上算開心（第一招多放一次）

export const petsOf = (s) => (s.pets ??= { eggs: {}, have: {}, active: null, food: {} });
export const petName = (id, lv) => PET[id].names[formOf(lv)];
export const formOf = (lv) => (lv >= FORM_LV[2] ? 2 : lv >= FORM_LV[1] ? 1 : 0);
export const petExpNext = (lv) => 20 + lv * 15;
export const eggNeed = (s, id) => (petsOf(s).giftId === id ? EGG_NEED.gift : EGG_NEED.other);
/** 現在的心情：吃東西會開心；開心會慢慢回到 50（普通），不會再往下掉（不懲罰） */
export function moodOf(p, now = Date.now()) {
  const m = p.mood ?? 50;
  if (m <= 50) return 50;
  return Math.max(50, Math.round(m - ((now - (p.moodAt ?? now)) / 3600e3) * 5));
}

/** 拿到一顆蛋（已經有了就不重複） */
export function giveEgg(s, id, { gift = false } = {}) {
  const P = petsOf(s);
  if (P.have[id] || P.eggs[id] != null) return false;
  P.eggs[id] = 0;
  if (gift) P.giftId = id;
  return true;
}
export const eggReady = (s, id) => petsOf(s).eggs[id] != null && petsOf(s).eggs[id] >= eggNeed(s, id);

/** 孵化：蛋 → 寵物 Lv1；第一隻自動帶出門 */
export function hatch(s, id) {
  const P = petsOf(s);
  if (!eggReady(s, id)) return false;
  delete P.eggs[id];
  P.have[id] = { lv: 1, exp: 0, mood: 80, moodAt: Date.now() };
  P.active ??= id;
  return true;
}

/** 加寵物經驗；回傳 { ups: 升到的等級[], evolved: 變成第幾個樣子 | null } */
export function addPetExp(s, id, n) {
  const p = petsOf(s).have[id];
  if (!p) return { ups: [], evolved: null };
  const f0 = formOf(p.lv), ups = [];
  p.exp += n;
  while (p.lv < MAX_PET_LV && p.exp >= petExpNext(p.lv)) { p.exp -= petExpNext(p.lv); p.lv++; ups.push(p.lv); }
  if (p.lv >= MAX_PET_LV) p.exp = 0;
  const f1 = formOf(p.lv);
  return { ups, evolved: f1 > f0 ? f1 : null };
}

/** 餵食：用掉一個食物，加經驗、心情變好 */
export function feed(s, id, foodId) {
  const P = petsOf(s), p = P.have[id], f = FOODS.find((x) => x.id === foodId);
  if (!p || !f || !(P.food[foodId] > 0)) return null;
  P.food[foodId]--;
  p.mood = Math.min(100, moodOf(p) + f.mood); p.moodAt = Date.now();
  questTick(s, "feed");                         // 每日委託「餵寵物吃一次東西」
  return { ...addPetExp(s, id, f.exp), food: f };
}

/** 答對一題：那個單元所屬學院的蛋長大一點（第一顆蛋什麼題目都算）、帶出門的寵物得經驗。回傳 events（給結算畫面） */
export function petAnswer(s, branch, ok) {
  const P = petsOf(s), events = [];
  if (!ok) return events;
  for (const [id, A] of Object.entries(ACADEMIES)) {
    if (P.eggs[id] == null || !(A.branches.includes(branch) || P.giftId === id)) continue;   // 頁頁送的第一顆：答對什麼題目都算
    const before = eggReady(s, id);
    P.eggs[id]++;
    if (!before && eggReady(s, id)) events.push({ kind: "eggReady", pet: id });
  }
  if (P.active && P.have[P.active]) {
    const r = addPetExp(s, P.active, 3);
    if (r.ups.length) events.push({ kind: "petLv", pet: P.active, lv: r.ups.at(-1) });
    if (r.evolved != null) events.push({ kind: "petEvolve", pet: P.active, form: r.evolved });
  }
  return events;
}

/** 這隻寵物會的招式：學院兩個單元的分支魔法；幼年只會第一招，成長學會第二招 */
export function petSkills(id, lv) {
  const [a, b] = ACADEMIES[id].branches;
  return formOf(lv) >= 1 ? [a, b] : [a];
}
/** 這場戰鬥帶出門的寵物能放的魔法：[{ b: 單元, uses }]。一般 1 次、王戰 2 次；進化後每招多 1 次；開心時第一招多 1 次 */
export function petMagic(s, boss, per = { battle: 1, boss: 2 }) {
  const P = petsOf(s), id = P.active, p = id && P.have[id];
  if (!p) return [];
  const base = (boss ? per.boss : per.battle) + (formOf(p.lv) === 2 ? 1 : 0);
  return petSkills(id, p.lv).map((b, i) => ({ b, uses: base + (i === 0 && moodOf(p) >= HAPPY ? 1 : 0) }));
}
export const skillName = (b) => BRANCH_MAGIC[b]?.name ?? "";
export const skillDesc = (b) => BRANCH_MAGIC[b]?.desc ?? "";
