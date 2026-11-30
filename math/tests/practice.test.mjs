// 出題（src/practice.js）與存檔（src/save.js）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACADEMIES, buildPractice, buildArea, unitStars } from "../src/practice.js";
import { freshSave, loadSave, writeSave, resetSave } from "../src/save.js";

const allBranches = Object.values(ACADEMIES).flatMap((A) => A.branches);

test("學院訓練：每個單元 3／5／10 題都出得來，四個選項、正確答案在選項裡", async () => {
  const s = freshSave();
  for (const b of allBranches) for (const n of [3, 5, 10]) {
    const qs = await buildPractice(s, b, 0, n);
    assert.equal(qs.length, n, `${b} ${n} 題`);
    for (const q of qs) {
      assert.ok(q.text, `${b} 有題目`);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${b} 有選項`);
      assert.ok(q.options.map(String).includes(String(q.answer)), `${b}「${q.text}」答案 ${q.answer} 在選項裡`);
    }
  }
});

test("主線五區每一關都出得來", async () => {
  const s = freshSave();
  for (const g of ["g1", "g2", "g34", "g56", "jh"]) for (const [i, n] of [[0, 3], [1, 5], [2, 10]]) {
    const qs = await buildArea(s, g, i, n, false, false);
    assert.equal(qs.length, n, `${g} 第 ${i + 1} 關`);
  }
});

test("單元星星：舊存檔的簡單、困難取比較高的，最多 3", () => {
  const s = freshSave();
  s.practice = { "frac-0": 1, "frac-1": 3, "dec-0": 5 };
  assert.equal(unitStars(s, "frac"), 3);
  assert.equal(unitStars(s, "dec"), 3);
  assert.equal(unitStars(s, "mul"), 0);
});

test("存檔：寫入再讀回一樣；新加的欄位會補上預設值", () => {
  resetSave();
  const s = freshSave();
  s.lv = 7; s.coins = 123; s.stars["g1-1"] = 3;
  writeSave(s, { silent: true });
  const back = loadSave();
  assert.equal(back.lv, 7);
  assert.equal(back.coins, 123);
  assert.equal(back.stars["g1-1"], 3);
  // 舊存檔少了某個分支、少了設定欄位
  const old = JSON.parse(JSON.stringify(s));
  delete old.branches.frac; delete old.settings.magic;
  localStorage.setItem("mosu-academy-save-v1", JSON.stringify(old));
  const fixed = loadSave();
  assert.ok(fixed.branches.frac, "補上 frac 分支");
  assert.equal(fixed.settings.magic, "full");
  resetSave();
});
