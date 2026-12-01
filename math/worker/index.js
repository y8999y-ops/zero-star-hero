// 《魔數學院》Cloudflare Worker：學生代碼登入、雲端存檔與錯題／遊玩時長同步、教師後台 API。
// 靜態遊戲與後台頁面透過 env.ASSETS 提供；所有 /api/* 請求由此處理。

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 排除易混淆的 0/O/1/I
const ALL_BRANCHES = ["big", "mul", "div", "mix", "frac", "dec", "shape", "measure", "round", "seq"];
const UNIT_NAME = {
  big: "大數與加減", mul: "乘法", div: "除法", mix: "四則併式", frac: "分數",
  dec: "小數", shape: "面積、周長與角度", measure: "時間與單位換算", round: "概數與估算", seq: "數量規律",
};

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

const err = (msg, status = 400, extra = {}) => json({ ok: false, error: msg, ...extra }, status);

// ── 台灣時間（2026-12-02 第 11 批）：伺服器是世界標準時間，日期一律加 8 小時再取 ──
const TW_MS = 8 * 3600 * 1000;
const twDate = (ms = Date.now()) => new Date(ms + TW_MS).toISOString().slice(0, 10);
/** ISO 時間 → 台灣時間「2026-12-02 08:30」（CSV 用） */
function twTime(iso) {
  const t = Date.parse(iso ?? "");
  if (!Number.isFinite(t)) return iso ?? "";
  return new Date(t + TW_MS).toISOString().slice(0, 16).replace("T", " ");
}

// ── 多筆寫入：D1 的 db.batch 一次送出（同一個交易）；本地測試的轉接器沒有 batch 就一筆一筆跑 ──
async function runAll(db, stmts) {
  const list = stmts.filter(Boolean);
  if (!list.length) return [];
  if (typeof db.batch === "function") return db.batch(list);
  const out = [];
  for (const st of list) out.push(await st.run());
  return out;
}

// ── 資料表補齊（2026-12-02 第 11 批）：推上去會自動部署，這裡每個 Worker 開機跑一次，重複跑不會出錯 ──
//   新表：save_history（存檔歷史，每個學生留最近 10 份）、client_errors（遊戲回報的錯誤）
//   新欄位：sessions.version、sessions.platform（ALTER 已經有就會失敗 → 包 try 略過）
const SCHEMA_EXTRA = [
  `CREATE TABLE IF NOT EXISTS save_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    save_json TEXT NOT NULL,
    lv INTEGER NOT NULL DEFAULT 1,
    ver INTEGER NOT NULL DEFAULT 0,
    reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_save_history_student ON save_history(student_id, id DESC)`,
  `CREATE TABLE IF NOT EXISTS client_errors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    msg TEXT NOT NULL DEFAULT '',
    stack TEXT NOT NULL DEFAULT '',
    scene TEXT NOT NULL DEFAULT '',
    ver TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT '',
    ua TEXT NOT NULL DEFAULT '',
    src TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS idx_client_errors_src ON client_errors(src, created_at)`,
];
const SCHEMA_ALTER = [
  `ALTER TABLE sessions ADD COLUMN version TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE sessions ADD COLUMN platform TEXT NOT NULL DEFAULT ''`,
];
let schemaReady = null;
function ensureSchema(db) {
  if (!db) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const q of SCHEMA_EXTRA) await db.prepare(q).run();
      for (const q of SCHEMA_ALTER) { try { await db.prepare(q).run(); } catch {} }   // 欄位已經有了
    })().catch((e) => { schemaReady = null; console.error("ensureSchema", e); });
  }
  return schemaReady;
}

// ── 存檔歷史：每個學生留最近 10 份 ──
const HISTORY_KEEP = 10;
const HISTORY_GAP_MS = 20 * 60 * 1000;   // 平常 20 分鐘最多存一份；看起來進度變少了就馬上存
const saveVerOf = (sv) => (sv && typeof sv === "object" ? Number(sv.ver) || 1 : 0);
const starSum = (sv) => Object.values(sv?.stars ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
function historyInsert(db, studentId, saveJson, reason, now) {
  let sv = null; try { sv = JSON.parse(saveJson); } catch {}
  return db.prepare(`INSERT INTO save_history (student_id, save_json, lv, ver, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(studentId, saveJson, Math.max(1, Math.round(Number(sv?.lv) || 1)), saveVerOf(sv), reason, now);
}
const historyPrune = (db, studentId) => db.prepare(
  `DELETE FROM save_history WHERE student_id = ? AND id NOT IN (SELECT id FROM save_history WHERE student_id = ? ORDER BY id DESC LIMIT ${HISTORY_KEEP})`
).bind(studentId, studentId);

// ── 數值調整：寫入前檢查欄位型別（2026-12-02）。只收 src/balance.js 有的欄位，型別要一樣 ──
const BALANCE_SHAPE = {
  hpUnit: "obj", kindMul: "obj", hitsByRemaining: "obj", tierMul: "arr", damageJitter: "num", shieldHitMul: "num",
  ultMinUnits: "num", bossUnitMul: "num", bossUltMul: "num", segments: "obj", perfect: "obj", autoMagic: "obj",
  bossExtraQuestions: "num", traits: "obj", exam: "obj", challenge: "obj", stars: "obj", coins: "obj", coinLenMul: "obj",
};
const okLeaf = (v) => (typeof v === "number" && Number.isFinite(v)) || typeof v === "boolean" || (typeof v === "string" && v.length <= 200);
function okObj(v, depth) {
  if (!v || typeof v !== "object" || Array.isArray(v) || depth > 3) return false;
  const ks = Object.keys(v);
  if (ks.length > 40) return false;
  return ks.every((k) => /^[A-Za-z0-9_]{1,32}$/.test(k) && (okLeaf(v[k]) || okObj(v[k], depth + 1)));
}
/** 回傳錯誤訊息；沒問題回傳空字串 */
function checkBalance(b) {
  if (b === null) return "";
  if (typeof b !== "object" || Array.isArray(b)) return "數值調整要是 JSON 物件，例如 {\"hpUnit\":{\"g1\":40}}";
  for (const [k, v] of Object.entries(b)) {
    const shape = BALANCE_SHAPE[k];
    if (!shape) return `沒有「${k}」這個欄位`;
    if (shape === "num" && !(typeof v === "number" && Number.isFinite(v))) return `「${k}」要是數字`;
    if (shape === "arr" && !(Array.isArray(v) && v.length <= 10 && v.every((x) => typeof x === "number" && Number.isFinite(x)))) return `「${k}」要是數字的清單`;
    if (shape === "obj" && !okObj(v, 1)) return `「${k}」的格式不對：裡面要是數字`;
  }
  return "";
}

// ── 錯誤回報（2026-12-02 第 11 批）──
const ERR_PER_MIN = 30;          // 同一個網路位址每分鐘最多收幾筆（整間教室共用一個位址；前端自己也會節流：每台每分鐘 5 筆）
const ERR_KEEP = 1000;           // 資料表最多留幾筆
const SYNC_MAX_BYTES = 600_000;  // sync 一次最多收多大
const ERRREP_MAX_BYTES = 16_000;
async function shortHash(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ── 登入次數限制（2026-11-30 第 3 批）──
// 學生：同一台裝置 10 分鐘內輸錯 8 次就暫停；同一個網路位址（整間教室共用）40 次。老師：同一個網路位址 10 次。
const FAIL_WINDOW = 10 * 60 * 1000;
const FAIL_MAX = { dev: 8, ip: 40, a: 10 };
const clientIp = (req) => req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
async function lockedFor(db, keys) {
  const now = Date.now();
  let wait = 0;
  for (const k of keys) {
    const row = await db.prepare(`SELECT count, first_at FROM login_fail WHERE key = ?`).bind(k).first().catch(() => null);
    const max = FAIL_MAX[k.split(":")[0]] ?? 8;
    if (row && now - row.first_at < FAIL_WINDOW && row.count >= max) wait = Math.max(wait, FAIL_WINDOW - (now - row.first_at));
  }
  return Math.ceil(wait / 1000);
}
async function recordFail(db, keys) {
  const now = Date.now();
  // 隱私：超過一天的失敗紀錄（裝置編號、網路位址）直接刪掉
  await db.prepare(`DELETE FROM login_fail WHERE first_at < ?`).bind(now - 24 * 60 * 60 * 1000).run().catch(() => {});
  for (const k of keys) {
    await db.prepare(`INSERT INTO login_fail (key, count, first_at) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET count = CASE WHEN ? - login_fail.first_at >= ? THEN 1 ELSE login_fail.count + 1 END,
                                     first_at = CASE WHEN ? - login_fail.first_at >= ? THEN ? ELSE login_fail.first_at END`)
      .bind(k, now, now, FAIL_WINDOW, now, FAIL_WINDOW, now).run().catch(() => {});
  }
}
async function clearFail(db, keys) { for (const k of keys) await db.prepare(`DELETE FROM login_fail WHERE key = ?`).bind(k).run().catch(() => {}); }
const lockMsg = (sec) => `輸錯太多次了，請 ${Math.max(1, Math.ceil(sec / 60))} 分鐘後再試。`;

function normCode(raw) {
  return String(raw ?? "").toUpperCase().replace(/[\s\-_－—]+/g, "");
}

function cleanPart(raw) {
  return String(raw ?? "").trim().toUpperCase().replace(/[\s\-_－—]+/g, "");
}

function padSeat(raw) {
  const s = cleanPart(raw);
  return /^\d{1,2}$/.test(s) ? s.padStart(2, "0") : s;
}

function randChars(n) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

function randToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// 2026-11-26 使用者：學生只要輸入 4 碼數字就能登入（0000～9999，可以有 0；重複就重抽）
// 舊的「班級-組別-座號-2碼」代碼照樣能登入（比對 login_key）
function buildLoginCode() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  const loginCode = String(n[0] % 10000).padStart(4, "0");
  return { loginCode, loginKey: normCode(loginCode) };
}

function calcProgressPct(save) {
  if (!save || typeof save !== "object") return 0;
  const p = save.practice ?? {};
  // 2026-11-26 簡單困難合併成一關：每個單元 3 星＝100%（舊存檔的 -1 取比較高的）
  const sum = ALL_BRANCHES.reduce((acc, b) => acc + Math.min(3, Math.max(Number(p[`${b}-0`]) || 0, Number(p[`${b}-1`]) || 0)) / 3, 0);
  return Math.round((sum / ALL_BRANCHES.length) * 100);
}

// ── 教師後台驗證（HMAC-SHA256 Token，有效期 7 天） ──
async function hmacSign(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function makeAdminToken(secret) {
  const exp = Date.now() + 7 * 864e5;
  const payload = `admin.${exp}`;
  const sig = await hmacSign(secret, payload);
  return `${payload}.${sig}`;
}

async function verifyAdmin(req, env) {
  const secret = env.ADMIN_PASSWORD || "";
  if (!secret) return false;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : (new URL(req.url).searchParams.get("token") ?? "");
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expect = await hmacSign(secret, `admin.${exp}`);
  return safeEq(parts[2], expect);
}

const TOO_BIG = Symbol("too-big");
async function readBody(req, maxBytes = 200_000) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) return TOO_BIG;
  const txt = await req.text();
  if (txt.length > maxBytes) return TOO_BIG;
  if (!txt) return {};
  try { return JSON.parse(txt); } catch { return null; }
}

// Excel 開 CSV 會把 0427 變成 427 → 用 ="0427" 讓它當文字
const xlText = (v) => (/^\d+$/.test(String(v ?? "")) ? `="${v}"` : v);

function csvCell(v) {
  const s = String(v ?? "").replace(/\r?\n/g, " ");
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csvResponse(filename, header, rows) {
  const body = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "cache-control": "no-store",
    },
  });
}

function formatStudentRow(r) {
  return {
    id: r.id,
    classId: r.class_id,
    classCode: r.class_code,
    className: r.class_name,
    groupName: r.group_name,
    seatNo: r.seat_no,
    name: r.name,
    loginCode: r.login_code,
    lv: r.lv,
    progressPct: r.progress_pct,
    reviewCount: r.review_count,
    totalPlaySec: r.total_play_sec,
    weekPlaySec: r.week_play_sec ?? 0,
    sessionCount: r.session_count,
    totalAnswered: r.total_answered,
    totalCorrect: r.total_correct,
    lastSeenAt: r.last_seen_at,
  };
}

async function createUniqueStudent(db, classId, classCode, groupName, seatNo, name) {
  const g = cleanPart(groupName);
  const seat = padSeat(seatNo);
  const cleanName = String(name ?? "").trim();
  if (!cleanName) throw new Error("姓名不能為空");
  for (let tries = 0; tries < 20; tries++) {
    const { loginCode, loginKey } = buildLoginCode(classCode, g, seat);
    const token = randToken();
    try {
      const res = await db.prepare(
        `INSERT INTO students (class_id, group_name, seat_no, name, login_code, login_key, token)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(classId, g, seat, cleanName, loginCode, loginKey, token).run();
      return { id: res.meta?.last_row_id, classId, classCode, groupName: g, seatNo: seat, name: cleanName, loginCode };
    } catch (e) {
      if (!String(e?.message ?? e).includes("UNIQUE")) throw e;
    }
  }
  throw new Error("無法產生不重複的登入碼");
}

// ── 營運設定（2026-11-30 第 2 批：線上遊戲基礎） ──
//   maintenance { on, message }   維護模式：學生打開遊戲會看到「維護中」（老師登入可以照玩）
//   notice      { id, title, body } 公告：標題頁跳一次，之後在「公告」按鈕看
//   balance     { …balance.js 的欄位 } 數值調整：不用改版就能調平衡（只蓋有給的欄位）
//   minShell    { android, windows } App 外殼的最低版本（第 4、5 批用）
//   taskPool    { g34: [...], g56: [...] } 素養任務：每一區輪流出哪些操作板（null＝用遊戲裡的預設）
const CONFIG_KEYS = ["maintenance", "notice", "balance", "minShell", "taskPool"];
let configCache = null;
/** sync 每次都要看維護狀態：30 秒內用同一份 */
async function readConfigCached(db) {
  if (configCache && Date.now() - configCache.at < 30_000) return configCache.v;
  const v = await readConfig(db);
  configCache = { v, at: Date.now() };
  return v;
}
async function readConfig(db) {
  const out = { maintenance: { on: false, message: "" }, notice: null, balance: null, minShell: null, taskPool: null };
  try {
    const { results } = await db.prepare(`SELECT key, value FROM app_config`).all();
    for (const r of results ?? []) if (CONFIG_KEYS.includes(r.key)) { try { out[r.key] = JSON.parse(r.value); } catch {} }
  } catch {}            // 還沒建表（舊資料庫）就用預設值
  return out;
}
async function writeConfig(db, key, value) {
  configCache = null;
  await db.prepare(`INSERT INTO app_config (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(key, JSON.stringify(value)).run();
}
// 現在部署的遊戲版本：打包時寫在 dist/math/version.json（本地開發沒有這個檔＝"dev"）
let versionCache = null;
async function currentVersion(req, env) {
  if (versionCache && Date.now() - versionCache.at < 30_000) return versionCache.v;
  let v = { version: "dev", builtAt: null };
  try {
    const r = await env.ASSETS?.fetch(new Request(new URL("/math/version.json", req.url)));
    if (r?.ok) { const d = await r.json(); if (d?.version) v = { version: String(d.version), builtAt: d.builtAt ?? null }; }
  } catch {}
  versionCache = { v, at: Date.now() };
  return v;
}

// ── API 路由 ──
async function handleApi(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;
  const m = req.method.toUpperCase();
  const db = env.DB;
  if (p !== "/api/health" && !p.startsWith("/api/files/")) await ensureSchema(db);

  if (m === "GET" && p === "/api/health") {
    return json({ ok: true, hasAdminPassword: !!env.ADMIN_PASSWORD });
  }

  // App 的更新包：/api/files/math/…、/api/files/pixelfx/… → 遊戲檔案（走 /api/ 才有 CORS；靜態檔服務會比 Worker 先回應）
  if (m === "GET" && p.startsWith("/api/files/")) {
    const rest = p.slice("/api/files".length);
    if (!/^\/(math|pixelfx)\//.test(rest) || rest.includes("..") || !env.ASSETS) return err("找不到檔案", 404);
    const r = await env.ASSETS.fetch(new Request(new URL(rest, url)));
    return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" } });
  }

  // 遊戲啟動時問一次：最新版本、維護中嗎、公告、數值調整
  if (m === "GET" && p === "/api/version") {
    const [v, cfg] = await Promise.all([currentVersion(req, env), readConfig(db)]);
    return json({ ok: true, ...v, ...cfg });
  }

  // ── 遊戲回報錯誤（2026-12-02 第 11 批）：{ msg, stack, scene, ver, platform, ua } ──
  if (m === "POST" && p === "/api/client-error") {
    const body = await readBody(req, ERRREP_MAX_BYTES);
    if (body === TOO_BIG) return err("太大了", 413);
    if (!body || typeof body !== "object" || Array.isArray(body)) return err("格式錯誤");
    const msg = String(body.msg ?? "").trim().slice(0, 500);
    if (!msg) return err("沒有錯誤訊息");
    const now = new Date();
    const src = await shortHash(`err:${clientIp(req)}`);              // 隱私：不存網路位址，只存雜湊（節流用）
    const since = new Date(now.getTime() - 60_000).toISOString();
    const recent = await db.prepare(`SELECT COUNT(*) AS n FROM client_errors WHERE src = ? AND created_at >= ?`).bind(src, since).first().catch(() => null);
    if ((recent?.n ?? 0) >= ERR_PER_MIN) return json({ ok: true, dropped: true }, 429);
    await runAll(db, [
      db.prepare(`INSERT INTO client_errors (created_at, msg, stack, scene, ver, platform, ua, src) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(
        now.toISOString(), msg,
        String(body.stack ?? "").slice(0, 4000),
        String(body.scene ?? "").slice(0, 60),
        String(body.ver ?? "").slice(0, 40),
        String(body.platform ?? "").slice(0, 20),
        String(body.ua ?? req.headers.get("user-agent") ?? "").slice(0, 300),
        src),
      db.prepare(`DELETE FROM client_errors WHERE id <= (SELECT id FROM client_errors ORDER BY id DESC LIMIT 1 OFFSET ${ERR_KEEP})`),
    ]);
    return json({ ok: true });
  }

  // ── 學生端 API ──
  if (m === "POST" && p === "/api/student/login") {
    const body = await readBody(req);
    if (!body) return err("格式錯誤");
    const key = normCode(body.code);
    if (!key) return err("請輸入學生代碼");
    const dev = String(body.device ?? "").slice(0, 40);
    const limitKeys = [`ip:${clientIp(req)}`, ...(dev ? [`dev:${dev}`] : [])];
    const wait = await lockedFor(db, limitKeys);
    if (wait) return err(lockMsg(wait), 429, { retryAfter: wait });
    const row = await db.prepare(
      `SELECT s.*, c.code AS class_code, c.name AS class_name
       FROM students s JOIN classes c ON c.id = s.class_id
       WHERE s.login_key = ?`
    ).bind(key).first();
    if (!row) { await recordFail(db, limitKeys); return err("找不到這個代碼，請再檢查一次！", 404); }
    if (dev) await clearFail(db, [`dev:${dev}`]);
    // 一個帳號同時只能在一台裝置玩（2026-11-30 第 3 批）：每次登入都換一張新的憑證，舊裝置下次同步就會被登出
    const now = new Date().toISOString();
    const token = randToken();
    await db.prepare(`UPDATE students SET token = ?, last_seen_at = ? WHERE id = ?`).bind(token, now, row.id).run();
    let save = null;
    if (row.save_json) { try { save = JSON.parse(row.save_json); } catch {} }
    return json({ ok: true, token, student: formatStudentRow({ ...row, last_seen_at: now }), save });
  }

  if (m === "GET" && p === "/api/student/me") {
    const auth = req.headers.get("authorization") ?? "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!token) return err("未登入", 401);
    const row = await db.prepare(
      `SELECT s.*, c.code AS class_code, c.name AS class_name
       FROM students s JOIN classes c ON c.id = s.class_id
       WHERE s.token = ?`
    ).bind(token).first();
    if (!row) return err("這個帳號在別台裝置登入了，或是老師更新了你的帳號。要繼續玩，請重新輸入代碼。", 401, { code: "replaced" });
    let save = null;
    if (row.save_json) { try { save = JSON.parse(row.save_json); } catch {} }
    return json({ ok: true, student: formatStudentRow(row), save });
  }

  if (m === "POST" && p === "/api/student/sync") {
    const body = await readBody(req, SYNC_MAX_BYTES);
    if (body === TOO_BIG) return err("資料太大了", 413);
    if (!body || typeof body !== "object") return err("格式錯誤");
    const auth = req.headers.get("authorization") ?? "";
    const token = (auth.startsWith("Bearer ") ? auth.slice(7).trim() : "") || String(body.token ?? "");
    if (!token) return err("未登入", 401);
    const st = await db.prepare(`SELECT * FROM students WHERE token = ?`).bind(token).first();
    if (!st) return err("這個帳號在別台裝置登入了，或是老師更新了你的帳號。要繼續玩，請重新輸入代碼。", 401, { code: "replaced" });

    const now = new Date().toISOString();
    const writes = [];
    const isoOr = (v, dflt) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? new Date(t).toISOString() : dflt; };

    // 1. 遊玩場次與活躍秒數（以 client_sid 冪等更新，絕不重複累加）。session＝這一場；sessions＝之前沒傳完的（最多 10 場）
    //    2026-12-02 審查：關分頁時 visibilitychange、pagehide 兩個 sendBeacon 會同時到，先查再寫會重複加總；
    //    改成 SQL 裡取 MAX、學生的總時間／場次／作答數直接從 sessions 加總（重複送幾次都一樣）
    const rawSessions = [body.session, ...(Array.isArray(body.sessions) ? body.sessions.slice(0, 10) : [])].filter((x) => x && typeof x === "object" && x.clientSid);
    const bySid = new Map();
    for (const x of rawSessions) {
      const sid = String(x.clientSid).slice(0, 64);
      const answered = Math.max(0, Math.min(10000, Math.round(Number(x.answered) || 0)));
      bySid.set(sid, {
        sid,
        activeSec: Math.max(0, Math.min(86400, Math.round(Number(x.activeSec) || 0))),
        answered,
        correct: Math.max(0, Math.min(answered, Math.round(Number(x.correct) || 0))),
        startedAt: isoOr(x.startedAt, now),          // 一律存成 ISO（每日統計用 date(started_at, '+8 hours') 才算得出來）
        version: String(x.version ?? "").slice(0, 40),
        platform: String(x.platform ?? "").slice(0, 20),
      });
    }
    for (const x of bySid.values()) {
      writes.push(db.prepare(
        `INSERT INTO sessions (student_id, client_sid, started_at, ended_at, active_sec, answered, correct, version, platform)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(client_sid) DO UPDATE SET ended_at = excluded.ended_at,
           active_sec = MAX(active_sec, excluded.active_sec), answered = MAX(answered, excluded.answered), correct = MAX(correct, excluded.correct)
         WHERE sessions.student_id = excluded.student_id`
      ).bind(st.id, x.sid, x.startedAt, now, x.activeSec, x.answered, x.correct, x.version, x.platform));
    }

    // 2. 新增錯題事件紀錄（保留歷史，即使之後從錯題本畢業）；一次最多 50 題，前端會分批送
    //    整包用一句 SQL 寫進去（json_each），D1 一次請求的查詢數有上限，不能一題一句
    let mistakesTaken = 0;
    const mkRows = [];
    if (Array.isArray(body.mistakes)) {
      for (const mk of body.mistakes.slice(0, 50)) {
        if (!mk || typeof mk !== "object" || !mk.questionText) continue;
        mistakesTaken++;
        mkRows.push({
          m: mk.clientMid ? String(mk.clientMid).slice(0, 80) : null,
          b: String(mk.branch ?? "").slice(0, 24),
          g: String(mk.grade ?? "").slice(0, 16),
          k: String(mk.typeKey ?? "").slice(0, 64),
          q: String(mk.questionText).slice(0, 400),
          s: String(mk.studentAnswer ?? "").slice(0, 120),
          c: String(mk.correctAnswer ?? "").slice(0, 120),
          o: String(mk.mode ?? "").slice(0, 24),
          t: isoOr(mk.createdAt, now),
        });
      }
    }
    if (mkRows.length) {
      writes.push(db.prepare(
        `INSERT OR IGNORE INTO mistakes (student_id, client_mid, branch, grade, type_key, question_text, student_answer, correct_answer, mode, created_at)
         SELECT ?, json_extract(value, '$.m'), json_extract(value, '$.b'), json_extract(value, '$.g'), json_extract(value, '$.k'),
                json_extract(value, '$.q'), json_extract(value, '$.s'), json_extract(value, '$.c'), json_extract(value, '$.o'), json_extract(value, '$.t')
         FROM json_each(?) ORDER BY key`
      ).bind(st.id, JSON.stringify(mkRows)));
    }

    // 3. 已畢業的錯題標記 resolved = 1（寫在錯題後面：同一包裡的錯題也會一起畢業）
    const rKeys = Array.isArray(body.resolvedKeys) ? [...new Set(body.resolvedKeys.slice(0, 50).filter((tk) => tk && typeof tk !== "object").map((tk) => String(tk).slice(0, 64)))] : [];
    if (rKeys.length) {
      writes.push(db.prepare(
        `UPDATE mistakes SET resolved = 1, resolved_at = ? WHERE student_id = ? AND resolved = 0 AND type_key IN (SELECT value FROM json_each(?))`
      ).bind(now, st.id, JSON.stringify(rKeys)));
    }

    // 4. 存檔：比雲端的版本舊就不蓋（舊版程式不能把新版存檔降版）；蓋之前把舊的那份放進 save_history
    let save = body.save && typeof body.save === "object" && !Array.isArray(body.save) ? body.save : null;
    let saveKept = false;
    let oldSave = null;
    if (st.save_json) { try { oldSave = JSON.parse(st.save_json); } catch {} }
    const last = save && st.save_json ? await db.prepare(`SELECT created_at, reason FROM save_history WHERE student_id = ? ORDER BY id DESC LIMIT 1`).bind(st.id).first().catch(() => null) : null;
    const lastAgo = last ? Date.now() - Date.parse(last.created_at) : Infinity;
    if (save && oldSave && saveVerOf(save) < saveVerOf(oldSave)) {
      // 留一份給老師看（20 分鐘最多一份，不會把其他歷史擠掉），但不蓋掉雲端的
      // 只留最新的一份「舊版程式傳的」：舊版 App 一直玩，也不會把其他歷史擠掉
      if (!(last?.reason === "older" && lastAgo < HISTORY_GAP_MS)) writes.push(
        db.prepare(`DELETE FROM save_history WHERE student_id = ? AND reason = 'older'`).bind(st.id),
        historyInsert(db, st.id, JSON.stringify(save), "older", now), historyPrune(db, st.id));
      save = null; saveKept = true;
    }
    const saveStr = save ? JSON.stringify(save) : st.save_json;
    if (save && st.save_json && saveStr !== st.save_json) {
      const lostSome = (Number(save.lv) || 1) < (Number(oldSave?.lv) || 1) || starSum(save) < starSum(oldSave);
      if (!last || lostSome || !(lastAgo < HISTORY_GAP_MS)) {
        writes.push(historyInsert(db, st.id, st.save_json, lostSome ? "drop" : "auto", now), historyPrune(db, st.id));
      }
    }
    const lv = save ? Math.max(1, Math.round(Number(save.lv) || 1)) : st.lv;
    const progressPct = save ? calcProgressPct(save) : st.progress_pct;
    const reviewCount = save ? Object.keys(save.review ?? {}).length : st.review_count;

    writes.push(db.prepare(
      `UPDATE students
       SET save_json = ?, lv = ?, progress_pct = ?, review_count = ?,
           total_play_sec = (SELECT COALESCE(SUM(active_sec), 0) FROM sessions WHERE student_id = students.id),
           session_count = (SELECT COUNT(*) FROM sessions WHERE student_id = students.id),
           total_answered = (SELECT COALESCE(SUM(answered), 0) FROM sessions WHERE student_id = students.id),
           total_correct = (SELECT COALESCE(SUM(correct), 0) FROM sessions WHERE student_id = students.id),
           last_seen_at = ?
       WHERE id = ?`
    ).bind(saveStr, lv, progressPct, reviewCount, now, st.id));

    await runAll(db, writes);
    const cfg = await readConfigCached(db);
    return json({ ok: true, syncedAt: now, mistakesTaken, saveKept, maintenance: cfg.maintenance ?? { on: false, message: "" } });
  }

  // ── 教師後台登入 ──
  if (m === "POST" && p === "/api/admin/login") {
    const secret = env.ADMIN_PASSWORD || "";
    if (!secret) return err("尚未設定 ADMIN_PASSWORD，請先於 Cloudflare Secret 或 .dev.vars 設定教師密碼。", 503);
    const aKey = [`a:${clientIp(req)}`];
    const wait = await lockedFor(db, aKey);
    if (wait) return err(lockMsg(wait), 429, { retryAfter: wait });
    const body = await readBody(req);
    if (!body || !safeEq(String(body.password ?? ""), secret)) { await recordFail(db, aKey); return err("密碼錯誤", 401); }
    await clearFail(db, aKey);
    const token = await makeAdminToken(secret);
    return json({ ok: true, token });
  }

  // ── 以下全部需要教師權限 ──
  if (p.startsWith("/api/admin/")) {
    if (!(await verifyAdmin(req, env))) return err("需要教師登入", 401);

    // 營運：看設定／改設定（維護、公告、數值、外殼版本）
    if (m === "GET" && p === "/api/admin/ops") {
      const [v, cfg] = await Promise.all([currentVersion(req, env), readConfig(db)]);
      return json({ ok: true, ...v, ...cfg });
    }
    if (m === "POST" && p === "/api/admin/ops") {
      const body = await readBody(req);
      if (!body || typeof body !== "object") return err("格式錯誤");
      if ("maintenance" in body) {
        const mt = body.maintenance ?? {};
        await writeConfig(db, "maintenance", { on: !!mt.on, message: String(mt.message ?? "").slice(0, 300) });
      }
      if ("notice" in body) {
        const n = body.notice;
        if (!n || !String(n.title ?? "").trim()) await writeConfig(db, "notice", null);
        else await writeConfig(db, "notice", { id: Date.now(), title: String(n.title).trim().slice(0, 60), body: String(n.body ?? "").slice(0, 1000) });
      }
      if ("balance" in body) {
        const b = body.balance;
        const bad = checkBalance(b);
        if (bad) return err(bad);
        await writeConfig(db, "balance", b);
      }
      if ("minShell" in body) {
        const ms = body.minShell;
        if (ms !== null && ms !== undefined && (typeof ms !== "object" || Array.isArray(ms))) return err("App 最低版本格式錯誤");
        await writeConfig(db, "minShell", ms ? { android: Math.max(0, Math.round(Number(ms.android) || 0)), windows: Math.max(0, Math.round(Number(ms.windows) || 0)), androidUrl: String(ms.androidUrl ?? "").slice(0, 300) } : null);
      }
      if ("taskPool" in body) {
        // 每一區：操作板代號的清單（只收英文小寫的短代號，最多 30 個）。null＝回到預設
        const tp = body.taskPool, clean = {};
        if (tp !== null) {
          if (typeof tp !== "object" || Array.isArray(tp)) return err("操作板設定格式錯誤");
          for (const g of ["g34", "g56"]) if (Array.isArray(tp[g])) clean[g] = tp[g].filter((b) => typeof b === "string" && /^[a-z]{2,16}$/.test(b)).slice(0, 30);
        }
        await writeConfig(db, "taskPool", tp === null ? null : clean);
      }
      const cfg = await readConfig(db);
      return json({ ok: true, ...cfg });
    }

    // 遊戲回報的錯誤：最近 100 筆／全部清除
    if (p === "/api/admin/errors") {
      if (m === "GET") {
        const { results } = await db.prepare(`SELECT id, created_at, msg, stack, scene, ver, platform, ua FROM client_errors ORDER BY id DESC LIMIT 100`).all();
        const total = await db.prepare(`SELECT COUNT(*) AS n FROM client_errors`).first().catch(() => null);
        return json({ ok: true, errors: results ?? [], total: total?.n ?? 0 });
      }
      if (m === "DELETE") {
        await db.prepare(`DELETE FROM client_errors`).run();
        return json({ ok: true });
      }
    }

    // 班級列表／新增／刪除
    if (m === "GET" && p === "/api/admin/classes") {
      const { results } = await db.prepare(
        `SELECT c.*, COUNT(s.id) AS student_count
         FROM classes c LEFT JOIN students s ON s.class_id = c.id
         GROUP BY c.id ORDER BY c.code ASC`
      ).all();
      return json({ ok: true, classes: results });
    }

    if (m === "POST" && p === "/api/admin/classes") {
      const body = await readBody(req);
      const code = cleanPart(body?.code);
      const name = String(body?.name ?? "").trim() || code;
      if (!code) return err("請輸入班級代碼（例如 402）");
      try {
        const res = await db.prepare(`INSERT INTO classes (code, name) VALUES (?, ?)`).bind(code, name).run();
        return json({ ok: true, id: res.meta?.last_row_id, code, name });
      } catch (e) {
        if (String(e?.message ?? e).includes("UNIQUE")) return err(`班級代碼「${code}」已存在`, 409);
        throw e;
      }
    }

    // 全班重發 4 碼代碼（舊代碼失效）
    const clsRegen = p.match(/^\/api\/admin\/classes\/(\d+)\/regen-codes$/);
    if (m === "POST" && clsRegen) {
      const { results } = await db.prepare(`SELECT id FROM students WHERE class_id = ?`).bind(Number(clsRegen[1])).all();
      let n = 0;
      for (const r of results) {
        for (let tries = 0; tries < 20; tries++) {
          const { loginCode, loginKey } = buildLoginCode();
          try {
            await db.prepare(`UPDATE students SET login_code = ?, login_key = ?, token = ? WHERE id = ?`).bind(loginCode, loginKey, randToken(), r.id).run();
            n++; break;
          } catch (e) { if (!String(e?.message ?? e).includes("UNIQUE")) throw e; }
        }
      }
      return json({ ok: true, count: n });
    }

    const clsDel = p.match(/^\/api\/admin\/classes\/(\d+)$/);
    if (m === "DELETE" && clsDel) {
      await db.prepare(`DELETE FROM classes WHERE id = ?`).bind(Number(clsDel[1])).run();
      return json({ ok: true });
    }

    // 批量／單筆新增學生
    if (m === "POST" && p === "/api/admin/students/bulk") {
      const body = await readBody(req);
      const classId = Number(body?.classId);
      const cls = await db.prepare(`SELECT * FROM classes WHERE id = ?`).bind(classId).first();
      if (!cls) return err("找不到指定的班級", 404);
      const rows = Array.isArray(body?.rows) ? body.rows : [];
      if (!rows.length) return err("名單是空的");
      const created = [];
      for (const r of rows.slice(0, 200)) {
        const name = String(r?.name ?? "").trim();
        if (!name) continue;
        created.push(await createUniqueStudent(db, cls.id, cls.code, r.group ?? r.groupName ?? "", r.seat ?? r.seatNo ?? "", name));
      }
      return json({ ok: true, created });
    }

    // 單一學生動作：重設進度、重發代碼、刪除、查詢詳情
    const stAct = p.match(/^\/api\/admin\/students\/(\d+)\/(reset|regen-code)$/);
    if (m === "POST" && stAct) {
      const id = Number(stAct[1]), act = stAct[2];
      const st = await db.prepare(
        `SELECT s.*, c.code AS class_code FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?`
      ).bind(id).first();
      if (!st) return err("找不到學生", 404);
      if (act === "reset") {
        const now = new Date().toISOString();
        await runAll(db, [
          st.save_json ? historyInsert(db, id, st.save_json, "reset", now) : null,      // 重設前留一份（按錯了可以還原）
          st.save_json ? historyPrune(db, id) : null,
          db.prepare(`DELETE FROM sessions WHERE student_id = ?`).bind(id),
          db.prepare(`DELETE FROM mistakes WHERE student_id = ?`).bind(id),
          db.prepare(
            `UPDATE students SET save_json = NULL, lv = 1, progress_pct = 0, review_count = 0,
             total_play_sec = 0, session_count = 0, total_answered = 0, total_correct = 0, last_seen_at = NULL, token = ?
             WHERE id = ?`
          ).bind(randToken(), id),
        ]);
        return json({ ok: true });
      }
      for (let tries = 0; tries < 20; tries++) {
        const { loginCode, loginKey } = buildLoginCode(st.class_code, st.group_name, st.seat_no);
        const token = randToken();
        try {
          await db.prepare(`UPDATE students SET login_code = ?, login_key = ?, token = ? WHERE id = ?`).bind(loginCode, loginKey, token, id).run();
          return json({ ok: true, loginCode });
        } catch (e) {
          if (!String(e?.message ?? e).includes("UNIQUE")) throw e;
        }
      }
      return err("重發代碼失敗", 500);
    }

    // 存檔歷史：看最近 10 份／還原其中一份（還原前把現在的也放進歷史；學生要重新輸入代碼才會拿到）
    const stHist = p.match(/^\/api\/admin\/students\/(\d+)\/(history|restore)$/);
    if (stHist) {
      const id = Number(stHist[1]);
      const st = await db.prepare(`SELECT id, save_json FROM students WHERE id = ?`).bind(id).first();
      if (!st) return err("找不到學生", 404);
      if (m === "GET" && stHist[2] === "history") {
        const { results } = await db.prepare(`SELECT id, save_json, lv, ver, reason, created_at FROM save_history WHERE student_id = ? ORDER BY id DESC LIMIT ${HISTORY_KEEP}`).bind(id).all();
        const history = (results ?? []).map((r) => {
          let sv = null; try { sv = JSON.parse(r.save_json); } catch {}
          return { id: r.id, createdAt: r.created_at, lv: r.lv, ver: r.ver, reason: r.reason, coins: Number(sv?.coins) || 0, stars: starSum(sv), progressPct: calcProgressPct(sv), bytes: r.save_json.length };
        });
        return json({ ok: true, history });
      }
      if (m === "POST" && stHist[2] === "restore") {
        const body = await readBody(req);
        const hid = Number(body?.historyId);
        const h = Number.isInteger(hid) ? await db.prepare(`SELECT * FROM save_history WHERE id = ? AND student_id = ?`).bind(hid, id).first() : null;
        if (!h) return err("找不到這份存檔", 404);
        let sv = null; try { sv = JSON.parse(h.save_json); } catch {}
        if (!sv || typeof sv !== "object") return err("這份存檔壞掉了，不能還原");
        const now = new Date().toISOString();
        await runAll(db, [
          st.save_json ? historyInsert(db, id, st.save_json, "before-restore", now) : null,
          db.prepare(`UPDATE students SET save_json = ?, lv = ?, progress_pct = ?, review_count = ?, token = ? WHERE id = ?`)
            .bind(h.save_json, Math.max(1, Math.round(Number(sv.lv) || 1)), calcProgressPct(sv), Object.keys(sv.review ?? {}).length, randToken(), id),
          historyPrune(db, id),
        ]);
        return json({ ok: true });
      }
    }

    const stOne = p.match(/^\/api\/admin\/students\/(\d+)$/);
    if (stOne) {
      const id = Number(stOne[1]);
      if (m === "DELETE") {
        await runAll(db, [
          db.prepare(`DELETE FROM save_history WHERE student_id = ?`).bind(id),
          db.prepare(`DELETE FROM students WHERE id = ?`).bind(id),
        ]);
        return json({ ok: true });
      }
      if (m === "GET") {
        const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
        const row = await db.prepare(
          `SELECT s.*, c.code AS class_code, c.name AS class_name,
                  COALESCE((SELECT SUM(active_sec) FROM sessions WHERE student_id = s.id AND started_at >= ?), 0) AS week_play_sec
           FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?`
        ).bind(weekAgo, id).first();
        if (!row) return err("找不到學生", 404);
        const { results: sessions } = await db.prepare(
          `SELECT id, started_at, ended_at, active_sec, answered, correct, version, platform
           FROM sessions WHERE student_id = ? ORDER BY started_at DESC LIMIT 40`
        ).bind(id).all();
        const { results: mistakes } = await db.prepare(
          `SELECT id, branch, grade, type_key, question_text, student_answer, correct_answer, mode, resolved, created_at, resolved_at
           FROM mistakes WHERE student_id = ? ORDER BY created_at DESC LIMIT 200`
        ).bind(id).all();
        let save = null;
        if (row.save_json) { try { save = JSON.parse(row.save_json); } catch {} }
        return json({ ok: true, student: formatStudentRow(row), save, sessions, mistakes });
      }
    }

    // 全班總覽
    if (m === "GET" && p === "/api/admin/overview") {
      const classId = url.searchParams.get("classId");
      const group = cleanPart(url.searchParams.get("group"));
      const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();

      let sql = `
        SELECT s.*, c.code AS class_code, c.name AS class_name,
               COALESCE((SELECT SUM(active_sec) FROM sessions WHERE student_id = s.id AND started_at >= ?), 0) AS week_play_sec
        FROM students s JOIN classes c ON c.id = s.class_id WHERE 1=1`;
      const binds = [weekAgo];
      if (classId && /^\d+$/.test(classId)) { sql += ` AND s.class_id = ?`; binds.push(Number(classId)); }
      if (group) { sql += ` AND s.group_name = ?`; binds.push(group); }
      sql += ` ORDER BY c.code ASC, s.group_name ASC, s.seat_no ASC, s.name ASC`;

      const { results } = await db.prepare(sql).bind(...binds).all();
      let students = results.map(formatStudentRow);
      if (q) students = students.filter((s) => `${s.name} ${s.seatNo} ${s.groupName} ${s.loginCode} ${s.className}`.toLowerCase().includes(q));
      return json({ ok: true, students });
    }

    // 素養任務報表：每個學生的累計（taskStat）、熟到第幾級（taskLv）、最近的任務紀錄（taskLog）——都在存檔裡，這裡只是挑出來
    if (m === "GET" && p === "/api/admin/tasks") {
      const classId = url.searchParams.get("classId");
      const hasClass = classId && /^\d+$/.test(classId);
      const { results } = await db.prepare(
        `SELECT s.id, s.name, s.seat_no, s.group_name, s.save_json, c.code AS class_code, c.name AS class_name
         FROM students s JOIN classes c ON c.id = s.class_id ${hasClass ? "WHERE s.class_id = ?" : ""}
         ORDER BY c.code ASC, s.group_name ASC, s.seat_no ASC, s.name ASC`
      ).bind(...(hasClass ? [Number(classId)] : [])).all();
      const students = (results ?? []).map((r) => {
        let sv = null; if (r.save_json) { try { sv = JSON.parse(r.save_json); } catch {} }
        const log = Array.isArray(sv?.taskLog) ? sv.taskLog.slice(-50).map((t) => ({ at: t.at, board: t.board ?? t.type, level: t.level, tier: t.tier, tries: t.tries, hints: t.hints, ms: t.ms, traps: t.traps ?? [], found: (t.found ?? []).map((f) => ({ q: String(f.q ?? "").slice(0, 120), ok: !!f.ok, pick: f.pick })) })) : [];
        return { id: r.id, name: r.name, seatNo: r.seat_no, groupName: r.group_name, classCode: r.class_code, className: r.class_name, taskStat: sv?.taskStat ?? {}, taskLv: sv?.taskLv ?? {}, taskLog: log };
      });
      return json({ ok: true, students });
    }

    // 全班弱點分析
    if (m === "GET" && p === "/api/admin/analytics") {
      const classId = url.searchParams.get("classId");
      const hasClass = classId && /^\d+$/.test(classId);
      const join = hasClass ? `JOIN students s ON s.id = m.student_id WHERE s.class_id = ?` : `WHERE 1=1`;
      const binds = hasClass ? [Number(classId)] : [];

      const { results: byBranch } = await db.prepare(
        `SELECT m.branch, COUNT(*) AS total_mistakes,
                SUM(CASE WHEN m.resolved = 0 THEN 1 ELSE 0 END) AS unresolved_mistakes,
                COUNT(DISTINCT m.student_id) AS student_count
         FROM mistakes m ${join}
         GROUP BY m.branch ORDER BY total_mistakes DESC`
      ).bind(...binds).all();

      const { results: topQuestions } = await db.prepare(
        `SELECT m.branch, m.type_key, m.question_text, m.correct_answer,
                COUNT(*) AS miss_count, COUNT(DISTINCT m.student_id) AS student_count
         FROM mistakes m ${join}
         GROUP BY m.branch, m.type_key, m.question_text
         ORDER BY miss_count DESC LIMIT 20`
      ).bind(...binds).all();

      // 台灣時間（UTC+8）的日期：早上 8 點前玩的也算今天
      const since14 = twDate(Date.now() - 13 * 864e5);
      const sJoin = hasClass ? `JOIN students s ON s.id = se.student_id WHERE s.class_id = ? AND date(se.started_at, '+8 hours') >= ?` : `WHERE date(se.started_at, '+8 hours') >= ?`;
      const sBinds = hasClass ? [Number(classId), since14] : [since14];
      const { results: daily } = await db.prepare(
        `SELECT date(se.started_at, '+8 hours') AS day,
                COUNT(DISTINCT se.student_id) AS active_students,
                SUM(se.active_sec) AS active_sec,
                SUM(se.answered) AS answered,
                SUM(se.correct) AS correct
         FROM sessions se ${sJoin}
         GROUP BY day ORDER BY day ASC`
      ).bind(...sBinds).all();

      return json({ ok: true, byBranch, topQuestions, daily });
    }

    // 匯出 CSV（Excel UTF-8 BOM）
    if (m === "GET" && p === "/api/admin/export") {
      const type = url.searchParams.get("type") || "overview";
      const classId = url.searchParams.get("classId");
      const hasClass = classId && /^\d+$/.test(classId);
      const today = twDate();

      if (type === "mistakes") {
        const sql = `
          SELECT c.name AS class_name, s.group_name, s.seat_no, s.name, s.login_code,
                 m.created_at, m.branch, m.question_text, m.student_answer, m.correct_answer, m.resolved
          FROM mistakes m
          JOIN students s ON s.id = m.student_id
          JOIN classes c ON c.id = s.class_id
          ${hasClass ? "WHERE s.class_id = ?" : ""}
          ORDER BY m.created_at DESC LIMIT 5000`;
        const { results } = await (hasClass ? db.prepare(sql).bind(Number(classId)) : db.prepare(sql)).all();
        return csvResponse(
          `魔數學院-錯題明細-${today}.csv`,
          ["班級", "組別", "座號", "姓名", "登入碼", "時間", "單元", "題目", "學生作答", "正確答案", "狀態"],
          results.map((r) => [
            r.class_name, r.group_name, r.seat_no, r.name, xlText(r.login_code),
            twTime(r.created_at), UNIT_NAME[r.branch] ?? r.branch, r.question_text,
            r.student_answer, r.correct_answer, r.resolved ? "已畢業" : "未畢業",
          ])
        );
      }

      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
      const sql = `
        SELECT c.name AS class_name, s.group_name, s.seat_no, s.name, s.login_code,
               s.lv, s.progress_pct, s.review_count, s.session_count, s.total_play_sec,
               COALESCE((SELECT SUM(active_sec) FROM sessions WHERE student_id = s.id AND started_at >= ?), 0) AS week_play_sec,
               s.total_answered, s.total_correct, s.last_seen_at
        FROM students s JOIN classes c ON c.id = s.class_id
        ${hasClass ? "WHERE s.class_id = ?" : ""}
        ORDER BY c.code ASC, s.group_name ASC, s.seat_no ASC`;
      const { results } = await (hasClass ? db.prepare(sql).bind(weekAgo, Number(classId)) : db.prepare(sql).bind(weekAgo)).all();
      return csvResponse(
        `魔數學院-全班學習總表-${today}.csv`,
        ["班級", "組別", "座號", "姓名", "登入碼", "等級", "課程進度(%)", "未畢業錯題數", "遊玩次數", "本週時長(分)", "累積時長(分)", "總答題數", "正確率(%)", "最後上線"],
        results.map((r) => [
          r.class_name, r.group_name, r.seat_no, r.name, xlText(r.login_code),
          r.lv, r.progress_pct, r.review_count, r.session_count,
          Math.round((r.week_play_sec || 0) / 60 * 10) / 10,
          Math.round((r.total_play_sec || 0) / 60 * 10) / 10,
          r.total_answered,
          r.total_answered ? Math.round((r.total_correct / r.total_answered) * 100) : 0,
          r.last_seen_at ? twTime(r.last_seen_at) : "",
        ])
      );
    }

    return err("找不到 API", 404);
  }

  return err("找不到 API", 404);
}

// 純軟體版（2026-11-30）：遊戲內建在 App 裡，網址不是這個網站 → 允許 App 連後台（CORS）
//   Android App（Capacitor）：https://localhost；Windows 軟體（Electron）：app://mosu
const APP_ORIGINS = ["https://localhost", "http://localhost", "capacitor://localhost", "app://mosu"];
function withCors(req, res) {
  const o = req.headers.get("origin");
  if (!o || !APP_ORIGINS.includes(o)) return res;
  const r = new Response(res.body, res);
  r.headers.set("access-control-allow-origin", o);
  r.headers.set("access-control-allow-headers", "authorization, content-type");
  r.headers.set("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
  r.headers.set("access-control-max-age", "86400");
  r.headers.append("vary", "origin");
  return r;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      if (req.method === "OPTIONS") return withCors(req, new Response(null, { status: 204 }));
      try { return withCors(req, await handleApi(req, env)); }
      catch (e) { console.error(e); return withCors(req, err("伺服器出了點問題，請等一下再試。", 500)); }      // 不把內部訊息傳出去
    }
    if (url.pathname === "/" || url.pathname === "") {
      return Response.redirect(new URL(`/math/${url.search}`, url), 302);
    }
    // Android App 的網站驗證檔（App 和網站互相認證，App 才會全螢幕、沒有網址列）
    if (url.pathname === "/.well-known/assetlinks.json" && env.ASSETS) {
      let r = await env.ASSETS.fetch(req);
      if (!r.ok) r = await env.ASSETS.fetch(new Request(new URL("/math/assetlinks.json", url)));
      return new Response(r.body, { status: r.status, headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
    }
    if (url.pathname === "/admin") {
      return Response.redirect(new URL(`/admin/${url.search}`, url), 302);
    }
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response("Not Found", { status: 404 });
  },
};
