// 千頁圖書館・魔法教室（企劃書 v1.1：遇到不會的題目，可以到圖書館學）。
// lessonList：十種數學魔法，答錯過的（錯題本裡有的）排前面、標「要複習」。
// lessonScene：一種魔法的 3 個重點 → 例題（先自己想，再按「看算法」）→ 試三題（答錯會跳出算法）。
// 學完一課算每日委託「在圖書館學一課」。

import { daily } from "../world/island-life.js";
import { el, show, mathText } from "../ui.js";
import { sfx } from "../audio.js";
import { UNIT_NAME } from "../data.js";
import { LESSONS, lessonExamples, ACADEMIES, ACADEMY_OF } from "../practice.js";
import { writeSave } from "../save.js";

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;
const BG = () => el("div.mbg", { style: { backgroundImage: `url(${A("battle-hd/library/back.jpg")})` } });
const backTo = (game, back) => (back?.scene === "academy" ? game.go("academy", { academy: back.academy }) : game.go("library"));

export function lessonList(game) {
  const s = game.save;
  const weak = new Set(Object.values(s.review ?? {}).map((r) => r.branch).filter(Boolean));
  const ids = Object.keys(UNIT_NAME).sort((a, b) => weak.has(b) - weak.has(a));
  // 2026-12-03 介面重新設計第 3 批：背景是圖書館（調暗）、緞帶、左上角返回；十種魔法各一張紙條（點了就進去），錯題本裡有的排前面、金色、標「要複習」
  show(el("div.screen.lessons.les2", {},
    BG(),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go("library"); } }, "回圖書館"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, "魔法教室")),
    el("div.lgrid", {}, ...ids.map((b) => el(`button.ui-slip.lbtn${weak.has(b) ? ".on" : ""}`, { onclick: () => { sfx("click"); game.go("lesson", { branch: b }); } },
      el("span.ln", {}, UNIT_NAME[b]), el("span.la", {}, ACADEMIES[ACADEMY_OF[b]].name), weak.has(b) ? el("span.lweak", {}, "要複習") : null)))));
}

export async function lessonScene(game, { branch = "big", back = null } = {}) {
  if (!LESSONS[branch]) branch = "big";             // 舊存檔的錯題本可能是舊的分類
  const s = game.save, L = LESSONS[branch];
  const qs = await lessonExamples(branch);
  const [ex, ...tries] = qs;
 // 2026-12-03 資訊減量（docs/介面設計規範.md 2d）：原本重點、例題、試試看三塊同時出現，右頁還要捲。
  //   改成一頁一件事，像翻書：重點 → 例題（點一下看算法）→ 試試看一題一頁 → 結果。右下角「下一頁」，左下角「上一頁」；
  //   上面一排小圓點看得到現在在哪一頁。「換一組題目」只在最後一頁出現。
  const page = el("div.ui-page.lpage"), dots = el("div.ldots"), body = el("div.lbody");
  const prev = el("button.btn.dark.lprev", { onclick: () => { sfx("flip"); go(step - 1); } }, "上一頁");
  const next = el("button.btn.gold.lnext", { onclick: () => { sfx("flip"); go(step + 1); } }, "下一頁");
  page.append(dots, body, el("div.lnav", {}, prev, next));
  const root = el("div.screen.lesson.les2.les3", {},
    BG(),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); backTo(game, back); } }, back?.scene === "academy" ? "回學院" : "回圖書館"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, UNIT_NAME[branch])),
    page);
  show(root);

  // 每一頁先做好，翻頁只是換上去（答過的題目翻回來還在）
  const pages = [{ name: "重點", node: el("div.lsec", {}, el("div.lsub", {}, "重點"), el("ol.lpoints", {}, ...L.points.map((t) => el("li", {}, mathText(t))))) }];
  if (ex) {
    const how = el("div.lhow", { hidden: true }, mathText(`答案：${ex.answer}${ex.unit ? " " + ex.unit : ""}`), el("br"), mathText(ex.explain ?? ""));
    const tip = el("div.ltip", {}, "先自己想一想，再點這一題看算法");
    const exBox = el("div.ui-slip.lex", { role: "button", tabindex: "0", "aria-label": "看算法", onclick: () => { if (!how.hidden) return; how.hidden = false; tip.remove(); exBox.classList.add("on"); sfx("good"); } },
      el("div.lq", {}, mathText(ex.text)), tip, how);
    pages.push({ name: "例題", node: el("div.lsec", {}, el("div.lsub", {}, "例題"), exBox) });
  }
  let done = 0, ok = 0;
  const answered = tries.map(() => false);
  const end = el("div.lsec.lendp");
  tries.forEach((q, i) => {
    const fb = el("div.lfb");
    const opts = q.options.map((o) => el("button.btn.lopt", { "data-v": o, onclick: () => pick(o, i, q, fb, opts) }, mathText(q.unit && q.kind === "word" ? `${o} ${q.unit}` : o)));
    pages.push({ name: "試試看", tryIx: i, node: el("div.lsec", {}, el("div.lsub", {}, `試試看 ${i + 1}／${tries.length}`), el("div.ltry", {}, el("div.lq", {}, mathText(q.text)), el("div.lopts", {}, ...opts), fb)) });
  });
  if (tries.length) pages.push({ name: "結果", node: end, last: true });
  let step = 0;
  function go(n) {
    step = Math.max(0, Math.min(pages.length - 1, n));
    const p = pages[step];
    body.replaceChildren(p.node); body.scrollTop = 0;
    dots.replaceChildren(...pages.map((x, i) => el(`i${i === step ? ".on" : i < step ? ".past" : ""}`)));
    prev.hidden = step === 0;
    next.hidden = step === pages.length - 1 || (p.tryIx != null && !answered[p.tryIx]);       // 還沒答的題目要先答
    next.textContent = pages[step + 1]?.last ? "看結果" : "下一頁";
  }
  function pick(o, i, q, fb, opts) {
    opts.forEach((b) => (b.disabled = true));
    const right = o === q.answer;
    opts.forEach((b) => { if (b.dataset.v === q.answer) b.classList.add("ok"); else if (b.dataset.v === o) b.classList.add("bad"); });
    fb.replaceChildren(right ? "答對了！" : mathText(`再看一次算法：${q.explain ?? `答案是 ${q.answer}`}`));
    sfx(right ? "good" : "hurt");
    done++; if (right) ok++;
    answered[i] = true;
    if (done === tries.length) {
      const d = daily(s); d.lesson = (d.lesson ?? 0) + 1;
      writeSave(s);
      end.replaceChildren(
        el("div.lend", {}, ok === tries.length ? "全對！這招你已經掌握了！" : `答對 ${ok} 題，再練一次會更順手！`),
        el("div.lendbtns", {},
          el("button.btn.gold", { onclick: () => { sfx("click"); game.go("lesson", { branch, back }); } }, "換一組題目"),
          el("button.btn", { onclick: () => { sfx("click"); backTo(game, back); } }, back?.scene === "academy" ? "回學院" : "回圖書館")));
    }
    go(step);
  }
  go(0);
}
