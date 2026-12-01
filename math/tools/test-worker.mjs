// 端對端測試：以記憶體 SQLite (node:sqlite) 跑完整個 worker/index.js API + admin/qr.js 驗證。

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker/index.js";
import { createD1Adapter } from "./local-worker.mjs";
import { qrSvg } from "../admin/qr.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(fs.readFileSync(path.join(root, "worker", "schema.sql"), "utf8"));

const env = {
  DB: createD1Adapter(sqlite),
  ADMIN_PASSWORD: "teacher-secret-2026",
  ASSETS: { fetch: async () => new Response("asset-ok") },
};

async function call(method, urlPath, { body, token } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`https://mosu.example.com${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const res = await worker.fetch(req, env);
  const ct = res.headers.get("content-type") || "";
  const raw = new Uint8Array(await res.arrayBuffer());
  const txt = new TextDecoder("utf-8", { ignoreBOM: true }).decode(raw);
  const data = ct.includes("application/json") ? JSON.parse(txt) : txt;
  return { status: res.status, data, raw, headers: res.headers };
}

// 1. Health & Redirects
{
  const r = await call("GET", "/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
  assert.equal(r.data.hasAdminPassword, true);

  const rootRedir = await worker.fetch(new Request("https://mosu.example.com/?code=402-1-07-K9"), env);
  assert.equal(rootRedir.status, 302);
  assert.equal(rootRedir.headers.get("location"), "https://mosu.example.com/math/?code=402-1-07-K9");
}

// 2. Admin Auth
{
  const bad = await call("POST", "/api/admin/login", { body: { password: "wrong" } });
  assert.equal(bad.status, 401);
  const unauth = await call("GET", "/api/admin/classes");
  assert.equal(unauth.status, 401);
}
const loginRes = await call("POST", "/api/admin/login", { body: { password: "teacher-secret-2026" } });
assert.equal(loginRes.status, 200);
const adminToken = loginRes.data.token;
assert.ok(adminToken);

// 3. Classes CRUD
const cls1 = await call("POST", "/api/admin/classes", { token: adminToken, body: { code: "402", name: "四年二班" } });
assert.equal(cls1.status, 200);
const dup = await call("POST", "/api/admin/classes", { token: adminToken, body: { code: "402", name: "重複班" } });
assert.equal(dup.status, 409);

// 4. Bulk Create Students（班級-組別-座號-2碼 & 無組別）
const bulk = await call("POST", "/api/admin/students/bulk", {
  token: adminToken,
  body: {
    classId: cls1.data.id,
    rows: [
      { group: "1", seat: "7", name: "王小明" },
      { group: "", seat: "8", name: "陳小美" },
    ],
  },
});
assert.equal(bulk.status, 200);
assert.equal(bulk.data.created.length, 2);
const [st1, st2] = bulk.data.created;
assert.match(st1.loginCode, /^\d{4}$/);
assert.match(st2.loginCode, /^\d{4}$/);

// 5. Student Login（不分大小寫、去連字號與空白也能登）
const messyCode = ` ${st1.loginCode} `;
const stLogin = await call("POST", "/api/student/login", { body: { code: messyCode } });
assert.equal(stLogin.status, 200);
assert.equal(stLogin.data.student.name, "王小明");
const stToken = stLogin.data.token;

// 5b. 素養任務（第 8 批）：存檔裡的任務累計 → 老師後台的報表；老師選每一區出哪些操作板 → 遊戲啟動時拿得到
{
  const taskSave = { lv: 2, taskLv: { grid: 1 }, taskStat: { grid: { n: 2, clean: 1, best: 3, lv: 2, ms: 40000, hint: 1, traps: { "area-for-perimeter": 2 } } },
    taskLog: [{ at: 1, board: "grid", type: "grid", level: 1, tier: 3, tries: 1, hints: 0, ms: 20000, traps: ["area-for-perimeter"], found: [{ q: "周長一樣的長方形，面積一樣嗎？", ok: false, pick: 2 }] }] };
  const up = await call("POST", "/api/student/sync", { token: stToken, body: { save: taskSave } });
  assert.equal(up.status, 200);
  assert.equal((await call("GET", "/api/admin/tasks")).status, 401);                       // 沒登入不能看
  const tr = await call("GET", `/api/admin/tasks?classId=${cls1.data.id}`, { token: adminToken });
  assert.equal(tr.status, 200);
  const me = tr.data.students.find((x) => x.name === "王小明");
  assert.equal(me.taskStat.grid.n, 2);
  assert.equal(me.taskStat.grid.traps["area-for-perimeter"], 2);
  assert.equal(me.taskLog.length, 1);
  assert.equal(me.taskLog[0].found[0].ok, false);
  assert.deepEqual(tr.data.students.find((x) => x.name === "陳小美").taskStat, {});          // 還沒玩過的學生：空的
  // 老師選操作板：亂寫的代號會被濾掉；null＝回到預設
  const p1 = await call("POST", "/api/admin/ops", { token: adminToken, body: { taskPool: { g34: ["angle", "place", "DROP TABLE", 7], g56: ["grid"] } } });
  assert.equal(p1.status, 200);
  assert.deepEqual(p1.data.taskPool, { g34: ["angle", "place"], g56: ["grid"] });
  assert.deepEqual((await call("GET", "/api/version")).data.taskPool, { g34: ["angle", "place"], g56: ["grid"] });
  assert.equal((await call("POST", "/api/admin/ops", { token: adminToken, body: { taskPool: "all" } })).status, 400);
  const p2 = await call("POST", "/api/admin/ops", { token: adminToken, body: { taskPool: null } });
  assert.equal(p2.data.taskPool, null);
}

// 6. Sync Idempotency（活躍時間、場次、錯題與畢業）
const save1 = {
  lv: 4,
  practice: { "big-0": 3, "big-1": 3, "frac-0": 3 }, // 每個單元 3 星＝1：big、frac 兩個單元 → 2/10 = 20%
  review: { "frac-e": { left: 3, sample: "2/5 ＋ 1/5 ＝ ？", grade: "g2", branch: "frac" } },
  branches: { frac: { best: 2, recent: [] } },
};
const sync1 = await call("POST", "/api/student/sync", {
  token: stToken,
  body: {
    save: save1,
    session: { clientSid: "sid_1", startedAt: new Date().toISOString(), activeSec: 45, answered: 5, correct: 4 },
    mistakes: [{
      clientMid: "m_1", branch: "frac", grade: "g2", typeKey: "frac-e",
      questionText: "2/5 ＋ 1/5 ＝ ？", studentAnswer: "3/10", correctAnswer: "3/5", mode: "practice",
    }],
  },
});
assert.equal(sync1.status, 200);

// 同一場次再次心跳（activeSec 增到 120、同一 clientMid 不重複插入）
await call("POST", "/api/student/sync", {
  token: stToken,
  body: {
    save: { ...save1, review: {} },
    session: { clientSid: "sid_1", startedAt: new Date().toISOString(), activeSec: 120, answered: 8, correct: 7 },
    mistakes: [{
      clientMid: "m_1", branch: "frac", grade: "g2", typeKey: "frac-e",
      questionText: "2/5 ＋ 1/5 ＝ ？", studentAnswer: "3/10", correctAnswer: "3/5", mode: "practice",
    }],
    resolvedKeys: ["frac-e"],
  },
});

// 驗證總覽與學生詳情數據完全精準
const ov = await call("GET", `/api/admin/overview?classId=${cls1.data.id}`, { token: adminToken });
assert.equal(ov.status, 200);
const st1Ov = ov.data.students.find((x) => x.id === st1.id);
assert.equal(st1Ov.sessionCount, 1);
assert.equal(st1Ov.totalPlaySec, 120);
assert.equal(st1Ov.totalAnswered, 8);
assert.equal(st1Ov.totalCorrect, 7);
assert.equal(st1Ov.progressPct, 20);
assert.equal(st1Ov.reviewCount, 0);

const det = await call("GET", `/api/admin/students/${st1.id}`, { token: adminToken });
assert.equal(det.status, 200);
assert.equal(det.data.mistakes.length, 1);
assert.equal(det.data.mistakes[0].student_answer, "3/10");
assert.equal(det.data.mistakes[0].resolved, 1); // 畢業後仍保留歷史且標記已畢業

// 7. Analytics & CSV Export
const ana = await call("GET", `/api/admin/analytics?classId=${cls1.data.id}`, { token: adminToken });
assert.equal(ana.status, 200);
assert.equal(ana.data.byBranch[0].branch, "frac");
assert.equal(ana.data.byBranch[0].total_mistakes, 1);

const csv1 = await call("GET", `/api/admin/export?type=overview&classId=${cls1.data.id}`, { token: adminToken });
assert.equal(csv1.status, 200);
assert.ok(csv1.data.startsWith("\uFEFF班級,組別,座號,姓名"));
assert.ok(csv1.data.includes("王小明"));

const csv2 = await call("GET", `/api/admin/export?type=mistakes&classId=${cls1.data.id}`, { token: adminToken });
assert.equal(csv2.status, 200);
assert.ok(csv2.data.includes("3/10"));
assert.ok(csv2.data.includes("已畢業"));

// 8. Regen Code & Reset
const regen = await call("POST", `/api/admin/students/${st1.id}/regen-code`, { token: adminToken });
assert.equal(regen.status, 200);
assert.match(regen.data.loginCode, /^\d{4}$/);
const regenAll = await call("POST", `/api/admin/classes/${st1.classId}/regen-codes`, { token: adminToken });
assert.equal(regenAll.status, 200);
assert.equal(regenAll.data.count, 2);
const reset = await call("POST", `/api/admin/students/${st1.id}/reset`, { token: adminToken });
assert.equal(reset.status, 200);
const detAfter = await call("GET", `/api/admin/students/${st1.id}`, { token: adminToken });
assert.equal(detAfter.data.student.totalPlaySec, 0);
assert.equal(detAfter.data.mistakes.length, 0);

// 9. QR SVG Generator
const svg = qrSvg(`https://mosu-academy.example.workers.dev/math/?code=${st1.loginCode}`, 96);
assert.ok(svg.startsWith("<svg ") && svg.endsWith("</svg>") && svg.includes("<path d=\"M"));

// 10. 營運（第 2 批）：版本、維護、公告、數值調整
{
  const v0 = await call("GET", "/api/version");
  assert.equal(v0.status, 200);
  assert.equal(v0.data.version, "dev");                 // 沒有 version.json＝本地開發
  assert.equal(v0.data.maintenance.on, false);
  assert.equal(v0.data.notice, null);
  assert.equal((await call("GET", "/api/admin/ops")).status, 401);   // 要老師登入
  const set = await call("POST", "/api/admin/ops", { token: adminToken, body: { maintenance: { on: true, message: "更新題庫中" }, notice: { title: "新關卡", body: "分晶溫室開放了！" }, balance: { hpUnit: { g1: 45 } } } });
  assert.equal(set.status, 200);
  const v1 = await call("GET", "/api/version");
  assert.deepEqual(v1.data.maintenance, { on: true, message: "更新題庫中" });
  assert.equal(v1.data.notice.title, "新關卡");
  assert.ok(v1.data.notice.id > 0);
  assert.deepEqual(v1.data.balance, { hpUnit: { g1: 45 } });
  const bad = await call("POST", "/api/admin/ops", { token: adminToken, body: { balance: [1, 2] } });
  assert.equal(bad.status, 400);
  const off = await call("POST", "/api/admin/ops", { token: adminToken, body: { maintenance: { on: false }, notice: null, balance: null } });
  assert.equal(off.data.maintenance.on, false);
  assert.equal(off.data.notice, null);
  assert.equal(off.data.balance, null);
}

// 11. 帳號安全（第 3 批）：一個帳號同時只能一台、登入次數限制
{
  const code = regenAll.data.count ? (await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken })).data.student.loginCode : st2.loginCode;
  const a = await call("POST", "/api/student/login", { body: { code, device: "devA" } });
  assert.equal(a.status, 200);
  assert.equal((await call("POST", "/api/student/sync", { token: a.data.token, body: { save: { lv: 2 } } })).status, 200);
  const b = await call("POST", "/api/student/login", { body: { code, device: "devB" } });
  assert.notEqual(b.data.token, a.data.token);                       // 換了一張新憑證
  const kicked = await call("POST", "/api/student/sync", { token: a.data.token, body: { save: { lv: 3 } } });
  assert.equal(kicked.status, 401);                                    // 舊裝置被登出
  assert.equal(kicked.data.code, "replaced");
  assert.equal((await call("GET", "/api/student/me", { token: a.data.token })).data.code, "replaced");
  assert.equal((await call("GET", "/api/student/me", { token: b.data.token })).status, 200);
  // 同一台裝置亂猜 8 次 → 第 9 次被擋（就算猜對也擋）
  for (let i = 0; i < 8; i++) assert.equal((await call("POST", "/api/student/login", { body: { code: "0000x", device: "guesser" } })).status, 404);
  const blocked = await call("POST", "/api/student/login", { body: { code, device: "guesser" } });
  assert.equal(blocked.status, 429);
  assert.match(blocked.data.error, /分鐘後再試/);
  // 別台裝置（同一間教室）照樣能登入
  assert.equal((await call("POST", "/api/student/login", { body: { code, device: "classmate" } })).status, 200);
  // 老師密碼錯 10 次 → 被擋
  for (let i = 0; i < 10; i++) await call("POST", "/api/admin/login", { body: { password: "nope" } });
  assert.equal((await call("POST", "/api/admin/login", { body: { password: "teacher-secret-2026" } })).status, 429);
}

// 12. 純軟體版：App 連後台（CORS）
{
  const pre = await worker.fetch(new Request("https://mosu.example.com/api/student/login", { method: "OPTIONS", headers: { origin: "https://localhost", "access-control-request-method": "POST" } }), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), "https://localhost");
  const v = await worker.fetch(new Request("https://mosu.example.com/api/version", { headers: { origin: "app://mosu" } }), env);
  assert.equal(v.headers.get("access-control-allow-origin"), "app://mosu");
  const other = await worker.fetch(new Request("https://mosu.example.com/api/version", { headers: { origin: "https://evil.example" } }), env);
  assert.equal(other.headers.get("access-control-allow-origin"), null);   // 其他網站不行
  const f = await worker.fetch(new Request("https://mosu.example.com/api/files/math/files.json", { headers: { origin: "https://localhost" } }), env);
  assert.equal(f.status, 200);
  assert.equal(f.headers.get("access-control-allow-origin"), "https://localhost");
  assert.equal((await worker.fetch(new Request("https://mosu.example.com/api/files/../worker/index.js"), env)).status, 404);
}

console.log("ALL WORKER + D1 + QR TESTS PASSED! (12/12)");
