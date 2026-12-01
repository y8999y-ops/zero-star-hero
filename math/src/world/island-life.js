// 學院的日常：布告欄委託、散落的書頁、數字鎖寶箱、墨水小點（同學的資料留給對話頭像用；2026-11-25 起同學不再出小問題）。
// 這裡只放資料和出題；位置和事件在 scenes/hub.js。

import { localDate } from "../today.js";
import { MID } from "../questions/mid.js";
import { isOpen } from "../guide.js";
import { petsOf } from "../pets.js";

// 2026-12-02 第 11 批：「今天」用這台裝置的當地日期（原本是世界標準時間，台灣早上 8 點前會算成前一天）
export const today = () => localDate();
export function seeded(seed) {
  let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 今天的日常進度（每天換新） */
export function daily(s) {
  if (s.daily?.date !== today()) s.daily = { date: today(), mini: 0, riddles: [], ink: [], claimed: [], wish: false };
  s.daily.riddles ??= []; s.daily.ink ??= []; s.daily.claimed ??= [];
  return s.daily;
}

// ── 同學：每人每天一題生活數學小問題 ──
export const STUDENTS = [
  { id: "s1", name: "小圓", look: "girl", attr: "#ff7a2f", hair: ["#2a2230", "#16121c"], line: "我是赤焰系的！算數比賽我從來沒輸過……好啦，輸過一次。" },
  { id: "s2", name: "阿方", look: "boy", attr: "#3fa7ff", hair: ["#c8a060", "#8a6a3a"], line: "蒼流館的水道會唱歌喔，你仔細聽，是二拍子。" },
  { id: "s3", name: "晴晴", look: "girl", attr: "#9be3ff", hair: ["#e8d8b0", "#b8a070"], line: "冰系的作業要寫三遍：算一遍、檢查一遍、再檢查一遍。" },
  { id: "s4", name: "小葉", look: "boy", attr: "#6fd46a", hair: ["#5a3f33", "#3a2822"], line: "翠森苑的大樹有幾片葉子？我數到一半就睡著了。" },
  { id: "s5", name: "閃閃", look: "girl", attr: "#b483ff", hair: ["#f0f0ff", "#b8b8d8"], line: "為什麼 0 不能當除數？我問了雷鳴老師三天。" },
  { id: "s6", name: "大頭", look: "boy", attr: "#ffd35c", hair: ["#a5563a", "#6e3326"], line: "我是一年級的！聽說上層書庫的書會自己飛。" },
];
// 墨水小點的題目（第 11 批）：改用中年級十個單元的「簡單」計算題（questions/mid.js），每天每個小點一題、同一天固定
const INK_UNITS = ["big", "mul", "div", "mix", "frac", "dec", "shape", "measure", "round", "seq"];
/** 今天這個小點的題目：{ text, answer, options, explain, branch }（answer、options 都是字串） */
export function riddleFor(s, st) {
  const r = seeded(`${today()}-${st.id}`);
  const branch = INK_UNITS[Math.floor(r() * INK_UNITS.length)];
  const q = MID[branch](r, false);
  const answer = String(q.answer);
  const o = new Set([answer]);
  for (const w of q.wrong ?? []) if (o.size < 4 && String(w) !== answer) o.add(String(w));
  // 錯的選項不夠：照答案的樣子補（數字加減一點；不是數字就不補）
  const n = Number(answer.replace(/,/g, ""));
  for (let k = 1; o.size < 4 && Number.isFinite(n) && k < 20; k++) for (const v of [n + k, n - k]) if (o.size < 4 && v >= 0) o.add(answer.includes(",") ? v.toLocaleString("en-US") : String(v));
  // 分數（3/10）：分母不變、分子加減一點
  const fr = /^(\d+)\/(\d+)$/.exec(answer);
  for (let k = 1; o.size < 4 && fr && k < 20; k++) for (const v of [+fr[1] + k, +fr[1] - k]) if (o.size < 4 && v > 0) o.add(`${v}/${fr[2]}`);
  const options = [...o].map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { text: q.text, answer, options, explain: q.explain ?? null, branch };
}

// ── 布告欄：每日委託（第 11 批改成委託池：每天用日期當種子抽 3 個，三個的種類不一樣）──
// 進度記在 s.daily（每天換新）：答題在 growth.recordAnswer、連擊和星星在 scenes/result.js、餵食在 pets.feed、其他在 scenes/hub.js
// kind：種類（同一天不會抽到兩個同種類的）；need：要做幾次；cur(s)：現在做了幾次；ok(s)：今天能不能抽到（功能沒開、做不到的不抽）
// go：「前往」去哪裡——大廳的建築 id，或 "pets"（寵物面板）、"review"（錯題本）、"ink"（墨水小點）、"library"（直接進圖書館）
const D = (s) => s.daily ?? {};
const hasPet = (s) => Object.keys(petsOf(s).have ?? {}).length > 0;
export const QUEST_POOL = [
  { id: "ok10", kind: "answer", text: "今天答對 10 題", tip: "戰鬥、學院練習答對的都算", need: 10, cur: (s) => s.diary?.[today()]?.ok ?? 0, coins: 15, go: "toGarden" },
  { id: "ok20", kind: "answer", text: "今天答對 20 題", tip: "戰鬥、學院練習答對的都算", need: 20, cur: (s) => s.diary?.[today()]?.ok ?? 0, coins: 25, go: "toGarden" },
  { id: "combo5", kind: "combo", text: "一場戰鬥連擊到 5", tip: "連續答對 5 題不失誤", need: 5, cur: (s) => D(s).combo ?? 0, coins: 15, go: "toGarden" },
  { id: "star2", kind: "star", text: "打完一關拿到 2 顆星以上", tip: "主線關卡、學院練習都算", need: 1, cur: (s) => D(s).star2 ?? 0, coins: 15, go: "toGarden" },
  { id: "review2", kind: "review", text: "錯題本的題型答對 2 題", tip: "錯題特訓、戰鬥裡遇到都算", need: 2, cur: (s) => D(s).reviewOk ?? 0, coins: 20, go: "review", ok: (s) => Object.keys(s.review ?? {}).length > 0 },
  { id: "practice", kind: "practice", text: "在任一座學院練習一次", tip: "點五座學院的任何一座", need: 1, cur: (s) => D(s).practice ?? 0, coins: 10, go: "b_fire", ok: (s) => isOpen(s, "academy") },
  { id: "lesson", kind: "lesson", text: "在魔法教室學一課", tip: "千頁圖書館裡的魔法教室", need: 1, cur: (s) => D(s).lesson ?? 0, coins: 10, go: "library", ok: (s) => isOpen(s, "library") },
  { id: "feed", kind: "feed", text: "餵寵物吃一次東西", tip: "寵物面板或宿舍陽台都可以餵", need: 1, cur: (s) => D(s).feed ?? 0, coins: 10, go: "pets", ok: (s) => hasPet(s) && isOpen(s, "food") },
  { id: "petfight", kind: "petfight", text: "帶寵物打一場戰鬥", tip: "寵物面板可以選誰跟你出門", need: 1, cur: (s) => D(s).petFight ?? 0, coins: 15, go: "toGarden", ok: (s) => hasPet(s) && isOpen(s, "pets") },
  { id: "ink2", kind: "ink", text: "幫 2 個墨水小點算算看", tip: "點地上的墨水小點，答對就淨化", need: 2, cur: (s) => D(s).inkOk ?? 0, coins: 10, go: "ink" },
  { id: "wish", kind: "wish", text: "在共鳴之井許一次願", tip: "許願要 1 枚晶幣", need: 1, cur: (s) => (D(s).wish ? 1 : 0), coins: 5, go: "well" },
  { id: "dorm", kind: "dorm", text: "回宿舍看看房間", tip: "宿舍在碼頭旁邊", need: 1, cur: (s) => D(s).dorm ?? 0, coins: 5, go: "b_dorm", ok: (s) => isOpen(s, "dorm") },
  { id: "chal5", kind: "challenge", text: "挑戰模式連對 5 題", tip: "刻度鐘塔的挑戰模式", need: 5, cur: (s) => D(s).chal ?? 0, coins: 20, go: "b_clock", ok: (s) => isOpen(s, "challenge") },
];
const withProg = (q) => ({ ...q, progress: (s) => [Math.min(q.need, q.cur(s)), q.need], done: (s) => q.cur(s) >= q.need });
const POOL_BY = Object.fromEntries(QUEST_POOL.map((q) => [q.id, withProg(q)]));

/** 照日期抽 3 個（同一個日期、同樣能抽的委託 → 結果一樣；種類不重複；ok 不過的不抽）。只看規則，不改存檔 */
export function pickQuests(s, date = today(), n = 3) {
  const r = seeded(`quest-${date}`);
  const order = QUEST_POOL.map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const out = [], kinds = new Set();
  for (const q of order) {
    if (out.length >= n) break;
    if (kinds.has(q.kind) || (q.ok && !q.ok(s))) continue;
    kinds.add(q.kind); out.push(q.id);
  }
  return out;
}
/** 今天的委託：第一次看的時候抽好、記在 s.daily.quests，同一天都不會變（中途開了新功能也不會換） */
export function todayQuests(s) {
  const d = daily(s);
  if (!Array.isArray(d.quests) || !d.quests.length || d.quests.some((id) => !POOL_BY[id])) d.quests = pickQuests(s, d.date);
  return d.quests.map((id) => POOL_BY[id]);
}
/** 委託進度加一（或加 n） */
export function questTick(s, key, n = 1) { const d = daily(s); d[key] = (d[key] ?? 0) + n; }
/** 委託進度記最好的一次（連擊、挑戰連對） */
export function questMax(s, key, v) { const d = daily(s); if ((v ?? 0) > (d[key] ?? 0)) d[key] = v; }
/** 打完一場（結算畫面呼叫）：連擊、拿 2 星以上、帶寵物打一場、挑戰連對記進今天的委託。同一場只記一次 */
export function questFromResult(s, r) {
  if (!s || !r || r._quest) return;
  r._quest = true;
  questMax(s, "combo", r.best ?? 0);
  if (r.mode === "challenge") questMax(s, "chal", r.right ?? 0);
  if (r.mode !== "exam" && r.mode !== "challenge" && r.hp > 0 && (r.stars ?? 0) >= 2) questTick(s, "star2");
  const P = petsOf(s);
  if (P.active && P.have?.[P.active]) questTick(s, "petFight");
}

// ── 散落的書頁：每一張是一則數學小知識 ──
export const PAGES = [
  "0 是印度的數學家發明的符號。沒有 0，就寫不出 10、100、1000。",
  "3.14159……圓周率永遠算不完，難怪院長講不完。",
  "九九乘法表裡，9 的倍數各位數加起來都是 9：18、27、36……",
  "任何數乘以 1 都不變，所以 1 叫做「乘法的單位元素」。",
  "一個正方形切成 4 塊一樣大的，每一塊就是 1/4。",
  "蜜蜂的巢是正六邊形，因為這樣最省材料、又排得最密。",
  "1＋2＋3＋……＋100＝5050，高斯小時候一下子就算出來了。",
  "負數可以想成「欠」：欠 3 顆糖，就是 −3。",
  "兩個奇數相加，一定是偶數。不信你試試看！",
  "雪花幾乎都是六個角，因為水結冰時會排成六角形。",
];

// ── 數字鎖寶箱 ──
export const CHESTS = [
  { q: "轉盤上寫著：「我是兩位數，十位和個位一樣，加起來是 8。」我是幾？", a: 44, o: [44, 26, 35, 88] },
  { q: "轉盤上寫著：「□ × □ ＝ 49」，□ 是幾？", a: 7, o: [6, 7, 8, 9] },
  { q: "轉盤上寫著：「1、1、2、3、5、8、？」", a: 13, o: [11, 12, 13, 16] },
];
