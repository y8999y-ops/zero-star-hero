// 日期一律用「這台裝置的當地日期」（2026-12-02 盤點：原本用 toISOString 是世界標準時間，台灣早上 8 點前會算到前一天）
// localDate() → "2026-12-02"；daysAgo(n) → n 天前的當地日期
const pad = (n) => String(n).padStart(2, "0");
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const localDate = (now = new Date()) => dateKey(now);
export const daysAgo = (n, now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() - n); return dateKey(d); };
