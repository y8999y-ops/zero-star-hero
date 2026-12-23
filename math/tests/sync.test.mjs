// 第 11 批「穩穩的每一天」：存檔防呆（src/save.js）、雲端同步（src/cloud.js）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { migrateSave, isTooNew, SAVE_VERSION, loadSave, writeSave, freshSave, resetSave, BROKEN_KEY, lastLoadIssue, saveFailCount } from "../src/save.js";

const dir = path.dirname(fileURLToPath(import.meta.url));

test("比程式新的存檔：版本號不改小、不重跑升級、欄位照原樣留著", () => {
  const future = { ver: SAVE_VERSION + 1, lv: 9, branches: { frac: { recent: [], best: 3 } }, practice: { "frac-1": 3 }, newThing: { a: 1 } };
  assert.ok(isTooNew(future));
  const m = migrateSave(future);
  assert.equal(m.ver, SAVE_VERSION + 1, "版本號不改小");
  assert.equal(m.branches.frac.best, 3, "不重跑 2→3 的星星換算");
  assert.deepEqual(m.practice, { "frac-1": 3 }, "不重跑 1→2 的合併");
  assert.deepEqual(m.newThing, { a: 1 }, "看不懂的欄位留著");
  assert.ok(m.branches.mul, "缺的欄位照樣補");
  assert.ok(isTooNew(m));
  // 再存一次、再讀一次，還是新版
  writeSave(m, { silent: true });
  assert.equal(loadSave().ver, SAVE_VERSION + 1);
  // 一般的存檔不算太新
  assert.equal(isTooNew(freshSave()), false);
  assert.equal(isTooNew({ ver: 1 }), false);
  resetSave();
});

test("讀到壞掉的存檔：先備份一份，再開新的", () => {
  localStorage.setItem("mosu-academy-save-v1", "{壞掉了");
  const s = loadSave();
  assert.equal(s.lv, 1);
  assert.equal(lastLoadIssue(), "broken");
  const bak = JSON.parse(localStorage.getItem(BROKEN_KEY));
  assert.equal(bak.raw, "{壞掉了");
  // 又壞一次、這次比較小：留著上一份比較大的備份
  localStorage.setItem("mosu-academy-save-v1", "{x");
  loadSave();
  assert.equal(JSON.parse(localStorage.getItem(BROKEN_KEY)).raw, "{壞掉了");
  localStorage.removeItem(BROKEN_KEY);
  resetSave();
});

test("本機寫不進去：writeSave 回傳 false，次數算得到", () => {
  const real = localStorage.setItem;
  localStorage.setItem = () => { throw new Error("QuotaExceededError"); };
  try {
    assert.equal(writeSave(freshSave(), { silent: true }), false);
    assert.equal(saveFailCount(), 1);
  } finally { localStorage.setItem = real; }
  assert.equal(writeSave(freshSave(), { silent: true }), true);
  assert.equal(saveFailCount(), 0);
  resetSave();
});

test("雲端同步：50 題分批、同時只跑一個、送出後新增的不會被清掉、沒傳完的存在裝置上", () => {
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(path.join(dir, "fixtures", "cloud-hooks.mjs")).href, path.join(dir, "fixtures", "cloud-sync-check.mjs")], { encoding: "utf8", timeout: 30_000 });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /CLOUD SYNC OK/);
});

for (const [k, name] of Object.entries({
  slow: "連不上就自己再連：第一次等太久 → 幾秒後再試、這次等久一點 → 連上、標題頁更新",
  static: "本來就沒有後台的網站（404）：不會一直重試",
  code: "掃 QR Code 進來但還沒連上就先玩：不會玩到一半登入，回到標題頁才登入",
  playing: "重新連上時，等雲端存檔的時候又打完一場：留著這台的新進度",
  unsent: "重新連上時，離線的進度沒傳成功：不會被舊的雲端存檔蓋掉",
})) test(name, () => {
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(path.join(dir, "fixtures", "cloud-hooks.mjs")).href, path.join(dir, "fixtures", "cloud-retry-check.mjs"), k], { encoding: "utf8", timeout: 20_000 });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /CLOUD RETRY OK/);
});
