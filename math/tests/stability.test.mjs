// 第 11 批「穩穩的每一天」B 線：前端穩定與操作（錯誤小視窗、返回鍵、學院選單的小鎖、原生 confirm、小修）
// 這些大多跟畫面有關，Node 裡沒有 DOM → 能跑的跑規則，其他檢查原始碼有沒有接好（截圖另外驗證）。
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { freshSave } from "../src/save.js";
import { giveEgg } from "../src/pets.js";
import { STEPS, lockAt } from "../src/guide.js";
import { GRADES } from "../src/data.js";
import { evenChoices } from "../src/world/talk.js";

const src = (p) => fs.readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const enrolled = () => Object.assign(freshSave(), { look: "girl", attr: "fire", seenIntro: true });

test("遊戲裡不再用瀏覽器的 confirm()（改用 confirmBox）", () => {
  for (const f of ["src/scenes/map.js", "src/scenes/settings.js", "src/battle/battle.js", "src/main.js"]) {
    assert.doesNotMatch(src(f).replace(/\/\/.*$/gm, ""), /(^|[^.\w])confirm\(/m, `${f} 還有 confirm()`);
  }
});

test("學院選單：照大廳的小鎖鎖區域（不能從選單繞過去）、有回大廳", () => {
  const map = src("src/scenes/map.js");
  assert.match(map, /回大廳/);
  assert.match(map, /lockAt\(/);
  // 選單用的建築 id 要真的是 guide.js 會鎖的地方（改了 guide 的 id 這裡會發現）
  const places = [...map.matchAll(/(g2|g34|g56|jh): "([a-z_]+)"/g)].map((m) => m[2]);
  assert.ok(places.length >= 4);
  const s = enrolled(); giveEgg(s, "fire", { gift: true });
  for (const p of places) assert.ok(lockAt(s, p), `剛入學時 ${p} 應該鎖著（選單的區域也要鎖）`);
  s.stars = { "g1-1": 3, "g1-2": 3, "g1-3": 3, "g1-boss": 3 };
  for (const p of places) assert.equal(lockAt(s, p), null, `淨化星芽花園以後 ${p} 要開`);
});

test("分晶溫室的教學寫的是實際的年級（四年級下），不是五、六年級", () => {
  const gh = STEPS.find((x) => x.id === "greenhouse");
  assert.ok(gh.teach.join("").includes(GRADES.g56.name));
  assert.doesNotMatch(gh.teach.join(""), /五、六年級/);
});

test("心理測驗、心情題的選項同色（talk 的 even）", () => {
  const c = evenChoices(["很開心", "有點緊張"]);
  assert.equal(c.even, true);
  assert.deepEqual([...c], ["很開心", "有點緊張"]);
  assert.match(src("src/world/talk.js"), /k === 0 && !even/);
  assert.equal((src("src/scenes/resonance.js").match(/even: true/g) ?? []).length, 2, "共鳴之井兩個 say 都要同色");
});

test("全域錯誤處理、返回鍵、Esc 都有接", () => {
  const m = src("src/main.js");
  for (const k of ["unhandledrejection", "addEventListener(\"error\"", "popstate", "Escape", "/api/client-error", "哎呀，出了一點問題", "回大廳", "重新整理"]) assert.ok(m.includes(k), `main.js 少了 ${k}`);
  assert.match(src("src/platform.js"), /backButton/);
  const b = src("src/battle/battle.js");
  assert.match(b, /backHook/);
  assert.match(b, /要離開戰鬥嗎/);
});

test("戰鬥：recordAnswer 傳玩家選的答案（回流照第一次選的記）、打贏擺勝利姿勢、寵物開心", () => {
  const b = src("src/battle/battle.js");
  assert.match(b, /const firstOk = result\.ok && result\.firstWrong == null/);
  assert.match(b, /const firstPick = firstOk \? result\.pick : result\.firstWrong \?\? result\.pick/);
  assert.match(b, /recordAnswer\(s, q, firstOk, sec, firstPick\)/);
  assert.match(b, /firstWrong = o;/);
  assert.match(b, /stage\.win = true/);
  assert.match(b, /combo % 5 === 0\) stage\.petHappy/);
  assert.match(src("src/battle/stage.js"), /petHappy\(\)/);
});

test("答對答錯的按鈕有 ✔／✖", () => {
  const css = src("style.css");
  assert.match(css, /\.btn\.answer\.right::after[^}]*\}[\s\S]*content: "✔"/);
  assert.match(css, /content: "✖"/);
});

test("返回鍵：fixed 的視窗底（.cloudback）也要算看得到；離開畫面時停掉戰鬥迴圈", () => {
  const main = src("src/main.js").replace(/\/\/.*$/gm, "");
  // offsetParent 對 position: fixed 的元素永遠是 null：用它判斷「看得到」會漏掉委託、寵物、戰鬥選項這些視窗
  assert.doesNotMatch(main, /offsetParent/);
  assert.match(main, /leaveHook\?\.\(\)/);
  const battle = src("src/battle/battle.js");
  assert.match(battle, /game\.leaveHook = /);
  // 戰鬥打完以後，還開著的「要離開戰鬥嗎？」不能把結算畫面換掉
  assert.match(battle, /function quitBattle\(\) \{ if \(aborted \|\| !running\) return;/);
});
