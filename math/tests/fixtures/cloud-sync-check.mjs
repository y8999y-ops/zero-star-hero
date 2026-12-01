// src/cloud.js 的同步（第 11 批）：50 題分批、同時只跑一個、送出後新增的不會被清掉、沒傳完的存在裝置上
// 由 tests/sync.test.mjs 用子程序跑（要先載 cloud-hooks.mjs 把畫面模組換掉）
import "../setup.mjs";
import assert from "node:assert/strict";

globalThis.document = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" };
globalThis.sessionStorage = globalThis.localStorage;
if (!globalThis.addEventListener) globalThis.addEventListener = () => {};

// 假的伺服器：記下每一包、可以讓某一包卡住或失敗
const sent = [];
let inFlight = 0, maxInFlight = 0;
let gate = null;            // 設成 Promise：下一包等它
let failNext = 0;           // 接下來幾包直接斷線
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
  const willFail = failNext > 0 && failNext-- > 0;     // 出發的時候就決定這包會不會斷線
  try {
    if (gate) { const g = gate; gate = null; await g; }
    if (willFail) throw new TypeError("offline");
    sent.push(body);
    const taken = Math.min(50, body.mistakes?.length ?? 0);
    return new Response(JSON.stringify({ ok: true, mistakesTaken: taken, maintenance: { on: false, message: "" } }), { status: 200 });
  } finally { inFlight--; }
};

const cloud = await import("../../src/cloud.js");
const { trackAnswer, flushCloud, queueSaveSync, _pendingState, _testSetup, MISTAKE_CHUNK } = cloud;
assert.equal(MISTAKE_CHUNK, 50);
_testSetup({ token: "tk", student: { id: 7 } });
const q = (i) => ({ text: `${i} × 2 ＝ ？`, answer: i * 2, branch: "mul", grade: "g34", typeKey: `mul-${i}` });

// 1. 120 題錯題：分成 50、50、20 三包送完，第一包帶存檔
queueSaveSync({ ver: 3, lv: 2 });
for (let i = 0; i < 120; i++) trackAnswer({ q: q(i), ok: false, pick: 1, mode: "stage" });
await flushCloud(false);
assert.deepEqual(sent.map((b) => b.mistakes.length), [50, 50, 20]);
assert.ok(sent[0].save && sent[0].session, "第一包帶存檔和遊玩紀錄");
assert.equal(sent[1].save, null);
assert.equal(new Set(sent.flatMap((b) => b.mistakes.map((m) => m.clientMid))).size, 120, "每題都送到、沒有重複");
assert.equal(_pendingState().mistakes, 0);
assert.equal(_pendingState().unsynced, false);

// 2. 同時只跑一個 flush：連叫三次 → 同一時間只有一包在路上，叫的時候正在跑＝跑完再跑一輪
sent.length = 0; maxInFlight = 0;
let open; gate = new Promise((r) => (open = r));
trackAnswer({ q: q(500), ok: false, pick: 3 });
const a = flushCloud(false), b = flushCloud(false), c = flushCloud(false);
assert.equal(a, b); assert.equal(b, c);
open();
await a;
assert.equal(maxInFlight, 1, "不會同時送兩包");
assert.equal(sent.length, 2, "第一輪＋被叫的那一輪");

// 3. 送出途中又答錯一題、又改了存檔：回來時不能把新的清掉
sent.length = 0;
gate = new Promise((r) => (open = r));
trackAnswer({ q: q(600), ok: false, pick: 3 });
const f = flushCloud(false);
await new Promise((r) => setTimeout(r, 5));
trackAnswer({ q: q(601), ok: false, pick: 3 });     // 送出後才加的
queueSaveSync({ ver: 3, lv: 3 });                   // 送出後才改的存檔
failNext = 5;                                       // 之後都斷線：新加的要留著
open();
await f;
assert.equal(sent.length, 1);
assert.deepEqual(sent[0].mistakes.map((m) => m.questionText), ["600 × 2 ＝ ？"]);
assert.equal(_pendingState().mistakes, 1, "送出後才加的那題還在");
assert.equal(_pendingState().unsynced, true, "送出後才改的存檔：還沒傳的記號不能清掉");

// 4. 沒傳完的存在裝置上（關掉 App 也記得）
await new Promise((r) => setTimeout(r, 1100));
const saved = JSON.parse(localStorage.getItem("mosu-cloud-pending-v1") || "null");
assert.ok(saved, "有存");
assert.equal(String(saved.owner), "7");
assert.deepEqual(saved.mistakes.map((m) => m.questionText), ["601 × 2 ＝ ？"]);

// 5. 網路回來：補傳，暫存清空
failNext = 0; sent.length = 0;
await flushCloud(false);
assert.equal(sent.length, 1);
assert.equal(sent[0].save.lv, 3);
assert.equal(_pendingState().mistakes, 0);
assert.equal(_pendingState().unsynced, false);

// 6. 審查補：錯題很多又有畢業的題型 → 畢業跟最後一包錯題一起送（伺服器先寫錯題再標畢業）；超過 50 個畢業也會送完
sent.length = 0;
for (let i = 0; i < 70; i++) trackAnswer({ q: q(700 + i), ok: false, pick: 1 });
for (let i = 0; i < 60; i++) trackAnswer({ q: q(900 + i), ok: true, graduated: true });
await flushCloud(false);
assert.deepEqual(sent.map((b) => b.mistakes.length), [50, 20, 0]);
assert.deepEqual(sent.map((b) => b.resolvedKeys.length), [0, 50, 10]);
assert.equal(_pendingState().resolved, 0);
assert.equal(_pendingState().mistakes, 0);

console.log("CLOUD SYNC OK");
process.exit(0);
