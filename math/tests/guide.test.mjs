// 引導：功能一步一步開（src/guide.js，企劃書 8b.4）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { freshSave } from "../src/save.js";
import { giveEgg, petsOf, hatch } from "../src/pets.js";
import { isOpen, isNew, lockAt, newAt, nextStep, markSeen, syncGuide, LOCK_ART, LOCK_PAL } from "../src/guide.js";

const enrolled = () => Object.assign(freshSave(), { look: "girl", attr: "fire", seenIntro: true });

test("剛入學：只開主線、寵物；商店、宿舍、學院、委託、圖書館、溫室、鐘塔都鎖著", () => {
  const s = enrolled();
  giveEgg(s, "fire", { gift: true });
  assert.equal(lockAt(s, "toGarden"), null, "星芽花園（主線）不能鎖");
  assert.equal(lockAt(s, "well"), null);
  assert.equal(lockAt(s, "pets"), null);
  for (const b of ["b_shop", "b_dorm", "b_fire", "b_thunder", "quest", "board", "library", "b_greenhouse", "b_clock"]) assert.ok(lockAt(s, b), `${b} 應該鎖著`);
  assert.equal(nextStep(s).kind, "main");
  assert.equal(nextStep(s).target, "toGarden");
});

test("還沒入學：大廳另有強制引導，不顯示小鎖", () => {
  const s = freshSave();
  assert.equal(lockAt(s, "b_shop"), null);
  assert.equal(nextStep(s).target, "well");
});

test("打完星芽花園第 1 關：商店、宿舍開、亮新字；下一步先指商店；看過就不再是新的", () => {
  const s = enrolled(); giveEgg(s, "fire", { gift: true });
  s.stars["g1-1"] = 1;
  assert.equal(lockAt(s, "b_shop"), null);
  assert.ok(isNew(s, "shop") && isNew(s, "dorm"));
  assert.deepEqual([nextStep(s).kind, nextStep(s).target], ["new", "b_shop"]);
  markSeen(s, newAt(s, "b_shop").map((x) => x.id));
  assert.equal(isNew(s, "shop"), false);
  assert.equal(nextStep(s).target, "b_dorm");
  assert.ok(lockAt(s, "b_fire"), "學院還沒開");
});

test("第 2 關開學院、第 3 關開委託和圖書館、淨化星芽花園開溫室和鐘塔；Lv8 學院保底開", () => {
  const s = enrolled();
  s.stars["g1-2"] = 1; assert.ok(isOpen(s, "academy"));
  assert.ok(!isOpen(s, "library"));
  s.stars["g1-3"] = 1; assert.ok(isOpen(s, "library") && isOpen(s, "quest"));
  assert.ok(!isOpen(s, "clock"));
  s.stars["g1-boss"] = 1; assert.ok(isOpen(s, "greenhouse") && isOpen(s, "clock"));
  const t = enrolled(); t.lv = 8; assert.ok(isOpen(t, "academy"));
});

test("舊玩家：用過的功能不會被鎖、也不再教；看過的永遠開著", () => {
  const s = enrolled();
  s.owned = ["h_star"]; s.room = []; s.practice = { "big-0": 2 }; s.dex = { a: 1 }; s.plant = { base: 0 }; s.rank = 1;
  for (const b of ["b_shop", "b_dorm", "b_water", "library", "b_greenhouse", "b_clock"]) assert.equal(lockAt(s, b), null, `${b} 用過了不能鎖`);
  syncGuide(s);
  for (const id of ["shop", "dorm", "academy", "library", "greenhouse", "clock"]) assert.equal(isNew(s, id), false, `${id} 用過就不是新的`);
  const t = enrolled(); markSeen(t, ["shop"]);
  assert.equal(lockAt(t, "b_shop"), null, "看過的不會鎖回去");
});

test("蛋可以孵：沒有新功能時下一步指寵物；孵出來後商店教寵物食物", () => {
  const s = enrolled(); giveEgg(s, "fire", { gift: true });
  s.stars["g1-1"] = 1; markSeen(s, ["shop", "dorm"]);
  petsOf(s).eggs.fire = 10;
  assert.deepEqual([nextStep(s).kind, nextStep(s).target], ["egg", "pets"]);
  hatch(s, "fire");
  assert.ok(isNew(s, "food"));
  assert.deepEqual(newAt(s, "b_shop").map((x) => x.id), ["food"]);
  const t = enrolled(); giveEgg(t, "fire", { gift: true }); petsOf(t).eggs.fire = 10; hatch(t, "fire");
  assert.equal(isNew(t, "food"), false, "商店還沒開就先不教寵物食物");
});

test("Lv15 挑戰模式、Lv20 副屬性教一次；可以升階考核時指鐘塔", () => {
  const s = enrolled(); s.stars["g1-boss"] = 1; s.lv = 20;
  markSeen(s, ["shop", "dorm", "academy", "quest", "library", "greenhouse", "clock"]);
  assert.deepEqual(newAt(s, "b_clock").map((x) => x.id), ["challenge"]);
  assert.deepEqual(newAt(s, "well").map((x) => x.id), ["subattr"]);
  markSeen(s, ["challenge", "subattr"]);
  assert.equal(nextStep(s).kind, "exam");
  assert.equal(nextStep(s).target, "b_clock");
});

test("小鎖像素圖：每行一樣寬、顏色都有定義、外圈只用黑色", () => {
  const w = LOCK_ART[0].length;
  assert.ok(LOCK_ART.every((r) => r.length === w));
  assert.ok(Object.keys(LOCK_PAL).length <= 12);
  const at = (x, y) => LOCK_ART[y]?.[x] ?? ".";
  for (let y = 0; y < LOCK_ART.length; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y); if (c === ".") continue;
    assert.ok(LOCK_PAL[c], `沒有定義的顏色 ${c}`);
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === ".");
    if (edge) assert.equal(c, "K", `(${x},${y}) 外輪廓不是黑色`);
  }
});

test("審查補充：學院新開時箭頭指向還沒拿蛋的學院；壞掉的 flags.guide 不會讓大廳出錯", () => {
  const s = enrolled(); giveEgg(s, "fire", { gift: true });
  Object.assign(s.stars, { "g1-1": 1, "g1-2": 1 });
  markSeen(s, ["shop", "dorm"]);
  assert.deepEqual([nextStep(s).step, nextStep(s).target], ["academy", "b_water"], "火屬性已經有火的蛋，應該指水");
  const t = enrolled(); t.flags = { guide: { seen: { bad: 1 } } };
  assert.doesNotThrow(() => { syncGuide(t); lockAt(t, "b_shop"); nextStep(t); });
  const u = enrolled(); u.flags = { guide: true };
  assert.doesNotThrow(() => { syncGuide(u); markSeen(u, ["shop"]); });
  assert.ok(isOpen(u, "shop"));
});

test("引導上線前就打過關的老玩家：第一次回大廳，開著的功能直接算看過，不會一次亮一堆新字", async () => {
  const { freshSave } = await import("../src/save.js");
  const { adoptLegacy, isNew, nextStep } = await import("../src/guide.js");
  const s = freshSave();
  Object.assign(s, { attr: "fire", seenIntro: true, lv: 4 });
  s.stars["g1-1"] = 3; s.stars["g1-2"] = 2;
  assert.equal(adoptLegacy(s), true);
  assert.equal(isNew(s, "shop"), false);
  assert.equal(isNew(s, "academy"), false);
  assert.equal(nextStep(s).kind, "main");
  assert.equal(adoptLegacy(s), false, "只做一次");
});
