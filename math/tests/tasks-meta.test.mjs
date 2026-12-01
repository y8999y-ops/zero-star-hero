// 素養任務的名冊（src/tasks/meta.js）：20 塊操作板都有資料、老師選的操作板套得進去、累計算得對
import test from "node:test";
import assert from "node:assert/strict";
import { BOARD_META, DEFAULT_POOL, taskPool, applyTaskPool, noteTask, taskStatus, trapLabel } from "../src/tasks/meta.js";

test("每一塊操作板都在某一區的預設清單裡，而且那一區對得上", () => {
  const all = Object.keys(BOARD_META);
  assert.equal(all.length, 20);
  for (const b of all) { const g = BOARD_META[b].area; assert.ok(DEFAULT_POOL[g].includes(b), `${b} 不在 ${g} 的預設清單`); assert.ok(BOARD_META[b].name && BOARD_META[b].code && BOARD_META[b].academy); }
  assert.equal(DEFAULT_POOL.g34.length + DEFAULT_POOL.g56.length, 20);
});

test("老師選的操作板：不認得的代號丟掉；整區空的用預設；null 回到預設", () => {
  applyTaskPool({ g34: ["angle", "nope", "angle"], g56: [] });
  assert.deepEqual(taskPool("g34"), ["angle"]);
  assert.deepEqual(taskPool("g56"), DEFAULT_POOL.g56);
  applyTaskPool(null);
  assert.deepEqual(taskPool("g34"), DEFAULT_POOL.g34);
  assert.equal(taskPool("g1"), null);                    // 三年級的區沒有封印
});

test("做完任務的累計：次數、沒用提示的次數、最好的等級、卡過的想法", () => {
  const s = {};
  noteTask(s, "grid", 1, 2, { hints: 1, ms: 30000, traps: ["area-for-perimeter"] });
  assert.equal(taskStatus(s.taskStat.grid), 1);          // 做過，還要提示
  noteTask(s, "grid", 2, 3, { hints: 0, ms: 20000, traps: ["area-for-perimeter", "same-rotated"] });
  assert.equal(taskStatus(s.taskStat.grid), 2);          // 自己做得出來
  noteTask(s, "grid", 2, 4, { hints: 0, ms: 10000, traps: [] });
  const st = s.taskStat.grid;
  assert.deepEqual([st.n, st.clean, st.best, st.lv, st.ms, st.hint], [3, 2, 4, 2, 60000, 1]);
  assert.deepEqual(st.traps, { "area-for-perimeter": 2, "same-rotated": 1 });
  assert.equal(taskStatus(st), 3);                       // 做得漂亮
  assert.equal(taskStatus(undefined), 0);
});

test("卡住的想法：每一個代號都有中文", () => {
  assert.equal(trapLabel("km-is-100m"), "以為 1 公里是 100 公尺");
  assert.match(trapLabel("parity-oo+"), /奇＋奇/);
  assert.match(trapLabel("1.2@1.3"), /放到/);
});
