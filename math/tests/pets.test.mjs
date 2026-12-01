// 寵物（src/pets.js、fx/pets.js，企劃書 8b.1）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { freshSave } from "../src/save.js";
import { giveEgg, petAnswer, eggReady, hatch, addPetExp, formOf, feed, moodOf, petMagic, petsOf, HAPPY } from "../src/pets.js";
import { petFrame, eggFrame, PET_IDS } from "../fx/pets.js";
import { createAutoMagic } from "../src/battle/auto-magic.js";

test("寵物圖：五隻 × 三個樣子、五顆蛋都畫得出來，每張 12 色以內、會眨眼", () => {
  for (const id of PET_IDS) {
    for (const f of [0, 1, 2]) {
      const a = petFrame(id, f, "idle", 0), b = petFrame(id, f, "idle", 44 / 12), h = petFrame(id, f, "happy", 0.3);
      assert.ok(a.colors <= 12, `${id}${f} ${a.colors} 色`);
      assert.notDeepEqual(a.px, b.px, `${id}${f} 眨眼有變`);
      assert.notDeepEqual(a.px, h.px, `${id}${f} 開心有變`);
    }
    assert.ok(eggFrame(id, 0, { crack: 3 }).colors <= 12);
  }
});

test("蛋：頁頁送的第一顆什麼題目都算、答對 10 題可以孵；其他學院的蛋只算自己的單元", () => {
  const s = freshSave();
  giveEgg(s, "fire", { gift: true }); giveEgg(s, "water");
  for (let i = 0; i < 9; i++) petAnswer(s, "seq", true);
  assert.equal(eggReady(s, "fire"), false);
  const ev = petAnswer(s, "seq", true);
  assert.ok(ev.some((e) => e.kind === "eggReady" && e.pet === "fire"));
  assert.equal(petsOf(s).eggs.water, 0, "數量規律不是蒼流館的單元");
  petAnswer(s, "frac", true); petAnswer(s, "frac", false);
  assert.equal(petsOf(s).eggs.water, 1, "答錯不算");
  assert.ok(hatch(s, "fire"));
  assert.equal(petsOf(s).active, "fire", "第一隻自動帶出門");
  assert.equal(giveEgg(s, "fire"), false, "孵過的不會再給蛋");
});

test("寵物成長：Lv4 成長、Lv8 進化；餵食加經驗和心情，心情慢慢回到普通但不會更低", () => {
  const s = freshSave();
  giveEgg(s, "ice", { gift: true }); petsOf(s).eggs.ice = 10; hatch(s, "ice");
  let r = addPetExp(s, "ice", 200);
  assert.equal(formOf(petsOf(s).have.ice.lv), r.evolved ?? formOf(petsOf(s).have.ice.lv));
  assert.ok(petsOf(s).have.ice.lv >= 4);
  r = addPetExp(s, "ice", 5000);
  assert.equal(petsOf(s).have.ice.lv, 10);
  assert.equal(formOf(10), 2);
  const p = petsOf(s).have.ice;
  p.mood = 50; petsOf(s).food.cake = 1;
  assert.ok(feed(s, "ice", "cake"));
  assert.ok(moodOf(p) >= HAPPY);
  assert.equal(feed(s, "ice", "cake"), null, "沒有食物不能餵");
  assert.equal(moodOf(p, Date.now() + 100 * 3600e3), 50);
});

test("寵物放魔法：幼年只有第一招；成長兩招；進化每招多一次；開心第一招多一次；王戰 2 次", () => {
  const s = freshSave();
  giveEgg(s, "forest", { gift: true }); petsOf(s).eggs.forest = 10; hatch(s, "forest");
  const P = petsOf(s); P.have.forest.mood = 50;
  assert.deepEqual(petMagic(s, false), [{ b: "shape", uses: 1 }]);
  P.have.forest.lv = 4;
  assert.deepEqual(petMagic(s, true), [{ b: "shape", uses: 2 }, { b: "measure", uses: 2 }]);
  P.have.forest.lv = 8; P.have.forest.mood = 100; P.have.forest.moodAt = Date.now();
  assert.deepEqual(petMagic(s, false), [{ b: "shape", uses: 3 }, { b: "measure", uses: 2 }]);
  const auto = createAutoMagic(petMagic(s, false));
  assert.ok(auto.use("shield")); assert.ok(auto.use("slow"));
  assert.equal(auto.left("shield"), 2);
  P.active = null;
  assert.deepEqual(petMagic(s, false), [], "沒帶寵物就沒有分支魔法");
});

test("寵物動態：六個姿勢每格 12 色以內、只用自己色盤的顏色；畫布大小與腳底不跳；不認得的姿勢當待機", async () => {
  const { ART, PET_FRAMES } = await import("../fx/pets.js");
  const u32 = (hex) => { const n = parseInt(hex, 16); return ((0xff << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
  for (const id of PET_IDS) for (const form of [0, 1, 2]) {
    const pal = new Set(ART[id][form].pal.split(" ").map((s) => u32(s.slice(1))));
    pal.add(0xff000000);
    const ref = petFrame(id, form, "idle", 0);
    for (const pose of Object.keys(PET_FRAMES)) {
      const seen = new Set();
      for (let i = 0; i < PET_FRAMES[pose]; i++) {
        const f = petFrame(id, form, pose, i / 12);
        assert.ok(f.colors <= 12, `${id}${form} ${pose}#${i} ${f.colors} 色`);
        assert.deepEqual([f.w, f.h, f.ox, f.oy], [ref.w, ref.h, ref.ox, ref.oy], `${id}${form} ${pose} 大小、腳底固定`);
        for (const v of f.px) if (v) assert.ok(pal.has(v >>> 0), `${id}${form} ${pose} 有色盤外的顏色`);
        seen.add(f.px.join());
      }
      assert.ok(seen.size >= Math.min(4, PET_FRAMES[pose]), `${id}${form} ${pose} 要會動（${seen.size} 種格）`);
    }
    assert.deepEqual(petFrame(id, form, "dance", 1.5).px, petFrame(id, form, "idle", 1.5).px);
    // 戰鬥用的身體大小：跟原圖一樣，不會被雪花、火星抬高（頁頁站的高度、影子寬度用這個）
    const { petBox, PET_PAD_X, PET_PAD_TOP } = await import("../fx/pets.js");
    const box = petBox(id, form);
    assert.equal(box.bw, ref.w - PET_PAD_X * 2, `${id}${form} 身體寬`);
    assert.ok(box.top > 0 && box.top <= ref.oy - PET_PAD_TOP, `${id}${form} 頭頂高度 ${box.top}`);
    assert.deepEqual(petFrame(id, form, "idle", 0).px, petFrame(id, form, "idle", 120).px, `${id}${form} 長循環（120 秒）接得起來`);
  }
});
