// 學院裡面（企劃書 v1.2）：每座學院教中年級的兩個單元，每個單元有簡單、困難兩種模式。點模式＝進去練習（打那座學院的墨水怪）；
// 「學一學」＝去圖書館的魔法教室看重點和例題。
// 背景：左邊是那座學院的室內（academy-room.js，2026-12-23 重畫），右邊是練習清單。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { UNIT_NAME, LENGTHS, LEN_NAME } from "../data.js";
import { ACADEMIES, unitStars } from "../practice.js";
import { writeSave } from "../save.js";
import { BOARD_META, taskStatus } from "../tasks/meta.js";
import { css } from "../inject-css.js";
import { icon } from "../ui-icons.js";
import { practiceCap } from "../battle/damage.js";
import { backStyle } from "../battle/areabg.js";
import { academyRoom } from "../academy-room.js";

// 2026-12-15 介面第三輪：動手任務只剩名字 → 名字置中、紙條長高到填滿書頁（大螢幕最多 96 點，不會拉得太長）
css("academy-3", `
.ac2 .acpage.tasks .actasks { flex: 1 1 0; min-height: 0; grid-auto-rows: minmax(54px, 1fr); }
@media (min-height: 560px) { .ac2 .acpage.tasks .actasks { grid-auto-rows: minmax(54px, 96px); align-content: center; } }
.ac2 .acpage.tasks .actask { align-items: center; text-align: center; padding: 0 20px 2px; }
/* 第 12 批：「一次練多少」每顆鈕下面畫最多拿得到幾顆星（基礎 ★、進階 ★★、精熟 ★★★） */
.acasklen .btn .acaskst { display: flex; gap: 1px; margin-top: 2px; }
.acasklen .btn .acaskst .uicon { width: 18px; height: 18px; }
.acasklen .btn { min-height: 76px; }
`);

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;

export function academyScene(game, { academy = "fire" } = {}) {
  const s = game.save, AC = ACADEMIES[academy];

  // 題數：3、5、10 題（2026-11-25 使用者），記住上次選的
  let len = LENGTHS.includes(s.pracLen) ? s.pracLen : 3;
  // 2026-12-03 資訊減量（docs/介面設計規範.md 2d）：一頁原本有三顆題數鈕、兩門課、兩顆「學一學」、最多九個動手任務。
  //   ・上面兩個索引標籤「訓練｜動手任務」，一次只看一種。
  //   ・訓練：只有兩張大紙條。點了才問「一次練多少」（上次選的是金色）；「先學一學」也在那裡。
  // 2026-12-03 介面重新設計第 3 批（docs/介面設計規範.md）：
  //   ・背景是這座學院的地方（調暗）、上面是緞帶、左上角統一的返回鈕；左邊是學院的建築，右邊一張書頁。
  //   ・兩門課各一張大紙條：**點紙條＝開始訓練**（不再有「開始訓練」按鈕）；星星少的那一門是金色的（現在該練的）。「學一學」是紙條上的小標籤。
  //   ・動手任務：每一塊操作板一張小紙條，點了就進去練。
  const stars = AC.branches.map((b) => unitStars(s, b));
  const nowB = AC.branches[stars.indexOf(Math.min(...stars))];
  const card = (b) => {
    const st = unitStars(s, b);
    const start = (n) => { sfx("click"); len = s.pracLen = n; s.returnTo = { scene: "academy", academy }; writeSave(s); game.go("battle", { grade: "g1", mode: "practice", practice: { academy, branch: b, level: 0, count: n } }); };
    const ask = () => {
      sfx("click");
      const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
      back.append(el("div.ui-page.acask", {},
        el("div.acaskh", {}, UNIT_NAME[b], el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); back.remove(); } }, "✕")),
        el("div.acasks", {}, "一次練多少？"),
        el("div.acasklen", {}, ...LENGTHS.map((n) => el(`button.btn${n === len ? ".gold" : ""}`, { onclick: () => { back.remove(); start(n); } }, el("b", {}, LEN_NAME[n]), el("small", {}, `${n} 題`), el("span.acaskst", { title: `最多 ${practiceCap(n)} 顆星` }, ...[0, 1, 2].map((i) => icon("star", { size: 18, variant: i < practiceCap(n) ? null : "gray" })))))),
        el("button.ui-slip.acasklearn", { onclick: () => { sfx("click"); back.remove(); game.go("lesson", { branch: b, back: { scene: "academy", academy } }); } }, "還不太會？先學一學")));
      document.querySelector("#app").append(back);
    };
    return el(`button.ui-slip.accard2.accard3${b === nowB && st < 3 ? ".on" : ""}`, { "aria-label": `訓練：${UNIT_NAME[b]}`, onclick: ask },
      el("span.actitle", {}, UNIT_NAME[b]),
      el("span.acstars", {}, ...[0, 1, 2].map((i) => el(`span${i < st ? "" : ".off"}`, {}, "★"))),
      null);         // 2026-12-10 介面減字：「點我開始」拿掉（整張卡就是按鈕）
  };
  // 任務練習（四年級素養任務，第 8 批）：這座學院管的操作板，自由練、不限次數。做過的右上角有記號
  const MARK = ["", "△", "○", "◎"];
  const mine = Object.entries(BOARD_META).filter(([, m]) => m.academy === academy);
  const page = el("div.ui-page.acpage");
  const tabs = el("div.ui-tabs.actabs");
  let tab = "train";
  const draw = () => {
    tabs.replaceChildren(...[["train", "訓練"], ["task", "動手任務"]].filter(([k]) => k === "train" || mine.length).map(([k, t]) =>
      el(`button.ui-tab${k === tab ? ".on" : ""}`, { onclick: () => { if (k !== tab) { sfx("click"); tab = k; draw(); } } }, t)));
    page.classList.toggle("tasks", tab === "task");
    page.replaceChildren(...(tab === "train" ? [el("div.actrain", {}, ...AC.branches.map(card))]
      // 2026-12-15 介面第三輪：「自由練習，不限次數」和每張的小字（單元）拿掉，單元放在提示裡
      : [el("div.actasks", {}, ...mine.map(([id, m]) => el("button.ui-slip.actask", { title: m.topic, "aria-label": `${m.name}・${m.topic}`, onclick: () => { sfx("click"); game.go("taskroom", { board: id, academy }); } },
           el("b", {}, m.name), el("i", {}, MARK[taskStatus(s.taskStat?.[id])]))))]));
    page.scrollTop = 0;
  };
  draw();
  const root = el("div.screen.acscr.ac2", {},
    el("div.mbg", { style: backStyle(AC.area) }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go("map", { from: academy }); } }, "回大廳"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, AC.name), el("span.acplace", {}, AC.place)),
    el("img.acbuild", { src: A(`hub/${AC.art}`), alt: AC.name }),
    el("div.acpanel.acpanel3", {}, tabs, page));
  show(root);
  academyRoom(root, academy, { look: s.look ?? "girl", attr: s.attr });          // 2026-12-23：左邊是學院裡面，主角站在教具旁邊（academy-room.js）；圖載不到才用原本的建築外觀
}
