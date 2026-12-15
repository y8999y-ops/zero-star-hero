// 第 12 批「學得會」：單元要精熟才算通過、頁頁分步驟講解、相似題、錯題題型多出現、題庫逐題標單元
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { MID, bankBranch, stepsOf } from "../src/questions/mid.js";
import { practiceStars, practiceCap } from "../src/battle/damage.js";
import { similarQuestion, buildArea, buildPractice } from "../src/practice.js";
import { seeded } from "../src/questions/pool.js";
import { freshSave } from "../src/save.js";

test("學院練習的星星：題數決定最多幾顆（基礎 ★、進階 ★★、精熟 ★★★），答對率要夠", () => {
  const st = (asked, firstRight, hp = 3) => practiceStars({ asked, firstRight, hp });
  assert.equal(st(3, 3), 1, "3 題全對也只有 1 顆");
  assert.equal(st(3, 2), 1);
  assert.equal(st(3, 1), 0);
  assert.equal(st(5, 5), 2);
  assert.equal(st(5, 4), 2);
  assert.equal(st(5, 3), 1);
  assert.equal(st(10, 10), 3);
  assert.equal(st(10, 9), 3, "精熟可以錯 1 題");
  assert.equal(st(10, 8), 2);
  assert.equal(st(10, 6), 1);
  assert.equal(st(10, 5), 0);
  assert.equal(st(10, 10, 0), 0, "魔力用完沒有星星");
  assert.deepEqual([3, 5, 10].map(practiceCap), [1, 2, 3]);
});

test("十個單元的每一種題目都有分步驟講解，最後一步有答案", () => {
  const rnd = seeded(20261215);
  for (const b of Object.keys(MID)) for (const hard of [false, true]) for (let i = 0; i < 400; i++) {
    const q = MID[b](rnd, hard);
    assert.ok(Array.isArray(q.steps) && q.steps.length >= 1, `${b} ${q.text} 有 steps`);
    assert.ok(q.steps.length <= 10, `${b} ${q.text} 步驟不要太多（${q.steps.length}）`);
    assert.ok(q.steps.at(-1).includes(String(q.answer)), `${b} ${q.text}：最後一步「${q.steps.at(-1)}」要有答案 ${q.answer}`);
    assert.ok(!q.steps.some((s) => /undefined|NaN|null/.test(s)), `${b} ${q.text}：步驟壞掉 ${q.steps.join(" / ")}`);
  }
});

test("面積與角度：不再出三角形內角和（五年級才教），改成平角、直角", () => {
  const rnd = seeded(7);
  for (let i = 0; i < 2000; i++) {
    const q = MID.shape(rnd, true);
    assert.ok(!/三角形的兩個角/.test(q.text), q.text);
  }
});

test("概數：題目的數字本來就不是整數位；選項都取到那一位（沒有只差 1 的）", () => {
  const rnd = seeded(11);
  for (let i = 0; i < 2000; i++) {
    const q = MID.round(rnd, i % 2 === 1);
    const m = q.text.match(/^([\d,]+) 四捨五入到(十|百|千|萬)位是？$/);
    if (!m) continue;                         // 先估再算的題目
    const n = Number(m[1].replace(/,/g, "")), k = { 十: 10, 百: 100, 千: 1000, 萬: 10000 }[m[2]];
    assert.notEqual(n % k, 0, `${q.text} 本來就是整${m[2]}`);
    for (const w of q.wrong) assert.equal(Number(String(w).replace(/,/g, "")) % k, 0, `${q.text} 的選項 ${w}`);
    assert.ok(q.wrong.length >= 3, `${q.text} 至少三個錯的選項`);
  }
});

test("相似題：算式題同一個單元、同樣難度；應用題換一題同單元的；認不得的題型回傳 null", async () => {
  const q1 = await similarQuestion({ typeKey: "mul-h", branch: "mul", grade: "g34", text: "12 × 34 ＝ ？" });
  assert.equal(q1.branch, "mul");
  assert.equal(q1.typeKey, "mul-h");
  assert.ok(q1.options.map(String).includes(String(q1.answer)));
  const q2 = await similarQuestion({ typeKey: "bank:measure", branch: "measure", grade: "g34", text: "" });
  assert.equal(q2.branch, "measure");
  assert.ok(Array.isArray(q2.steps) && q2.steps.length >= 1);
  assert.equal(await similarQuestion({ typeKey: "???", branch: "???" }), null);
});

test("主線的關卡：錯題本裡最近答錯的題型，10 題拿 2 格、5 題拿 1 格出現（考核不會）", async () => {
  const s = freshSave();
  s.review = { "frac-e": { left: 3, at: 2 }, "seq-h": { left: 3, at: 3 }, "dec-e": { left: 2, at: 1 } };
  const ten = await buildArea(s, "g1", 0, 10, false, false);
  assert.equal(ten.filter((q) => q.typeKey === "seq-h").length, 1);
  assert.equal(ten.filter((q) => q.typeKey === "frac-e").length, 1);
  assert.equal(ten.filter((q) => q.typeKey === "dec-e").length, 0, "只拿最近的兩個");
  assert.ok(ten.filter((q) => q.fromReview).length >= 2);
  const five = await buildArea(s, "g1", 0, 5, false, false);
  assert.equal(five.filter((q) => q.typeKey === "seq-h").length, 1);
  const exam = await buildArea(s, "g1", 0, 10, false, true);
  assert.equal(exam.filter((q) => q.typeKey === "seq-h").length, 0);
});

test("題庫應用題的講解切成步驟，最後一步有答案", () => {
  assert.deepEqual(stepsOf("先算 3×4＝12；再加 5，12＋5＝17", 17, "顆"), ["先算 3×4＝12", "再加 5，12＋5＝17"]);
  assert.deepEqual(stepsOf("每盒 6 顆", 30, "顆"), ["每盒 6 顆", "答案 30 顆"]);
  assert.deepEqual(stepsOf(["a", "b"], 1), ["a", "b"]);
});

test("題庫：中年級用到的應用題都逐題標了單元（mid），不再用關鍵字猜", () => {
  for (const g of ["g2", "g34"]) {
    const list = JSON.parse(fs.readFileSync(new URL(`../data/questions/built/${g}.json`, import.meta.url), "utf8"));
    for (const q of list) {
      assert.ok("mid" in q, `${q.id} 要有 mid`);
      assert.ok(q.mid === null || q.mid in MID, `${q.id} 的 mid「${q.mid}」不是十個單元之一`);
      assert.equal(bankBranch(q), q.mid);
    }
  }
});

test("一場練習裡同一題應用題不會出現兩次", async () => {
  for (const b of Object.keys(MID)) for (let k = 0; k < 20; k++) {
    const qs = await buildPractice(freshSave(), b, 0, 10);
    const ids = qs.filter((q) => q.id).map((q) => q.id);
    assert.equal(new Set(ids).size, ids.length, `${b}：${ids.join("、")}`);
  }
});
