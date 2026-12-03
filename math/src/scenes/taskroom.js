// 任務練習（四年級素養任務企劃書 5.6、第 8 批）：從學院進來，自由練一塊操作板。
//   沒有怪物、沒有魔力、不限次數；上面可以換難度（第 1～3 級）。適合老師上課投影帶著做。
//   做完會記進累計（老師後台看得到），但不算主線的星星。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { writeSave } from "../save.js";
import { BOARDS, tierOf } from "../tasks/seal.js";
import { BOARD_META, noteTask } from "../tasks/meta.js";
import { ACADEMIES } from "../practice.js";

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;

const TIER_WORD = ["", "頁頁帶著做完了", "做對了（有用提示）", "自己做出來了！", "做得又快又漂亮！"];

export function taskroomScene(game, { board = "congruent", academy = "forest", level = 1 } = {}) {
  const s = game.save, M = BOARD_META[board], B = BOARDS[board];
  let lv = level, running = null, alive = true;
  const host = el("div.trhost"), note = el("div.trnote");
  // 2026-12-03 介面重新設計第 3 批：背景是這座學院的地方（調暗）；左上角統一的返回鈕；名字是緞帶；右上角三個難度是索引標籤（選到的亮起來）
  const lvBtns = [1, 2, 3].map((n) => el("button.ui-tab", { onclick: () => { if (n !== lv) { sfx("click"); start(n); } } }, `第 ${n} 級`));
  const root = el("div.screen.taskroom.tr2", {},
    el("div.mbg", { style: { backgroundImage: `url(${A(`battle-hd/${ACADEMIES[academy]?.area ?? "garden"}/back.jpg`)})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); alive = false; running?.board?.close(); game.go("academy", { academy }); } }, "回學院"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, M.name), el("span.acplace", {}, M.topic)),
    el("div.ui-tabs.trlv", {}, ...lvBtns),
    host, note);
  show(root);

  function start(n) {
    lv = n; lvBtns.forEach((b, i) => b.classList.toggle("on", i + 1 === lv));
    running?.board?.close(); note.replaceChildren();
    // 板子的寬：跟戰鬥裡一樣固定算 384 格（圖才夠大）；畫面太扁、會超出去的時候才加
    const W = Math.max(384, Math.ceil((130 * (host.clientWidth - 20)) / Math.max(120, host.clientHeight - 50)));
    const def = B.make(lv), run = B.run(host, def, { W, onHint: () => sfx("tick") });
    running = run;
    run.then((res) => {
      if (!alive || running !== run) return;
      const tier = tierOf(res);
      noteTask(s, board, lv, tier, res); writeSave(s);
      sfx(tier >= 3 ? "good" : "tick");
      note.replaceChildren(
        el("div.trdone", {}, TIER_WORD[tier]),
        el("div.trbtns", {},
          el("button.btn.gold", { onclick: () => { sfx("click"); start(lv); } }, "再一題"),
          lv < 3 ? el("button.btn", { onclick: () => { sfx("click"); start(lv + 1); } }, "難一點") : null));
    });
  }
  // 等版面排好（host 有大小了）再開第一題
  requestAnimationFrame(() => { if (alive) start(lv); });
}
