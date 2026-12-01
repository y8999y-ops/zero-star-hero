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

// D1 的 db.batch（一次送出、同一個交易）：本地轉接器沒有，這裡補一個，讓 worker 走 batch 那條路
const baseDb = createD1Adapter(sqlite);
let batchCalls = 0, batchLock = Promise.resolve();
baseDb.batch = (stmts) => {
  batchCalls++;
  // 一次只跑一個交易（D1 也是一包一包排隊跑），兩個請求同時到才不會互相插隊
  const run = batchLock.then(async () => {
    sqlite.exec("BEGIN");
    try { const out = []; for (const st of stmts) out.push(await st.run()); sqlite.exec("COMMIT"); return out; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  });
  batchLock = run.catch(() => {});
  return run;
};
const env = {
  DB: baseDb,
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

// 13. 第 11 批「穩穩的每一天」：同步分批、存檔防呆、存檔歷史、錯誤回報、台灣日期、小修
{
  const code = (await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken })).data.student.loginCode;
  const lg = await call("POST", "/api/student/login", { body: { code, device: "b11" } });
  const tk = lg.data.token;
  const mk = (i) => ({ clientMid: `b11_${i}`, branch: "mul", grade: "g34", typeKey: `mul-${i % 3}`, questionText: `${i} × 3 ＝ ？`, studentAnswer: "1", correctAnswer: String(i * 3), mode: "stage" });

  // 13a. 一次送 60 題：伺服器只收 50 題，回報收了幾題（前端照這個分批）
  const before = batchCalls;
  const r1 = await call("POST", "/api/student/sync", { token: tk, body: {
    save: { ver: 3, lv: 5, stars: { "g1-1": 3 } },
    session: { clientSid: "b11_s1", startedAt: "2026-12-01T23:30:00.000Z", activeSec: 30, answered: 60, correct: 0, version: "1.6.0", platform: "android" },
    sessions: [{ clientSid: "b11_s0", startedAt: "2026-12-01T10:00:00.000Z", activeSec: 50, answered: 3, correct: 2, version: "1.5.0", platform: "web" }],
    mistakes: Array.from({ length: 60 }, (_, i) => mk(i)) } });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.mistakesTaken, 50);
  assert.ok(batchCalls > before, "多筆寫入走 db.batch");
  assert.deepEqual(r1.data.maintenance, { on: false, message: "" });        // 維護狀態跟著 sync 回來
  // 剩下 10 題第二包送：重送的題目不會重複
  await call("POST", "/api/student/sync", { token: tk, body: { mistakes: Array.from({ length: 60 }, (_, i) => mk(i)).slice(40) } });
  const det = await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken });
  assert.equal(det.data.mistakes.filter((x) => x.question_text.includes("× 3")).length, 60);
  // 兩場遊玩紀錄都進來了（離線時沒傳完的那場也算），記下版本和平台
  const ses = det.data.sessions.filter((x) => x.version);
  assert.equal(ses.length, 2);
  assert.ok(ses.some((x) => x.version === "1.6.0" && x.platform === "android"));
  const sc1 = det.data.student.sessionCount;
  await call("POST", "/api/student/sync", { token: tk, body: { sessions: [{ clientSid: "b11_s0", activeSec: 50, answered: 3, correct: 2 }] } });
  assert.equal((await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken })).data.student.sessionCount, sc1, "同一場重送不重複算");

  // 13a-2. 審查補：關分頁時兩包 sendBeacon 同時到 → 場次、時間不重複算；錯題和畢業在同一包 → 錯題也一起畢業；
  //        奇怪的開始時間存成 ISO；一次請求的查詢數不會隨題數變多
  {
    const tot0 = (await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken })).data.student;
    const dupBody = { session: { clientSid: "b11_dup", startedAt: "Tue Dec 01 2026 20:00:00 GMT+0800", activeSec: 40, answered: 4, correct: 3 } };
    const both = await Promise.all([call("POST", "/api/student/sync", { token: tk, body: dupBody }), call("POST", "/api/student/sync", { token: tk, body: dupBody })]);
    assert.deepEqual(both.map((r) => r.status), [200, 200]);
    const tot1 = (await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken })).data.student;
    assert.equal(tot1.sessionCount, tot0.sessionCount + 1, "同一場同時送兩次只算一場");
    assert.equal(tot1.totalPlaySec, tot0.totalPlaySec + 40);
    assert.equal(sqlite.prepare(`SELECT started_at AS s FROM sessions WHERE client_sid = 'b11_dup'`).get().s, "2026-12-01T12:00:00.000Z");
    // 舊的那包比較晚到（秒數比較少）：不會把時間改少
    await call("POST", "/api/student/sync", { token: tk, body: { session: { ...dupBody.session, activeSec: 10, answered: 1, correct: 1 } } });
    assert.equal(sqlite.prepare(`SELECT active_sec AS a FROM sessions WHERE client_sid = 'b11_dup'`).get().a, 40);
    const grad = { clientMid: "b11_grad", branch: "mul", grade: "g34", typeKey: "mul-grad", questionText: "7 × 8 ＝ ？", studentAnswer: "54", correctAnswer: "56", mode: "stage" };
    let stmts = 0; const prep = env.DB.prepare.bind(env.DB);
    env.DB.prepare = (q) => { stmts++; return prep(q); };
    await call("POST", "/api/student/sync", { token: tk, body: { mistakes: [grad, ...Array.from({ length: 49 }, (_, i) => mk(100 + i))], resolvedKeys: ["mul-grad", ...Array.from({ length: 49 }, (_, i) => `k${i}`)] } });
    env.DB.prepare = prep;
    assert.ok(stmts < 20, `一次同步的查詢數 ${stmts} 要少於 20（D1 一次請求有上限）`);
    assert.equal(sqlite.prepare(`SELECT resolved AS r FROM mistakes WHERE client_mid = 'b11_grad'`).get().r, 1);
  }
  // 另一個學生拿同一個場次編號：不能改到別人的場次
  {
    const other = (await call("GET", `/api/admin/students/${st1.id}`, { token: adminToken })).data.student.loginCode;
    const t3 = (await call("POST", "/api/student/login", { body: { code: other, device: "b11c" } })).data.token;
    await call("POST", "/api/student/sync", { token: t3, body: { session: { clientSid: "b11_s1", activeSec: 80000 } } });
    assert.equal(sqlite.prepare(`SELECT active_sec AS a FROM sessions WHERE client_sid = 'b11_s1'`).get().a, 30);
  }

  // 13b. 台灣日期：UTC 12/01 23:30＝台灣 12/02 07:30 → 算在 12/02
  const day = sqlite.prepare(`SELECT date(started_at, '+8 hours') AS d FROM sessions WHERE client_sid = 'b11_s1'`).get().d;
  assert.equal(day, "2026-12-02");

  // 13c. 舊版程式傳來比較舊的存檔（ver 2）：不蓋掉雲端的 ver 3，留一份歷史
  const old = await call("POST", "/api/student/sync", { token: tk, body: { save: { ver: 2, lv: 5, stars: { "g1-1": 2 } } } });
  assert.equal(old.data.saveKept, true);
  // 舊版 App 一直傳：歷史裡「舊版程式傳的」只留最新一份，不會擠掉其他的
  sqlite.prepare(`UPDATE save_history SET created_at = '2000-01-01T00:00:00.000Z' WHERE student_id = ?`).run(st2.id);
  await call("POST", "/api/student/sync", { token: tk, body: { save: { ver: 2, lv: 6, stars: {} } } });
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM save_history WHERE student_id = ? AND reason = 'older'`).get(st2.id).n, 1);
  const me = await call("GET", "/api/student/me", { token: tk });
  assert.equal(me.data.save.ver, 3);
  assert.equal(me.data.save.stars["g1-1"], 3);

  // 13d. 存檔歷史：進度一直變少（每次都會存一份）→ 只留最近 10 份
  for (let i = 0; i < 14; i++) await call("POST", "/api/student/sync", { token: tk, body: { save: { ver: 3, lv: 40 - i, stars: {} } } });
  const n = sqlite.prepare(`SELECT COUNT(*) AS n FROM save_history WHERE student_id = ?`).get(st2.id).n;
  assert.equal(n, 10);
  const hist = await call("GET", `/api/admin/students/${st2.id}/history`, { token: adminToken });
  assert.equal(hist.status, 200);
  assert.equal(hist.data.history.length, 10);
  assert.equal(hist.data.history[0].lv, 28);                               // 最新的一份＝被 lv 27 蓋掉的 lv 28
  assert.equal((await call("GET", `/api/admin/students/${st2.id}/history`)).status, 401);
  // 還原：存檔換回去、現在的也留一份、學生要重新登入
  const target = hist.data.history[5];
  const rs = await call("POST", `/api/admin/students/${st2.id}/restore`, { token: adminToken, body: { historyId: target.id } });
  assert.equal(rs.status, 200);
  const after = await call("GET", `/api/admin/students/${st2.id}`, { token: adminToken });
  assert.equal(after.data.save.lv, target.lv);
  assert.equal(after.data.student.lv, target.lv);
  assert.equal((await call("POST", "/api/student/sync", { token: tk, body: {} })).data.code, "replaced");
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS n FROM save_history WHERE student_id = ?`).get(st2.id).n, 10);
  assert.equal((await call("POST", `/api/admin/students/${st2.id}/restore`, { token: adminToken, body: { historyId: 999999 } })).status, 404);

  // 13e. 錯誤回報：收進來、太大擋掉、同一個網路位址每分鐘最多 30 筆（整間教室共用位址）；後台看得到、可以清除
  const e1 = await call("POST", "/api/client-error", { body: { msg: "TypeError: x is undefined", stack: "at battle.js:12", scene: "battle", ver: "1.6.0", platform: "web", ua: "test" } });
  assert.equal(e1.status, 200);
  assert.equal((await call("POST", "/api/client-error", { body: { msg: "x".repeat(20000) } })).status, 413);
  assert.equal((await call("POST", "/api/client-error", { body: { stack: "沒有訊息" } })).status, 400);
  let last = null;
  for (let i = 0; i < 32; i++) last = await call("POST", "/api/client-error", { body: { msg: `err ${i}` } });
  assert.equal(last.status, 429);
  assert.equal((await call("GET", "/api/admin/errors")).status, 401);
  const el = await call("GET", "/api/admin/errors", { token: adminToken });
  assert.equal(el.data.errors.length, 30);
  assert.ok(el.data.errors.some((x) => x.scene === "battle" && x.ver === "1.6.0"));
  assert.equal((await call("DELETE", "/api/admin/errors", { token: adminToken })).status, 200);
  assert.equal((await call("GET", "/api/admin/errors", { token: adminToken })).data.errors.length, 0);

  // 13f. 小修：sync 太大擋掉；數值調整檢查欄位型別；500 不回傳內部訊息
  const big = await call("POST", "/api/student/sync", { token: tk, body: { save: { pad: "x".repeat(700_000) } } });
  assert.equal(big.status, 413);
  for (const bad of [{ hpUnit: 5 }, { nope: 1 }, { tierMul: ["a"] }, { hpUnit: { g1: "x".repeat(300) } }, { damageJitter: "0.1" }])
    assert.equal((await call("POST", "/api/admin/ops", { token: adminToken, body: { balance: bad } })).status, 400, JSON.stringify(bad).slice(0, 40));
  assert.equal((await call("POST", "/api/admin/ops", { token: adminToken, body: { balance: { hpUnit: { g1: 45 }, tierMul: [1, 1, 1.2, 1.4, 1.7], traits: { pages: { hp: 2, combo: true, line: "連續答對兩題！" } } } } })).status, 200);
  await call("POST", "/api/admin/ops", { token: adminToken, body: { balance: null } });
  const quiet = console.error; console.error = () => {};          // 這裡的錯誤是故意的
  const boom = await worker.fetch(new Request("https://mosu.example.com/api/admin/classes", { headers: { authorization: `Bearer ${adminToken}` } }), { ...env, DB: { ...env.DB, prepare: () => { throw new Error("SECRET internal detail"); } } });
  const boomBody = await boom.json();
  console.error = quiet;
  assert.equal(boom.status, 500);
  assert.ok(!JSON.stringify(boomBody).includes("SECRET"));
  // 維護中：sync 回傳 on
  await call("POST", "/api/admin/ops", { token: adminToken, body: { maintenance: { on: true, message: "等一下" } } });
  const lg2 = await call("POST", "/api/student/login", { body: { code, device: "b11b" } });
  assert.deepEqual((await call("POST", "/api/student/sync", { token: lg2.data.token, body: {} })).data.maintenance, { on: true, message: "等一下" });
  await call("POST", "/api/admin/ops", { token: adminToken, body: { maintenance: { on: false } } });
}

console.log("ALL WORKER + D1 + QR TESTS PASSED! (13/13)");

