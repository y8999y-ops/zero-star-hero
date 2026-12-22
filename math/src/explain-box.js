// 頁頁分步驟講解＋相似題（第 12 批「學得會」，2026-12-15；企劃書 8.6）。
// 結算的「錯題講解」、個人資料的錯題本都用這一塊：
//   ・頁頁（左邊）在對話框裡一步一步講：一次一步，按「下一步」再出下一步（看過的變淡、現在這步粗體）；「全部」一次看完。
//   ・講完出現「再試一題」：同一種題型再出一題（practice.js similarQuestion），四個選項直接在這裡選。
//     答對＝頁頁說「答對了」，錯題本的這個題型連對次數照算（growth.js recordAnswer）；答錯＝換成這一題的講解，再試一次。
//   ・不給經驗（不影響遊戲的經濟），只算學習紀錄：錯題本、成長日記的題數、單元熟練度、老師後台。

import { el, mathText } from "./ui.js";
import { sfx } from "./audio.js";
import { css } from "./inject-css.js";
import { pagepageFrame } from "../fx/pagepage.js";
import { pagePageLevel, recordAnswer } from "./growth.js";
import { similarQuestion } from "./practice.js";
import { stepsOf } from "./questions/mid.js";
import { writeSave } from "./save.js";
import { trackAnswer } from "./cloud.js";
import { reduced } from "./motion.js";

css("explain-box", `
.xbox { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.xhead { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
.xpp { flex: none; width: 60px; height: 60px; object-fit: contain; image-rendering: pixelated; }
.xbubble { position: relative; flex: 1; min-width: 0; background: #fff8e6; color: #2a1b10; border: 2px solid #2a1b10; border-radius: 10px; padding: 6px 10px 6px 8px; font-size: 15px; line-height: 1.55; }
.xbubble::before { content: ""; position: absolute; left: -9px; top: 16px; border: 8px solid transparent; border-right-color: #2a1b10; border-left: 0; }
.xbubble::after { content: ""; position: absolute; left: -6px; top: 18px; border: 6px solid transparent; border-right-color: #fff8e6; border-left: 0; }
.xsteps { margin: 0; padding-left: 1.5em; }
.xsteps li { margin: 1px 0; }
.xsteps li.old { opacity: .62; }
.xsteps li.now { font-weight: 800; }
html:not(.reducemo) .xsteps li.now { animation: xin .25s ease-out; }
@keyframes xin { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.xbtns { display: flex; gap: 8px; flex-wrap: wrap; }
.xbtns .btn { min-height: 44px; }
.xtry { display: flex; flex-direction: column; gap: 8px; background: #120d22; border-radius: 8px; padding: 8px 10px; }
.xtry[hidden] { display: none; }
.xtq { font-weight: 800; font-size: 16px; line-height: 1.5; color: #fff; }
.xopts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.xopts .btn.answer { min-height: 44px; font-size: 17px; }
.xopts .btn.answer.right, .xopts .btn.answer.wrong { opacity: 1; filter: none; }   /* 跟戰鬥的答案鈕同一套：對＝綠框 ✔、錯＝紅框 ✖ */
.xmsg { font-weight: 800; color: #9df0b0; }
.xmsg.no { color: #ffb0bd; }
`);

/** 頁頁的頭像（一格靜止的圖；跟著頁頁現在的樣子） */
function pagePage(save) {
  const f = pagepageFrame("idle", 0, pagePageLevel(save));
  const c = el("canvas.xpp", { width: f.w, height: f.h, "aria-hidden": "true" });
  c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
  return c;
}

/**
 * @param {{ text?: string, answer?: any, unit?: string, steps?: any, explain?: any, typeKey?: string, branch?: string, grade?: string }} item 錯的那一題
 * @param {{ save: any, onAnswer?: (ok: boolean, q: any) => void }} opts
 */
export function explainBox(item, { save, onAnswer } = /** @type {any} */ ({})) {
  const list = el("ol.xsteps"), bubble = el("div.xbubble", {}, list);
  const next = el("button.btn.small.gold", { onclick: () => { sfx("flip"); show(k + 1); } }, "下一步");
  const all = el("button.btn.small", { onclick: () => { sfx("flip"); show(steps.length); } }, "全部");
  const again = el("button.btn.small.gold", { hidden: true, onclick: () => tryOne() }, "再試一題");
  const tryBox = el("div.xtry", { hidden: true });
  const box = el("div.xbox", {}, el("div.xhead", {}, pagePage(save), bubble), el("div.xbtns", {}, next, all, again), tryBox);
  let steps = [], k = 0;

  function setSteps(s) { steps = s.length ? s : ["這一題沒有講解，可以去魔法教室學一學"]; show(1); }
  function show(n) {
    k = Math.min(steps.length, Math.max(1, n));
    list.replaceChildren(...steps.slice(0, k).map((t, i) => el(`li${i === k - 1 ? ".now" : ".old"}`, {}, mathText(t))));
    const end = k >= steps.length;
    next.hidden = all.hidden = end;
    again.hidden = !end || !item?.typeKey;
    if (box.isConnected) box.querySelector(".xbtns")?.scrollIntoView?.({ block: "nearest", behavior: reduced() ? "auto" : "smooth" });   // 按鈕留在看得到的地方
  }

  async function tryOne() {
    sfx("click");
    again.disabled = true;
    const q = await similarQuestion(item).catch(() => null);
    again.disabled = false;
    if (!q) { again.hidden = true; return; }
    const t0 = performance.now(), msg = el("div.xmsg");
    const opts = el("div.xopts", {}, ...q.options.map((o) => el("button.btn.answer", { "data-v": o, onclick: (e) => pick(o, e.currentTarget) }, mathText(q.unit && q.kind === "word" ? `${o} ${q.unit}` : String(o)))));
    tryBox.replaceChildren(el("div.xtq", {}, mathText(q.text)), opts, msg);
    tryBox.hidden = false; again.hidden = true;
    tryBox.scrollIntoView?.({ block: "nearest", behavior: reduced() ? "auto" : "smooth" });
    function pick(o, b) {
      if (opts.dataset.done) return;
      opts.dataset.done = "1";
      const ok = String(o) === String(q.answer);
      [...opts.children].forEach((x) => { x.disabled = true; if (x.dataset.v === String(q.answer)) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      const hadReview = !!save?.review?.[q.typeKey];
      if (save) {
        recordAnswer(save, q, ok, (performance.now() - t0) / 1000, o);
        trackAnswer({ q, ok, pick: o, mode: "review", graduated: hadReview && !save.review[q.typeKey] });
        writeSave(save);
      }
      sfx(ok ? "good" : "tick");
      if (ok) {
        msg.className = "xmsg"; msg.textContent = hadReview && !save?.review?.[q.typeKey] ? "答對了！這種題目從錯題本畢業了！" : "答對了！";
        again.textContent = "再一題"; again.hidden = false;
      } else {
        msg.className = "xmsg no"; msg.textContent = "沒關係，看看這一題怎麼算";
        item = { ...item, text: q.text, answer: q.answer, unit: q.unit, typeKey: q.typeKey };
        setSteps(Array.isArray(q.steps) ? q.steps : stepsOf(q.explain, q.answer, q.unit));
      }
      onAnswer?.(ok, q);
    }
  }

  setSteps(Array.isArray(item?.steps) ? item.steps.map(String) : stepsOf(item?.explain, item?.answer, item?.unit ?? ""));
  return box;
}
