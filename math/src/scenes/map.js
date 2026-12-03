// 學院島地圖（原本的「學院選單」；2026-12-03 介面重新設計第 1 批，規範在 docs/介面設計規範.md）。從大廳的「選單 → 學院島地圖」進來。
//   原本這一頁是一整面深色底的清單：五個區域一樣大（四個是鎖頭加說明字）、每區四顆小小的關卡鈕、角色狀態一行小字。
//   改成一本攤開的書：
//     左頁「去哪裡」：五個主線地點各一張直的大卡（那個地方的圖、名字、星星）。現在該去的那一張是金色的；還沒開的被墨水蓋住，點了說什麼時候開。
//       點卡片＝去那個地方（選關在那個地方的畫面做，這裡不再放 1、2、3、王的小鈕——同一件事只留一個入口）。
//     右頁「我的進度」：階級、等級、經驗條、下一個獎勵；升階考核準備好了就是這一頁唯一的金色按鈕；下面三張紙條：錯題本、成長日記、共鳴之井。
//   設定在大廳的「選單」裡就有，這裡不再重複。

import { el, show } from "../ui.js";
import { ATTRS, GRADES, GRADE_IDS, RANKS, expToNext, MAX_LV, LEVEL_REWARDS, maxHp } from "../data.js";
import { rankExamReady, pagePageForm, totalStars } from "../growth.js";
import { profilePanel } from "./profile.js";
import { lockAt } from "../guide.js";
import { isTeacher } from "../cloud.js";
import { confirmBox } from "../confirm.js";
import { toast } from "../motion.js";
import { sfx } from "../audio.js";

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;
/** 每一區在大廳是從哪棟建築進去的（guide.js 的小鎖照這個；星芽花園入學後一直開） */
export const AREA_PLACE = { g1: null, g2: "library", g34: "b_clock", g56: "b_greenhouse", jh: "library" };
/** 這一區被哪個還沒開的功能鎖住（null＝開著） */
export const areaLock = (s, gid, teacher = false) => (teacher || !AREA_PLACE[gid] ? null : lockAt(s, AREA_PLACE[gid]));
// 每一區的圖（戰鬥背景的原圖）
export const AREA_ART = Object.fromEntries([["g1", "garden"], ["g2", "library"], ["g34", "clock"], ["g56", "greenhouse"], ["jh", "vault"]]);

export function mapScene(game) {
  const s = game.save;
  const a = ATTRS[s.attr] ?? { color: "#fff", name: "", school: "" };
  const rank = RANKS[s.rank] ?? RANKS[0];
  const need = expToNext(s.lv);
  const nextReward = Object.entries(LEVEL_REWARDS).find(([lv]) => Number(lv) > s.lv);
  const teacher = isTeacher();

  // ── 左頁：去哪裡 ──
  const starsOf = (gid) => [1, 2, 3, "boss"].reduce((n, k) => n + (s.stars[`${gid}-${k}`] ?? 0), 0);
  const open = GRADE_IDS.filter((gid) => !areaLock(s, gid, teacher));
  const nowId = open.find((gid) => !(s.stars[`${gid}-boss`] > 0)) ?? open.at(-1);          // 現在該去的：開著、王還沒打倒的第一區
  const place = (gid) => {
    const g = GRADES[gid], lock = areaLock(s, gid, teacher), n = starsOf(gid), done = (s.stars[`${gid}-boss`] ?? 0) > 0, now = gid === nowId && !lock;
    const card = el(`button.mplace${lock ? ".locked" : ""}${now ? ".now" : ""}${done ? ".done" : ""}`, {
      "aria-label": lock ? `${g.area}：還沒開` : `去${g.area}`,
      onclick: () => { if (lock) { sfx("tick"); toast(lock.when ?? "還沒開放喔。"); return; } sfx("click"); game.go("area", { grade: gid }); },
    },
      el("div.mart", { style: { backgroundImage: `url(${A(`battle-hd/${AREA_ART[gid]}/back.jpg`)})` } }, lock ? el("i.mink") : null, now ? el("span.mgo", {}, "前往") : null),
      el("div.mname", {}, g.area),
      el("div.mgrade", {}, g.name),
      el("div.mstars", {}, lock ? "還沒開" : done ? "已恢復色彩" : `★ ${n} / 12`));
    return card;
  };
  const left = el("div.mleft", {}, el("div.mh", {}, "去哪裡"), el("div.mplaces", {}, ...GRADE_IDS.map(place)));

  // ── 右頁：我的進度 ──
  const examLock = teacher ? null : lockAt(s, "b_clock");
  const exam = rankExamReady(s) && !examLock
    ? el("button.btn.gold.mexam", { onclick: () => game.go("battle", { grade: s.lastGrade ?? "g1", mode: "exam" }) }, "鐘塔亮了！參加升階考核")
    : null;
  const reviewN = Object.keys(s.review ?? {}).length;
  const tool = (name, sub, fn) => el("button.ui-slip.mtool", { onclick: fn }, el("b", {}, name), el("span", {}, sub));
  const right = el("div.ui-page.mright", {},
    el("div.mwho", {}, el("b", {}, rank.name), el("span.mlv", {}, `Lv ${s.lv}`), el("span.mattr", { style: { color: a.color } }, a.name ? `${a.name}・${a.school}` : "")),
    el("div.mexp", {}, el("i", { style: { width: s.lv >= MAX_LV ? "100%" : `${(100 * s.exp) / need}%` } }), el("span", {}, s.lv >= MAX_LV ? "等級已滿" : `經驗 ${s.exp} / ${need}`)),
    el("div.mstat", {}, el("span", {}, `魔力 ${maxHp(s.lv)}`), el("span", {}, `魔法書 ${totalStars(s)} ★`), el("span", {}, `頁頁：${pagePageForm(s)}`)),
    nextReward ? el("div.mnext", {}, `下一個獎勵　Lv ${nextReward[0]}：${nextReward[1]}`) : null,
    exam,
    el("div.mtools", {},
      tool("錯題本", reviewN ? `${reviewN} 題等你再挑戰` : "現在沒有錯題", () => { sfx("click"); profilePanel(game, "review"); }),
      tool("成長日記", "每天練了多少", () => { sfx("click"); growthPanel(game); }),
      tool("共鳴之井", "重新測屬性", async () => { sfx("click"); if (await confirmBox("回共鳴之井重新測驗嗎？\n等級、星星、錯題本都會留著。", { ok: "去共鳴之井", cancel: "先不要" })) game.go("resonance", { retest: true }); })));

  show(el("div.screen.map.mapbook", {},
    el("div.mbg", { style: { backgroundImage: `url(${A(`battle-hd/${AREA_ART[nowId] ?? "garden"}/back.jpg`)})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go("map", { from: "menu" }); } }, "回大廳"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, "學院島地圖"), el("span.mcoins", {}, `${s.coins} 晶幣`)),
    el("div.mbody", {}, left, right)));
}

// 錯題本、成長日記都在個人資料面板裡（scenes/profile.js）
export const reviewPanel = (game) => profilePanel(game, "review");
export const growthPanel = (game) => profilePanel(game, "diary");
