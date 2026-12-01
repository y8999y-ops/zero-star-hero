-- 《魔數學院》Cloudflare D1 (SQLite) 資料庫結構
-- 套用方式：
--   本地：npx wrangler d1 execute mosu-db --local --file=worker/schema.sql
--   雲端：npx wrangler d1 execute mosu-db --remote --file=worker/schema.sql

CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,           -- 班級代碼，例如 402
  name TEXT NOT NULL,                  -- 班級名稱，例如 四年二班
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL DEFAULT '', -- 組別，例如 1、A（可留空）
  seat_no TEXT NOT NULL DEFAULT '',    -- 座號，例如 07
  name TEXT NOT NULL,                  -- 姓名／暱稱
  login_code TEXT NOT NULL UNIQUE,     -- 顯示用登入碼，例如 402-1-07-K9
  login_key TEXT NOT NULL UNIQUE,      -- 比對用（大寫、去連字號與空白）
  token TEXT NOT NULL UNIQUE,          -- 學生同步憑證
  save_json TEXT,                      -- 完整遊戲存檔 JSON
  lv INTEGER NOT NULL DEFAULT 1,
  progress_pct INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  total_play_sec INTEGER NOT NULL DEFAULT 0,
  session_count INTEGER NOT NULL DEFAULT 0,
  total_answered INTEGER NOT NULL DEFAULT 0,
  total_correct INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  client_sid TEXT NOT NULL UNIQUE,     -- 前端單次遊玩識別碼（避免重覆計次與重覆累計時間）
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL,
  active_sec INTEGER NOT NULL DEFAULT 0,
  answered INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS mistakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  client_mid TEXT UNIQUE,              -- 前端錯題事件去重 id
  branch TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  type_key TEXT NOT NULL DEFAULT '',
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL DEFAULT '',
  correct_answer TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT '',
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_sessions_student_time ON sessions(student_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_mistakes_student_time ON mistakes(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mistakes_branch ON mistakes(branch, resolved);

-- 營運設定（2026-11-30 第 2 批）：維護模式、公告、數值調整、外殼最低版本。key → JSON
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 登入失敗次數（2026-11-30 第 3 批）：防止亂猜 4 位數代碼、老師密碼。key＝dev:裝置／ip:網路位址／a:老師
CREATE TABLE IF NOT EXISTS login_fail (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  first_at INTEGER NOT NULL
);

-- 存檔歷史（2026-12-02 第 11 批）：雲端存檔被蓋掉之前留一份，每個學生留最近 10 份，後台可以還原
CREATE TABLE IF NOT EXISTS save_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  save_json TEXT NOT NULL,
  lv INTEGER NOT NULL DEFAULT 1,
  ver INTEGER NOT NULL DEFAULT 0,      -- 存檔版本（save.js SAVE_VERSION）
  reason TEXT NOT NULL DEFAULT '',     -- auto 定時、drop 進度變少、older 舊版程式傳的（沒有蓋掉）、reset、before-restore
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_save_history_student ON save_history(student_id, id DESC);

-- 遊戲回報的錯誤（2026-12-02 第 11 批）：POST /api/client-error，後台營運頁看最近 100 筆。src＝網路位址的雜湊（節流用，不存位址本身）
CREATE TABLE IF NOT EXISTS client_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  msg TEXT NOT NULL DEFAULT '',
  stack TEXT NOT NULL DEFAULT '',
  scene TEXT NOT NULL DEFAULT '',
  ver TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT '',
  ua TEXT NOT NULL DEFAULT '',
  src TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_client_errors_src ON client_errors(src, created_at);

-- sessions 的 version、platform 欄位（2026-12-02）：SQLite 的 ALTER 不能重複執行，所以不寫在這裡，
-- 由 worker/index.js 的 ensureSchema() 每次開機補（已經有了就略過）。
