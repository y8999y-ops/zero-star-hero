// 成長系統（企劃書 8.10 成長簡化）：經驗與等級、單元星星（魔法書）、晶幣、錯題本、成長日記。
// 只改存檔資料，畫面由呼叫的人處理；回傳「發生了什麼事」讓畫面去演出。

import { EXP, MAX_LV, expToNext, RANKS, BRANCHES } from "./data.js";

const today = () => new Date().toISOString().slice(0, 10);

/** 加經驗；回傳升了哪些級。 */
export function addExp(s, n) {
  const ups = [];
  s.exp += n;
  while (s.lv < MAX_LV && s.exp >= expToNext(s.lv)) {
    s.exp -= expToNext(s.lv);
    s.lv++;
    ups.push(s.lv);
    s.coins += 20;
  }
  if (s.lv >= MAX_LV) s.exp = 0;
  return ups;
}

/** 下一個階級需要的等級到了沒（到了就可以去考升階考核）。 */
export function rankExamReady(s) {
  const next = RANKS[s.rank + 1];
  return !!next && s.lv >= next.lv;
}

/** 單元星星 0～3：看最近 20 題（企劃書 8.10）。只記最好的一次；不看速度（限時已取消）。
 *  5 題以上、正確率 60% ★1；10 題以上、75% ★2；20 題、90% ★3 */
export function branchStars(recent) {
  const n = recent.length;
  if (n < 5) return 0;
  const ok = recent.filter((r) => r.ok).length / n;
  if (n >= 20 && ok >= 0.9) return 3;
  if (n >= 10 && ok >= 0.75) return 2;
  return ok >= 0.6 ? 1 : 0;
}

/**
 * 記一題的結果。q：{ branch, typeKey, fromReview }；回傳 { exp, events }。
 * events 裡可能有：{ kind: "firstType" } { kind: "branchStar", branch, stars }
 */
export function recordAnswer(s, q, ok, sec) {
  const events = [];
  let exp = 0;
  const d = (s.diary[today()] ??= { n: 0, ok: 0 });
  d.n++;
  if (ok) d.ok++;

  const b = s.branches[q.branch];
  if (b) {
    b.recent.push({ ok, sec: Math.round(sec * 10) / 10 });
    if (b.recent.length > 20) b.recent.shift();
    const stars = branchStars(b.recent);
    if (stars > b.best) { b.best = stars; events.push({ kind: "branchStar", branch: q.branch, stars }); }
  }

  if (ok) {
    exp += EXP.correct;
    if (!s.seenTypes[q.typeKey]) { s.seenTypes[q.typeKey] = 1; exp += EXP.firstType; events.push({ kind: "firstType" }); }
    const r = s.review[q.typeKey];
    if (r) {
      exp += EXP.review;
      if (--r.left <= 0) delete s.review[q.typeKey];
    }
  } else {
    // 錯題本：同題型連續答對 3 次才移出（企劃書 7.6）
    s.review[q.typeKey] = { left: 3, sample: q.text, grade: q.grade, branch: q.branch };
  }
  return { exp, events };
}

/** 《萬題之書》恢復的章數＝★3 的單元數（企劃書 8.10）。 */
export function bookChapters(s) {
  return Object.values(s.branches).filter((b) => b.best >= 3).length;
}
/** 十個單元的總星數（最多 30） */
export const totalStars = (s) => Object.keys(BRANCHES).reduce((a, b) => a + (s.branches?.[b]?.best ?? 0), 0);
/** 頁頁的樣子是第幾種（0 一張紙、1 小冊子、2 精裝書、3 魔導書）：跟著總星數 3、10、20 */
export function pagePageLevel(s) {
  const n = totalStars(s);
  return n >= 20 ? 3 : n >= 10 ? 2 : n >= 3 ? 1 : 0;
}
export function pagePageForm(s) {
  return ["一張紙", "小冊子", "精裝書", "魔導書"][pagePageLevel(s)];
}
