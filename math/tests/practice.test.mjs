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

test("介面動畫、畫面晃動：沒選過的人照裝置系統；舊存檔寫死的預設不算選過；自己選的留著", async () => {
  const { migrateSave, freshSave } = await import("../src/save.js");
  const motion = (settings) => migrateSave({ ver: 3, settings }).settings.motion;
  assert.equal(freshSave().settings.motion, "auto");
  assert.equal(motion({}), "auto");
  assert.equal(motion({ motion: "full" }), "auto", "2026-12-23 以前的 full 是寫死的預設");
  assert.equal(motion({ motion: "less" }), "less");
  assert.equal(motion({ motion: "on" }), "on");
  const shake = (settings) => migrateSave({ ver: 3, settings }).settings.shake;
  assert.equal(freshSave().settings.shake, "auto");
  assert.equal(shake({}), "auto");
  assert.equal(shake({ shake: true }), "auto", "2026-12-23 以前的 true 是寫死的預設");
  assert.equal(shake({ shake: false }), false);
  assert.equal(shake({ shake: "on" }), "on");
});

test("存檔版本升級：第 1 版 → 最新版（訓練星星合併、限時設定拿掉、欄位補齊）", async () => {
  const { migrateSave, SAVE_VERSION } = await import("../src/save.js");
  const old = { ver: 1, lv: 5, coins: 40, practice: { "frac-0": 1, "frac-1": 3, "dec-1": 2, "mul-0": 2 }, settings: { timer: true, timerEase: "loose", music: 30 }, branches: { frac: { recent: [], best: 3 } } };
  const m = migrateSave(old);
  assert.equal(m.ver, SAVE_VERSION);
  assert.deepEqual(m.practice, { "frac-0": 3, "dec-0": 2, "mul-0": 2 });
  assert.equal(m.settings.timer, undefined);
  assert.equal(m.settings.music, 30);
  assert.equal(m.lv, 5);
  assert.ok(m.branches.seq, "補上沒有的分支");
  assert.equal(m.branches.frac.best, 2, "舊 ★3 → 新 ★2（星星改 3 顆）");
  assert.equal(old.practice["frac-1"], 3, "不改到原本的物件");
  // 沒有版本號的很舊存檔、空的存檔
  assert.equal(migrateSave({ lv: 2 }).ver, SAVE_VERSION);
  assert.equal(migrateSave(null).lv, 1);
  // 已經是最新版就不動
  const cur = migrateSave(m);
  assert.deepEqual(cur.practice, m.practice);
});

test("成長簡化：單元星星 3 顆、頁頁跟著總星數、魔法華麗度跟著等級", async () => {
  const { branchStars, pagePageLevel, totalStars, bookChapters, addExp } = await import("../src/growth.js");
  const { magicLevel } = await import("../src/data.js");
  const { freshSave } = await import("../src/save.js");
  const r = (n, ok) => Array.from({ length: n }, (_, i) => ({ ok: i < ok, sec: 30 }));
  assert.equal(branchStars(r(4, 4)), 0, "不到 5 題沒有星");
  assert.equal(branchStars(r(5, 3)), 1);
  assert.equal(branchStars(r(9, 9)), 1, "不到 10 題最多 ★1");
  assert.equal(branchStars(r(10, 8)), 2);
  assert.equal(branchStars(r(19, 19)), 2, "不到 20 題最多 ★2");
  assert.equal(branchStars(r(20, 18)), 3, "20 題 90%，慢慢算也可以");
  const s = freshSave();
  assert.equal(pagePageLevel(s), 0);
  ["big", "mul", "div"].forEach((b) => (s.branches[b].best = 1));
  assert.equal(totalStars(s), 3);
  assert.equal(pagePageLevel(s), 1);
  Object.values(s.branches).forEach((b) => (b.best = 2));
  assert.equal(pagePageLevel(s), 3, "總星數 20 → 魔導書");
  assert.equal(bookChapters(s), 0);
  assert.deepEqual([1, 5, 12, 20, 25, 30].map(magicLevel), [1, 2, 3, 4, 5, 5]);
  const c0 = s.crystals.fire = 0; s.attr = "fire";
  addExp(s, 400);
  assert.equal(s.crystals.fire, c0, "升級不再給數晶點數");
});
