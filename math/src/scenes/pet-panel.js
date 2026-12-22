// 寵物面板（企劃書 8b.1）：看寵物、帶出門、餵食、孵蛋。從學院大廳右上角「寵物」打開。
// 上面一大格是選到的那一隻（或那顆蛋），下面一排五格是五座學院的寵物。

import { el } from "../ui.js";
import { sfx } from "../audio.js";
import { writeSave } from "../save.js";
import { reduced, toast } from "../motion.js";
import { icon } from "../ui-icons.js";
import { petFrame, petBox, eggFrame, PET_IDS } from "../../fx/pets.js";
import { ACADEMIES } from "../practice.js";
import { UNIT_NAME } from "../data.js";
import { css } from "../inject-css.js";
import { uiZoom } from "../ui-scale.js";
import { PET, FOODS, petsOf, formOf, petName, petExpNext, moodOf, HAPPY, eggNeed, eggReady, hatch, feed, petSkills, skillName, skillDesc, MAX_PET_LV } from "../pets.js";

// 1 格放多大（CSS 像素）：取螢幕實際像素的整數倍，眼睛才不會一格寬一格窄；最小 1 個實際像素
const snapPx = (want) => { const r = (window.devicePixelRatio || 1) * uiZoom(); return Math.max(1, Math.floor(want * r + 0.01)) / r; };
// 大圖的倍率：跳起來（12 格）也要放得下；幼年、成長最多 1.5 倍，進化的比較大隻就小一點
const bigK = (top, bw) => { const low = matchMedia("(max-height: 420px)").matches; return snapPx(Math.min(1.5, ((low ? 136 : 170) - 14) / (top + 12), ((low ? 160 : 190) - 8) / bw)); };
const EGG_K = () => bigK(48, 60) * 1.25;
/** 縮圖：把四周留給特效的空白去掉，縮進一格裡（縮小要平滑，不然會掉格子） */
function thumb(f, cls, max = 46) {
  let x0 = f.w, x1 = 0, y0 = f.h, y1 = 0;
  f.px.forEach((v, i) => { if (!v) return; const x = i % f.w, y = (i / f.w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1.25, max / h, 62 / w), cv = el(`canvas.pxcv${cls}`, { width: w, height: h });
  cv.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), -x0, -y0);
  Object.assign(cv.style, { width: `${w * k}px`, height: `${h * k}px`, imageRendering: "auto" });
  return cv;
}

/** 會動的像素圖：fn(t) 回傳一格（petFrame / eggFrame 的格式），每秒 12 格 */
function pixelCanvas(fn, cls = "", k = 3) {
  const cv = el(`canvas.pxcv${cls}`);
  const g = cv.getContext("2d");
  let last = -1, t0 = performance.now();
  const draw = (now) => {
    const t = (now - t0) / 1000, n = Math.floor(t * 12);
    if (n !== last) { last = n; const f = fn(n / 12); if (cv.width !== f.w || cv.height !== f.h) { cv.width = f.w; cv.height = f.h; cv.style.width = `${f.w * k}px`; cv.style.height = `${f.h * k}px`; } g.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); }
    if (cv.isConnected || now - t0 < 500) requestAnimationFrame(draw);
  };
  draw(t0);
  if (!reduced()) requestAnimationFrame(draw);
  cv.restart = () => { t0 = performance.now(); last = -1; };
  return cv;
}

// 排版修正（2026-12-02 寵物動態審查）：
// - 手機橫放時面板高度不夠，右邊資訊欄原本會長到下面那排學院格裡面，字和「餵食」鈕被蓋住。
//   改成上面那一大格吃剩下的高度、資訊欄自己捲動，學院格固定在最下面，不會再疊在一起；矮螢幕再把字距收小一點。
// - 寵物動態的畫布上面多留 8 格給跳躍和特效：舞台底下的留白從 14px 收到 8px，最高的冰晶企鵝跳起來冰冠也不會被切到。
css("pet-panel-fit", `
.petpanel .petmain { flex: 1 1 auto; min-height: 0; }
.petpanel .petinfo { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 2px; }
.petpanel .petinfo > * { flex-shrink: 0; }   /* 資訊欄改成捲動後，經驗條（14px）不能被擠扁成 4px、字被切掉（整合檢查） */
.petpanel .petslots { flex: none; }
.petpanel .petinfo > .petbtns { position: sticky; bottom: 0; z-index: 1; margin-top: auto; padding-top: 8px; background: linear-gradient(rgba(35, 28, 60, 0), #231c3c 8px); }
.petpanel .petstage { padding-bottom: 8px; }
@media (max-height: 420px) {
  .panel.cloudmodal.petpanel { gap: 6px; padding: 8px 12px; }
  .petpanel .petmain { margin-bottom: 0; }
  .petpanel .petinfo { gap: 4px; }
  .petpanel .petinfo .pname { font-size: 17px; }
  .petpanel .petrow { font-size: 13px; gap: 6px; }
  .petpanel .pskill { padding: 1px 6px; }
  .petpanel .petline { font-size: 12px; line-height: 1.4; }
}
`);

// 2026-12-10 介面減字：「出門中」只留下面那格；招式是書本鈕；經驗條不寫數字；心情只放愛心（點了才說）；
//   食物是圖＋數量；還沒拿到的寵物是灰色的蛋剪影，不寫學院名字（點了大格才說怎麼拿）
css("pet-panel-icons", `
.petpanel .pmore.ib { padding: 0 6px; min-height: 40px; display: inline-flex; align-items: center; }
.petpanel .phearts2 { display: inline-flex; gap: 2px; cursor: pointer; }
.petpanel .phearts2 .uicon { width: 18px; height: 18px; }
@media (min-height: 421px) { .petpanel .phearts2 .uicon { width: 27px; height: 27px; } }
.petpanel .petfoods .fbtn { position: relative; min-width: 56px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; }
.petpanel .petfoods .fbtn .fn { position: absolute; right: -6px; bottom: -6px; min-width: 20px; padding: 0 4px; border-radius: 999px; background: #120d22; color: #fff3b0; border: 2px solid #f2c24a; font-size: 12px; line-height: 16px; font-weight: 800; }
.petpanel .petfoods .fbtn.empty { filter: grayscale(1); opacity: .55; }
.petpanel .petslot .shadow { filter: brightness(0) invert(.42); opacity: .8; }
.petpanel .eggrow { display: flex; align-items: center; gap: 8px; }
.petpanel .eggrow .expbar { flex: 1; height: 18px; }
.petpanel .eggrow b { font-size: 15px; color: #fff3b0; white-space: nowrap; }
`);
const tipT = (node, text) => { node.title = text; node.setAttribute("aria-label", text); node.addEventListener("click", (e) => { e.stopPropagation(); toast(text, { ms: 1800 }); }); return node; };
const place = (id) => ACADEMIES[id].place;
const units = (id) => ACADEMIES[id].branches.map((b) => UNIT_NAME[b]).join("、");

export function petPanel(s, onClose) {
  const P = petsOf(s);
  let sel = P.active ?? PET_IDS.find((id) => P.have[id] || P.eggs[id] != null) ?? PET_IDS[0];
  let mode = "idle", modeUntil = 0;         // 開心（餵食、孵出來）的時候跳一下
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) close(); } });
  const close = () => { back.remove(); onClose?.(); };
  const main = el("div.petmain"), slots = el("div.petslots");

  const hearts = (m) => tipT(el("span.phearts2", { role: "img" }, ...Array.from({ length: 5 }, (_, i) => icon("heart", { size: 18, variant: m >= (i + 1) * 20 ? null : "gray" }))), m >= HAPPY ? "心情：開心！第一招多放一次" : "心情：普通，餵牠吃東西會變開心");
  const pop = (text, cls = "") => { const n = el(`div.petpop${cls}`, {}, text); main.querySelector(".petstage")?.append(n); setTimeout(() => n.remove(), 1400); };
  const floatHearts = () => { const st = main.querySelector(".petstage"); if (!st || reduced()) return; for (let i = 0; i < 5; i++) { const h = el("i.petheart", { style: { left: `${30 + Math.random() * 40}%`, animationDelay: `${i * 0.12}s` } }, "♥"); st.append(h); setTimeout(() => h.remove(), 1600); } };

  let showSkill = false;
  function drawMain() {
    const p = P.have[sel], egg = P.eggs[sel] != null;
    if (p) {
      const form = formOf(p.lv), m = moodOf(p), active = P.active === sel, box = petBox(sel, form);
      const cv = pixelCanvas((t) => petFrame(sel, form, performance.now() < modeUntil ? "happy" : "idle", t), ".big", bigK(box.top, box.bw));
      // 2026-12-03 簡化：「餵食」鈕拿掉，三種食物直接排出來，點了就餵；點寵物＝摸摸牠
      cv.classList.add("tapme");
      cv.addEventListener("click", () => { sfx("click"); modeUntil = performance.now() + 1400; floatHearts(); });
      const foods = el("div.petfoods", {}, ...FOODS.map((f) => {
        const n = P.food[f.id] ?? 0;
        return el("button.btn.small.fbtn" + (n ? ".gold" : ".empty"), { "aria-label": `餵${f.name}，有 ${n} 個`, title: f.name, onclick: () => {
          if (!n) { sfx("click"); toast(`沒有${f.name}了，可以到學院商店買`, { ms: 2000 }); return; }
          const r = feed(s, sel, f.id);
          if (!r) return;
          writeSave(s); sfx("level");
          modeUntil = performance.now() + 1400;
          const msg = r.evolved != null ? `進化成${PET[sel].names[r.evolved]}！` : r.ups.length ? `升到 Lv${r.ups.at(-1)}！` : `好吃！經驗＋${f.exp}`;
          drawMain(); drawSlots(); floatHearts(); pop(msg, r.evolved != null ? ".evo" : "");
        } }, icon(f.id, { size: 36 }), el("span.fn", {}, String(n)));
      }));
      main.replaceChildren(
        el("div.petstage" + (m >= HAPPY ? ".happy" : ""), {}, cv),
        el("div.petinfo", {},
          el("div.pname", {}, petName(sel, p.lv), el("span.plv", {}, `Lv ${p.lv}`),
            // 2026-12-03 資訊減量（規範 2d）：招式和介紹平常收起來，點這個小牌子才看
            el(`button.pmore.ib${showSkill ? ".on" : ""}`, { "aria-label": showSkill ? "收起招式" : "看招式", title: "招式", onclick: () => { sfx("click"); showSkill = !showSkill; drawMain(); } }, icon("book", { size: 36 }))),
          tipT(el("div.expbar", {}, el("div.fill", { style: { width: p.lv >= MAX_PET_LV ? "100%" : `${(100 * p.exp) / petExpNext(p.lv)}%` } })), p.lv >= MAX_PET_LV ? "經驗已經滿了" : `經驗 ${p.exp} / ${petExpNext(p.lv)}`),
          el("div.petrow", {}, hearts(m)),
          el("div.petrow", { hidden: !showSkill }, el("span.plab", {}, "招式"), el("span.pskills", {},
            ...petSkills(sel, p.lv).map((b) => el("span.pskill", { title: skillDesc(b) }, skillName(b), el("small", {}, skillDesc(b)))),
            formOf(p.lv) < 1 ? el("span.pskill.lock", {}, `Lv4 學會${skillName(ACADEMIES[sel].branches[1])}`) : formOf(p.lv) < 2 ? el("span.pskill.lock", {}, "Lv8 進化：每招多放一次") : el("span.pmood", {}, "進化：每招多放一次"))),
          el("div.petline", { hidden: !showSkill }, PET[sel].line),
          foods));
      // 「帶牠出門」跟食物排在同一列（已經出門的就不放按鈕，名字旁邊有「出門中」的小牌子）
      if (!active) foods.append(el("button.btn.small.petout", { onclick: () => { P.active = sel; writeSave(s); sfx("click"); modeUntil = performance.now() + 800; drawMain(); drawSlots(); } }, "帶牠出門"));

    } else if (egg) {
      const need = eggNeed(s, sel), n = Math.min(need, P.eggs[sel]), ready = eggReady(s, sel);
      const cv = pixelCanvas((t) => eggFrame(sel, t, { shake: ready ? (Math.floor(t * 1.2) % 2 ? 1 : 0) : 0, crack: Math.min(3, Math.floor((n / need) * 4)) }), ".big.egg", EGG_K());
      main.replaceChildren(
        el("div.petstage", {}, cv),
        el("div.petinfo", {},
          el("div.pname", {}, `${place(sel)}的蛋`),
          tipT(el("div.eggrow", {}, icon("check", { size: 36 }), el("div.expbar", {}, el("div.fill", { style: { width: `${(100 * n) / need}%` } })), el("b", {}, `${n} / ${need}`)),
            `${P.giftId === sel ? "答對任何題目" : `答對「${units(sel)}」的題目`}，蛋就會慢慢長大`),
          ready ? el("div.petline", {}, "蛋在搖了！好像快出來了……") : null,
          ready ? el("div.pethatch", {}, "點蛋，把牠孵出來！") : null));
      if (ready) { cv.classList.add("tapme"); let once = false; cv.addEventListener("click", () => { if (once) return; once = true; doHatch(cv); }); }
    } else {
      main.replaceChildren(
        el("div.petstage.none", {}, (() => { const f = eggFrame(sel, 0, {}), cv = el("canvas.pxcv.big.shadow"); cv.width = f.w; cv.height = f.h; cv.style.width = `${f.w * EGG_K()}px`; cv.style.height = `${f.h * EGG_K()}px`; cv.style.filter = "brightness(0) invert(.42)"; cv.style.opacity = ".8"; cv.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); return cv; })()),
        el("div.petinfo", {},
          el("div.pname", {}, `${place(sel)}的寵物`),
          el("div.petline", {}, `到${place(sel)}練習一次拿蛋`)));
    }
  }

  // 孵化：蛋越搖越大力、裂開、閃一下白光，寵物跳出來
  async function doHatch(cv) {
    const btn = main.querySelector(".petbtns .btn"); if (btn) btn.disabled = true;
    sfx("click");
    const id = sel, t0 = performance.now(), D = reduced() ? 0 : 1600;
    const g = cv.getContext("2d");
    await new Promise((res) => {
      const step = (now) => {
        const k = Math.min(1, (now - t0) / Math.max(1, D)), f = eggFrame(id, (now - t0) / 1000, { shake: 0.5 + k * 1.5, crack: 1 + Math.floor(k * 2.99) });
        if (cv.width !== f.w) { cv.width = f.w; cv.height = f.h; cv.style.width = `${f.w * EGG_K()}px`; cv.style.height = `${f.h * EGG_K()}px`; }
        g.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    hatch(s, id); writeSave(s); sfx("level");
    main.querySelector(".petstage")?.classList.add("flash");
    modeUntil = performance.now() + 1800;
    drawMain(); drawSlots();
    main.querySelector(".petstage")?.classList.add("flash");
    floatHearts(); pop(`孵出了${PET[id].names[0]}！`, ".evo");
  }

  function drawSlots() {
    slots.replaceChildren(...PET_IDS.map((id) => {
      const p = P.have[id], egg = P.eggs[id] != null;
      const f = p ? petFrame(id, formOf(p.lv), "idle", 0) : eggFrame(id, 0, {});
      const cv = f ? thumb(f, `.small${!p && !egg ? ".shadow" : ""}`) : null;
      return el(`button.petslot${id === sel ? ".on" : ""}${!p && !egg ? ".none" : ""}${egg && eggReady(s, id) ? ".ready" : ""}`, { "aria-label": p ? petName(id, p.lv) : egg ? `${place(id)}的蛋` : `${place(id)}的寵物`, title: p || egg ? "" : place(id), onclick: () => { if (id !== sel) { sfx("click"); sel = id; drawMain(); drawSlots(); } } },
        f ? cv : el("span.petq", {}, "？"),
        p || egg ? el("span.psn", {}, p ? petName(id, p.lv) : "蛋") : null,
        P.active === id ? el("span.pact", {}, "出門中") : null);
    }));
  }

  drawMain(); drawSlots();
  back.append(el("div.panel.cloudmodal.petpanel", {},
    el("div.privhead", {}, el("div.ptitle", {}, "寵物"), el("button.btn.setclose", { "aria-label": "關閉", onclick: () => { sfx("click"); close(); } }, "✕")),
    main, slots));
  document.querySelector("#app").append(back);
}

/** 有蛋可以孵了 → 大廳的「寵物」按鈕亮紅點 */
export const petNotice = (s) => PET_IDS.some((id) => eggReady(s, id));
