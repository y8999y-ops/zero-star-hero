// 個人資料面板（2026-11-26 使用者：左上角的面板看不清楚 → 點了打開，看各種個人資訊，錯題本也放在裡面）
// 三頁：我的資料／錯題本／成長日記。大廳左上角的個人卡、學院選單都打開這個。

import { el, mathText } from "../ui.js";
import { sfx } from "../audio.js";
import { ATTRS, GRADES, RANKS, UNIT_NAME, expToNext, MAX_LV, LEVEL_REWARDS, maxHp } from "../data.js";
import { bookChapters, pagePageForm, totalStars } from "../growth.js";
import { reviewUnits, ACADEMY_OF, ACADEMIES, unitStars } from "../practice.js";
import { daysAgo } from "../today.js";
import { css } from "../inject-css.js";
import { icon } from "../ui-icons.js";
import { crisp } from "./wardrobe.js";
import { heroWalkFrame } from "../../fx/hero.js";
import { petFrame } from "../../fx/pets.js";
import { petsOf, formOf } from "../pets.js";
import { toast, reduced, slideIn } from "../motion.js";
import { explainBox } from "../explain-box.js";
import { stepsOf } from "../questions/mid.js";

// 錯題本點開看「你選的／正確答案／怎麼算」（第 11 批）
css("profile-review", `.rlist li.rrow { flex-direction: column; align-items: stretch; gap: 6px; cursor: pointer; }
.rlist .rtop { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.rlist .rmore { flex: none; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 6px; background: #3a2f66; color: #fff6dc; font-size: 13px; }
.rlist li.open .rmore { background: #5a4a9a; transform: rotate(180deg); }
.rlist .rdetail { display: none; flex-direction: column; gap: 4px; padding: 8px 10px; border-radius: 6px; background: rgba(10, 6, 24, .45); font-size: 15px; line-height: 1.5; }
.rlist li.open .rdetail { display: flex; }
.rdetail .rpick { color: #ffb0a0; }
.rdetail .rans { color: #9ff0a8; font-weight: 700; }
.rdetail .rhow { color: #fff6dc; }
.rdetail .rhow ol { margin: 0; padding-left: 1.4em; }
.list .rdetail .rhow ol li { display: list-item; background: none; padding: 0; border-radius: 0; font-size: inherit; }
.rdetail .rnone { color: var(--dim); font-size: 13px; }
/* 第 12 批：錯題本點開＝頁頁分步驟講解＋再試一題（.list li 的列表樣式不要套到講解的步驟上） */
.list .rdetail .xbox li { display: list-item; background: none; padding: 0; border-radius: 0; font-size: inherit; justify-content: initial; }
.rrow.grad .rdots { display: none; }
html:not(.reducemo) .rlist li.open .rdetail { animation: rdopen .22s ease-out; }
@keyframes rdopen { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }`);

// 2026-12-10 使用者：介面能用圖就用圖、少放字 → 分頁只放圖示（選到的那一頁才寫名字）；成長日記拆成「學院進度」「每天」
// 2026-12-10 改版的樣式：分頁只放圖示、我的資料左右兩欄、學院進度五張卡、每天 7 根長條
css("profile-v2", `.uicon { image-rendering: pixelated; image-rendering: crisp-edges; flex: none; display: block; }
.prof2 .ptabi { min-width: 0; padding: 0 8px; gap: 6px; display: flex; align-items: center; justify-content: center; position: relative; }
.prof2 .ptabi .ptname { display: none; }
.prof2 .ptabi.on .ptname { display: inline; }
.prof2 .ptabi .cnt { position: absolute; top: -6px; right: -6px; margin: 0; }
.prof2 .pbody.pb-me { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 12px; overflow: hidden; align-items: stretch; }
.pstage { min-height: 0; border-radius: 10px; background: rgba(10,6,24,.35); display: flex; align-items: flex-end; justify-content: center; padding-bottom: 6px; overflow: hidden; }
.pstagecv { image-rendering: pixelated; image-rendering: crisp-edges; cursor: pointer; display: block; }
.pside { display: flex; flex-direction: column; gap: 10px; min-width: 0; justify-content: center; }
.pidrow { display: flex; align-items: center; gap: 10px; }
.pidrow .pbadge, .pidrow .pattr { cursor: pointer; }
.pidtxt { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
.prank { font-size: 14px; color: var(--gold); font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.plv2 { font-size: 24px; color: #fff; }
.pmedal { cursor: pointer; }
.pexp { height: 12px; border-radius: 6px; background: #120d22; overflow: hidden; box-shadow: inset 0 0 0 2px #0b0818; cursor: pointer; }
.pexp i { display: block; height: 100%; background: linear-gradient(90deg, #7b5cff, #c4adff); border-radius: inherit; }
.pchips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.pchip { display: flex; align-items: center; gap: 8px; padding: 4px 10px 4px 6px; border-radius: 10px; background: rgba(10,6,24,.4); min-height: 46px; cursor: pointer; min-width: 0; }
.pchip b { font-size: 20px; color: #fff6dc; white-space: nowrap; }
.pchip.phearts2 { gap: 0; padding-left: 4px; }
.pchip.phearts2 .uicon { width: 27px !important; height: 27px !important; margin-right: -3px; }
.pareas { display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; }
.pareas > .uicon { cursor: pointer; opacity: .9; }
.pareas > .uicon.on { opacity: 1; }
.pnext { margin-left: auto; display: flex; align-items: center; gap: 4px; cursor: pointer; padding: 2px 8px 2px 2px; border-radius: 10px; background: rgba(10,6,24,.4); }
.pnext b { color: var(--gold); font-size: 16px; }
.rlist .rtop { justify-content: flex-start; }
.rlist .rq { flex: 1; min-width: 0; }
.rareaic { cursor: pointer; }
.rdots { display: flex; gap: 4px; cursor: pointer; flex: none; }
.rdots i { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 2px #b8a8e8; }
.rdots i.on { background: #ffd84a; box-shadow: inset 0 0 0 2px #a8681a; }
.btn.ricon { padding: 2px 6px; min-width: 44px; display: grid; place-items: center; }
.pempty2 { display: flex; flex-direction: column; align-items: center; gap: 8px; margin: 24px 0; color: #fff6dc; font-size: 17px; }
.pempty2 p { margin: 0; }
.gacads { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.gacad { display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 8px 6px; border: 0; border-radius: 10px; background: rgba(10,6,24,.4); color: #fff6dc; font: inherit; cursor: pointer; min-width: 0; }
.gacad.done { box-shadow: inset 0 0 0 2px #ffd84a; }
.gacad .gbld { height: 64px; width: 100%; object-fit: contain; }
.gacad .gbar { flex: none; height: 8px; }
.gunit2 { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 12px; line-height: 1.2; text-align: center; }
.gunit2 > span:first-child { max-width: 100%; word-break: keep-all; overflow-wrap: anywhere; }
.gstars { display: flex; gap: 1px; }
.gstars .uicon { width: 18px !important; height: 18px !important; }
.gsum { align-self: center; display: flex; align-items: center; gap: 6px; padding: 2px 12px 2px 4px; border-radius: 10px; background: rgba(10,6,24,.4); cursor: pointer; }
.gsum b { font-size: 18px; color: var(--gold); }
.pb-days { justify-content: center; }
.dchips { display: flex; justify-content: center; gap: 16px; }
.pchip.big { min-height: 64px; padding-right: 16px; }
.pchip.big b { font-size: 28px; }
.bars.b7 { height: 150px; gap: 12px; padding: 0 8px; }
.bars.b7 .bar { cursor: pointer; font-size: 13px; color: #d8ccff; }
.bars.b7 .bar.today { color: var(--gold); font-weight: 800; }
.bars.b7 .bar .b { width: 70%; min-height: 3px; background: #4a4266; display: flex; flex-direction: column; justify-content: flex-end; overflow: hidden; border-radius: 4px 4px 0 0; transform-origin: 50% 100%; }
html:not(.reducemo) .bars.b7 .bar .b { animation: b7grow .7s cubic-bezier(.2,.8,.2,1) both; }
@keyframes b7grow { from { transform: scaleY(0); } }
.bars.b7 .bar .bok { background: #8a7cff; width: 100%; }
.bars.b7 .bar.today .bok { background: #ffd84a; }
.bars.b7 .bn { font-size: 13px; color: #fff6dc; min-height: 16px; }
@media (max-height: 420px) {
  .gacad .gbld { height: 60px; }
  .bars.b7 { height: 120px; }
  .pchip { min-height: 42px; }
  .plv2 { font-size: 21px; }
}
@media (min-height: 560px) {
  .gacad { padding: 12px 8px; gap: 10px; }
  .gacad .gbld { height: 110px; }
  .gunit2 { font-size: 14px; }
  .gstars .uicon { width: 27px !important; height: 27px !important; }
  .bars.b7 { height: 240px; }
}
@media (max-width: 700px) { .gacads { grid-template-columns: repeat(3, minmax(0, 1fr)); } }`);

const TABS = [["me", "我的資料", "me"], ["review", "錯題本", "notebook"], ["diary", "學院進度", "tower"], ["days", "每天", "calendar"]];

/** 打開個人資料面板。tab：me／review／diary／days；onClose：關掉時呼叫（大廳要解除「忙碌」） */
export function profilePanel(game, tab = "me", onClose) {
  document.querySelector("#app .panel.prof")?.remove();
  const s = game.save;
  const body = el("div.pbody");
  const nRev = Object.keys(s.review).length;
  const tabBtns = TABS.map(([id, name, ic]) => el("button.ptab.ptabi", { "aria-label": name, title: name, onclick: () => { if (cur !== id) { sfx("click"); go(id); } } },
    icon(ic === "me" && game.save.look === "boy" ? "me-boy" : ic, { size: 36 }), el("span.ptname", {}, name), id === "review" && nRev ? el("span.cnt", {}, `${nRev}`) : null));
  const close = () => { p.remove(); onClose?.(); };
  const p = el("div.panel.prof.prof2", {},
    el("div.ptabs", {}, ...tabBtns, el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); close(); } }, "✕")),
    body);
  const leaveTo = (scene, arg) => { p.remove(); onClose?.(true); game.go(scene, arg); };
  let cur = null;
  function go(id) {
    const ix = (t) => TABS.findIndex(([x]) => x === t), dir = cur && cur !== id ? Math.sign(ix(id) - ix(cur)) : 0;
    cur = id;
    TABS.forEach(([t], i) => tabBtns[i].classList.toggle("on", t === id));
    body.className = `pbody pb-${id}`;
    body.replaceChildren(...(id === "review" ? reviewBody(s, leaveTo) : id === "diary" ? diaryBody(s, leaveTo) : id === "days" ? daysBody(s) : meBody(s)).filter(Boolean));
    body.scrollTop = 0;
    if (id === "diary" || id === "days") animateBars(body);
    slideIn(body, dir);
  }
  go(tab);
  document.querySelector("#app").append(p);
  return p;
}

// 點一下圖示說它是什麼（不在畫面上放字標籤）
const tip = (node, text) => { node.title = text; node.setAttribute("role", "img"); node.setAttribute("aria-label", text); node.addEventListener("click", (e) => { e.stopPropagation(); toast(text, { ms: 1800 }); }); return node; };

// 主角＋帶出門的寵物（跟換裝室同一套：腳底同一條線、整數倍放大；畫布 1 格＝寵物、主角的 1 格）；點主角轉一圈、點寵物開心
function heroStage(s) {
  const P = petsOf(s), petId = P.active && P.have[P.active] ? P.active : null, petLv = petId ? P.have[petId].lv : 1;
  const GW = petId ? 180 : 100, GH = 134, FOOT = 130, HERO_X = petId ? 135 : 50, PET_X = 49;
  const cv = el("canvas.pstagecv", { width: GW, height: GH });
  const g = cv.getContext("2d"), img = g.createImageData(GW, GH), u32 = new Uint32Array(img.data.buffer);
  const blit = (f, fx, fy, k = 1) => { for (let y = 0; y < f.h * k; y++) for (let x = 0; x < f.w * k; x++) { const v = f.px[Math.floor(y / k) * f.w + Math.floor(x / k)]; if (!v) continue; const X = fx - f.ox * k + x, Y = fy - f.oy * k + y; if (X >= 0 && Y >= 0 && X < GW && Y < GH) u32[Y * GW + X] = v; } };
  const DIRS = ["down", "right", "up", "left"];
  let dir = 0, happyAt = -9, now = 0;
  const draw = (t) => {
    u32.fill(0);
    for (const [cx, rx] of [[HERO_X, 22], ...(petId ? [[PET_X, 26]] : [])]) for (let x = -rx; x <= rx; x++) for (const dy of [0, 1, 2, 3]) { if (dy > 1 && Math.abs(x) > rx - 6) continue; u32[(FOOT + dy) * GW + cx + x] = 0x40000000; }
    if (petId) { const h = t - happyAt < 0.8; blit(petFrame(petId, formOf(petLv), h ? "happy" : "idle", h ? t - happyAt : t), PET_X, FOOT + 1); }
    blit(heroWalkFrame(s.look ?? "girl", DIRS[dir], "idle", t, ATTRS[s.attr]?.color ?? "#8a7cff"), HERO_X, FOOT + 2);
    g.putImageData(img, 0, 0);
  };
  const box = el("div.pstage", {}, cv);
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect(), gx = ((e.clientX - r.left) / r.width) * GW;
    sfx("click");
    if (petId && gx < (PET_X + HERO_X) / 2) happyAt = now; else dir = (dir + 1) % 4;
    if (reduced()) draw(0);
  });
  // 放大倍率：照框的大小取「螢幕實際像素」的整數倍（#app 的 zoom × devicePixelRatio），像素才不會寬窄不一
  const fit = () => { if (!box.clientWidth) return; const z = (parseFloat(getComputedStyle(document.querySelector("#app") ?? document.body).zoom) || 1) * (devicePixelRatio || 1); const k = Math.max(1, Math.floor(Math.min((box.clientWidth * z) / GW, (box.clientHeight * z) / GH))); cv.style.width = `${(GW * k) / z}px`; cv.style.height = `${(GH * k) / z}px`; };
  new ResizeObserver(fit).observe(box);
  const t0 = performance.now();
  const loop = (ms) => { if (!box.isConnected && ms - t0 > 1000) return; now = (ms - t0) / 1000; draw(now); if (!reduced()) requestAnimationFrame(loop); };
  draw(0); requestAnimationFrame(loop);
  return box;
}

// ── 我的資料 ──
// 左邊：主角＋寵物（最能代表自己的東西）；右邊只有圖示和數字，點圖示才說它是什麼
const RANK_MEDAL = [null, ["medal", "bronze"], ["medal", "silver"], ["medal", "gold"], ["medalStar", "star"]];
const AREA_ORDER = ["g1", "g2", "g34", "g56", "jh"];
function meBody(s) {
  const a = ATTRS[s.attr], rank = RANKS[s.rank], need = expToNext(s.lv), max = s.lv >= MAX_LV;
  const next = Object.entries(LEVEL_REWARDS).find(([lv]) => Number(lv) > s.lv);
  const starsAll = Object.values(s.stars ?? {}).reduce((x, n) => x + n, 0);
  const md = RANK_MEDAL[s.rank];
  const chip = (ic, value, name, cls = "") => tip(el(`div.pchip${cls}`, {}, icon(ic, { size: 36 }), el("b", {}, value)), name);
  const hearts = tip(el("div.pchip.phearts2", {}, ...Array.from({ length: maxHp(s.lv) }, () => icon("heart", { size: 36 }))), `魔力 ${maxHp(s.lv)} 顆心`);
  return [
    heroStage(s),
    el("div.pside", {},
      el("div.pidrow", {},
        tip(a ? icon("attr", { variant: s.attr, size: 54, cls: "pattr", alt: `${a.name}屬性` }) : el("div.pbadge", { style: { "--c": "#ccc" } }, "？"), a ? `${a.school}・${a.type}` : "還沒共鳴"),
        el("div.pidtxt", {}, el("span.prank", {}, rank.name), el("b.plv2", {}, `Lv ${s.lv}`)),
        md ? tip(icon(md[0], { variant: md[1], size: 36, cls: "pmedal" }), rank.name) : null),
      tip(el("div.pexp", {}, el("i", { style: { width: max ? "100%" : `${(100 * s.exp) / need}%` } })), max ? "經驗已經滿了" : `經驗 ${s.exp} / ${need}`),
      el("div.pchips", {},
        chip("coin", `${s.coins}`, "晶幣"),
        hearts,
        chip("star", `${starsAll}`, "關卡星星"),
        chip("book", `${totalStars(s)}/30`, "魔法書的星星")),
      el("div.pareas", {}, ...AREA_ORDER.map((g) => { const done = (s.stars[`${g}-boss`] ?? 0) > 0; return tip(icon("area", { variant: done ? g : `${g}-off`, size: 36, cls: done ? "on" : "" }), `${GRADES[g]?.area ?? ""}${done ? "：淨化了" : "：還沒淨化"}`); }),
        next ? tip(el("div.pnext", {}, icon("gift", { size: 36 }), el("b", {}, `Lv${next[0]}`)), `Lv${next[0]}：${next[1]}`) : null)),
  ];
}

// ── 錯題本 ──
// 每一題點一下展開：你選的、正確答案、怎麼算（第 11 批起答錯時會存下來；以前記的沒有這些，就請他再答一次）
export function reviewBody(s, leaveTo) {
  const r = Object.entries(s.review).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0));
  const units = reviewUnits(s);
  const u = (v) => (v.unit ? " " + v.unit : "");
  // 第 12 批：點開一題＝你選的、正確答案，下面是頁頁分步驟講解；講完可以「再試一題」，答對了錯題本的圓點就會亮
  const detail = (k, v, onAnswer) => {
    if (v.answer == null) return [el("div.rnone", {}, "這題是以前記的。再答錯一次，就會記下算法。"), el("div.rhow", {}, explainBox({ typeKey: k, branch: v.branch, grade: v.grade, text: v.sample, steps: ["這一題以前沒有記下算法，來試一題一樣的吧"] }, { save: s, onAnswer }))];
    const steps = Array.isArray(v.explain) ? v.explain.map(String) : stepsOf(v.explain, v.answer, v.unit ?? "");
    return [
      el("div.rpick", {}, v.pick == null ? "你選的：時間到了，沒有選" : mathText(`你選的：${v.pick}${u(v)}`)),
      el("div.rans", {}, mathText(`正確答案：${v.answer}${u(v)}`)),
      el("div.rhow", {}, explainBox({ typeKey: k, branch: v.branch, grade: v.grade, text: v.sample, answer: v.answer, unit: v.unit, steps }, { save: s, onAnswer })),
    ];
  };
  const row = ([k, v]) => {
    const li = el("li.rrow", {
      onclick: (e) => { if (e.target.closest("button.btn, .rdetail")) return; sfx("click"); li.classList.toggle("open"); li.setAttribute("aria-expanded", String(li.classList.contains("open"))); },
      role: "button", tabindex: "0", "aria-expanded": "false" },
      el("div.rtop", {},
        AREA_ORDER.includes(v.grade) ? tip(icon("area", { variant: v.grade, size: 36, cls: "rareaic" }), GRADES[v.grade].area) : null,
        el("span.rq", {}, mathText(v.sample)),
        tip(el("span.rdots", {}, ...[0, 1, 2].map((k) => el(`i${k < 3 - Math.min(3, v.left) ? ".on" : ""}`))), `再連續答對 ${v.left} 次，就會從錯題本畢業`),
        v.branch && v.branch in UNIT_NAME ? el("button.btn.small.ricon", { "aria-label": "學一學", title: "學一學", onclick: () => leaveTo("lesson", { branch: v.branch }) }, icon("book", { size: 36 })) : null,
        el("span.rmore", { "aria-hidden": "true" }, "▼")),
      el("div.rdetail", {}, ...detail(k, v, () => {
        // 再試一題答完：圓點跟著更新；畢業了就換成勾勾
        const now = s.review[k], dots = li.querySelector(".rdots");
        if (!now) { li.classList.add("grad"); dots?.replaceWith(icon("check", { size: 36 })); return; }
        dots?.replaceChildren(...[0, 1, 2].map((n) => el(`i${n < 3 - Math.min(3, now.left) ? ".on" : ""}`)));
      })));
    li.addEventListener("keydown", (e) => { if (e.target !== li) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); li.click(); } });
    return li;
  };
  return [
    r.length ? el("ul.list.rlist", {}, ...r.map(row)) : el("div.pempty2", {}, icon("check", { size: 54 }), el("p", {}, "沒有錯題！")),
    units.length ? el("button.btn.gold", { onclick: () => { const [b] = units[0]; leaveTo("battle", { grade: "g1", mode: "practice", practice: { academy: ACADEMY_OF[b] ?? "ice", branch: b, level: 0, review: true } }); } }, "錯題特訓") : null,
  ];
}

// ── 學院進度 ──（2026-12-10 成長日記拆成兩頁：這一頁只看五座學院）
// 每座學院一張：建築的圖、一條進度、兩個單元各 3 顆星（學院練習的星星，3 星＝通過）；點一張就去那座學院
const HUB = (n) => new URL(`../../assets/hub/${n}`, import.meta.url).href;
export function diaryBody(s, leaveTo) {
  const all = Object.values(ACADEMIES).flatMap((A) => A.branches);
  const passed = all.filter((b) => unitStars(s, b) >= 3).length;
  const stars = (n) => el("span.gstars", {}, ...[0, 1, 2].map((k) => icon("star", { variant: k < n ? null : "gray", size: 18 })));
  return [
    el("div.gacads", {}, ...Object.entries(ACADEMIES).map(([id, A]) => {
      const got = A.branches.reduce((x, b) => x + Math.min(3, unitStars(s, b)), 0);
      return el(`button.gacad${got >= 6 ? ".done" : ""}`, { "aria-label": A.place, onclick: () => { sfx("click"); leaveTo?.("academy", { academy: id }); } },
        el("img.gbld", { src: HUB(A.art), alt: "" }),
        el("div.gbar", {}, el("i", { "data-w": String(Math.round((got / 6) * 100)) })),
        ...A.branches.map((b) => el("div.gunit2", {}, el("span", {}, UNIT_NAME[b]), stars(Math.min(3, unitStars(s, b))))));
    })),
    tip(el("div.gsum", {}, icon("tower", { size: 36 }), el("b", {}, `${passed} / ${all.length}`)), "通過的單元"),
  ];
}

// ── 每天 ──：最近 7 天答了幾題（長條），連續幾天、這 7 天答對幾題
export function daysBody(s) {
  const WD = "日一二三四五六";
  const days = Array.from({ length: 7 }, (_, i) => { const d = daysAgo(6 - i); return [d, s.diary[d] ?? { n: 0, ok: 0 }]; });
  const most = Math.max(1, ...days.map(([, v]) => v.n));
  let streak = 0;
  for (let i = s.diary[daysAgo(0)]?.n ? 0 : 1; s.diary[daysAgo(i)]?.n; i++) streak++;
  const ok7 = days.reduce((a, [, v]) => a + v.ok, 0);
  return [
    el("div.dchips", {},
      tip(el("div.pchip.big", {}, icon("flame", { size: 54 }), el("b", {}, `${streak}`)), `連續練習 ${streak} 天`),
      tip(el("div.pchip.big", {}, icon("check", { size: 54 }), el("b", {}, `${ok7}`)), `這 7 天答對 ${ok7} 題`)),
    el("div.bars.b7", {}, ...days.map(([d, v], i) => tip(el(`div.bar${i === 6 ? ".today" : ""}`, {},
      el("b.bn", {}, v.n ? `${v.ok}` : ""),
      el("div.b", { style: { height: `${v.n ? Math.max(8, (100 * v.n) / most) : 0}%`, animationDelay: `${150 + i * 60}ms` } }, el("div.bok", { style: { height: v.n ? `${(100 * v.ok) / v.n}%` : "0" } })),
      el("span", {}, i === 6 ? "今天" : WD[new Date(`${d}T12:00:00`).getDay()])), `${d.slice(5).replace("-", "/")}：答對 ${v.ok} 題，共 ${v.n} 題`))),
  ];
}

// 進度條從 0 長到目標（一條一條錯開），總進度的數字跟著跳
export function animateBars(root) {
  const fills = [...root.querySelectorAll(".gbar i")], cols = [...root.querySelectorAll(".bars.b30 .b")];
  fills.forEach((f) => (f.style.width = "0%")); cols.forEach((c) => (c.style.height = "0%"));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    fills.forEach((f, i) => { f.style.transitionDelay = `${i * 60}ms`; f.style.width = `${f.dataset.w}%`; });
    cols.forEach((c, i) => { c.style.transitionDelay = `${150 + i * 60}ms`; c.style.height = `${c.dataset.h}%`; });
  }));
  for (const n of root.querySelectorAll(".gnum")) {
    const to = Number(n.dataset.to), t0 = performance.now(), ms = 1100;
    const step = (now) => { const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3; n.textContent = `${Math.round(to * e)}%`; if (k < 1 && n.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}
