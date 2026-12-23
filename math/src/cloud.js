// 學生代碼登入、雲端存檔同步、活躍遊玩時長與錯題紀錄上報。
// 若目前是純靜態離線環境（沒有 /api/health），會自動安靜退回原本的 localStorage 模式。

import { el } from "./ui.js";
import { api, openExternal, isApp, APP } from "./platform.js";
import { sfx } from "./audio.js";
import { freshSave, writeSave, migrateSave, isTooNew } from "./save.js";
import { applySettings } from "./settings.js";
import { applyOutfit } from "./scenes/shop.js";

const AUTH_KEY = "mosu-academy-cloud-v1";
// 2026-11-26 使用者：老師跟學生在同一個頁面登入；老師用密碼登入後可以開後台，也可以試玩（試玩不記錄）
const TEACHER_KEY = "mosu-admin-token-v1";   // 跟 /admin/ 共用同一把鑰匙，登入一次兩邊都能用
const IDLE_MS = 60_000;        // 60 秒沒有操作就暫停計時，避免開著網頁忘記關灌水

// 一次同步最多送幾題錯題（伺服器一次只收 50 題）
export const MISTAKE_CHUNK = 50;
const PENDING_KEY = "mosu-cloud-pending-v1";   // 還沒傳上去的錯題、畢業、遊玩紀錄（關掉 App、斷網都記得）
const PENDING_MAX = 500;                        // 最多存幾題，太久沒連線就丟最舊的
const PAGE_VER = (() => { try { return document.querySelector('meta[name="mosu-version"]')?.getAttribute("content") ?? "dev"; } catch { return "dev"; } })();
const PLATFORM = (() => {
  if (APP?.platform) return String(APP.platform);
  try { const sh = JSON.parse(sessionStorage.getItem("mosu-shell") || "null"); if (sh?.app) return String(sh.app); } catch {}
  return "web";
})();

let available = false;
let auth = loadAuth();         // { token, student } | null
let session = null;            // { clientSid, startedAt, activeSec, answered, correct, version, platform }
let pendingMistakes = [];      // [{ clientMid, … }]
let pendingResolved = new Map();   // typeKey → 序號（送出後又畢業一次的不會被清掉）
let oldSessions = [];          // 之前沒傳完的遊玩紀錄（重開遊戲後補傳；伺服器照 clientSid 合併，不會重複算）
let resolvedSeq = 0;
let saveSeq = 0;               // 存檔改過幾次（送出時記下來，回來時還一樣才清掉「還沒傳」）
let latestSave = null;
let lastActivity = Date.now();
let lastSentSec = 0;
let dirty = false;
let syncTimer = null;
let listeners = new Set();
let initialized = false;
let gameRef = null;            // 被別台裝置登入時要回標題頁

// 這台裝置的編號（登入次數限制用：同一台輸錯太多次才擋，不會擋到同一間教室的其他人）
function deviceId() {
  try {
    let d = localStorage.getItem("mosu-device-id");
    if (!d) { d = makeId("d"); localStorage.setItem("mosu-device-id", d); }
    return d;
  } catch { return ""; }
}

/** 一個帳號同時只能在一台裝置玩（2026-11-30 第 3 批）：後台說憑證被換掉了 → 這台登出、回標題、跳提示 */
function kicked(msg) {
  if (!auth) return;
  saveAuth(null);
  session = null;
  clearPending();
  const game = gameRef;
  if (!game) return;
  game.save = freshSave();
  writeSave(game.save, { silent: true });
  applySettings(game.save.settings);
  applyOutfit(game.save);
  game.go("title");
  setTimeout(() => {
    const back = el("div.cloudback");
    back.append(el("div.panel.cloudmodal", {},
      el("div.ptitle", {}, "這台已經登出"),
      el("div.loginwarn", {}, msg || "這個帳號可能已經在其他裝置登入，也可能是老師更新了帳號。要在這台繼續玩，請重新輸入代碼。"),
      el("div.cloudbtns", {},
        el("button.btn.gold", { onclick: () => { back.remove(); openLoginModal(game, (c) => { if (c) game.show("title"); }); } }, "重新登入"),
        el("button.btn", { onclick: () => back.remove() }, "知道了"))));
    document.querySelector("#app")?.append(back);
  }, 700);
}

function loadAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveAuth(next) {
  auth = next;
  if (!next) { try { localStorage.removeItem("mosu-cloud-unsynced"); } catch {} }   // 登出了：沒有要傳的進度
  try {
    if (next) localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    else localStorage.removeItem(AUTH_KEY);
  } catch {}
  listeners.forEach((fn) => { try { fn(auth?.student ?? null); } catch {} });
}

// ── 還沒傳的資料存在裝置上（2026-12-02 第 11 批）──
const ownerOf = (st) => String(st?.id ?? st?.loginCode ?? "");
function persistPending() {
  try {
    if (!auth?.student) return;
    if (pendingMistakes.length > PENDING_MAX) pendingMistakes = pendingMistakes.slice(-PENDING_MAX);
    const sessions = [...oldSessions, ...(session && session.activeSec > lastSentSec ? [session] : [])].slice(-10);
    if (!pendingMistakes.length && !pendingResolved.size && !sessions.length) { localStorage.removeItem(PENDING_KEY); return; }
    localStorage.setItem(PENDING_KEY, JSON.stringify({ owner: ownerOf(auth.student), mistakes: pendingMistakes, resolved: [...pendingResolved.keys()], sessions }));
  } catch {}
}
let persistTimer = null;
const persistSoon = () => { clearTimeout(persistTimer); persistTimer = setTimeout(persistPending, 1000); };

/** 讀回上次沒傳完的（只認同一個學生的） */
function restorePending() {
  try {
    const d = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (!d) return;
    if (!auth?.student || String(d.owner) !== ownerOf(auth.student)) { localStorage.removeItem(PENDING_KEY); return; }
    const have = new Set(pendingMistakes.map((m) => m.clientMid));
    for (const m of Array.isArray(d.mistakes) ? d.mistakes : []) if (m?.clientMid && !have.has(m.clientMid)) pendingMistakes.push(m);
    for (const k of Array.isArray(d.resolved) ? d.resolved : []) if (k && !pendingResolved.has(k)) pendingResolved.set(k, ++resolvedSeq);
    const sids = new Set([session?.clientSid, ...oldSessions.map((x) => x.clientSid)]);
    for (const x of Array.isArray(d.sessions) ? d.sessions : []) if (x?.clientSid && !sids.has(x.clientSid) && x.activeSec > 0) oldSessions.push({ ...x });
  } catch {}
}

function clearPending() {
  pendingMistakes = [];
  pendingResolved.clear();
  oldSessions = [];
  clearTimeout(persistTimer);
  try { localStorage.removeItem(PENDING_KEY); } catch {}
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function startSession() {
  if (session && session.activeSec > lastSentSec) oldSessions.push({ ...session });   // 上一場還沒傳完的留著補傳
  session = {
    clientSid: makeId("s"),
    startedAt: new Date().toISOString(),
    activeSec: 0,
    answered: 0,
    correct: 0,
    version: PAGE_VER,
    platform: PLATFORM,
  };
  lastSentSec = 0;
  lastActivity = Date.now();
}

// 雲端存檔也走同一套版本升級（save.js 的 migrateSave）
const hydrateSave = (raw) => migrateSave(raw);

function applyLoadedSave(game, cloudSave) {
  game.save = hydrateSave(cloudSave);
  latestSave = game.save;
  writeSave(game.save, { silent: true });
  applySettings(game.save.settings);
  applyOutfit(game.save);
}

export const isCloudAvailable = () => available;

function teacherToken() {
  let t = "";
  try { t = localStorage.getItem(TEACHER_KEY) || sessionStorage.getItem(TEACHER_KEY) || ""; } catch {}
  const exp = Number(t.split(".")[1]);
  return t && Number.isFinite(exp) && exp > Date.now() ? t : "";
}
export const isTeacher = () => !!teacherToken();
function setTeacher(t) {
  try {
    if (t) localStorage.setItem(TEACHER_KEY, t); else localStorage.removeItem(TEACHER_KEY);
    sessionStorage.removeItem(TEACHER_KEY);
  } catch {}
  listeners.forEach((fn) => { try { fn(auth?.student ?? null); } catch {} });
}
/** 標題頁右上角那顆按鈕的字 */
export const accountLabel = () => isTeacher() ? "老師 ▾" : auth?.student ? `${formatStudentLabel(auth.student)} ▾` : "登入";

/** 老師用密碼登入（學生先登出，避免老師試玩寫進學生的存檔） */
export async function loginTeacher(password, game) {
  if (!password) return { ok: false, error: "請輸入密碼" };
  try {
    const res = await fetch(api("/api/admin/login"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) return { ok: false, error: data.error || "密碼錯誤" };
    if (auth) await logoutCloud(game, { stay: true });
    setTeacher(data.token);
    return { ok: true };
  } catch {
    return { ok: false, error: "連線失敗，請確認網路狀態" };
  }
}
export function logoutTeacher() { setTeacher(""); }
export const getStudent = () => auth?.student ?? null;
export function onAuthChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function formatStudentLabel(st) {
  if (!st) return "";
  return [st.className || st.classCode, st.groupName ? `${st.groupName}組` : "", st.seatNo ? `${st.seatNo}號` : "", st.name].filter(Boolean).join(" ");
}

/** 啟動雲端模組：偵測後端、處理網址 ?code= 掃碼自動登入、啟動活躍計時器 */
export async function initCloud(game) {
  if (initialized) return;
  initialized = true;
  gameRef = game;
  restorePending();
  setInterval(() => { if (auth && session && session.activeSec > lastSentSec) persistPending(); }, 15_000);   // 遊玩時間也記在裝置上

  const bump = () => { lastActivity = Date.now(); };
  for (const ev of ["pointerdown", "keydown", "touchstart", "click"]) addEventListener(ev, bump, { passive: true });
  setInterval(() => {
    if (!auth || !session) return;
    if (document.visibilityState === "visible" && Date.now() - lastActivity < IDLE_MS) {
      session.activeSec++;
    }
  }, 1000);
  setInterval(() => {
    if (!auth) return;
    if (dirty || (session && session.activeSec > lastSentSec)) flushCloud(false);
  }, 30_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && auth) flushCloud(true);
  });
  addEventListener("pagehide", () => { if (auth) flushCloud(true); });

  // 斷網後網路回來：自動重新連線、把離線時的進度傳上去（2026-11-30 斷網測試）
  addEventListener("online", () => { tries = 0; reconnect(game); });
  await reconnect(game);
}

// 連不上就自己再連（2026-12-23）：原本網頁版沒登入的人只試一次、最多等 4 秒，網路慢就永遠按不到「登入」，要重新整理。
//   第一次等 4 秒，之後每次等 10 秒（一直很慢的網路也連得上）；間隔越來越長，每台錯開一點，整班不會同時擠進來
export const RETRY_SEC = [3, 5, 10, 20, 30];
let connecting = null, retryTimer = null, tries = 0;
let noServer = false;          // 這個網站本來就沒有後台（GitHub Pages、離線版 html）：不用再試
/** 還在想辦法連上伺服器（標題頁顯示「連線中…」） */
export const isConnecting = () => !available && !noServer;
const onTitle = () => !!document.querySelector("#app > .screen.title");
const hasUrlCode = () => new URL(location.href).searchParams.has("code");

function reconnect(game) {
  if (available || connecting) return connecting;
  clearTimeout(retryTimer);
  // 掃 QR Code 進來、還沒連上就先開始玩：等回到標題頁再登入，不要玩到一半換掉存檔
  if (hasUrlCode() && !onTitle()) return retryLater(game);
  connecting = connect(game).finally(() => { connecting = null; tries++; });
  return connecting.then(() => {
    if (!available) return retryLater(game);
    if (onTitle()) game.show("title");
  });
}
function retryLater(game) {
  if (noServer) return;
  const sec = RETRY_SEC[Math.min(Math.max(tries - 1, 0), RETRY_SEC.length - 1)];
  retryTimer = setTimeout(() => reconnect(game), sec * 1000 * (0.8 + Math.random() * 0.4));
}

/** 偵測後端（純靜態環境、沒網路就安靜退回本機存檔）→ 處理掃碼登入、記住的登入 */
async function connect(game) {
  if (navigator.onLine === false) { available = false; return; }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), tries ? 10_000 : 4000);
  try {
    const res = await fetch(api("/api/health"), { cache: "no-store", signal: ctl.signal });
    if (res.ok) {
      const data = await res.json();
      available = !!data?.ok;
    } else if (res.status === 404 && !isApp && !auth) noServer = true;
  } catch {
    available = false;
    if (location.protocol === "file:") noServer = true;
  } finally { clearTimeout(t); }
  if (!available) return;

  // 1. 檢查 QR Code 網址 ?code=
  const url = new URL(location.href);
  const urlCode = url.searchParams.get("code");
  if (urlCode) {
    url.searchParams.delete("code");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    const r = await loginWithCode(urlCode, game);
    if (r.ok) return;
  }

  // 2. 既有登入憑證：離線時玩的進度先傳上去（不然會被雲端比較舊的存檔蓋掉），再拉雲端存檔
  if (auth?.token && (unsynced() || pendingMistakes.length || pendingResolved.size || oldSessions.length)) {
    // 存檔只在「這台有還沒傳的進度」時才一起送；只是補傳錯題、遊玩紀錄的話不送存檔，免得舊的存檔蓋掉雲端的
    latestSave = unsynced() ? game.save : null;
    if (!session) startSession();
    dirty = true;
    await flushCloud(false);
    if (!auth) return;                 // 傳的時候發現已經在別台登入（被登出）
  }
  if (auth?.token) {
    const seq = saveSeq;
    try {
      const res = await fetch(api("/api/student/me"), { headers: { authorization: `Bearer ${auth.token}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        saveAuth({ token: auth.token, student: data.student });
        // 這台的存檔比雲端的版本新（雲端是舊版程式傳的）：留著這台的
        // 這台還有沒傳上去的進度（剛剛沒傳成功、或等回覆的時候又打完一場）：也留著這台的，等一下再傳（2026-12-23）
        if (data.save && !unsynced() && seq === saveSeq && !(isTooNew(game.save) && (Number(data.save.ver) || 1) < Number(game.save.ver))) applyLoadedSave(game, data.save);
        else latestSave = game.save;
        startSession();
        flushCloud(false);
      } else if (res.status === 401) {
        const d = await res.json().catch(() => ({}));
        if (d.code === "replaced") { gameRef = game; kicked(); } else saveAuth(null);
      }
    } catch {}
  } else {
    // 讓標題頁能即時顯示「代碼登入」按鈕
    listeners.forEach((fn) => { try { fn(null); } catch {} });
  }
}

/** 學生輸入代碼登入 */
export async function loginWithCode(code, game) {
  const clean = String(code ?? "").trim();
  if (!clean) return { ok: false, error: "請輸入代碼" };
  try {
    if (auth) await flushCloud(false);
    const res = await fetch(api("/api/student/login"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: clean, device: deviceId() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) return { ok: false, error: data.error || "登入失敗，請再試一次" };
    available = true;
    if (isTeacher()) setTeacher("");   // 學生登入就把老師登出
    clearPending();
    session = null;
    saveAuth({ token: data.token, student: data.student });
    applyLoadedSave(game, data.save);
    startSession();
    dirty = true;
    flushCloud(false);
    return { ok: true, student: data.student };
  } catch {
    return { ok: false, error: "連線失敗，請確認網路狀態" };
  }
}

/** 登出／切換學生（共用平板用） */
export async function logoutCloud(game, { stay = false } = {}) {
  if (auth) await flushCloud(false);
  saveAuth(null);
  session = null;
  clearPending();
  game.save = freshSave();
  writeSave(game.save, { silent: true });
  applySettings(game.save.settings);
  applyOutfit(game.save);
  if (!stay) game.go("title");
}

// 有沒有還沒傳上去的進度（存在裝置上：關掉 App、斷網都記得）
const UNSYNCED = "mosu-cloud-unsynced";
const unsynced = () => { try { return localStorage.getItem(UNSYNCED) === "1"; } catch { return false; } };
const markUnsynced = (on) => { try { if (on) localStorage.setItem(UNSYNCED, "1"); else localStorage.removeItem(UNSYNCED); } catch {} };

/** writeSave 自動觸發的防抖同步 */
export function queueSaveSync(s) {
  latestSave = s;
  if (!auth) return;
  markUnsynced(true);
  saveSeq++;
  dirty = true;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => flushCloud(false), 2500);
}

/** 戰鬥答題紀錄：記題數、答對數、完整歷史錯題、以及錯題畢業 */
export function trackAnswer({ q, ok, pick, mode, graduated }) {
  if (!auth) return;
  if (!session) startSession();
  session.answered++;
  if (ok) {
    session.correct++;
    if (graduated && q?.typeKey) pendingResolved.set(q.typeKey, ++resolvedSeq);
  } else if (q) {
    pendingMistakes.push({
      clientMid: makeId("m"),
      branch: q.branch ?? "",
      grade: q.grade ?? "",
      typeKey: q.typeKey ?? "",
      questionText: q.text ?? "",
      studentAnswer: pick != null && pick !== "" ? String(pick) : "逾時未答",
      correctAnswer: `${q.answer ?? ""}${q.unit ? " " + q.unit : ""}`,
      mode: mode ?? "",
      createdAt: new Date().toISOString(),
    });
  }
  dirty = true;
  persistSoon();
}

// ── 同步（2026-12-02 第 11 批）──
//   一次最多送 50 題錯題，多的分好幾次送完；同時只跑一個；
//   回來時照「送了哪幾題」「送出時的序號」清掉暫存，送出後才加的不會被清掉。
let flushing = null, flushAgain = false;
const syncListeners = new Set();
/** 每次同步成功都會拿到伺服器回的資料（online.js 用來收維護狀態） */
export function onSyncInfo(fn) { syncListeners.add(fn); return () => syncListeners.delete(fn); }

/** 這一次要送的東西（第一包帶存檔和遊玩紀錄，後面的只帶錯題）。
 *  畢業的題型等錯題都送完的那一包才帶：伺服器先寫錯題再標畢業，不然後面才送到的錯題會一直是「沒畢業」 */
function buildPayload(first) {
  const lastChunk = pendingMistakes.length <= MISTAKE_CHUNK;
  return {
    token: auth.token,
    save: first ? latestSave : null,
    session: first && session ? { ...session } : null,
    sessions: first ? oldSessions.map((x) => ({ ...x })) : [],
    mistakes: pendingMistakes.slice(0, MISTAKE_CHUNK),
    resolvedKeys: lastChunk ? [...pendingResolved.keys()].slice(0, MISTAKE_CHUNK) : [],
  };
}

/** 送成功：只清掉這次送出去的 */
function confirmSent(payload, sentSaveSeq, sentResolved) {
  if (payload.session && session && payload.session.clientSid === session.clientSid) lastSentSec = Math.max(lastSentSec, payload.session.activeSec);
  if (payload.sessions.length) { const done = new Set(payload.sessions.map((x) => x.clientSid)); oldSessions = oldSessions.filter((x) => !done.has(x.clientSid)); }
  if (payload.save && sentSaveSeq === saveSeq) markUnsynced(false);
  const sentIds = new Set(payload.mistakes.map((m) => m.clientMid));
  pendingMistakes = pendingMistakes.filter((m) => !sentIds.has(m.clientMid));
  for (const [k, seq] of sentResolved) if (pendingResolved.get(k) === seq) pendingResolved.delete(k);
}

async function postSync(payload) {
  const res = await fetch(api("/api/student/sync"), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${auth.token}` },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

/** 一輪同步：第一包，再把剩下的錯題分批送完 */
async function flushOnce() {
  const myAuth = auth;
  for (let round = 0; round < 40; round++) {
    if (!auth || auth !== myAuth || !available) return;
    const first = round === 0;
    if (!first && !pendingMistakes.length && !pendingResolved.size) break;
    const sentSaveSeq = saveSeq;
    const payload = buildPayload(first);
    const sentResolved = payload.resolvedKeys.map((k) => [k, pendingResolved.get(k)]);
    if (first) dirty = false;
    let r;
    try { r = await postSync(payload); } catch { dirty = true; persistPending(); return; }
    if (auth !== myAuth) return;
    if (r.res.ok) {
      confirmSent(payload, sentSaveSeq, sentResolved);
      persistPending();
      syncListeners.forEach((fn) => { try { fn(r.data); } catch {} });
      if (sentSaveSeq !== saveSeq) dirty = true;      // 送出途中又改了存檔：下一輪再送
    } else {
      dirty = true;
      if (r.res.status === 401 && r.data?.code === "replaced") kicked();
      else persistPending();
      return;
    }
  }
}

/** 立即送出同步資料到後端（同時只跑一個；跑的時候又被叫＝跑完再跑一次） */
export function flushCloud(useBeacon = false) {
  if (!auth || !available) return Promise.resolve();
  if (useBeacon) {
    // 關分頁、切到背景：用 sendBeacon 送一包（收不到回覆 → 暫存不清，下次再送，伺服器會去掉重複的）
    persistPending();
    if (navigator.sendBeacon) {
      try { navigator.sendBeacon(api("/api/student/sync"), new Blob([JSON.stringify(buildPayload(true))], { type: "text/plain" })); } catch {}
    }
    return flushing ?? Promise.resolve();
  }
  if (flushing) { flushAgain = true; return flushing; }
  flushing = (async () => {
    try {
      do { flushAgain = false; await flushOnce(); } while (flushAgain && auth && available);
    } finally { flushing = null; }
  })();
  return flushing;
}

/** 測試用：看暫存現在的樣子 */
export const _pendingState = () => ({ mistakes: pendingMistakes.length, resolved: pendingResolved.size, oldSessions: oldSessions.length, flushing: !!flushing, dirty, unsynced: unsynced() });
/** 測試用：直接設定登入、連線狀態（不碰網路） */
export function _testSetup({ token = "t", student = { id: 1 }, online = true } = {}) { auth = { token, student }; available = online; if (!session) startSession(); }

/** 登入彈窗：學生（代碼）／老師（密碼）兩個分頁；已登入就顯示帳號與登出 */
export function openLoginModal(game, onDone) {
  document.querySelector("#app .cloudback")?.remove();
  const st = getStudent();
  const close = (changed = false) => { overlay.remove(); onDone?.(changed); };
  const box = el("div.panel.cloudmodal");
  const overlay = el("div.cloudback", { onclick: (e) => { if (e.target === overlay) close(); } }, box);
  document.querySelector("#app").append(overlay);

  // 老師已登入
  if (isTeacher()) {
    box.append(
      el("div.ptitle", {}, "老師"),
      el("div.cloudcur", {}, el("b", {}, "已登入"), el("span", {}, "試玩不會記錄成學生的資料")),
      el("div.cloudbtns", {},
        el("button.btn.gold", { onclick: () => { sfx("click"); openExternal(api("/admin/") || "/admin/"); } }, "開啟後台"),
        el("button.btn", { onclick: () => { sfx("click"); close(); } }, "試玩遊戲"),
        el("button.btn.red", { onclick: () => { sfx("click"); logoutTeacher(); close(true); } }, "登出")));
    return;
  }

  let who = "student";
  const tabs = el("div.cloudtabs");
  const body = el("div.cloudbody");
  const msg = el("div.cloudmsg");
  const draw = () => {
    tabs.replaceChildren(
      el(`button.cloudtab${who === "student" ? ".on" : ""}`, { onclick: () => { who = "student"; draw(); } }, "學生"),
      el(`button.cloudtab${who === "teacher" ? ".on" : ""}`, { onclick: () => { who = "teacher"; draw(); } }, "老師"));
    msg.textContent = "";
    const teacher = who === "teacher";
    const input = el("input.cloudinput", teacher
      ? { type: "password", placeholder: "老師密碼", autocomplete: "current-password" }
      : { type: "text", placeholder: "4 位數代碼", inputmode: "numeric", maxlength: 16, autocomplete: "off", autocapitalize: "characters", spellcheck: false });
    if (teacher) input.classList.add("pw");
    const submitBtn = el("button.btn.gold", { onclick: () => submit() }, "登入");
    async function submit() {
      const v = input.value.trim();
      if (!v) { msg.textContent = teacher ? "請輸入老師密碼" : "請輸入老師發的代碼！"; input.focus(); return; }
      submitBtn.disabled = true;
      msg.textContent = "登入中…";
      const r = teacher ? await loginTeacher(v, game) : await loginWithCode(v, game);
      submitBtn.disabled = false;
      if (!r.ok) { msg.textContent = r.error; sfx("hurt"); return; }
      sfx("good");
      if (teacher) { draw2(); return; }
      close(true);
    }
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
    body.replaceChildren(...[
      st && !teacher ? el("div.cloudcur", {}, el("b", {}, formatStudentLabel(st)), el("span.cloudcode", {}, st.loginCode)) : null,
      input, msg,
      el("div.cloudbtns", {},
        submitBtn,
        st && !teacher ? el("button.btn.red", { onclick: async () => { sfx("click"); overlay.remove(); await logoutCloud(game); onDone?.(true); } }, "登出") : null,
        el("button.btn", { onclick: () => { sfx("click"); close(); } }, "取消"))].filter(Boolean));
    setTimeout(() => input.focus(), 50);
  };
  // 老師登入成功：直接問要開後台還是試玩
  const draw2 = () => { overlay.remove(); onDone?.(true); openLoginModal(game, onDone); };
  box.append(el("div.ptitle", {}, "登入"), tabs, body);
  draw();
}
