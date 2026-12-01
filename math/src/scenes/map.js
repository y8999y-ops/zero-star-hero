// 學院選單：所有區域的小關、看成長（企劃書 3、8）、錯題本、成長日記、設定。從大廳的「選單 → 學院選單」進來。
// 2026-12-02 第 11 批（盤點一-5）：
//   ・左上角「回大廳」（紫灰，跟其他畫面的返回鈕一樣）
//   ・小關按鈕不再擠出卡片、疊到隔壁區（按鈕 min-width: 0、四格平分）
//   ・照 guide.js 的小鎖：大廳裡還沒開的區域，這裡也鎖著，點了說什麼時候開（老師帳號不鎖，跟大廳一樣）
//   ・共鳴之井改用遊戲自己的確認框

import { el, show } from "../ui.js";
import { ATTRS, GRADES, GRADE_IDS, RANKS, expToNext, MAX_LV, LEVEL_REWARDS, maxHp } from "../data.js";
import { rankExamReady, pagePageForm, totalStars } from "../growth.js";
import { profilePanel } from "./profile.js";
import { lockAt, LOCK_ART, LOCK_PAL } from "../guide.js";
import { isTeacher } from "../cloud.js";
import { confirmBox } from "../confirm.js";
import { toast } from "../motion.js";
import { sfx } from "../audio.js";

/** 每一區在大廳是從哪棟建築進去的（guide.js 的小鎖照這個；星芽花園入學後一直開） */
export const AREA_PLACE = { g1: null, g2: "library", g34: "b_clock", g56: "b_greenhouse", jh: "library" };
/** 這一區被哪個還沒開的功能鎖住（null＝開著） */
export const areaLock = (s, gid, teacher = false) => (teacher || !AREA_PLACE[gid] ? null : lockAt(s, AREA_PLACE[gid]));

// 小鎖圖（guide.js 的像素圖，2 倍整數放大）
function lockIcon() {
  const h = LOCK_ART.length, w = LOCK_ART[0].length, c = el("canvas.mlock", { width: w, height: h, "aria-hidden": "true" });
  const g = c.getContext("2d");
  LOCK_ART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = LOCK_PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

export function mapScene(game) {
  const s = game.save;
  const a = ATTRS[s.attr] ?? { color: "#fff", name: "", school: "" };
  const rank = RANKS[s.rank] ?? RANKS[0];
  const need = expToNext(s.lv);
  const nextReward = Object.entries(LEVEL_REWARDS).find(([lv]) => Number(lv) > s.lv);
  const teacher = isTeacher();

  const head = el("div.mhead", {},
    el("button.btn.mback", { onclick: () => { sfx("click"); game.go("map", { from: "menu" }); } }, "回大廳"),
    el("h2.maptitle", {}, "學院選單"),
    el("span.mcoins", {}, `${s.coins} 晶幣`));

  const profile = el("div.profile", {},
    el("div.prow", {},
      el("span.rank", {}, rank.name),
      el("span.lv", {}, `Lv ${s.lv}`),
      el("span.attr", { style: { color: a.color } }, `${a.name}・${a.school}`),
      el("span.pstat", {}, `魔力 ${maxHp(s.lv)}・魔法書 ${totalStars(s)} ★・頁頁：${pagePageForm(s)}`)),
    el("div.expbar", {}, el("div.fill", { style: { width: s.lv >= MAX_LV ? "100%" : `${(100 * s.exp) / need}%` } }), el("span", {}, s.lv >= MAX_LV ? "MAX" : `${s.exp} / ${need}`)),
    nextReward ? el("div.next", {}, `下一個獎勵：Lv${nextReward[0]} ${nextReward[1]}`) : null,
  );

  const examLock = teacher ? null : lockAt(s, "b_clock");
  const exam = rankExamReady(s) && !examLock
    ? el("button.btn.gold.examBtn", { onclick: () => game.go("battle", { grade: s.lastGrade ?? "g1", mode: "exam" }) }, "鐘塔亮了！參加升階考核")
    : null;

  const areas = el("div.areas", {}, ...GRADE_IDS.map((gid) => {
    const g = GRADES[gid];
    const lock = areaLock(s, gid, teacher);
    const st = [1, 2, 3].map((n) => s.stars[`${gid}-${n}`] ?? 0);
    const bossStars = s.stars[`${gid}-boss`] ?? 0;
    const stars = (n) => el("span.st", {}, "★".repeat(n) + "☆".repeat(3 - n));
    const stageBtn = (n) => {
      const open = n === 1 || st[n - 2] > 0;
      return el("button.btn.stagebtn", { disabled: !open, "aria-label": `第 ${n} 關`, onclick: () => game.go("battle", { grade: gid, mode: "stage", stage: n - 1 }) }, `${n}`, stars(st[n - 1]));
    };
    const name = el("div.aname", {}, el("span.atitle", {}, g.area), el("span.agrade", {}, g.name), bossStars ? el("span.clear", {}, "已恢復色彩") : null);
    if (lock) {
      // 鎖著：整張卡是一顆按鈕，點了說什麼時候開
      return el("button.area.alocked", { style: { "--a": g.sky[1], "--b": g.deep }, onclick: () => { sfx("tick"); toast(lock.when ?? "還沒開放喔。"); } },
        name, el("div.awhen", {}, lockIcon(), el("span", {}, lock.when ?? "還沒開放喔。")));
    }
    return el("div.area", { style: { "--a": g.sky[1], "--b": g.deep } },
      name,
      el("div.stages", {}, stageBtn(1), stageBtn(2), stageBtn(3),
        el("button.btn.stagebtn.boss", { disabled: !(st[2] > 0), "aria-label": "墨水大王", onclick: () => game.go("battle", { grade: gid, mode: "boss" }) }, "王", stars(bossStars))),
    );
  }));

  const reviewN = Object.keys(s.review ?? {}).length;
  const tools = el("div.tools", {},
    el("button.btn", { onclick: () => profilePanel(game, "review") }, "錯題本", reviewN ? el("span.cnt", {}, `${reviewN}`) : null),
    el("button.btn", { onclick: () => growthPanel(game) }, "成長日記"),
    el("button.btn", { onclick: async () => { sfx("click"); if (await confirmBox("回共鳴之井重新測驗嗎？\n等級、星星、錯題本都會留著。", { ok: "去共鳴之井", cancel: "先不要" })) game.go("resonance", { retest: true }); } }, "共鳴之井"),
    el("button.btn", { onclick: () => game.go("settings", { from: "menu" }) }, "設定"),
  );

  show(el("div.screen.map", {}, head, profile, exam, areas, tools));
}

// 錯題本、成長日記都在個人資料面板裡（scenes/profile.js）
export const reviewPanel = (game) => profilePanel(game, "review");
export const growthPanel = (game) => profilePanel(game, "diary");
