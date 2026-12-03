// 學院裡面（企劃書 v1.2）：每座學院教中年級的兩個單元，每個單元有簡單、困難兩種模式。點模式＝進去練習（打那座學院的墨水怪）；
// 「學一學」＝去圖書館的魔法教室看重點和例題。
// 背景：那座學院的原圖放大在左邊，右邊是練習清單。學院內部還沒有專用的美術，先用戰鬥背景原圖（調淡）當底。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { UNIT_NAME, LENGTHS, LEN_NAME } from "../data.js";
import { ACADEMIES, unitStars } from "../practice.js";
import { writeSave } from "../save.js";
import { BOARD_META, taskStatus } from "../tasks/meta.js";

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;

export function academyScene(game, { academy = "fire" } = {}) {
  const s = game.save, AC = ACADEMIES[academy];

  // 題數：3、5、10 題（2026-11-25 使用者），記住上次選的
  let len = LENGTHS.includes(s.pracLen) ? s.pracLen : 3;
  const lenRow = el("div.aclen", {}, el("span", {}, "一次練"), ...LENGTHS.map((n) => el("button.btn.small" + (n === len ? ".on" : ""), {
    onclick: (e) => { sfx("click"); len = s.pracLen = n; writeSave(s); lenRow.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === e.currentTarget)); } }, LEN_NAME[n])));
  // 2026-12-03 介面重新設計第 3 批（docs/介面設計規範.md）：
  //   ・背景是這座學院的地方（調暗）、上面是緞帶、左上角統一的返回鈕；左邊是學院的建築，右邊一張書頁。
  //   ・兩門課各一張大紙條：**點紙條＝開始訓練**（不再有「開始訓練」按鈕）；星星少的那一門是金色的（現在該練的）。「學一學」是紙條上的小標籤。
  //   ・動手任務：每一塊操作板一張小紙條，點了就進去練。
  const stars = AC.branches.map((b) => unitStars(s, b));
  const nowB = AC.branches[stars.indexOf(Math.min(...stars))];
  const card = (b) => {
    const st = unitStars(s, b);
    const go = () => { sfx("click"); s.returnTo = { scene: "academy", academy }; writeSave(s); game.go("battle", { grade: "g1", mode: "practice", practice: { academy, branch: b, level: 0, count: len } }); };
    return el(`div.ui-slip.accard2${b === nowB && st < 3 ? ".on" : ""}`, { role: "button", tabindex: "0", "aria-label": `開始訓練：${UNIT_NAME[b]}`, onclick: go, onkeydown: (e) => { if (e.key === "Enter") go(); } },
      el("div.actitle", {}, UNIT_NAME[b]),
      el("div.acstars", {}, ...[0, 1, 2].map((i) => el(`span${i < st ? "" : ".off"}`, {}, "★"))),
      el("div.acgo", {}, "點我開始訓練"),
      el("button.btn.small.aclearn", { onclick: (e) => { e.stopPropagation(); sfx("click"); game.go("lesson", { branch: b, back: { scene: "academy", academy } }); } }, "學一學"));
  };
  // 任務練習（四年級素養任務，第 8 批）：這座學院管的操作板，自由練、不限次數。做過的右上角有記號
  const MARK = ["", "△", "○", "◎"];
  const taskCard = () => {
    const mine = Object.entries(BOARD_META).filter(([, m]) => m.academy === academy);
    if (!mine.length) return null;
    return el("div.acsec", {},
      el("div.ach", {}, "動手任務", el("span", {}, "自由練習，不限次數")),
      el("div.actasks", {}, ...mine.map(([id, m]) => el("button.ui-slip.actask", { onclick: () => { sfx("click"); game.go("taskroom", { board: id, academy }); } },
        el("b", {}, m.name), el("span", {}, m.topic), el("i", {}, MARK[taskStatus(s.taskStat?.[id])])))));
  };
  const root = el("div.screen.acscr.ac2", {},
    el("div.mbg", { style: { backgroundImage: `url(${A(`battle-hd/${AC.area}/back.jpg`)})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go("map", { from: academy }); } }, "回大廳"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, AC.name), el("span.acplace", {}, AC.place)),
    el("img.acbuild", { src: A(`hub/${AC.art}`), alt: AC.name }),
    el("div.ui-page.acpanel", {},
      el("div.acsec", {}, el("div.ach", {}, "訓練", lenRow), el("div.actrain", {}, ...AC.branches.map(card))),
      taskCard()));
  show(root);
}
