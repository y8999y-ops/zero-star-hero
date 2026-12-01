// 第 11 批「穩穩的每一天」：每日委託池、錯題本存答案、當地日期
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { freshSave } from "../src/save.js";
import { giveEgg, hatch, petsOf, feed } from "../src/pets.js";
import { QUEST_POOL, pickQuests, todayQuests, daily, riddleFor, questTick, questFromResult, today } from "../src/world/island-life.js";
import { recordAnswer, REVIEW_MAX } from "../src/growth.js";
import { localDate, daysAgo } from "../src/today.js";

const enrolled = () => Object.assign(freshSave(), { look: "girl", attr: "fire", seenIntro: true });
/** 打完星芽花園三關（委託、圖書館、學院、商店、宿舍都開了） */
const midGame = () => { const s = enrolled(); giveEgg(s, "fire", { gift: true }); s.stars["g1-1"] = 2; s.stars["g1-2"] = 2; s.stars["g1-3"] = 2; return s; };
const BY = Object.fromEntries(QUEST_POOL.map((q) => [q.id, q]));

test("委託池有 10～14 種，id 不重複", () => {
  assert.ok(QUEST_POOL.length >= 10 && QUEST_POOL.length <= 14, `現在 ${QUEST_POOL.length} 種`);
  assert.equal(new Set(QUEST_POOL.map((q) => q.id)).size, QUEST_POOL.length);
});

test("同一天抽到的固定、三個種類不重複；換一天會換", () => {
  const s = midGame();
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const date = `2026-12-${String((i % 28) + 1).padStart(2, "0")}`;
    const a = pickQuests(s, date), b = pickQuests(s, date);
    assert.deepEqual(a, b, `${date} 抽兩次要一樣`);
    assert.equal(a.length, 3);
    assert.equal(new Set(a.map((id) => BY[id].kind)).size, 3, `${date} 種類重複：${a}`);
    seen.add(a.join(","));
  }
  assert.ok(seen.size > 5, "每天應該不太一樣");
});

test("todayQuests 第一次抽好就記在存檔，同一天中途開了新功能也不會換", () => {
  const s = midGame();
  const a = todayQuests(s).map((q) => q.id);
  assert.deepEqual(daily(s).quests, a);
  s.lv = 30; hatch(s, "fire");
  assert.deepEqual(todayQuests(s).map((q) => q.id), a);
});

test("還沒開的功能不會抽到：沒寵物不抽餵食、帶寵物；沒錯題不抽錯題；Lv15 前不抽挑戰", () => {
  const s = midGame();
  s.review = {};
  for (let i = 1; i <= 28; i++) {
    const ids = pickQuests(s, `2027-01-${String(i).padStart(2, "0")}`);
    for (const id of ["feed", "petfight", "review2", "chal5"]) assert.ok(!ids.includes(id), `${id} 不該抽到（${ids}）`);
  }
  // 剛入學（星芽花園都沒打）：學院、圖書館、宿舍也不抽
  const s0 = enrolled(); giveEgg(s0, "fire", { gift: true });
  for (let i = 1; i <= 28; i++) {
    const ids = pickQuests(s0, `2027-02-${String(i).padStart(2, "0")}`);
    for (const id of ["practice", "lesson", "dorm"]) assert.ok(!ids.includes(id), `${id} 不該抽到`);
  }
  // 都開了：每一種至少有一天會抽到
  const all = midGame(); all.lv = 20; petsOf(all).eggs.fire = 99; hatch(all, "fire"); petsOf(all).food.cookie = 1;
  all.review = { "big-e": { left: 3, sample: "1+1", at: 1 } };
  const got = new Set();
  for (let i = 0; i < 200; i++) for (const id of pickQuests(all, `d${i}`)) got.add(id);
  assert.deepEqual([...got].sort(), QUEST_POOL.map((q) => q.id).sort());
});

test("委託進度會動：答題、錯題、餵食、連擊、星星、帶寵物、挑戰", () => {
  const s = midGame(); s.lv = 20; petsOf(s).eggs.fire = 99; hatch(s, "fire"); petsOf(s).food.cookie = 2;
  const q = { branch: "big", typeKey: "big-e", text: "1,000 － 678 ＝ ？", answer: "322", explain: "直式" };
  recordAnswer(s, q, false, 3, "332");
  for (let i = 0; i < 10; i++) recordAnswer(s, q, true, 3, "322");
  assert.equal(BY.ok10.cur(s), 10);
  assert.equal(BY.review2.cur(s), 3, "錯題本的題型答對 3 次才移出，每次都算");
  feed(s, "fire", "cookie");
  assert.equal(BY.feed.cur(s), 1);
  questFromResult(s, { mode: "stage", best: 6, stars: 2, hp: 3, right: 6 });
  assert.equal(BY.combo5.cur(s), 6);
  assert.equal(BY.star2.cur(s), 1);
  assert.equal(BY.petfight.cur(s), 1);
  const r = { mode: "stage", best: 2, stars: 3, hp: 1, right: 3 };
  questFromResult(s, r); questFromResult(s, r);
  assert.equal(BY.star2.cur(s), 2, "同一場只記一次");
  assert.equal(BY.combo5.cur(s), 6, "連擊記最好的一次");
  questFromResult(s, { mode: "challenge", best: 8, right: 8, hp: 0 });
  assert.equal(BY.chal5.cur(s), 8);
  questTick(s, "inkOk"); questTick(s, "inkOk");
  assert.equal(BY.ink2.cur(s), 2);
});

test("錯題本：存答案、你選的、講解；每個題型 1 筆、最多 60 個題型", () => {
  const s = enrolled();
  recordAnswer(s, { branch: "frac", typeKey: "frac-e", text: "4/10 － 1/10 ＝ ？", answer: "3/10", explain: "分母一樣，分子相減" }, false, 2, "3/20");
  assert.deepEqual(
    (({ answer, pick, explain, left }) => ({ answer, pick, explain, left }))(s.review["frac-e"]),
    { answer: "3/10", pick: "3/20", explain: "分母一樣，分子相減", left: 3 });
  // 時間到了沒有選、題目沒有講解
  recordAnswer(s, { branch: "seq", typeKey: "seq-e", text: "1,2,3,?", answer: 4 }, false, 9, undefined);
  assert.equal(s.review["seq-e"].pick, null);
  assert.equal(s.review["seq-e"].explain, null);
  assert.equal(s.review["seq-e"].answer, "4");
  // 有 steps（分步驟講解）就存陣列
  recordAnswer(s, { branch: "mul", typeKey: "mul-e", text: "12×3", answer: "36", steps: ["10×3＝30", "2×3＝6", "30＋6＝36"] }, false, 2, "33");
  assert.deepEqual(s.review["mul-e"].explain, ["10×3＝30", "2×3＝6", "30＋6＝36"]);
  // 同題型再錯一次：只留最新那一題
  recordAnswer(s, { branch: "frac", typeKey: "frac-e", text: "2/5 ＋ 1/5 ＝ ？", answer: "3/5" }, false, 2, "3/10");
  assert.equal(Object.keys(s.review).filter((k) => k === "frac-e").length, 1);
  assert.equal(s.review["frac-e"].sample, "2/5 ＋ 1/5 ＝ ？");
  // 上限：舊存檔沒有 at 的先被拿掉
  s.review = {};
  for (let i = 0; i < 10; i++) s.review[`old-${i}`] = { left: 3, sample: "舊的" };
  for (let i = 0; i < REVIEW_MAX + 15; i++) recordAnswer(s, { branch: "big", typeKey: `t-${i}`, text: `第 ${i} 題`, answer: "1", explain: "x".repeat(2000) }, false, 1, "2");
  assert.equal(Object.keys(s.review).length, REVIEW_MAX);
  assert.ok(!Object.keys(s.review).some((k) => k.startsWith("old-")));
  assert.ok(s.review[`t-${REVIEW_MAX + 14}`], "最新的一定在");
  assert.ok(s.review["t-0"] == null, "最舊的拿掉了");
  assert.ok(s.review[`t-${REVIEW_MAX + 14}`].explain.length <= 300, "講解太長要裁掉");
  assert.ok(JSON.stringify(s.review).length < 40000, "錯題本不要太大");
});

test("日期用當地時間：台灣早上 7 點半（世界時間前一天 23:30）算今天", () => {
  const tz = process.env.TZ;
  try {
    process.env.TZ = "Asia/Taipei";
    const morning = new Date("2026-12-01T23:30:00Z");      // 台灣 12/2 早上 7:30
    assert.equal(localDate(morning), "2026-12-02");
    assert.equal(daysAgo(1, morning), "2026-12-01");
    assert.equal(daysAgo(29, morning), "2026-11-03");
    assert.equal(today(), localDate());
    const s = enrolled();
    recordAnswer(s, { branch: "big", typeKey: "big-e", text: "1+1", answer: "2" }, true, 1, "2");
    assert.ok(s.diary[localDate()], "成長日記記在當地的今天");
    assert.equal(daily(s).date, localDate());
  } finally {
    if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz;
  }
});

test("墨水小點：中年級簡單題，同一天固定，四個選項不重複、含答案", () => {
  const s = enrolled();
  for (const id of ["ink0", "ink1", "ink2"]) {
    const a = riddleFor(s, { id }), b = riddleFor(s, { id });
    assert.deepEqual(a, b);
    assert.equal(a.options.length, 4);
    assert.equal(new Set(a.options).size, 4);
    assert.ok(a.options.includes(a.answer));
    assert.ok(typeof a.answer === "string" && a.text.length > 0);
  }
});

test("墨水小點：很多個小點都有四個不重複的選項（分數題也一樣）", () => {
  const s = enrolled();
  for (let i = 0; i < 1500; i++) {
    const q = riddleFor(s, { id: `many${i}` });
    assert.equal(new Set(q.options).size, 4, `${q.text} → ${q.options}`);
    assert.ok(q.options.includes(q.answer));
  }
});

test("結算記委託：考核、挑戰、輸掉的不算 2 星；換一天進度重來", () => {
  const s = midGame();
  questFromResult(s, { mode: "exam", best: 3, stars: 3, hp: 3, right: 9, passed: true });
  questFromResult(s, { mode: "stage", best: 1, stars: 2, hp: 0, right: 2 });
  assert.equal(BY.star2.cur(s), 0);
  questTick(s, "inkOk");
  daily(s).date = "2000-01-01";
  assert.equal(BY.ink2.cur(daily(s) && s), 0, "新的一天從 0 開始");
  assert.ok(Array.isArray(todayQuests(s)) && daily(s).quests.length === 3);
});
