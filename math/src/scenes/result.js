// 結算：星星、經驗、升級、成長事件（企劃書 7.7、8）。

import { el, show, mathText } from "../ui.js";
import { BRANCHES, UNIT_NAME, LEVEL_REWARDS, GRADES, LENGTHS, LEN_NAME } from "../data.js";
import { practiceCap } from "../battle/damage.js";
import { PET } from "../pets.js";
import { BALANCE as B } from "../balance.js";
import { questFromResult } from "../world/island-life.js";
import { writeSave } from "../save.js";
import { sfx } from "../audio.js";
import { reduced, countUp, celebrate } from "../motion.js";
import { ACADEMIES } from "../practice.js";
import { chestAt } from "../ui-fx.js";
import { AREA_ART } from "./map.js";
import { icon } from "../ui-icons.js";
import { explainBox } from "../explain-box.js";
import { css } from "../inject-css.js";
import { backStyle } from "../battle/areabg.js";
// 2026-12-10 介面減字：四格數字下面的「答對、連擊、經驗、晶幣」換成圖示（名字放在提示裡）
css("result-wrongs-12", `.wcard .wbtns { display: flex; gap: 8px; align-items: center; } .wcard .wbtns .btn { align-self: auto; } .wcard .wlearn { padding: 0 6px; } .wcard .wslot:empty { display: none; }`);
css("result-icons", `.result2 .resstat { display: flex; flex-direction: column; align-items: center; } .result2 .resstat .uicon { margin-top: 2px; } .restags span { display: inline-flex; align-items: center; gap: 4px; } .restags .uicon { width: 18px; height: 18px; }`);

const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;

export function resultScene(game, r) {
  questFromResult(game.save, r); writeSave(game.save);          // 每日委託：連擊、2 星以上、帶寵物、挑戰連對
  const g = GRADES[r.gradeId];
  const title = r.mode === "challenge" ? `挑戰模式：連對 ${r.right} 題！` : r.mode === "exam"
    ? (r.passed ? "升階考核通過！" : "這次差一點點！")
    : r.hp <= 0 ? (r.gentle ? "休息一下" : "魔力耗盡") : r.mode === "boss" ? `${g.area}恢復色彩了！` : r.mode === "practice" ? (r.practice.review ? "錯題本特訓完成！" : `${UNIT_NAME[r.practice.branch]}練習完成！`) : "過關！";
  // 2026-11-25 使用者：結算要精簡乾淨、一頁看完不用上下翻 → 一張卡：標題、星星、一排數字、一排小標籤、按鈕
  const stats = r.mode === "challenge" ? [[r.right, "連對", "flame"], [r.newBest ? "新紀錄" : r.best2, "最高", "medalStar"]]
    : r.mode === "exam" ? [[`答對 ${r.right}/${B.exam.count}`, `${B.exam.pass} 題過關`]]      // 第 11 批：原本寫「9/7」看不懂（這一格維持寫字）
    : [[`${r.right}/${r.right + r.wrong}`, "答對", "check"], [r.best, "連擊", "flame"]];
  stats.push([`＋${r.gained}`, "經驗", "exp"], [`＋${r.coins}`, "晶幣", "coin"]);
  const tags = [];
  // 第 12 批：學院練習的星星由題數決定最多幾顆——這次已經拿滿了，就提醒「多練幾題拿得到更多」
  if (r.mode === "practice" && !r.practice?.review && r.hp > 0) {
    const cap = practiceCap(r.right + r.wrong), next = LENGTHS.find((n) => practiceCap(n) > cap);
    if (next && r.stars >= cap) tags.push(["star", `選${LEN_NAME[next]} ${next} 題，最多 ${"★".repeat(practiceCap(next))}`]);
  }
  if (r.ups.length) { const rw = r.ups.map((lv) => LEVEL_REWARDS[lv]).filter(Boolean); tags.push([rw.length ? "gift" : "exp", `升到 Lv${r.ups.at(-1)}${rw.length ? "・" + rw.join("、") : ""}`]); }
  for (const e of r.events) {
    if (e.kind === "branchStar" && e.stars === 3) tags.push(["star", `${UNIT_NAME[e.branch] ?? BRANCHES[e.branch] ?? ""}精通`]);
  }
  // 寵物（企劃書 8b.1）：同一件事只寫一次
  const seen = new Set(), once = (k, t) => { if (!seen.has(k)) { seen.add(k); tags.push(["paw", t]); } };
  for (const e of r.events) {
    if (e.kind === "eggGet") once("g" + e.pet, `拿到${ACADEMIES[e.pet].place}的寵物蛋`);
    if (e.kind === "eggReady") once("r" + e.pet, `${ACADEMIES[e.pet].place}的蛋快孵出來了！`);
    if (e.kind === "petEvolve") once("e" + e.pet, `${PET[e.pet].names[e.form - 1]}進化成${PET[e.pet].names[e.form]}！`);
  }
  const lvUp = r.events.filter((e) => e.kind === "petLv").at(-1);
  if (lvUp && !seen.has("e" + lvUp.pet)) tags.push(["paw", `寵物升到 Lv${lvUp.lv}`]);
  if (r.mode === "exam" && r.passed) tags.push(["medalStar", "升階！"]);
  const again = r.mode === "challenge" ? { grade: "g34", mode: "challenge" } : r.mode === "practice" ? { grade: r.gradeId, mode: "practice", practice: r.practice } : r.mode === "boss" ? { grade: r.gradeId, mode: "boss" } : r.mode === "exam" ? { grade: r.gradeId, mode: "exam" } : { grade: r.gradeId, mode: "stage", stage: r.stageIdx };
  // 2026-12-03 介面重新設計第 2 批：背景是剛剛打的那個地方（調暗）；標題是緞帶；一張書頁放星星、數字（紙條）、小標籤；按鈕在書頁下緣
  const head = el("h2.restitle", {}, el("span.ui-ribbon", {}, title));
  const stars = r.mode !== "exam" && r.mode !== "challenge" && r.hp > 0
    ? el("div.bigstars", {}, ...[0, 1, 2].map((i) => el(`span.rstar${i < r.stars ? "" : ".off"}`, {}, i < r.stars ? "★" : "☆"))) : null;
  const statEls = stats.map(([v, k, ic]) => el("div.resstat.ui-slip", { title: k, "aria-label": `${k} ${v}` }, el("b", {}, String(v)), ic ? icon(ic, { size: 36 }) : el("span", {}, k)));
  const statRow = el("div.resstats", {}, ...statEls);
  const tagRow = tags.length ? el("div.restags", {}, ...tags.slice(0, 3).map(([ic, t]) => el("span", {}, icon(ic, { size: 18 }), t))) : null;
  const btnRow = el("div.resbtns", {},
    r.wrongs?.length ? el("button.btn", { onclick: () => { sfx("click"); wrongPanel(game, r); } }, "錯題講解", el("span.cnt", {}, String(r.wrongs.length))) : null,
    ...endButtons(game, r, again));
  const card = el("div.rescard.ui-page", {}, head, stars, statRow, tagRow, btnRow);
  show(el("div.screen.result.result2", {}, el("div.mbg", { style: backStyle(AREA_ART[r.gradeId] ?? "garden") }), card));
  resultShow(r, { card, head, stars, statEls, tagRow, btnRow });
}

// 結算依序出現（2026-11-30 動態介面）：標題掉下來 → 星星一顆一顆彈出（有音效）→ 數字跑上去 → 標籤 → 按鈕升上來；
//   升級時中間放「升級！」慶祝。點卡片任何地方就直接跳到最後。減少動畫時全部直接顯示。
function resultShow(r, { card, head, stars, statEls, tagRow, btnRow }) {
  const levelUp = () => { if (r.ups.length) { celebrate("升級！", `Lv${r.ups.at(-1)}`); sfx("level"); } };
  if (reduced()) { sfx(r.ups.length ? "level" : "good"); return; }
  const anims = [], timers = [];
  const A = (node, kf, opt) => { if (node) anims.push(node.animate(kf, { fill: "backwards", easing: "cubic-bezier(.2,.8,.2,1)", ...opt })); };
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  sfx("good");
  A(head, [{ opacity: 0, transform: "translateY(-30px) scale(1.15)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" });
  let t = 380;
  if (stars) [...stars.children].forEach((s, i) => {
    const on = !s.classList.contains("off");
    A(s, [{ opacity: 0, transform: "scale(0) rotate(-90deg)" }, { opacity: 1, transform: "scale(1.45) rotate(10deg)", offset: 0.65 }, { opacity: on ? 1 : 0.35, transform: "none" }], { delay: t + i * 260, duration: 380 });
    if (on) later(t + i * 260 + 120, () => sfx("blip"));
  });
  if (stars) t += 3 * 260 + 120;
  statEls.forEach((s, i) => {
    A(s, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { delay: t + i * 90, duration: 320 });
    const b = s.firstChild, m = /^＋(\d+)$/.exec(b.textContent);
    if (m) countUp(b, Number(m[1]), { delay: t + i * 90, ms: 650, fmt: (v) => `＋${v}`, onTick: (v) => { if (v % 3 === 0) sfx("tick"); } });
  });
  // 有拿到晶幣：卡片右上角開一個寶箱（2026-12-01，從《零星勇者》搬來的四級寶箱）——1 星木箱、2 星鐵箱、3 星紅漆金箱；第一次打倒王是星箱
  if (r.coins > 0) later(t, () => { if (!card.isConnected) return; const b = card.getBoundingClientRect(); chestAt({ x: b.right - Math.min(70, b.width * 0.14), y: b.top + 4 }, r.firstClear ? 3 : Math.max(0, Math.min(2, (r.stars ?? 1) - 1))); });
  t += statEls.length * 90 + 450;
  if (tagRow) { A(tagRow, [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }], { delay: t, duration: 360, easing: "cubic-bezier(.3,1.5,.5,1)" }); later(t, levelUp); t += 300; }
  else later(t, levelUp);
  A(btnRow, [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { delay: t, duration: 400, easing: "cubic-bezier(.3,1.4,.5,1)" });
  // 點一下直接看完（按鈕要等出現後才按得到，避免誤按）
  btnRow.style.pointerEvents = "none";
  later(t + 200, () => { btnRow.style.pointerEvents = ""; });
  const finish = () => { anims.forEach((a) => { try { a.finish(); } catch {} }); btnRow.style.pointerEvents = ""; card.removeEventListener("pointerdown", finish); };
  card.addEventListener("pointerdown", finish);
  later(t + 450, () => card.removeEventListener("pointerdown", finish));
}

// 錯題講解（2026-11-26 使用者：戰鬥中不直接跳出來，戰鬥結束後可以查看）：這場答錯的每一題＋你選的＋答案＋講解
// 第 12 批：每一題的講解改成頁頁分步驟講（點「頁頁講解」才打開，一次只開一題）＋講完可以「再試一題」相似題
function wrongPanel(game, r) {
  document.querySelector("#app .panel.wrongs")?.remove();
  const u = (w) => (w.unit ? " " + w.unit : "");
  let openBox = null;
  const p = el("div.panel.wrongs", {},
    el("div.wh", {}, el("b", {}, "錯題講解"), el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); p.remove(); } }, "✕")),
    ...r.wrongs.map((w) => {
      const slot = el("div.wslot");
      const how = el("button.btn.small.gold", { onclick: () => {
        sfx("click");
        if (openBox && openBox !== slot) { openBox.replaceChildren(); openBox.previousElementSibling?.querySelector?.(".wopen")?.removeAttribute("hidden"); }
        how.hidden = true; slot.replaceChildren(explainBox(w, { save: game.save })); openBox = slot;
        slot.querySelector(".xbtns")?.scrollIntoView?.({ block: "nearest" });
      } }, "頁頁講解");
      how.classList.add("wopen");
      return el("div.wcard", {},
        el("div.wq", {}, mathText(w.text)),
        el("div.wpick", {}, w.timeout || w.pick == null ? "時間到了，沒有選" : mathText(`${w.retried ? "第一次" : "你"}選了 ${w.pick}${u(w)}`)),
        el("div.wans", {}, mathText(`答案是 ${w.answer}${u(w)}`)),
        el("div.wbtns", {}, how,
          w.branch && UNIT_NAME[w.branch] ? el("button.btn.small.wlearn", { "aria-label": "去魔法教室學一學", title: "學一學", onclick: () => { game.save.returnTo = null; game.go("lesson", { branch: w.branch }); } }, icon("book", { size: 36 })) : null),
        slot);
    }));
  document.querySelector("#app").append(p);
}

// 結算的按鈕（2026-11-26 使用者：改成「完成」與「下一關」）
//   完成＝回到進來的地方（區域、學院；錯題特訓回圖書館）
//   下一關：主線＝同一區的下一關 → 王 → 下一區第 1 關；學院＝同一座學院的下一個單元 → 下一座學院；沒過關（或挑戰、考核沒通過）就變成「再挑戰」
const ORDER = Object.keys(GRADES);
function nextOf(game, r) {
  const s = game.save, failed = r.hp <= 0 || (r.mode !== "challenge" && r.mode !== "exam" && !r.stars) || (r.mode === "exam" && !r.passed);
  if (r.mode === "challenge" || failed) return { label: "再挑戰" };
  if (r.mode === "practice") {
    if (r.practice.review) return null;
    const all = Object.entries(ACADEMIES).flatMap(([id, A]) => A.branches.map((b) => [id, b]));
    const k = all.findIndex(([, b]) => b === r.practice.branch), nx = all[k + 1];
    if (!nx) return null;
    return { label: "下一關", go: () => { s.returnTo = { scene: "academy", academy: nx[0] }; game.go("battle", { grade: r.gradeId, mode: "practice", practice: { ...r.practice, academy: nx[0], branch: nx[1] } }); } };
  }
  if (r.mode === "exam") return null;
  const g = r.gradeId, cleared = [1, 2, 3].map((n) => s.stars[`${g}-${n}`] ?? 0);
  const othersLeft = g === "jh" ? ["g1", "g2", "g34", "g56"].filter((x) => !(s.stars[`${x}-boss`] > 0)) : [];
  const stageGo = (grade, stage) => () => { s.returnTo = { scene: "area", grade }; game.go("battle", { grade, mode: "stage", stage }); };
  if (r.mode === "stage") {
    const todo = [0, 1, 2].find((i) => i > r.stageIdx && !cleared[i]) ?? [0, 1, 2].find((i) => !cleared[i]);
    if (todo != null) return { label: "下一關", go: stageGo(g, todo) };
    if (r.stageIdx < 2) return { label: "下一關", go: stageGo(g, r.stageIdx + 1) };
    if (othersLeft.length) return null;           // 總複習的王：要先打倒其他區域的王
    return { label: "下一關", go: () => { s.returnTo = { scene: "area", grade: g }; game.go("battle", { grade: g, mode: "boss" }); } };
  }
  // 打倒王：下一區第 1 關（最後一區沒有下一區）
  const ng = ORDER[ORDER.indexOf(g) + 1];
  return ng ? { label: "下一關", go: stageGo(ng, 0) } : null;
}
function endButtons(game, r, again) {
  if (r.firstClear && r.gradeId === "jh") return [el("button.btn.gold", { onclick: () => { game.save.returnTo = null; game.go("ending"); } }, "繼續")];   // 最終戰打完：接結局
  const finish = () => { sfx("click"); if (r.practice?.review) game.save.returnTo = null; game.go(r.practice?.review ? "library" : "map"); };
  const nx = nextOf(game, r);
  if (!nx) return [el("button.btn.gold", { onclick: finish }, "完成")];
  return [el("button.btn", { onclick: finish }, "完成"), el("button.btn.gold", { onclick: () => { sfx("click"); (nx.go ?? (() => game.go("battle", again)))(); } }, nx.label)];
}
