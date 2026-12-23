// src/cloud.js 的自動重新連線（2026-12-23）：時間用假的，跑得很快
// 由 tests/sync.test.mjs 用子程序跑：node --import ./tests/fixtures/cloud-hooks.mjs tests/fixtures/cloud-retry-check.mjs 情況
import "../setup.mjs";
import assert from "node:assert/strict";
import { mock } from "node:test";

const kase = process.argv[2];
let title = true;                       // 現在是不是在標題頁
globalThis.document = { querySelector: (s) => (s.includes("title") && title ? {} : null), querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.addEventListener = () => {};
globalThis.history = { replaceState: (_s, _t, u) => { globalThis.location = new URL(u, "http://localhost"); } };
if (kase === "code") globalThis.location = new URL("http://localhost/math/?mute&code=AB12");
if (kase === "playing" || kase === "unsent") localStorage.setItem("mosu-academy-cloud-v1", JSON.stringify({ token: "tk", student: { id: 7, name: "小明" } }));
if (kase === "unsent") localStorage.setItem("mosu-cloud-unsynced", "1");

mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 1_800_000_000_000 });
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
const pass = async (sec) => { for (let i = 0; i < sec * 2; i++) { mock.timers.tick(500); await settle(); } };

// 假的伺服器：plan[路徑] 是一串「等幾秒、回什麼」；用完了就一直用最後一個
const hits = {}, bodies = [];
const ok = (d) => () => new Response(JSON.stringify({ ok: true, ...d }), { status: 200 });
const down = () => { throw new TypeError("offline"); };
const plan = {
  "/api/health": { slow: [[60, ok()], [6, ok()]], static: [[0, () => new Response("Not Found", { status: 404 })]], code: [[0, down], [0, ok()]] }[kase] ?? [[0, ok()]],
  "/api/student/login": [[0, ok({ token: "t2", student: { id: 9 }, save: { ver: 3, lv: 5 } })]],
  "/api/student/me": [[kase === "playing" ? 5 : 0, ok({ student: { id: 7 }, save: { ver: 3, lv: 2 } })]],
  "/api/student/sync": kase === "unsent" ? [[0, down], [0, ok({ mistakesTaken: 0 })]] : [[0, ok({ mistakesTaken: 0 })]],
};
globalThis.fetch = (url, init = {}) => new Promise((res, rej) => {
  const p = new URL(url).pathname, n = (hits[p] = (hits[p] ?? 0) + 1), [sec, fn] = plan[p][Math.min(n, plan[p].length) - 1];
  if (p.endsWith("/sync")) bodies.push(JSON.parse(init.body));
  init.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError")));
  const go = () => { try { res(fn()); } catch (e) { rej(e); } };
  if (sec) setTimeout(go, sec * 1000); else go();
});

const { initCloud, isCloudAvailable, isConnecting, queueSaveSync, getStudent } = await import("../../src/cloud.js");
const shown = [], game = { save: { ver: 3, lv: 8 }, show: (s) => shown.push(s), go: (s) => shown.push(s) };
initCloud(game);
await settle();

if (kase === "slow") {
  await pass(4.5);
  assert.equal(isCloudAvailable(), false); assert.equal(isConnecting(), true, "標題頁要顯示連線中");
  shown.length = 0;
  await pass(11);                       // 最慢 3.6 秒後再試，這次 6 秒才回（超過第一次的 4 秒）
  assert.equal(isCloudAvailable(), true, "沒有自己連上");
  assert.equal(hits["/api/health"], 2);
  assert.deepEqual(shown, ["title"], "標題頁要更新");
  await pass(300);
  assert.equal(hits["/api/health"], 2, "連上以後不再試");
}
if (kase === "static") {
  assert.equal(isConnecting(), false);
  await pass(600);
  assert.equal(hits["/api/health"], 1, "沒有後台還一直試");
}
if (kase === "code") {
  title = false;                        // 還沒連上就開始玩
  await pass(120);
  assert.equal(hits["/api/student/login"], undefined, "玩到一半被登入了");
  assert.equal(game.save.lv, 8);
  title = true;
  await pass(40);
  assert.equal(hits["/api/student/login"], 1); assert.equal(getStudent()?.id, 9); assert.equal(game.save.lv, 5);
  assert.equal(location.search.includes("code"), false, "登入過的代碼要從網址拿掉");
}
if (kase === "playing") {
  await pass(2);
  game.save.lv = 9; queueSaveSync(game.save);      // 等雲端存檔的時候打完一場
  await pass(10);
  assert.equal(game.save.lv, 9, "新進度被舊的雲端存檔蓋掉");
  assert.equal(bodies.at(-1).save.lv, 9, "新進度沒有傳上去");
  assert.equal(localStorage.getItem("mosu-cloud-unsynced"), null);
}
if (kase === "unsent") {
  await pass(40);
  assert.equal(game.save.lv, 8, "離線的進度被舊的雲端存檔蓋掉");
  assert.equal(bodies.at(-1).save.lv, 8, "離線的進度沒有傳上去");
  assert.equal(localStorage.getItem("mosu-cloud-unsynced"), null);
}
console.log("CLOUD RETRY OK");
process.exit(0);
