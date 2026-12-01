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

/**
 * 把任何版本的存檔（本機、雲端）升到最新版，缺的欄位補上預設值
 * @param {any} raw
 * @returns {Save}
 */
export function migrateSave(raw) {
  const f = freshSave();
  if (!raw || typeof raw !== "object") return f;
  const d = JSON.parse(JSON.stringify(raw));
  let v = Number(d.ver) || 1;
  while (v < SAVE_VERSION) { MIGRATIONS[v]?.(d); v++; }
  d.ver = SAVE_VERSION;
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

/** @returns {Save} */
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrateSave(JSON.parse(raw));
  } catch {}
  return freshSave();
}

let saveListener = null;
export function setSaveListener(fn) { saveListener = fn; }

/** @param {Save} s */
export function writeSave(s, { silent = false } = {}) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  if (!silent) saveListener?.(s);
}

export function resetSave() {
  try { localStorage.removeItem(KEY); } catch {}
  return freshSave();
}
