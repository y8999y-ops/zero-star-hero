// @ts-check
// 存檔（localStorage）。所有讀寫都包 try/catch：無痕模式或被封鎖時遊戲照樣能玩，只是不會記住。

import { ATTR_IDS, BRANCHES } from "./data.js";
import { DEFAULT_SETTINGS, withDefaults } from "./settings-data.js";

const KEY = "mosu-academy-save-v1";

/**
 * 存檔的樣子（2026-11-30 加上型別：欄位改名、拼錯時 npm run typecheck 會抓到）
 * @typedef {Object} Save
 * @property {number} ver 存檔版本
 * @property {"girl"|"boy"|null} look 外觀
 * @property {string|null} attr 屬性 id（fire、water、ice、forest、thunder）
 * @property {string} [subAttr] 副屬性（Lv20）
 * @property {number} mood 心情題緊張程度 0～3
 * @property {boolean} seenIntro
 * @property {number} lv
 * @property {number} exp
 * @property {number} coins 晶幣
 * @property {number} rank 階級（RANKS 的索引）
 * @property {number} [energy] 數晶大招的能量（跨場保留，0～3）
 * @property {Record<string, number>} crystals 各屬性數晶點數（v3 起不再使用）
 * @property {Record<string, {recent: any[], best: number}>} branches 各分支最近答題與熟練度星星
 * @property {Record<string, any>} seenTypes 第一次答對某題型
 * @property {Record<string, {left: number, sample?: any}>} review 錯題本
 * @property {Record<string, number>} stars 主線星星，"g1-1" → 0～3
 * @property {Record<string, number>} [practice] 學院訓練星星，"單元-0" → 0～3
 * @property {Record<string, {n: number, ok: number}>} diary 成長日記
 * @property {Record<string, number>} [dex] 墨水圖鑑（打倒幾隻）
 * @property {{ eggs: Record<string, any>, have: Record<string, any>, active: string | null, food: Record<string, number> }} [pets] pets (src/pets.js)
 * @property {number} [challengeBest] 挑戰模式最高連對
 * @property {string} [lastGrade]
 * @property {any} [returnTo] 戰鬥打完回哪裡
 * @property {Record<string, any>} [flags]
 * @property {Record<string, any>} settings
 */

// ── 存檔版本升級（2026-11-30 第 3 批）──
// 改存檔的格式時：SAVE_VERSION 加 1，在 MIGRATIONS 寫「從上一版怎麼轉過來」。
// 讀存檔（本機或雲端）時會一版一版升到最新，舊玩家的進度不會讀壞。
export const SAVE_VERSION = 3;
/** @type {Record<number, (d: any) => void>} 從第 n 版升到第 n+1 版 */
const MIGRATIONS = {
  // 1 → 2：學院訓練的簡單、困難合併成一關（2026-11-26）→ 星星合併到「單元-0」；限時設定取消（2026-11-26）
  1: (d) => {
    const p = d.practice ?? {};
    for (const k of Object.keys(p)) {
      if (!k.endsWith("-1")) continue;
      const b = k.slice(0, -2);
      p[`${b}-0`] = Math.min(3, Math.max(p[`${b}-0`] ?? 0, p[k] ?? 0));
      delete p[k];
    }
    if (d.settings) { delete d.settings.timer; delete d.settings.timerEase; }
  },
  // 2 → 3：成長簡化（2026-12-01，企劃書 8.10）：單元星星 5 顆改 3 顆（舊 ★1～2 → 1、★3～4 → 2、★5 → 3）；數晶點數不再使用（留著不刪）
  2: (d) => {
    for (const b of Object.values(d.branches ?? {})) if (b && b.best) b.best = b.best >= 5 ? 3 : b.best >= 3 ? 2 : 1;
  },
};

/** 存檔是不是比這個程式還新（舊版 App 讀到新版存檔）：照原樣保留、不降版、不重跑升級 */
export const isTooNew = (s) => !!s && typeof s === "object" && (Number(s.ver) || 0) > SAVE_VERSION;

/**
 * 把任何版本的存檔（本機、雲端）升到最新版，缺的欄位補上預設值
 * 2026-12-02 第 11 批：讀到比程式新的版本 → ver 照原樣、不跑升級，只補缺的欄位（isTooNew 可以查）
 * @param {any} raw
 * @returns {Save}
 */
export function migrateSave(raw) {
  const f = freshSave();
  if (!raw || typeof raw !== "object") return f;
  const d = JSON.parse(JSON.stringify(raw));
  const tooNew = isTooNew(d);
  if (!tooNew) {
    let v = Number(d.ver) || 1;
    while (v < SAVE_VERSION) { MIGRATIONS[v]?.(d); v++; }
    d.ver = SAVE_VERSION;
  }
  return { ...f, ...d, crystals: { ...f.crystals, ...(d.crystals ?? {}) }, branches: { ...f.branches, ...(d.branches ?? {}) }, settings: withDefaults(d.settings) };   // 新加的魔法種類、屬性補上
}

/** @returns {Save} */
export function freshSave() {
  return {
    ver: SAVE_VERSION,
    look: null,          // "girl" | "boy"
    attr: null,          // 屬性 id
    mood: 0,             // 心情題緊張程度 0～3（取兩題較高的）
    seenIntro: false,
    lv: 1, exp: 0, coins: 0,
    rank: 0,             // RANKS 的索引
    crystals: Object.fromEntries(ATTR_IDS.map((a) => [a, 0])),
    branches: Object.fromEntries(Object.keys(BRANCHES).map((b) => [b, { recent: [], best: 0 }])),
    seenTypes: {},       // 第一次答對某題型的紀錄
    review: {},          // 錯題本：題型 key → { left: 還要連續答對幾次, sample }
    stars: {},           // "g1-1" → 0～3
    diary: {},           // "2026-11-25" → { n, ok }
    pets: { eggs: {}, have: {}, active: null, food: {} },   // 寵物（src/pets.js）
    settings: { ...DEFAULT_SETTINGS },
  };
}

// ── 本機存檔出問題時讓畫面知道（2026-12-02 第 11 批）──
//   "mosu-save-fail"：寫不進去（空間滿了、被封鎖）→ 畫面可以提示「進度沒存到」
//   "mosu-save-broken"：讀到壞掉的存檔 → 先備份到 BROKEN_KEY 再開新的
//   "mosu-save-too-new"：存檔比程式新（舊版 App）→ 照原樣保留，畫面可以提示更新
export const BROKEN_KEY = "mosu-academy-save-broken";
export const SAVE_FAIL_EVENT = "mosu-save-fail";
export const SAVE_BROKEN_EVENT = "mosu-save-broken";
export const SAVE_TOO_NEW_EVENT = "mosu-save-too-new";
let loadIssue = null;
/** 上次讀檔發生什麼事："broken"（壞掉、已備份）、"tooNew"（比程式新）或 null（畫面比較晚才載入時可以補提示） */
export const lastLoadIssue = () => loadIssue;
function emit(name, detail) {
  try { if (typeof globalThis.dispatchEvent === "function" && typeof CustomEvent === "function") globalThis.dispatchEvent(new CustomEvent(name, { detail })); } catch {}
}

/** @returns {Save} */
export function loadSave() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return freshSave(); }
  if (!raw) return freshSave();
  let parsed;
  try { parsed = JSON.parse(raw); } catch { parsed = undefined; }
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    try {
      const s = migrateSave(parsed);
      if (isTooNew(s)) { loadIssue = "tooNew"; emit(SAVE_TOO_NEW_EVENT, { ver: s.ver }); }   // 這台的程式太舊：畫面可以提示「請更新」
      return s;
    } catch {}
  }
  // 壞掉的存檔：先原封不動備份一份（之後可以救回），再開新的
  //   已經有一份備份、而且比這份大（多半是上次壞掉前的完整進度）：留著舊的，不要被新開的小存檔蓋掉
  try {
    let keep = false;
    try { const prev = JSON.parse(localStorage.getItem(BROKEN_KEY) || "null"); keep = !!prev && String(prev.raw ?? "").length > String(raw).length; } catch {}
    if (!keep) localStorage.setItem(BROKEN_KEY, JSON.stringify({ at: Date.now(), raw: String(raw).slice(0, 2_000_000) }));
  } catch {}
  loadIssue = "broken";
  emit(SAVE_BROKEN_EVENT, { key: BROKEN_KEY });
  return freshSave();
}

let saveListener = null;
export function setSaveListener(fn) { saveListener = fn; }

let failCount = 0;
/** 寫進這台裝置有沒有成功（連續失敗幾次） */
export const saveFailCount = () => failCount;

/**
 * @param {Save} s
 * @returns {boolean} 有沒有寫進這台裝置（false＝寫不進去，會發出 "mosu-save-fail" 事件）
 */
export function writeSave(s, { silent = false } = {}) {
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { ok = false; }
  if (ok) failCount = 0;
  else { failCount++; emit(SAVE_FAIL_EVENT, { count: failCount }); }
  if (!silent) saveListener?.(s);
  return ok;
}

export function resetSave() {
  try { localStorage.removeItem(KEY); } catch {}
  return freshSave();
}
