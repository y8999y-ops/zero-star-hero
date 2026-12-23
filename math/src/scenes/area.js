// 區域畫面（使用者 2026-11-25：不要大地圖、點選就好）：受污染的區域是一張橫的場景（那一區的戰鬥背景原圖），
// 見習魔數師站在左邊，往右排著三群墨水怪（第 1～3 關）和墨水封印門後面的王。
//   ・第 n 關要先打過第 n−1 關（還不能打的怪物是半透明、上面一個鎖）
//   ・三群都淨化，封印門才消失、王才出來
//   ・王打倒前整區是墨水灰；剛打倒王回來會演「恢復色彩」＋頁頁的話
// 點怪物就開打；打完回到這裡（save.returnTo）。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { GRADES, ATTRS, STAGE_LEN, LEN_NAME } from "../data.js";
import { writeSave } from "../save.js";
import { talk } from "../world/talk.js";
import { uiFx } from "../ui-fx.js";
import { purify as purifyFx } from "../../fx/spells/monster-fx.js";
import { heroFrame } from "../../fx/hero.js";
import { inkDropFrame } from "../../fx/ink-drop.js";
import { crookedFlowerFrame } from "../../fx/crooked-flower.js";
import { inkKingBabyFrame } from "../../fx/ink-king-baby.js";
import { scatterPageFrame } from "../../fx/scatter-page.js";
import { doodleBatFrame } from "../../fx/doodle-bat.js";
import { chaosClockFrame } from "../../fx/chaos-clock.js";
import { inkKingPageFrame, inkKingGearFrame, inkKingCrystalFrame, inkKingTrueFrame } from "../../fx/ink-king-forms.js";
import { crystalBugFrame } from "../../fx/crystal-bug.js";
import { minusShadeFrame } from "../../fx/minus-shade.js";
import { areaUrl, isPixelArea } from "../battle/areabg.js";

const HD = { g1: "garden", g2: "library", g34: "clock", g56: "greenhouse", jh: "vault" };
const FRAMES = { ink: inkDropFrame, flower: crookedFlowerFrame, king: inkKingBabyFrame, pages: scatterPageFrame, bat: doodleBatFrame, tick: chaosClockFrame, kingPage: inkKingPageFrame, kingGear: inkKingGearFrame, bug: crystalBugFrame, shade: minusShadeFrame, kingCrystal: inkKingCrystalFrame, kingTrue: inkKingTrueFrame };
const KINDS = { g1: ["ink", "flower", "ink"], g2: ["pages", "bat", "pages"], g34: ["tick", "bat", "tick"], g56: ["bug", "flower", "bug"], jh: ["shade", "bat", "shade"] };
const BOSS = { g1: "king", g2: "kingPage", g34: "kingGear", g56: "kingCrystal", jh: "kingTrue" };
const BACK = { g2: { name: "回圖書館大廳", go: ["library"] }, jh: { name: "回圖書館大廳", go: ["library"] } };
// 站的位置（戰鬥畫面的格子：寬 384、地面 y＝144）
const PX = 52, MX = [128, 196, 262], BX = 334, GROUND = 144;
const A = (p) => new URL(`../../assets/${p}`, import.meta.url).href;
const RESTORE = {
  g1: ["花瓣找回原本的色彩和片數了！星芽花園亮起來了！", "墨水大王逃走時小聲唸著「反正沒人會算完」……下一站，去千頁圖書館的上層書庫吧！"],
  g2: ["飛散的書頁全都乖乖歸位了，圖書館又安靜又明亮！", "它丟下書頁鎧甲就逃往刻度鐘塔，嘴裡還喊著「題目那麼多，誰算得完」……"],
  g34: ["滴答、滴答——大齒輪重新轉起來，全島的時間一秒都不差！", "墨水大王的齒輪碎了一地，卻越看越像在生悶氣……接著去分晶溫室深處追它吧！"],
  g56: ["水晶果實重新透出光芒，每一顆都分得整整齊齊！", "它退回千頁圖書館底下的地下禁書庫了。最後一戰，把學過的魔法全都帶上吧！"],
  jh: ["禁書庫的暗影化成了滿天發光的書頁！", "小魔數師，學院所有的色彩都回來了！"],
};

export function areaScene(game, { grade = "g1" } = {}) {
  const s = game.save, G = GRADES[grade];
  const star = (k) => s.stars[`${grade}-${k}`] ?? 0;
  const cleared = [1, 2, 3].map(star);
  // 地下禁書庫（最後一區）：其他四區的墨水大王都淨化了，真身才會出來（世界觀：清完五區才看得到結局）
  const othersLeft = grade === "jh" ? ["g1", "g2", "g34", "g56"].filter((g) => !(s.stars[`${g}-boss`] > 0)) : [];
  const gateOpen = cleared.every((v) => v > 0) && othersLeft.length === 0, bossDone = star("boss") > 0;
  const restoring = s.flags?.restore === grade;
  const area = HD[grade];

  const px = !!area && isPixelArea(area), K = px ? 1 : 3;      // 像素圖 1 格＝1 像素、中景左右一直接下去；AI 原圖是 3 倍大
  const url = (n) => `url(${areaUrl(area, n)})`;
  const bg = el("div.bghd.areabg" + (px ? ".px" : ""));
  if (area) {
    bg.append(el("img.b", { src: areaUrl(area, "back"), alt: "" }));
    bg.append(el("div.art"));                      // 遠景上的一層霧（樣式在 .bghd .art::before）
    bg.append(px ? el("div.m", { style: { backgroundImage: url("mid") } }) : el("img.m", { src: areaUrl(area, "mid"), alt: "" }));
    bg.append(el("div.g", { style: { backgroundImage: url("ground") } }));
    bg.append(el("div.gf", { style: { backgroundImage: url("ground") } }));
  } else bg.style.background = `linear-gradient(${G.sky[0]}, ${G.sky[1]} 60%, ${G.ground} 61%, ${G.deep})`;
  const tint = el("div.tint"); bg.append(tint);
  const stage = el("div.areastage");
  const back = BACK[grade] ?? { name: "回學院", go: ["map", { from: { clock: "clock", garden: "garden", greenhouse: "greenhouse" }[area] ?? null }] };
  // 2026-12-03 介面重新設計：地名是一條緞帶；返回鈕每個畫面同一個樣子（左上角）；下面一張紙條寫現在該做什麼
  const title = el("div.areatitle.v2", {}, el("span.ui-ribbon", {}, G.area), el("span.agrade", {}, G.name), bossDone ? el("span.clear", {}, "已恢復色彩") : null);
  const hint = el("div.ui-slip.areahint");
  const root = el("div.screen.areascr", {}, bg, stage, title, hint,
    el("button.btn.ui-back.areaback", { onclick: () => { stop(); s.returnTo = null; writeSave(s); game.go(...back.go); } }, back.name));
  show(root);
  const ink = !bossDone && !restoring;
  setGray(ink ? 1 : 0);

  // 角色（像素，放大）
  const sprites = [];
  const sprite = (fn, x, opts = {}) => {
    const f0 = fn(0), cv = el("canvas.areasp", { width: f0.w, height: f0.h });
    const n = el(opts.onTap ? "button.areaunit" : "div.areaunit", {}, cv, opts.tag ? el("span.areatag", {}, opts.tag) : null);
    if (opts.onTap) n.addEventListener("click", opts.onTap);
    if (opts.locked) n.classList.add("locked");
    if (opts.cls) n.classList.add(opts.cls);
    stage.append(n);
    sprites.push({ fn, cv, f0, x, n });
  };
  sprite((t) => heroFrame(s.look ?? "girl", "idle", t, ATTRS[s.attr]?.color ?? "#8a7cff"), PX);
  const kinds = KINDS[grade] ?? ["ink", "ink", "ink"];
  [0, 1, 2].forEach((i) => {
    // 2026-12-01 使用者：打過的關可以再打 → 淨化過的怪淡淡地留在原地，點牠就再打一次（星星取最高的）
    if (cleared[i]) { sprite((t) => FRAMES[kinds[i]]("idle", t + i * 0.37), MX[i], { tag: `再打一次 ${"★".repeat(cleared[i])}${"☆".repeat(3 - cleared[i])}`, onTap: () => fight("stage", i) }); sprites.at(-1).n.classList.add("again"); return; }
    const open = i === 0 || cleared[i - 1] > 0;
    sprite((t) => FRAMES[kinds[i]]("idle", t + i * 0.37), MX[i], { tag: open ? `第 ${i + 1} 關・${LEN_NAME[STAGE_LEN[i]]}` : null, locked: !open, cls: open ? "next" : "inked", onTap: open ? () => fight("stage", i) : () => say([{ who: "page", name: "頁頁", text: "先淨化前面那一群墨水怪吧！" }]) });
  });
  if (!gateOpen) {
    const gate = el("button.areaunit.gate", {}, el("img", { src: A("hub/p/ink-18.png"), alt: "墨水封印門" }));
    gate.addEventListener("click", () => say([{ who: "page", name: "頁頁", text: cleared.some((v) => !v)
      ? `墨水大王就在門後！先把前面 ${cleared.filter((v) => !v).length} 群墨水怪淨化，封印就會解開。`
      : `封印還連著其他區域的墨水——先去淨化${othersLeft.map((g) => GRADES[g].area).join("、")}的墨水大王！` }]));
    gate.dataset.x = BX; stage.append(gate);
  } else if (!bossDone) {
    sprite((t) => (FRAMES[BOSS[grade]] ?? inkKingBabyFrame)("idle", t), BX, { tag: "墨水大王", cls: "next", onTap: () => fight("boss") });
  } else {
    sprite((t) => (FRAMES[BOSS[grade]] ?? inkKingBabyFrame)("idle", t), BX, { tag: `再挑戰王 ${"★".repeat(star("boss"))}${"☆".repeat(3 - star("boss"))}`, onTap: () => fight("boss") });
    sprites.at(-1).n.classList.add("again");
  }

  // 三隻怪照自己的寬度平均站開，不疊到主角和大王（2026-12-22 換新圖後，有的怪很寬、大王的斗篷也很寬）
  {
    const span = (f) => { let a = f.w, b = 0; f.px.forEach((v, i) => { if (v) { const x = i % f.w; if (x < a) a = x; if (x > b) b = x; } }); return [a, b + 1]; };
    const boss = sprites[4], minis = sprites.slice(1, 4).map((sp) => { const [a, b] = span(sp.f0), k = sp.f0.k ?? 1.5; return { sp, w: (b - a) * k, off: (sp.f0.ox - a) * k }; });
    let right = BX - 44;                                      // 封印門的左邊
    if (boss) {                                               // 大王右邊不超出 384 格（斗篷、齒輪很寬）
      const [a, b] = span(boss.f0), k = boss.f0.k ?? 1.25;
      boss.x = Math.min(BX, 382 - (b - boss.f0.ox) * k); right = boss.x - (boss.f0.ox - a) * k - 2;
    }
    const left = PX + 30;                    // 主角伸出去的手和魔杖
    const gap = (right - left - minis.reduce((s2, m) => s2 + m.w, 0)) / 4;
    let x = left + gap;
    for (const m of minis) { m.sp.x = x + m.off; x += m.w + gap; }
  }
  {
    const nextStage = cleared.findIndex((v) => !v);
    hint.textContent = bossDone ? "這一區已經恢復色彩了。想再練習，點任何一隻再打一次。"
      : nextStage >= 0 ? `點發亮的墨水怪，開始第 ${nextStage + 1} 關（${STAGE_LEN[nextStage]} 題）。`
      : gateOpen ? "封印解開了！點墨水大王，把這一區的顏色搶回來。"
      : "封印還連著其他區域的墨水，先去淨化別區的墨水大王。";
  }

  // 版面：跟戰鬥畫面同一套格子（高 216），寬度置中
  const mimg = new Image(), gimg = new Image();      // 量中景、地面的大小用
  function layout() {
    const h = root.clientHeight, w = root.clientWidth, u = h / 216;
    const mid = bg.querySelector(".m"), gr = bg.querySelector(".g"), gf = bg.querySelector(".gf");
    if (mid && mimg.naturalWidth) {
      const mw = (mimg.naturalWidth / K) * u, mh = (mimg.naturalHeight / K) * u;
      Object.assign(mid.style, { height: `${mh}px`, top: `${138 * u - mh}px` }, px ? { left: "0", right: "0", backgroundSize: `${mw}px ${mh}px`, backgroundPosition: `${(w - mw) / 2}px 0` } : { width: `${mw}px`, left: `${(w - mw) / 2}px` });
    }
    if (gr && gimg.naturalWidth) {
      const gw = (gimg.naturalWidth / K) * u, gh = (gimg.naturalHeight / K) * u;
      Object.assign(gr.style, { top: `${132 * u}px`, height: `${gh}px`, backgroundSize: `${gw}px ${gh}px`, backgroundPosition: `${(w - gw) / 2}px 0` });
      Object.assign(gf.style, { top: `${132 * u + gh}px`, backgroundSize: `${gw}px ${gh}px`, backgroundPosition: `${(w - gw) / 2}px ${-gh * 0.6}px` });
    }
    // 平板比較方，384 格寬放不下：人物整排等比縮進來，大王和封印門才不會被切掉
    const v = Math.min(u, w / 384), vx = (w - 384 * v) / 2;
    for (const sp of sprites) {
      const sc = v * (sp.f0.k ?? (sp.f0.w > 80 ? 1.25 : 1.5));   // 跟戰鬥一樣大：手畫的圖自己帶倍率（k），還沒重畫的人物 1.5 倍
      Object.assign(sp.cv.style, { width: `${sp.f0.w * sc}px`, height: `${sp.f0.h * sc}px` });
      Object.assign(sp.n.style, { left: `${vx + sp.x * v - sp.f0.ox * sc}px`, top: `${GROUND * u - sp.f0.oy * sc}px` });
    }
    // 名牌左右撞到就往上錯開
    const put = [];
    for (const sp of sprites) {
      const tag = sp.n.querySelector(".areatag"); if (!tag) continue;
      tag.style.marginTop = "";
      const q = tag.getBoundingClientRect(), box = { l: q.left, r: q.right, t: q.top, b: q.bottom }; let up = 0;
      for (const o of put) if (box.l < o.r + 2 && box.r > o.l - 2 && box.t < o.b + 2 && box.b > o.t - 2) { const d = box.b + 3 - o.t; up += d; box.t -= d; box.b -= d; }
      if (up) tag.style.marginTop = `${-up}px`;
      put.push(box);
    }
    stage.querySelectorAll(".areaunit.done, .areaunit.gate").forEach((n) => {
      const x = Number(n.dataset.x);
      if (n.classList.contains("gate")) { const gh = 70 * v, im = n.querySelector("img"); im.style.height = `${gh}px`; Object.assign(n.style, { left: `${vx + x * v - gh * 0.6}px`, top: `${GROUND * u - gh + 4 * v}px` }); }
      else Object.assign(n.style, { left: `${vx + x * v - 30}px`, top: `${(GROUND - 30) * u}px` });
    });
  }
  root.querySelectorAll("img").forEach((im) => { if (!im.complete) im.addEventListener("load", layout, { once: true }); });
  if (area) { mimg.onload = gimg.onload = layout; mimg.src = areaUrl(area, "mid"); gimg.src = areaUrl(area, "ground"); }
  layout();
  const ro = new ResizeObserver(layout); ro.observe(root);

  let running = true, t = 0, last = performance.now(), acc = 0;
  const draw = (sp) => { const f = sp.fn(t), c = sp.cv.getContext("2d"); c.clearRect(0, 0, sp.cv.width, sp.cv.height); c.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); };
  sprites.forEach(draw);
  function frame(now) {
    if (!running || !root.isConnected) { stop(); return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; acc += dt;
    if (acc > 1 / 10) { acc = 0; sprites.forEach(draw); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function stop() { running = false; ro.disconnect(); }

  function setGray(g) {
    bg.style.filter = g > 0.004 ? `grayscale(${0.85 * g}) brightness(${1 - 0.22 * g})` : "";
    tint.style.opacity = g;
  }
  let busy = false;
  async function say(lines, choices) { if (busy) return null; busy = true; try { return await talk(root, lines, choices); } finally { busy = false; } }
  function fight(mode, i = 0) {
    if (busy) return;
    sfx("tick"); stop();
    s.returnTo = { scene: "area", grade }; writeSave(s);
    game.go("battle", mode === "boss" ? { grade, mode: "boss" } : { grade, mode: "stage", stage: i });
  }
  // 剛打倒王：墨水灰慢慢退掉（CSS 漸變），頁頁說話
  if (restoring) {
    s.flags = { ...s.flags, restore: null }; writeSave(s);
    setGray(1);
    // 恢復色彩的演出：王（被打歪的樣子）在原地一抖一抖、縮小、往上飛走 → 到處冒出金色光點往上飄 → 顏色慢慢回來 → 頁頁說話
    const kingSp = sprites[4];
    if (kingSp) kingSp.n.style.display = "none";
    const ghost = el("canvas.areasp.restoreking");
    const kf = (FRAMES[BOSS[grade]] ?? inkKingBabyFrame)("hurt", 0.3);
    ghost.width = kf.w; ghost.height = kf.h;
    ghost.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(kf.px.buffer.slice(0)), kf.w, kf.h), 0, 0);
    const h = root.clientHeight, u = h / 216, v = Math.min(u, root.clientWidth / 384), sc = v * (kf.k ?? 1.25);
    Object.assign(ghost.style, { position: "absolute", left: `${(root.clientWidth - 384 * v) / 2 + (kingSp?.x ?? BX) * v - kf.ox * sc}px`, top: `${144 * u - kf.oy * sc}px`, width: `${kf.w * sc}px`, height: `${kf.h * sc}px`, zIndex: 3, transformOrigin: "50% 100%" });
    stage.append(ghost);
    sfx("boss");
    ghost.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 180, iterations: 4 });
    setTimeout(() => {
      sfx("whoosh");
      uiFx(purifyFx, ghost, { dy: Math.round(ghost.getBoundingClientRect().height / 2), opts: { w: 60, h: 76, boss: true } });      // 跟戰鬥裡打倒王一樣的淨化光點
      ghost.animate([{ transform: "scale(1)", opacity: 1 }, { transform: `translateY(-${60 * u}px) scale(0.5)`, opacity: 0.9 }, { transform: `translate(${80 * u}px, -${200 * u}px) scale(0.1)`, opacity: 0 }], { duration: 1400, easing: "ease-in", fill: "forwards" });
    }, 800);
    // 金色光點從地上冒出來往上飄
    setTimeout(() => {
      for (let i = 0; i < 40; i++) {
        const d = el("div.restorespark"), x = Math.random() * root.clientWidth, y = (110 + Math.random() * 40) * u;
        Object.assign(d.style, { left: `${x}px`, top: `${y}px` });
        root.append(d);
        d.animate([{ transform: "translateY(0) scale(1)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateY(-${(60 + Math.random() * 80) * u}px) scale(.6)`, opacity: 0 }], { duration: 1600 + Math.random() * 1400, delay: Math.random() * 1200, fill: "forwards" }).onfinish = () => d.remove();
      }
      bg.style.transition = "filter 2.6s ease"; tint.style.transition = "opacity 2.6s ease"; setGray(0); sfx("restore");
    }, 1900);
    setTimeout(() => { if (kingSp && bossDone) kingSp.n.style.display = ""; say((RESTORE[grade] ?? []).map((text) => ({ who: "page", name: "頁頁", text }))); }, 4800);
  } else if (grade === "g1" && !cleared[0] && !s.flags?.areaHint) {
    s.flags = { ...(s.flags ?? {}), areaHint: true }; writeSave(s);
    say([{ who: "page", name: "頁頁", text: "點墨水怪就可以開戰！三群都淨化後，封印門就會打開。" }]);
  }
}
