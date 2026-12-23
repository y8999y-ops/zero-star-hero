// 戰鬥畫面（canvas）：背景、見習魔數師、墨水怪、魔法特效。只管畫面與動畫，答題規則在 battle.js。
// 解析度 384×216（橫版 16:9），用 CSS 放大（image-rendering: pixelated）。
// 下方 22% 會被答案按鈕蓋住，所以角色站在 y = 144（不是畫面最底）。

import { cloudSeaLayer } from "../cloudsea.js";
import { createFrame, clearFrame, createFx, composite, painterFor, hex as pfHex } from "../../../pixelfx/src/core/index.js";
import { pickSpell, ATTR_HIT, UNIT_SPELL, ULT, REACT, FX, INK, INK_POOF, crystalLight } from "./spells.js";
import { GRADES, ATTRS } from "../data.js";
import { heroFrame, HERO_LOOP, HERO_K as HK } from "../../fx/hero.js";
import { petFrame, petBox, PET_LOOP, PET_K } from "../../fx/pets.js";
import { inkDropFrame } from "../../fx/ink-drop.js";
import { pagepageFrame } from "../../fx/pagepage.js";
import { crookedFlowerFrame } from "../../fx/crooked-flower.js";
import { inkKingBabyFrame } from "../../fx/ink-king-baby.js";
import { scatterPageFrame } from "../../fx/scatter-page.js";
import { doodleBatFrame } from "../../fx/doodle-bat.js";
import { chaosClockFrame } from "../../fx/chaos-clock.js";
import { inkKingPageFrame, inkKingGearFrame, inkKingCrystalFrame, inkKingTrueFrame } from "../../fx/ink-king-forms.js";
import { crystalBugFrame } from "../../fx/crystal-bug.js";
import { minusShadeFrame } from "../../fx/minus-shade.js";

// 程式畫的角色、怪物：每個姿勢一個循環多長（秒），每秒畫 12 格，畫過就快取
const SPRITES = {
  ink: { fn: inkDropFrame, loop: 28 / 12 }, page: { fn: pagepageFrame, loop: 3.0 },
  flower: { fn: crookedFlowerFrame, loop: 28 / 12 }, king: { fn: inkKingBabyFrame, loop: 3.0 },
  pages: { fn: scatterPageFrame, loop: 28 / 12 }, bat: { fn: doodleBatFrame, loop: 32 / 12 }, tick: { fn: chaosClockFrame, loop: 28 / 12 },
  kingPage: { fn: inkKingPageFrame, loop: 3.0 }, kingGear: { fn: inkKingGearFrame, loop: 3.0 },
  bug: { fn: crystalBugFrame, loop: 2.0 }, shade: { fn: minusShadeFrame, loop: 3.0 },
  kingCrystal: { fn: inkKingCrystalFrame, loop: 3.0 }, kingTrue: { fn: inkKingTrueFrame, loop: 3.0 },
};
// 每個區域會出現的雜兵、王（還沒畫的區域先用墨水滴）
const MINIONS = { g1: ["ink", "flower"], g2: ["pages", "bat"], g34: ["tick", "bat"], g56: ["bug", "flower"], jh: ["shade", "bat"] };
const BOSS = { g1: "king", g2: "kingPage", g34: "kingGear", g56: "kingCrystal", jh: "kingTrue" };
const HEAD = { ink: 74, flower: 84, king: 110, slime: 110, pages: 70, bat: 88, tick: 88, kingPage: 124, kingGear: 127, bug: 73, shade: 62, kingCrystal: 129, kingTrue: 138 };   // 頭頂離腳底幾格（題目、答案數字掛在這裡）
import { MathMagic } from "./mathmagic.js";
import { HpDrain, splitDamage } from "./hpdrain.js";
import { reduced } from "../motion.js";
import { areaArtNow, battleHDNow } from "./areaart.js";
import { Ambience } from "./ambience.js";
import { flashCap } from "../fx-prefs.js";
import { drawAlert, ALERT_T } from "./alertfx.js";
import { lowHpLayer, beat } from "./lowhpfx.js";
import { openView, hasNew, hasNewUlt, hasMon, MARK } from "./glview.js";
import { MON_TIME, bumpPose, bumpTo, sinkPose } from "../../fx/battle/index.js";

// 施法的節奏（2026-11-30 特效優化第 1 批）：蓄力 LEAD 秒 → 出手那一格維持 RELEASE 秒 → 收招 RECOVER 秒。
// 招式的特效在「出手」那一刻才出現，所以 spells.js 裡的 delay、hit 都是從出手開始算。
const LEAD = 0.26, RELEASE = 0.14, RECOVER = 0.3;

// 高度固定 216；寬度跟著螢幕比例（手機比較寬、平板比較方），背景圖 384 寬放在中間，兩邊不夠就鏡射補上
export let W = 384;
export const H = 216, GROUND = 144;
const ART_W = 384;
const PX = 76;               // 玩家腳下 x
const BAR = [44, 6];         // 怪物頭上的血條多寬多高（不含外框）
const PET_X = 40;           // 寵物腳下 x（主角左後方）；進化的比較大隻，再往左讓，頭才不會被主角擋住
const petX = (pet) => Math.min(PET_X, Math.round(56 - (pet.bw - (pet.ox - 9)) * PET_K));
const REACH = 146;           // 怪物走到這裡＝撞到玩家
// 人物放大 1.5 倍（使用者 2026-11-25）：畫布內部解析度是 R 倍，人物畫成 1.5 × R 倍，像素還是整整齊齊的方塊。
// 其他東西（特效、背景、數字）照原本 384×216 的格子畫，只是整個放大 2 倍。
// 2026-12-22 新的手畫墨水怪格子比較細（一格＝0.75，跟原本看起來一樣大），內部解析度改成 4 倍才放得整齊：0.75→3、1.25→5、1.5→6。
const R = 4, CS = 1.5;
// 杖頭在哪（離腳底幾格圖；spellCharge 的光團畫在錨點右邊 15、上面 22，要扣掉）：蓄力時舉在頭旁邊、出手時指向前方。光團、飛出去的魔法從這裡開始
const TIP = { charge: [Math.round(24 * HK), Math.round(-91 * HK)], cast: [Math.round(50 * HK), Math.round(-54 * HK)] };
const DRAWN = 0.75, FINE = new Set(["ink", "flower", "pages", "bat", "tick", "bug", "shade"]);
const SHADOW = { ink: 17, flower: 11, pages: 17, bat: 16, tick: 17, bug: 32, shade: 26, slime: 20 };   // 腳下影子的半寬
const scaleOf = (kind) => (kind?.startsWith("king") || FINE.has(kind) ? DRAWN : CS);      // 墨水怪和大王都是手畫的細格子
let START = 356;             // 怪物出現的位置（離右邊 28）
let WAIT = 262;              // 不限時：怪物停在這裡等（離右邊 122）
// 數學變魔法的版面原本以 288 寬設計，整塊往右、往上移到畫面中央偏上
let MAGIC_OX = W / 2 - 144; const MAGIC_OY = -26;
/** 依畫面比例設定戰鬥畫面的寬度（每次開新戰鬥時） */
export function fitWidth(aspect) {
  W = Math.max(288, Math.min(480, Math.round((H * aspect) / 2) * 2));
  START = W - 28; WAIT = W - 122; MAGIC_OX = W / 2 - 144;
  return W;
}

export class Stage {
  constructor(canvas, gradeId, look, attr, settings = {}, extra = {}) {
    this.extra = extra;          // 學院練習：{ area：用哪一區的背景, kinds：出哪種墨水怪 }
    this.opt = { shake: settings.shake !== false, softFlash: settings.flash === "soft", shortMagic: settings.magic === "short" };
    this.cv = canvas;
    canvas.width = W * R; canvas.height = H * R;
    this.ctx = canvas.getContext("2d");
    this.ctx.setTransform(R, 0, 0, R, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.g = GRADES[gradeId]; this.gradeId = gradeId;
    this.look = look; this.attr = attr;
    this.frame = createFrame(W, H);
    this.img = new ImageData(W, H);
    this.layer = document.createElement("canvas");
    this.layer.width = W; this.layer.height = H;
    this.lctx = this.layer.getContext("2d");
    // 王：另一張小畫布畫好再放大兩倍
    this.bossFrame = createFrame(112, 88);
    this.bossImg = new ImageData(112, 88);
    this.bossLayer = document.createElement("canvas");
    this.bossLayer.width = 112; this.bossLayer.height = 88;
    // 見習魔數師（fx/hero.js），每個姿勢的每一格畫好就快取起來
    this.heroCache = new Map();
    this.pagePose = "idle"; this.pageUntil = 0;
    this.magic = null;        // 數學變魔法（mathmagic.js）
    this.pops = [];           // 傷害數字
    /** 正在扣的血 @type {(HpDrain & { m: any, from: number, to: number }) | null} */
    this.drain = null;
    /** 等扣血演完的（settled） @type {(() => void)[]} */
    this.waiters = [];
    this.fx = [];            // { inst, x, y, from, to, delay, t, dur, speed, follow }
    this.events = [];        // 排好時間要做的事 { t：還剩幾秒, fn }——跟特效用同一個時鐘（打擊停頓、畫面變慢時一起停、一起慢）
    this.castLead = LEAD; this.castRel = RELEASE;
    this.monster = null;
    this.t = 0; this.shake = 0; this.hurtT = 0; this.castT = -1;
    this.gray = 1;           // 1＝被墨水弄灰，0＝恢復色彩
    this.dim = 0;            // 施法時畫面暗下來，讓魔法的光更明顯
    // 背景：有 AI 原圖版就用原圖（DOM 圖片疊在畫布後面）；沒有的話用像素版；都沒有用暫用色塊
    const hd = battleHDNow(gradeId, extra.area);
    this.art = hd ?? areaArtNow(gradeId);
    if (hd) this.mountHD(hd);
    // 2026-12-23：近景、人物、新的魔法和光改用顯示卡畫（glview.js）；裝置不能用的話 view 是 null，走原本的 2D 畫法和舊特效
    this.view = hd ? openView(canvas, this.hdBox, hd, W, H, R) : null;
    this.view?.warmUp(attr, this.place(WAIT, 42));
    this.bg = this.art ? null : this.paintBackground();
    this.ambience = this.art ? new Ambience(this.art) : null;   // 場景的動態（雲、浮空島、花瓣、蝴蝶…）
    this.grayTo = null;
  }

  // ── 背景：天空漸層（硬色階）＋遠方剪影＋地面。之後換成 pixel-redraw 的正式場景圖 ──
  paintBackground() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    const [top, bot] = this.g.sky;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      x.fillStyle = mix(top, bot, i / (steps - 1));
      x.fillRect(0, Math.floor((GROUND * i) / steps), W, Math.ceil(GROUND / steps) + 1);
    }
    // 遠方剪影：起伏的丘陵
    x.fillStyle = mix(bot, this.g.deep, 0.45);
    for (let i = 0; i < W; i++) {
      const h = 26 + 10 * Math.sin(i * 0.035) + 6 * Math.sin(i * 0.11 + 1);
      x.fillRect(i, GROUND - h, 1, h);
    }
    x.fillStyle = this.g.ground; x.fillRect(0, GROUND, W, H - GROUND);
    x.fillStyle = this.g.deep; x.fillRect(0, GROUND, W, 2);
    for (let i = 0; i < W; i += 7) x.fillRect(i + ((i * 13) % 5), GROUND + 6 + ((i * 7) % 20), 2, 1);
    return c;
  }

  /** 原圖背景：在畫布後面放 back／mid／ground 三張圖，版面照像素版的數字（1 格＝畫面高 / 216） */
  mountHD(A) {
    const host = this.cv.parentElement;
    const box = document.createElement("div"); box.className = A.pixel ? "bghd px" : "bghd";
    // 花園：天空改用程式畫的雲海（2026-12-01 使用者：背景建築取消、雲海要有遠近層次與空氣感）
    const back = A.kind === "garden" ? cloudSeaLayer("canvas.b.sealayer") : A.back.cloneNode(); back.className = back.className || "b";
    const art = document.createElement("div"); art.className = "art";
    // 像素圖的中景左右一直接下去（寬螢幕兩邊不會空一段）；AI 原圖只放一張在中間
    const mid = A.pixel ? document.createElement("div") : A.mid.cloneNode(); mid.className = "m"; if (A.pixel) mid.style.backgroundImage = `url(${A.mid.src})`;
    const gr = document.createElement("div"); gr.className = "g"; gr.style.backgroundImage = `url(${A.ground.src})`;
    const fill = document.createElement("div"); fill.className = "gf"; fill.style.backgroundImage = `url(${A.ground.src})`;
    const tint = document.createElement("div"); tint.className = "tint";
    art.append(mid); box.append(back, art, gr, fill, tint);
    host.insertBefore(box, this.cv);
    const layout = () => {
      const h = box.clientHeight || 1, w = box.clientWidth, u = h / 216, k = A.k;
      const mw = (A.mid.naturalWidth / k) * u, mh = (A.mid.naturalHeight / k) * u, gw = (A.ground.naturalWidth / k) * u, gh = (A.ground.naturalHeight / k) * u;
      Object.assign(mid.style, { height: `${mh}px`, top: `${(A.groundTop + A.midSink) * u - mh}px` }, A.pixel ? { left: "0", right: "0", backgroundSize: `${mw}px ${mh}px`, backgroundPosition: `${(w - mw) / 2}px 0` } : { width: `${mw}px`, left: `${(w - mw) / 2}px` });
      Object.assign(gr.style, { top: `${A.groundTop * u}px`, height: `${gh}px`, backgroundSize: `${gw}px ${gh}px`, backgroundPosition: `${(w - gw) / 2}px 0` });
      Object.assign(fill.style, { top: `${A.groundTop * u + gh}px`, backgroundSize: `${gw}px ${gh}px`, backgroundPosition: `${(w - gw) / 2}px ${-gh * 0.6}px` });
      this.hdU = u;
    };
    layout();
    this.hdBox = box; this.hdTint = tint; this.hdGray = -1;
    this.hdResize = new ResizeObserver(layout); this.hdResize.observe(box);
  }

  spawn(boss = false, force = null) {   // force：指定哪一種（教學固定是墨水滴）
    // 雜兵：這個區域的幾種輪流隨機出現；王：這個區域的王（還沒畫的區域先用放大的 pixelfx 史萊姆）
    const id = this.gradeId; this.drain = null;
    const pool = this.extra.kinds ?? MINIONS[id] ?? ["ink"];
    const kind = force ?? (boss ? BOSS[id] ?? "slime" : pool[Math.floor(Math.random() * pool.length)]);
    this.monster = kind === "slime"
      ? { boss, kind, x: START, hp: 1, state: "walk", t: 0, alpha: 1, inst: createFx(FX.slime, { palette: INK, seed: 1 + Math.floor(Math.random() * 50), hop: 14 }) }
      : { boss, kind, x: boss ? W - 70 : WAIT, hp: 1, state: "walk", t: 0, alpha: 1, phase: Math.random() * 2, flinch: 0, rise: this.newMon ? -MON_TIME.bulge / MON_TIME.up : -0.3 };
    // 出場（2026-12-01 第 4 批）：地上先冒出一灘墨水，怪物從裡面浮出來（先扁扁的、彈高一點再回到原本的樣子）
    if (kind !== "slime" && !this.newMon) this.addFx(FX.inkPuddle, { x: this.monster.x, y: GROUND, opts: this.body(this.monster) });
  }

  /** 怪物自己的特效用新的嗎（fx/battle/monster.js） */
  get newMon() { return !!this.view?.ok && hasMon(); }
  /** 放一個怪物的特效；怪物不見之後特效用最後看到的位置 */
  playMon(kind, m) {
    const b = this.body(m), sp = this.sprite(m.kind, kind.startsWith("melt") ? "hurt" : "idle", m.t + (m.phase ?? 0));
    return this.view.play(kind, { ...this.place(m.x, b.h, () => (this.monster === m ? { x: m.x + (m.kb ?? 0), w: b.w, h: b.h } : null)), sp, sk: scaleOf(m.kind) * (m.phase2 ? 1.12 : 1) });
  }

  /** 怪物在畫面上大概多寬多高（格）：怪物用的特效照這個大小長 */
  body(m) {
    const h = Math.round((HEAD[m?.kind] ?? 42) * scaleOf(m?.kind) * 0.72);
    return { w: Math.max(22, Math.round(h * 0.78)), h };
  }

  /** 王被打掉一格護盾：縮一下（hurt 姿勢） */
  flinch() {
    if (this.monster) this.monster.flinch = Math.max(this.monster.flinch ?? 0, 0.45);
  }

  /** 怪物往前走；timeFrac：0～1 已經過的時間比例（限時），null＝不限時 */
  walkTo(timeFrac) {
    const m = this.monster;
    if (!m || m.state !== "walk") return;
    m.target = timeFrac == null ? WAIT : START - (START - REACH) * timeFrac;
    if (m.boss) m.target = Math.min(m.target, W - 70);         // 王比較大：站太右邊身體會被切掉
  }

  /** 新招式要知道的舞台數字（fx/battle/parts.js 的 Cast）。x 怪物的位置、h 怪物多高（打在身體中間） */
  place(x, h, mon = null) {
    return { px: PX, ground: GROUND, tipA: [PX + TIP.charge[0], GROUND + TIP.charge[1]], tipB: [PX + TIP.cast[0] + 2, GROUND + TIP.cast[1]], hit: [x - 1, GROUND - Math.round(Math.max(22, Math.min(38, h * 0.55)))], mon };
  }

  /** 新的招式（fx/battle/，2026-12-23）：蓄力、飛行、爆炸、光、地面、怪物變剪影都在顯示卡那張畫布上；這裡只管主角姿勢、怪物的反應、副屬性 */
  castNew(tier, crystalLv, extraAttr) {      // tier 5＝大招（fx/battle/ult.js）
    this.castTier = tier;
    const m = this.monster, b = this.body(m), tx = m ? Math.round(m.x) : WAIT;
    const alive = m ? () => (this.monster === m && (m.state !== "die" || m.held) ? { x: m.x + (m.kb ?? 0), w: b.w, h: b.h } : null) : null;      // 招式要知道怪物還在不在、在哪
    const q = this.view.cast(this.attr, tier, this.place(tx, b.h, alive));
    this.castT = 0; this.castLead = 99; this.castRel = tier === 5 ? q.hit - 0.7 : 0.35; this.crystalLv = crystalLv;      // 大招：出手之後一直舉著杖，到打中為止
    this.lastHit = q.hit;      // 出手的時間由招式自己決定（onRelease）
    q.onRelease = () => { this.castLead = this.castT; };
    // 屬性組合技：副屬性的第 3 級緊接著打中（不重複放蓄力和法陣）。副屬性還沒換成新畫法的話先疊舊的
    if (extraAttr && hasNew(extraAttr)) { const lag = q.hit + 0.16 - (this.view.hitOf(extraAttr, 3) ?? 1); this.view.cast(extraAttr, 3, { ...this.place(tx, b.h, alive), quiet: true }, { wait: Math.max(0, lag), minor: true }).onHit = () => { if (this.monster === m && m) { m.kbT = 0.04; m.kbA *= 1.15; } }; }
    else if (extraAttr) { const ex = pickSpell(extraAttr, 2), base = Math.max(0, q.hit - ex.hit + 0.08); for (const p of ex.parts) this.spawnPart(p, tx, base, { light: crystalLight(crystalLv) }); }
    return new Promise((res) => { q.onHit = () => { this.impactNew(tier); res(); }; });
  }

  /** 新招式打中的那一下：爆炸、火星、定格都是招式自己演；這裡讓怪物被推開、壓扁、染上屬性的痕跡 */
  impactNew(tier) {
    const m = this.monster; this.punch = 0.1 + tier * 0.02; if (!m) return;
    m.kbT = 0; m.kbA = (12 + tier * 2) * (m.boss ? 0.5 : 1); m.squash = 1; m.flinch = Math.max(m.flinch ?? 0, 1.1); m.markT = 0; m.whiteT = 0; m.jitter = MARK[this.attr]?.jitter ?? 0;
  }

  /** 施法。回傳 Promise：打中時 resolve。 */
  cast(tier, crystalLv = 1, branch = null, extraAttr = null) {
    if (this.view?.ok && hasNew(this.attr)) return this.castNew(tier, crystalLv, extraAttr);
    // 題目決定招式：有單元的題目打那個單元的招式（屬性色）；連擊第 3、4 級再疊上屬性大招
    // 2026-11-25：五種法師只差造型和攻擊特效 → 每一級都打自己屬性的招式（好幾種隨機挑）；第 2 級起再疊上單元的招式（屬性色）
    const base = pickSpell(this.attr, tier - 1, this.forceVariant ?? null), us = branch && UNIT_SPELL[branch];
    const spell = !us || tier < 2 ? { ...base, parts: [...base.parts] }
      : (() => { const late = Math.max(0.2, us.hit + 0.1 - base.hit);   // 屬性招式晚一點出來，剛好在單元招式之後爆開；打中的時間對準屬性招式
          return { hit: base.hit + late, shake: base.shake ?? tier, parts: [...us.parts, ...base.parts.map((p) => ({ ...p, delay: p.delay + late }))] }; })();
    // 屬性組合技：再疊上副屬性的大魔法（它自己的顏色）
    if (extraAttr) {
      const ex = pickSpell(extraAttr, 2);
      spell.parts = [...spell.parts, ...ex.parts.map((p) => ({ ...p, delay: p.delay + 0.2 }))];
      spell.hit = Math.max(spell.hit, ex.hit + 0.2); spell.shake = (spell.shake ?? 2) + 3;
    }
    const m = this.monster;
    const tx = m ? m.x : 270;
    this.castT = 0; this.castLead = LEAD; this.castRel = RELEASE;
    this.dimTo = [0, 0.25, 0.35, 0.45, 0.6][tier];
    this.dimHold = LEAD + spell.hit + 0.5;
    const ramp = rampOf(ATTRS[this.attr].color);
    this.addFx(FX.castCircle, { x: PX, y: GROUND + 2, speed: 1.6, dur: 0.8, opts: { palette: ramp } });
    // 蓄力：杖頭聚一團光，出手那一刻就收掉（越強的魔法聚得越快越亮）
    this.addFx(FX.spellCharge, { x: PX + TIP.charge[0] - 15, y: GROUND + TIP.charge[1] + 22, speed: 1.4 + tier * 0.2, dur: LEAD, opts: { palette: ramp } });
    for (const p of spell.parts) this.spawnPart(p, tx, LEAD, { light: crystalLight(crystalLv), ...(p.tint ? { palette: ramp } : {}) });
    this.crystalLv = crystalLv;
    this.lastHit = LEAD + spell.hit;      // 開發用的定格頁要知道什麼時候打中
    return new Promise((res) => this.at(LEAD + spell.hit, () => { this.shake = (spell.shake ?? 2) + tier + (crystalLv >= 5 ? 2 : 0); this.impact(tier, spell); res(); }));
  }

  /** 數晶大招：① 集氣 0.9 秒（畫面很暗、腳下大魔法陣、杖頭把光吸進來）② 一連串屬性大招 ③ 光爆＋長停頓＋大晃動。回傳 Promise：打中時 resolve */
  ultimate(crystalLv = 1, extraAttr = null) {
    if (this.view?.ok && hasNewUlt(this.attr)) return this.castNew(5, crystalLv, extraAttr);
    const U = ULT[this.attr] ?? ULT.fire, ramp = rampOf(ATTRS[this.attr].color), m = this.monster, tx = m ? m.x : 270;
    const CH = 0.9;                         // 集氣多久
    this.castT = 0; this.castLead = CH; this.castRel = U.hit + 0.15; this.dimTo = 0.72; this.dimHold = CH + U.hit + 0.9;   // 主角整段都維持施法姿勢
    this.addFx(FX.circleCast, { x: PX, y: GROUND + 4, speed: 2.2, dur: CH, opts: { palette: ramp.slice(0, 5), light: 0.35 } });   // 魔法陣只在集氣時出現，光調弱（以前一道白光柱把主角蓋住）
    this.addFx(FX.implosion, { x: PX + TIP.charge[0], y: GROUND + TIP.charge[1], speed: 1.25, opts: { palette: ramp } });    // 光被吸進杖頭，0.88 秒時炸開＝出手
    this.addFx(FX.spellCharge, { x: PX + TIP.charge[0] - 15, y: GROUND + TIP.charge[1] + 22, speed: 1.6, dur: CH, opts: { palette: ramp } });
    const o = { light: crystalLight(crystalLv) + 0.2 };
    for (const p of U.parts) this.spawnPart(p, tx, CH, o);
    if (extraAttr) { const ex = pickSpell(extraAttr, 3); for (const p of ex.parts) if (p.at === "target") this.addFx(p.mod, { x: tx + (p.x ?? 0), y: GROUND + (p.y ?? 0), delay: CH + 0.2 + p.delay, speed: p.speed, dur: p.dur, opts: p.opts ?? {} }); }
    this.crystalLv = crystalLv;
    // 出手那一下：畫面淡淡閃一下屬性色、小晃
    this.at(CH, () => { this.flash(ramp[4], 0.14); this.shake = 4; });
    this.lastHit = CH + U.hit;
    return new Promise((res) => this.at(CH + U.hit, () => {
      this.impact(4);
      // 大招才有的收尾：只多一層光芒四射（其他跟一般打中一樣是三層），打擊停頓拉長、畫面晃很大
      this.addFx(FX.sunburst, { x: tx, y: GROUND - 28, speed: 2, dur: 0.75, opts: { palette: [...ramp, "#ffffff"].slice(-8), rays: 12 } });
      this.freezeT = 0.24; this.shake = 14 + (crystalLv >= 5 ? 3 : 0);
      this.flash(ramp[5], 0.26);          // 不閃全白：力道靠停頓、晃動和光芒的造型
      res();
    }));
  }

  /** 技能發動時角色身上的小特效（回復、護陣、慢流、分身…） */
  skillFx(kind) {
    const at = { x: PX, y: GROUND };
    if (kind === "heal") this.addFx(FX.healFx, { ...at, speed: 1.4 });
    else if (kind === "shield") this.addFx(FX.divineShield, { x: PX, y: GROUND - 4, speed: 1.2, dur: 1.4, opts: { palette: ["#0a1838", "#14306a", "#2456a8", "#3f86e0", "#7ab8ff", "#bfe0ff", "#eaf6ff", "#ffffff"] } });
    else if (kind === "slow") { const m = this.monster; this.addFx(FX.slowed, { x: m ? m.x : 270, y: GROUND, speed: 1, dur: 1.6 }); }
    else if (kind === "double") this.addFx(FX.haste, { x: PX + 10, y: GROUND, speed: 1, dur: 1.2 });
    else this.addFx(FX.castCircle, { x: PX, y: GROUND + 2, speed: 1.8, dur: 0.8, opts: { palette: rampOf(ATTRS[this.attr].color) } });
  }

  /** 打中的那一下（2026-11-25 使用者：攻擊動畫要更華麗）：
   *  屬性打擊、一道火花、腳下碎屑（最多三層），畫面淡淡閃一下屬性色、打擊停頓、怪物被擊退並閃白 */
  impact(tier, spell = null) {
    const m = this.monster, x = m ? m.x : 270, ramp = rampOf(ATTRS[this.attr].color), lv = this.crystalLv ?? 1;
    // 2026-11-30 特效優化：打中那一下最多三層，各有各的位置，才看得出重點（以前同一點疊 6～10 層，糊成一團）
    //   ① 屬性自己的打擊（主角）  ② 一道火花：第 3 級起換成爆擊火花（數晶等級越高越長）  ③ 腳下：墨水碎屑，第 4 級換成一圈魔力爆發
    // 之後怪物身上留下屬性反應（燒、霜、電…），是打完的餘韻，晚一點才出現，不跟打擊搶畫面
    const H = ATTR_HIT[this.attr];
    if (H && !spell?.ownHit) this.addFx(H.mod, { x: x + (H.x ?? 0), y: GROUND + (H.y ?? 0), speed: H.speed, dur: H.dur, skip: H.skip ?? 0, opts: { light: 0.8, ...(H.opts ?? {}) } });
    this.addFx(tier >= 3 ? FX.critHit : FX.hitSpark, { x: x - 6, y: GROUND - 18, speed: 1.3, opts: { palette: [...ramp, "#ffffff"], height: 16 + tier * 5 + lv * 2 } });
    if (tier >= 4) this.addFx(FX.manaBurst, { x, y: GROUND + 4, speed: lv >= 5 ? 1.4 : 1.7, opts: { palette: ramp } });
    else this.addFx(FX.bluntHit, { x: x + 4, y: GROUND, speed: 1.4, opts: { palette: INK, warm: ramp[4], dust: "#7a6cb0", clod: "#2d2350", height: 16 + tier * 3, seed: 3 + tier } });
    const R0 = REACT[this.attr];
    if (R0 && m) { this.addFx(R0.mod, { x, y: GROUND, delay: 0.14, opts: this.body(m) }); m.tintC = R0.tint; m.tintT = 0.55; m.jitter = R0.jitter ? 0.45 : 0; }
    this.flash(ramp[4], 0.08 + tier * 0.03);
    this.freezeT = 0.07 + tier * 0.035;                // 打擊停頓：畫面頓一下，打下去比較有重量
    if (m) { m.kb = 10 + tier * 5; m.whiteT = 0.16; m.squash = 1; }
    this.punch = 0.12 + tier * 0.03;                    // 畫面往前推一下（CSS 放大一點點再回來）
  }

  /** 全螢幕閃一下。a 會被壓在上限以內（fx-prefs.js：一般 0.26、設定「減弱」0.12） */
  flash(color, a, sec = 0.12) { this.flashC = color; this.flashA = a; this.flashT = this.flashDur = sec; }

  /** 幾秒後做一件事。用舞台自己的時鐘（不是 setTimeout）：打擊停頓時一起停，畫面跑得慢時也不會比特效先到 */
  at(sec, fn) { this.events.push({ t: sec, fn }); }

  addFx(mod, { x, y, from = null, to = null, arc = 10, delay = 0, speed = 1, dur = Infinity, hold = 0, skip = 0, tween = null, opts = {} }) {
    this.fx.push({ mod, x, y, from, to, arc, delay, speed, dur, hold, skip, tween, opts, inst: null, t: 0 });
  }

  /** 把招式的一個片段放上舞台（spells.js 的 S(...)）。tx＝怪物的位置，base＝出手的時間，extra＝要蓋上去的 pixelfx 選項
   *  at：caster 從主角身前、target 怪物腳下、proj 從杖頭飛到怪物（arc＝拋多高）、sweep 貼著地面從主角掃到怪物後面、screen 整個畫面 */
  spawnPart(p, tx, base, extra = {}) {
    const o = { ...(p.opts ?? {}), ...extra };
    let x = 0, y = GROUND, from = null, to = null, arc = 0;
    if (p.at === "caster") {
      x = PX + 15 + (p.x ?? 0); y = GROUND + (p.y ?? -(p.mod.meta.origin[1] < 40 ? 24 : 0));
      // 會伸長的特效（水柱的 length、冰刺的 reach）：剛好伸到怪物那裡（fit＝要多伸幾格）
      if ("length" in (p.mod.meta.options ?? {})) o.length = Math.max(40, tx - x);
      if (p.stretch) o[p.stretch] = Math.max(40, tx - x + (p.fit ?? 0));          // stretch＝要伸長的選項名稱
    } else if (p.at === "target") { x = tx + (p.x ?? 0); y = GROUND + (p.y ?? 0); }
    else if (p.at === "sweep") { from = [PX + 34, GROUND + (p.y ?? 0)]; to = [tx + (p.past ?? 36), GROUND + (p.y ?? 0)]; x = from[0]; y = from[1]; }
    else if (p.at === "screen") { const [sw] = p.mod.meta.size, [ox, oy] = p.mod.meta.origin; x = Math.round((W - sw) / 2) + ox + (p.x ?? 0); y = oy + (p.y ?? 0); }
    else { const dy = p.drop ?? 0; from = [PX + TIP.cast[0], GROUND + TIP.cast[1] + dy]; to = [tx - 6 + (p.x ?? 0), GROUND - 21 + dy + (p.y ?? 0)]; x = from[0]; y = from[1]; arc = p.arc ?? 8; }
    this.addFx(p.mod, { x, y, from, to, arc, delay: base + p.delay, speed: p.speed, dur: p.dur, hold: p.hold ?? 0, skip: p.skip ?? 0, tween: p.tween ?? null, opts: o });
  }

  /** 怪物被淨化（2026-12-01 第 4 批）：閃白停一下 → 墨水殼裂開四散 → 整個變成白色剪影往上抽長、淡掉，光點升起來，掉出靈感星。
   *  王：先連爆三下（每下晃一次）、最後一大下才散開。retreat＝不是被打倒，只是縮回墨水裡（沉進地上的墨水坑） */
  purify(retreat = false) {
    const m = this.monster;
    if (!m || m.state === "die") return;
    const b = this.body(m); m.state = "die"; m.t = 0; m.retreat = retreat; m.sqx = m.sqy = 1;
    if (retreat) { m.barOut = 0.2; if (this.newMon) m.fx = this.playMon("sink", m); else this.addFx(FX.inkPuddle, { x: m.x, y: GROUND, opts: b }); return; }
    if (this.drain?.m === m && !this.drain.done) { m.held = true; return; }      // 血條還沒扣完：先撐著，扣完才散開（damage 的 onEnd）
    this.dissolve(m);
  }
  dissolve(m) {
    const b = this.body(m); m.held = false; m.t = 0; m.barOut = 0.2;
    if (this.newMon && m.kind !== "slime") { m.fx = m.melt = this.playMon(m.boss ? "meltBoss" : "melt", m); m.dieAt = m.boss ? MON_TIME.meltBoss : MON_TIME.melt; return; }
    m.whiteT = 0.16;
    if (!this.view?.busy) this.freezeT = Math.max(this.freezeT ?? 0, 0.12);      // 新招式的煙還在飄：不要整個畫面停住
    m.dieAt = m.boss ? 1.0 : 0.1;                 // 第幾秒開始散開
    if (m.boss) {
      for (let i = 0; i < 3; i++) this.at(0.08 + i * 0.3, () => {
        this.addFx(FX.inkSplat, { x: m.x + (i - 1) * b.w * 0.3, y: GROUND - b.h * (0.25 + 0.2 * ((i * 2) % 3)), opts: { h: 0, seed: 5 + i } });
        this.shake = 6; m.whiteT = 0.1; m.jitter = 0.28;
      });
      this.at(m.dieAt, () => {
        this.addFx(FX.purify, { x: m.x, y: GROUND, opts: { ...b, boss: true } });
        this.addFx(FX.sunburst, { x: m.x, y: GROUND - b.h * 0.5, speed: 1.6, dur: 0.9, opts: { rays: 12 } });
        this.shake = 12; this.freezeT = 0.14; m.whiteT = 0.2; this.flash("#e8e2ff", 0.22, 0.3);
      });
    } else {
      this.addFx(FX.purify, { x: m.x, y: GROUND, delay: 0.04, opts: b });
      this.addFx(FX.xpOrb, { x: m.x, y: GROUND - 6, delay: 0.4, dur: 0.9, speed: 1.3 });
    }
  }

  /** 答錯：怪物三拍攻擊——往後縮蓄力（身前聚一團墨）→ 衝過來 → 撞到主角那一格停頓、墨水潑開。onHit：撞到的那一刻（音效、扣心） */
  hurt(onHit = null) {
    const m = this.monster, go = !!m && m.state !== "die", q = go && this.newMon && m.kind !== "slime" ? this.playMon("hurt", m) : null;
    if (go) { m.state = "bump"; m.t = 0; m.fx = q; }
    // 新的：撞到那一刻由特效說了算（潑墨、晃動、光、定格都在特效裡），主角身上留一層墨水慢慢退掉
    if (q) { q.onHit = () => { this.hurtT = 0.6; this.inkT = 1.1; onHit?.(); }; return; }
    this.at(m ? MON_TIME.wind + MON_TIME.lunge : 0.1, () => {
      this.hurtT = 0.6; this.shake = 5; this.freezeT = 0.09;
      this.addFx(FX.inkSplat, { x: PX + 13, y: GROUND, opts: { h: 34 } });
      this.flash("#7a6cb0", 0.14, 0.14);
      onHit?.();
    });
  }

  update(dt) {
    dt = Math.max(0, dt);      // 第一格的時間可能是負的（瀏覽器給的時間比我們記的早一點），以前會讓 dim 變成 NaN、放招時畫面不會暗下來
    // 打擊停頓：怪物和特效停住一下（數字、晃動照走）
    if (this.freezeT > 0) { this.freezeT -= dt; this.shake = Math.max(0, this.shake - dt * 6); return; }
    this.t += dt;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.events.length) {
      const due = [];
      for (const e of this.events) { e.t -= dt; if (e.t <= 0) due.push(e); }
      if (due.length) { this.events = this.events.filter((e) => e.t > 0); for (const e of due) e.fn(); }
    }
    if (this.castT >= 0 && !this.magic?.active) { this.castT += dt; if (this.castT > this.castLead + this.castRel + RECOVER) { this.castT = -1; this.castLead = LEAD; this.castRel = RELEASE; } }
    this.hurtT = Math.max(0, this.hurtT - dt); this.inkT = Math.max(0, (this.inkT ?? 0) - dt);
    this.view?.update(dt);
    if (this.drain && !this.drain.done) this.drain.update(dt, this.drain.on ? 0 : this.covered(this.drain.m));
    this.ambience?.update(dt);
    if (this.grayTo != null) { this.gray += (this.grayTo - this.gray) * Math.min(1, dt * 1.6); if (Math.abs(this.gray - this.grayTo) < 0.002) { this.gray = this.grayTo; this.grayTo = null; } }
    this.dimHold = Math.max(0, (this.dimHold ?? 0) - dt);
    const goal = this.dimHold > 0 ? this.dimTo ?? 0 : 0;
    this.dim += (goal - this.dim) * Math.min(1, dt * (goal > this.dim ? 10 : 3));
    this.shake = Math.max(0, this.shake - dt * 18);
    const m = this.monster;
    if (m) {
      m.t = m.held ? 0 : m.t + dt;
      m.inst?.update(dt);
      if (m.flinch > 0) m.flinch = Math.max(0, m.flinch - dt);
      if (m.kbT != null) { m.kbT += dt; const u = m.kbT, e = Math.min(1, u / 0.1); m.kb = m.kbA * e * e * (3 - 2 * e) * Math.exp(-Math.max(0, u - 0.1) * 2.6); if (u > 1.8) m.kbT = null; }      // 新招式：很快被推開、慢慢滑回來
      else if (m.kb > 0) m.kb = Math.max(0, m.kb - dt * 40);
      if (m.markT != null && (m.markT += dt) > 1.8) m.markT = null;
      if (m.whiteT > 0) m.whiteT -= dt;
      if (m.squash > 0) m.squash = Math.max(0, m.squash - dt * 4);
      if (m.tintT > 0) m.tintT -= dt;
      if (m.jitter > 0) m.jitter -= dt;
      if (m.barHit > 0) m.barHit -= dt;
      // 血條：正在扣的照 hpdrain.js 的節奏；補血的慢慢長回來
      const D = this.drain, now = D && D.m === m && !D.done ? D : null;
      if (now) { m.hpShow = D.from + (D.to - D.from) * D.show; m.hpLag = D.from + (D.to - D.from) * D.lag; }
      else { m.hpShow = m.hpShow == null || Math.abs(m.hp - m.hpShow) < 0.5 ? m.hp : m.hpShow + (m.hp - m.hpShow) * Math.min(1, dt * 10); m.hpLag = m.hpShow; }
      if (m.chips) { for (const c of m.chips) { c.t += dt; c.vy += 150 * dt; c.x += c.vx * dt; c.y += c.vy * dt; } m.chips = m.chips.filter((c) => c.t < c.life); }
      if (m.barOut > 0) m.barOut -= dt;
      if (m.state === "walk" && m.target != null) m.x += (m.target - m.x) * Math.min(1, dt * 3);
      if (this.newMon && m.rise < 0 && !m.fx && m.alpha > 0) m.fx = this.playMon("rise", m);      // 出場的墨水；最終王是慢慢浮現的（alpha 0 開始），不放
      if (m.rise != null && m.rise < 1) { m.rise = Math.min(1, m.rise + dt / MON_TIME.up); if (m.rise >= 1) m.alertT = 0; }      // 站好的那一刻頭旁邊冒出「!」（王是紅色「!!」）
      if (m.alertT != null && (m.alertT += dt) > ALERT_T) m.alertT = null;
      if (m.state === "bump") {
        // 三拍：往後縮（壓低）→ 衝（拉長）→ 撞到停一格（擠扁）→ 慢慢退回去；動作寫在 fx/battle/monster.js，跟潑墨對得準（照特效的時鐘走，定格時一起停）
        const home = (m.home ??= m.x), p = bumpPose(m.fx ? m.fx.fx.c.t : m.t, home, bumpTo(PX, m.kind.startsWith("king"))); m.x = p.x; m.sqx = p.kx; m.sqy = p.ky; if (p.done) { m.state = "walk"; m.x = home; m.home = undefined; m.fx = null; }
      }
      if (m.state === "die") {
        if (m.retreat) { const p = sinkPose(m.t); m.sqx = p.kx; m.sqy = p.ky; if (m.t >= MON_TIME.sink) this.monster = null; }
        else if (m.melt) { if (m.melt.fx.c.t >= (m.boss ? MON_TIME.goneBoss : MON_TIME.gone)) this.monster = null; }
        else if (!m.held) { const u = Math.max(0, Math.min(1, (m.t - m.dieAt) / 0.28)); m.sqx = 1 - 0.75 * u; m.sqy = 1 + 0.5 * u; m.alpha = 1 - u; if (m.t > m.dieAt + 0.3) this.monster = null; }
      }
    }
    for (const f of this.fx) {
      if (f.delay > 0) { f.delay -= dt; continue; }
      if (!f.inst) { f.inst = createFx(f.mod, { ...f.opts, x: f.x, y: f.y }); if (f.skip) f.inst.update(f.skip); }   // skip：跳過特效自己的前奏，直接從爆開那一刻開始播
      f.t += dt;
      f.inst.update(dt * f.speed);
      if (f.from) {
        const u = Math.min(1, f.t / f.dur);
        f.inst.options.x = f.from[0] + (f.to[0] - f.from[0]) * u;
        f.inst.options.y = f.from[1] + (f.to[1] - f.from[1]) * u - Math.sin(u * Math.PI) * f.arc;
      }
      if (f.tween) { const u = Math.min(1, f.t / f.tween.over), e = 1 - (1 - u) ** 3; for (const k in f.tween) if (k !== "over") f.inst.options[k] = Math.round(f.tween[k][0] + (f.tween[k][1] - f.tween[k][0]) * e); }
      if (f.t >= f.dur + f.hold) f.inst.stop();
    }
    this.fx = this.fx.filter((f) => !f.inst || !f.inst.done());
    this.magic?.update(dt);
    for (const n of this.pops) n.update(dt);
    if (this.punch > 0) { this.punch = Math.max(0, this.punch - dt); this.cv.style.transform = this.opt.shake && this.punch > 0.01 ? `scale(${1 + this.punch * 0.078})` : ""; if (this.view) this.view.cv.style.transform = this.cv.style.transform; }
    this.pops = this.pops.filter((n) => !n.done);
    if (this.waiters.length && this.calm) { const w = this.waiters; this.waiters = []; for (const f of w) f(); }
  }

  draw() {
    const { ctx, frame } = this;
    clearFrame(frame);
    const p = painterFor(frame);

    for (const f of this.fx) if (f.inst) f.inst.draw(frame, "back");

    const blink = this.hurtT > 0 && this.hurtT < 0.46 && Math.floor(this.hurtT * 20) % 2 === 0;   // 被撞到的頭幾格先看清楚受傷的姿勢，之後才閃
    // 施法分三段：蓄力（算式變魔法的時候也是這個姿勢）→ 出手 → 收招
    const castPose = this.magic?.active || this.castT < this.castLead ? "charge" : this.castT < this.castLead + this.castRel ? "cast" : "recover";
    const pose = this.hurtT > 0 ? "hurt" : this.castT >= 0 ? castPose : this.win ? "win" : "idle";
    // 出手那一格整個人往前踏、蓄力時往後縮一點（腳下的影子不動）
    const hdx = this.hurtT > 0 ? (this.hurtT > 0.5 ? -4 : this.hurtT > 0.4 ? -2 : 0) : this.castT < 0 ? 0 : castPose === "charge" ? -1 : castPose === "cast" ? (this.castT - this.castLead < 0.07 ? 3 : 2) : 0;
    this.heroDx = hdx;
    this.hero = blink ? null : this.heroSprite(pose, this.t);
    if (this.view && !this.view.ok) { this.view.close(); this.view = null; this.cv.style.visibility = ""; }      // 顯示卡半路斷線：退回原本的畫法
    const gl = this.view;
    if (this.hero && !gl) {
      // 杖頭數晶的光（顯示卡畫的時候改用真的光去照，見 drawView）
      p.place(0, 0, false, 0);
      const [gx, gy] = this.hero.glow;
      p.glow(PX + hdx + (gx - this.hero.ox) * HK, GROUND + (gy - this.hero.oy) * HK, (this.castT >= 0 ? 7 : 4) + Math.max(0, (this.extra.crystalLv ?? 1) - 1), pfHex(ATTRS[this.attr]?.color ?? "#8a7cff"), this.castT >= 0 ? 0.7 : 0.35);
    }

    const m = this.monster;

    for (const f of this.fx) if (f.inst) f.inst.draw(frame, "front");
    this.magic?.draw(p);
    for (const n of this.pops) n.draw(p);

    // 合成：背景 → 王（放大）→ 特效層
    const sk = this.opt.shake ? this.shake * 0.65 : 0;      // 2026-12-23 使用者：「目前太晃了」→ 打王、被撞到、大招這些也減 35%（新招式的震動在 fx/battle/parts.js 的 SHAKE）
    let sx = sk ? Math.round((Math.random() - 0.5) * sk) : 0;
    let sy = sk ? Math.round((Math.random() - 0.5) * sk) : 0;
    if (gl && this.opt.shake) { const [x, y] = gl.shake(); sx += x; sy += y; }
    const pet = this.extra.pet ? this.petSprite() : null;
    const L = this.monsterLook();
    // 怪物血條（2026-11-26 使用者：顯示血條、不寫數字）：頭上一條像素小血條；王的血條在畫面右上角（HTML）
    //   2026-12-23 使用者：特效放最上面 → 平常畫在特效下面；開始扣血（特效散得差不多了）才提到最上面，看得到扣多少
    const bar = L && !m.boss && m.maxHp && (m.state !== "die" || m.held || m.barOut > 0) && !(m.rise < 0.7) ? this.hpBar(L.x, this.barTop(m), m) : [], lift = this.drain?.m === m && this.drain.on && (!this.drain.done || m.barOut > 0);
    const busy = this.fx.length > 0 || this.pops.length > 0 || !!(this.magic && (this.magic.active || this.magic.orbs.length)) || m?.alertT != null;      // 特效層這一格有沒有東西
    if (gl) {
      this.drawView(gl, L, pet, bar, sx, sy, lift);
      // 上面這張畫布平常是空的：整張關掉，瀏覽器就不用每一格再疊一次（省手機的力氣）
      const need = busy || this.lowHp || this.flashT > 0 || m?.kind === "slime"; if (need !== this.shown) { this.shown = need; this.cv.style.visibility = need ? "" : "hidden"; }
      if (!need) return;
      ctx.clearRect(0, 0, W, H); this.drawSlime(sx, sy);
    } else { this.drawPlain(L, pet, sx, sy); if (!lift) this.plainBar(bar); }
    if (m && m.alertT != null && m.state !== "die") { const b = this.body(m); drawAlert(frame, Math.round(m.x - b.w * 0.5 - 5), Math.round(GROUND - b.h * 0.78), m.alertT, m.boss, 2); }
    if (!gl || busy) {
      composite(frame, this.img.data, null, this.opt.softFlash ? 0.55 : 1);
      this.lctx.putImageData(this.img, 0, 0);
      ctx.drawImage(this.layer, sx, sy);
    }
    if (!gl && lift) this.plainBar(bar);
    // 只剩 1 顆魔力愛心：四角暗紅、跟著心跳脈動（「閃光效果：減弱」時跳得比較淡）
    if (this.lowHp) ctx.drawImage(lowHpLayer(W, H, 0.2, beat((this.t * 0.9) % 1) * (this.opt.softFlash ? 0.4 : 0.7)), 0, 0);
    if (this.flashT > 0) { ctx.globalAlpha = Math.min(1, this.flashT / (this.flashDur ?? 0.16)) * Math.min(this.flashA, flashCap()); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  /** 天空那一層（網頁元素）跟著變灰、晃動 */
  syncSky(sx, sy) {
    if (Math.abs(this.hdGray - this.gray) > 0.004) {
      this.hdGray = this.gray;
      this.hdBox.style.filter = this.gray > 0.004 ? `grayscale(${0.85 * this.gray}) brightness(${1 - 0.22 * this.gray})` : "";
      this.hdTint.style.opacity = this.gray;
    }
    const u = this.hdU ?? 1;
    const move = sx || sy ? `translate(${sx * u}px, ${sy * u}px)` : ""; if (move !== this.hdMove) this.hdBox.style.transform = this.hdMove = move;      // 沒變就不要設：每一格都設樣式，瀏覽器會每一格重算
  }

  /** 怪物這一格的樣子：圖、位置、壓扁拉長、要不要變白或染色。沒有怪物、還沒冒出來時回傳 null */
  monsterLook() {
    const m = this.monster;
    if (!m || !SPRITES[m.kind] || !(m.alpha > 0) || m.rise <= 0) return null;
    // 新的散開：身體一格一格不見，圖由特效給；全部不見了就沒有怪物
    const sp = m.melt ? m.melt.fx.c.shell.sprite() : this.sprite(m.kind, m.state === "die" || m.flinch > 0 ? "hurt" : "idle", m.t + m.phase); if (!sp) return null;
    const x = Math.round(m.x + (m.kb ?? 0) + (m.jitter > 0 ? (Math.random() - 0.5) * 4 : 0));
    const k = scaleOf(m.kind) * (m.phase2 ? 1.12 : 1);      // 王變身（第二階段）：身體變大一點
    // 被打中：先壓扁再彈回（腳下不動）
    const sq = m.squash > 0 ? Math.sin(m.squash * Math.PI) * 0.22 * m.squash : 0;
    // 出場：從墨水坑浮出來（由扁到高，彈過頭一點再回來）；攻擊、被淨化時的拉長壓扁（sqx、sqy）
    let kx = (1 + sq) * (m.sqx ?? 1), ky = (1 - sq) * (m.sqy ?? 1);
    if (m.rise < 1) { const u = m.rise - 1, e = 1 + 2.70158 * u * u * u + 1.70158 * u * u; ky *= e; kx *= 1 + (1 - Math.min(1, e)) * 0.4; }
    const gone = m.state === "die" && !m.retreat && !m.melt && m.t > m.dieAt;      // 散開：整個是白色剪影（alpha 一路降到 0）
    return { m, sp, x, k, kx, ky, white: gone ? 1 : m.whiteT > 0 ? Math.min(1, m.whiteT / 0.14) * 0.85 : 0, tint: !gone && !(m.whiteT > 0) && m.tintT > 0 && m.tintC ? [m.tintC, Math.min(1, m.tintT / 0.55) * 0.5] : null };
  }
  /** 腳下要有影子的：[x, 半寬] */
  feet(pet) {
    const m = this.monster, out = []; if (this.hero) out.push([PX, 15]); if (pet) out.push([petX(pet), Math.min(14, Math.round(pet.bw * PET_K * 0.32))]);
    if (m && m.alpha > 0 && !(m.rise < 0.3) && !(m.state === "die" && m.t > (m.dieAt ?? 0)) && !m.kind.startsWith("king")) out.push([m.x, SHADOW[m.kind] ?? 13]);
    return out;
  }
  /** 頁頁：浮在主角左上方，表情跟著戰鬥變（有寵物時飄高一點，不疊到寵物） */
  pageLook(pet) { return [this.sprite("page", this.t > this.pageUntil ? "idle" : this.pagePose, this.t), PX - 42, GROUND - 38 - (pet ? Math.max(0, pet.top * PET_K - 18) : 0)]; }

  /** 用顯示卡畫：近景、人物、新的魔法、光（glview.js） */
  drawView(gl, L, pet, bar, sx, sy, lift) {
    this.syncSky(0, 0);      // 天空很遠，不跟著晃（跟著晃邊緣會露出空的）
    const [pg, px, py] = this.pageLook(pet), actors = [], sky = this.hdBox.firstChild; sky.hold = gl.heavy;
    if (pet) actors.push({ s: pet, x: petX(pet), y: GROUND, k: PET_K });
    if (this.hero) actors.push({ s: this.hero, x: PX + (this.heroDx ?? 0), y: GROUND, k: HK, tint: this.inkT > 0 ? [0.2, 0.14, 0.42, 0.6 * Math.min(1, this.inkT / 0.8)] : null });      // 被潑到墨水：染紫，慢慢退掉
    actors.push({ s: pg, x: px, y: py, k: pg.k, shadow: false });
    if (L) {
      const { m, sp, x, k, kx, ky } = L, one = { s: sp, x, y: GROUND, k, kx, ky };
      if (m.phase2) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) actors.push({ ...one, x: x + dx, y: GROUND + dy, alpha: (0.35 + 0.25 * Math.sin(this.t * 6)) * m.alpha, tint: [0.706, 0.514, 1, 1], shadow: false });      // 外面一圈一閃一閃的紫光
      const mark = m.markT != null && MARK[this.attr];      // 被新招式打中留下的痕跡：燒黑、濕掉、結霜…
      actors.push({ ...one, alpha: m.alpha, white: L.white, tint: L.tint ? [...hex(L.tint[0]).map((v) => v / 255), L.tint[1]] : mark && m.markT > 0.05 ? [...mark.c, mark.a * (1 - Math.min(1, Math.max(0, (m.markT - 0.7) / 1)))] : null });
    }
    const g = this.hero?.glow;
    gl.draw({ gray: this.gray, dim: this.dim, actors, shades: this.feet(pet).map(([x, r]) => ({ x, y: GROUND, r })), rects: bar.map(([x, y, w, h, c, a]) => [x + sx, y + sy, w, h, hex(c).map((v) => v / 255), a]), lift, shake: [sx, sy], soft: this.opt.softFlash, ambience: this.ambience,
      tip: g ? { x: PX + (this.heroDx ?? 0) + (g[0] - this.hero.ox) * HK, y: GROUND + (g[1] - this.hero.oy) * HK, i: (this.castT >= 0 ? 0.5 : 0.3) + ((this.extra.crystalLv ?? 1) - 1) * 0.04, c: hex(ATTRS[this.attr]?.color ?? "#8a7cff") } : null });
  }

  /** 還沒畫自己的王的區域，先用放大的史萊姆（現在五區都有王了，留著當保險） */
  drawSlime(sx, sy) {
    const m = this.monster, { ctx } = this; if (m?.kind !== "slime" || !(m.alpha > 0)) return;
    clearFrame(this.bossFrame);
    m.inst.options.x = 56; m.inst.options.y = 72; m.inst.options.flip = true;
    m.inst.draw(this.bossFrame);
    composite(this.bossFrame, this.bossImg.data, null);
    this.bossLayer.getContext("2d").putImageData(this.bossImg, 0, 0);
    ctx.globalAlpha = m.alpha;
    ctx.drawImage(this.bossLayer, Math.round(m.x) - 112 + sx, GROUND - 144 + sy, 224, 176);
    ctx.globalAlpha = 1;
  }

  /** 不能用顯示卡的裝置：背景和人物都用一般畫布畫（2026-12-23 以前的畫法，一直留著當備用） */
  drawPlain(L, pet, sx, sy) {
    const { ctx } = this, m = this.monster;
    if (this.art?.hd) {
      // 原圖背景在畫布後面：畫布清空成透明；灰色用 CSS 濾鏡、晃動用位移
      ctx.clearRect(0, 0, W, H);
      this.syncSky(sx, sy);
      this.ambience.draw(ctx, sx, sy, this.gray);
    } else if (this.ambience) {
      // 正式背景＋動態；每一層都是彩色版上疊灰色版，gray 從 1 漸變到 0 就是「恢復色彩」
      const bx = Math.round((W - ART_W) / 2);
      this.ambience.draw(ctx, sx + bx, sy, this.gray);
      // 畫面比背景寬：兩邊用鏡射補滿
      if (bx > 0) {
        ctx.save(); ctx.scale(-1, 1);
        ctx.drawImage(this.cv, bx * R, 0, bx * R, H * R, -bx, 0, bx, H);
        ctx.drawImage(this.cv, (W - bx * 2) * R, 0, bx * R, H * R, -W, 0, bx, H);
        ctx.restore();
      }
    } else {
      ctx.drawImage(this.bg, sx, sy);
      if (this.gray > 0) { ctx.fillStyle = `rgba(40,34,60,${0.35 * this.gray})`; ctx.fillRect(0, 0, W, H); }
    }
    if (this.dim > 0.01) { ctx.fillStyle = `rgba(8,6,20,${this.dim})`; ctx.fillRect(0, 0, W, H); }
    // 角色腳下的影子：讓角色從背景裡浮出來（尤其是跟草地同色系的）
    const shadow = (x, rx) => { ctx.fillStyle = "rgba(20,14,40,0.32)"; ctx.fillRect(Math.round(x - rx) + sx, GROUND - 1 + sy, rx * 2, 2); ctx.fillRect(Math.round(x - rx + 2) + sx, GROUND + 1 + sy, rx * 2 - 4, 1); };
    for (const [x, rx] of this.feet(pet)) shadow(x, rx);
    this.drawSlime(sx, sy);
    const big = (c, x, y, ox, oy, k = CS) => ctx.drawImage(c, x - ox * k + sx, y - oy * k + sy, c.width * k, c.height * k);
    // 寵物（企劃書 8b.1）：站在主角左後方、比主角遠一點（小一號），放魔法時跳一下
    if (pet) big(pet.canvas, petX(pet), GROUND, pet.ox, pet.oy, PET_K);
    if (this.hero) big(this.hero.canvas, PX + (this.heroDx ?? 0), GROUND, this.hero.ox, this.hero.oy, HK);
    const [pg, gx, gy] = this.pageLook(pet); big(pg.canvas, gx, gy, pg.ox, pg.oy, pg.k);
    // 程式畫的怪物（墨水滴、歪瓣花、墨水大王）：被淨化、被打中時是 hurt 姿勢
    if (!L) return;
    const { sp, x: mx } = L, kx = L.k * L.kx, ky = L.k * L.ky, drawM = (c) => ctx.drawImage(c, mx - sp.ox * kx + sx, GROUND - sp.oy * ky + sy, c.width * kx, c.height * ky);
    if (m.phase2) {      // 王變身（第二階段）：外面一圈一閃一閃的紫色光暈
      ctx.globalAlpha = (0.35 + 0.25 * Math.sin(this.t * 6)) * m.alpha;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) big(tintOf(sp.canvas, "#b483ff"), mx + dx, GROUND + dy, sp.ox, sp.oy, L.k);
    }
    ctx.globalAlpha = m.alpha;
    if (L.white < 1) drawM(sp.canvas);
    if (L.white > 0) { ctx.globalAlpha = L.white * m.alpha; drawM(whiteOf(sp.canvas)); }      // 被打中閃白；散開時整個是白色剪影
    else if (L.tint) { ctx.globalAlpha = L.tint[1] * m.alpha; drawM(tintOf(sp.canvas, L.tint[0])); }      // 染上屬性色（燒紅、結霜、觸電…）慢慢退掉
    ctx.globalAlpha = 1;
  }

  /** 血條列成一塊一塊 [x, y, 寬, 高, 顏色, 不透明]：顯示卡和一般畫布用同一份 */
  hpBar(cx, y, m) {
    // 2026-11-26 使用者：不寫數字、掉血要有特效。2026-12-23 使用者：「像遊戲那樣，看得到扣多少」→ 紅色一截一截掉，掉的那截變亮金色留著，停一下再縮掉（節奏在 hpdrain.js）
    const w = BAR[0], h = BAR[1], hit = Math.max(0, m.barHit ?? 0), fade = m.barOut > 0 ? m.barOut / 0.2 : 1, out = [], put = (x, y, w, h, c, a = 1) => out.push([x, y, w, h, c, a * m.alpha * fade]);
    const x = Math.round(cx - w / 2 + (hit > 0 && this.opt.shake ? (Math.random() - 0.5) * 3 * (hit / 0.12) : 0)), draining = this.drain?.m === m && this.drain.on && !this.drain.done;
    const part = (v) => (v <= 0 ? 0 : Math.max(1, Math.round((w * v) / m.maxHp))), fw = part(m.hpShow ?? m.hp), lw = part(m.hpLag ?? m.hp), low = !draining && fw < w * 0.3 && Math.floor(this.t * 6) % 2 === 0;
    put(x - 1, y - 1, w + 2, h + 2, "#11102e"); put(x, y, w, h, "#3a3058");
    if (lw > fw) { put(x + fw, y, lw - fw, h, hit > 0.05 ? "#ffffff" : "#ffcf4a"); if (hit <= 0.05) put(x + fw, y, lw - fw, 2, "#fff0b0"); put(x + lw - 1, y, 1, h, "#ffffff"); }      // 扣掉的那截：先閃白，再變亮金色
    put(x, y, fw, h, low ? "#ff9a3c" : "#e8405e"); put(x, y, fw, 2, low ? "#ffd08a" : "#ff8aa0"); put(x, y + h - 1, fw, 1, "#b02848");
    if (lw > fw) put(x + fw - (fw ? 1 : 0), y - 2, 1, h + 4, "#ffffff", hit > 0.05 ? 1 : 0.55);      // 斷口的亮線
    // 碎片：紅、亮紅、金三種，往上噴一點再掉下去，快消失時一閃一閃
    const CC = ["#e8405e", "#ff8aa0", "#ffe27a"];
    for (const c of m.chips ?? []) { if (c.t > c.life * 0.7 && Math.floor(c.t * 30) % 2) continue; put(Math.round(c.x) - 1, Math.round(c.y) - 1, c.s + 2, c.s + 2, "#11102e"); put(Math.round(c.x), Math.round(c.y), c.s, c.s, CC[c.c]); }
    return out;
  }
  plainBar(bar) { const { ctx } = this; for (const [x, y, w, h, c, a] of bar) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); } ctx.globalAlpha = 1; }
  /** 血條的上緣（頭頂再上去一點） */
  barTop(m) { return Math.round(GROUND - (HEAD[m?.kind] ?? 42) * scaleOf(m?.kind) - 6 - BAR[1]); }
  /** 特效還擋著嗎（0 沒擋～1 整個擋住）：蓋住血條和數字的位置，或整團還沒縮到最大時的一半（最多等到 soft 秒，不然結冰、大樹這種會留著的要等很久） */
  covered(m) {
    const D = this.drain, V = this.view; if (!m || !D || !V?.busy) return 0;
    const top = this.barTop(m), all = V.cover(m.x - 46, GROUND - 110, 92, 110); D.peak = Math.max(D.peak ?? 0, all); if (all > D.peak * 0.5 && D.t < D.soft) return 1;
    return m.boss ? V.cover(m.x - 30, GROUND - this.body(m).h, 60, 34) : V.cover(m.x - BAR[0] / 2 - 2, top - 14, BAR[0] + 40, BAR[1] + 16);
  }

  /** 傷害（2026-12-23 使用者：「特效圖層要放到最上面」「血條要看得到扣多少」）：打中那一刻只演特效，煙散開、看得到血條了才開始扣——
   *  數字一段一段跳、血條一截一截掉（節奏在 hpdrain.js），打倒的等血條空了才散開。kind：hit 一般、crit 暴擊、heal 補血。
   *  onSeg(0～1)：這一下扣到幾分之幾；王的血條在網頁上，跟著縮。battle.js 等 settled() 才出下一題 */
  damage(n, kind = "hit", hits = 1, onSeg = null) {
    const m = this.monster, x0 = m ? m.x : 270; this.drain?.finish();
    if (kind === "heal") { this.pops.push(new DmgNumber(`+${n}`, x0 + 18, GROUND - Math.min(60, (HEAD[m?.kind] ?? 42) * scaleOf(m?.kind)) * 0.45, kind)); return; }
    // 打中那一下先讓特效自己演：越大的招式等越久，最多等到真的散開（火的煙最久，大約 1.3 秒）
    const T = this.castTier ?? 1, parts = splitDamage(n, hits), boss = !!m?.boss;
    const D = (this.drain = Object.assign(new HpDrain(parts, this.view?.busy ? { min: T > 4 ? 0.75 : 0.42, max: 1.35, speed: this.opt.shortMagic ? 1.6 : 1 } : { min: 0.4, max: 0.4 }), { m, from: m?.hpShow ?? (m?.hp ?? 0) + n, to: m?.hp ?? 0, soft: T > 4 ? 1.35 : T > 3 ? 1.1 : 0.85 }));
    // 數字：前面幾段小小的排在血條上面，最後一下是總共扣多少（-60），大大的接在血條右邊；王的血條在畫面右上角，數字就在身體上
    const small = parts.slice(0, -1), gap = Math.max(1, ...small.map((v) => String(v).length)) * 12 + 4, cols = Math.min(4, small.length), top = boss ? GROUND - this.body(m).h * 0.62 : this.barTop(m) - 17;
    const spot = (i) => { const r = Math.floor(i / cols), k = Math.min(cols, small.length - r * cols); return [((i % cols) - (k - 1) / 2) * gap, -r * 17]; };
    D.onHit = (v, i, last, a, b) => {
      if (last) this.pops.push(new DmgNumber(`-${n}`, boss ? x0 : x0 + BAR[0] / 2 + 5, boss ? top - Math.ceil(small.length / Math.max(1, cols)) * 17 - 13 : top + 11, kind === "crit" ? "crit" : "hit", boss ? "center" : "left"));
      else { const [dx, dy] = spot(i); this.pops.push(new DmgNumber(String(v), x0 + dx, top + dy, "seg")); } onSeg?.(b);
      if (!m) return; m.barHit = 0.12; if (last) m.whiteT = 0.09; m.flinch = Math.max(m.flinch ?? 0, 0.4);      // 只有最後一下閃白，不要一直閃
      // 扣血那一段碎成小方塊往下掉（2026-12-01 使用者：補上血條扣除的特效）
      if (m.maxHp && !m.boss && !reduced()) {
        const L = m.x - BAR[0] / 2, x = (f) => L + (BAR[0] * Math.max(0, D.from + (D.to - D.from) * f)) / m.maxHp, n = Math.max(2, Math.min(7, Math.round((x(a) - x(b)) / 3)));
        for (let j = 0; j < n; j++) (m.chips ??= []).push({ x: x(b) + (x(a) - x(b)) * ((j + Math.random()) / n), y: this.barTop(m) + Math.random() * 4, vx: -6 + Math.random() * 20, vy: -20 - Math.random() * 24, life: 0.4 + Math.random() * 0.25, t: 0, s: Math.random() < 0.4 ? 3 : 2, c: j % 3 });
      }
      if (this.view) return;
      m.kb = Math.max(m.kb ?? 0, 6); if (last) this.shake = Math.max(this.shake, 5);      // 舊畫法沒有打中的爆炸：每一段再推一下、噴火花
      this.addFx(FX.hitSpark, { x: x0 + Math.random() * 12, y: GROUND - 14 - Math.random() * 20, speed: 2.2, opts: { palette: rampOf(ATTRS[this.attr].color).concat("#ffffff"), height: 12, seed: i + 2 } });
    };
    D.onEnd = () => { if (m?.held) this.dissolve(m); };
  }
  /** 扣血演完（沒打倒：數字跳完；打倒：散開了；王：開始散開）才 resolve */
  settled() { return new Promise((res) => this.waiters.push(res)); }
  get calm() { const D = this.drain, m = this.monster; if (D && !D.free) return false; if (m?.held) return false; return !(m && D?.m === m && m.state === "die" && !m.boss) || (m.melt ? m.melt.fx.c.t > MON_TIME.gone - 0.08 : m.t > m.dieAt + 0.24); }

  /** 恢復色彩：灰色慢慢退掉（打倒王時）；新的散開等王炸開那一刻才開始。then：開始的時候叫一次（音效） */
  restoreColor(then = null) { const go = () => { this.grayTo = 0; then?.(); }; if (this.monster?.melt) this.at(MON_TIME.meltBoss, go); else go(); }

  /** 數學變魔法：算式變成光球、光球飛向怪物。回傳 Promise（光球出手時 resolve） */
  mathMagic(math) {
    const m = this.monster;
    // 目標座標換成演出版面自己的座標（版面整塊位移了 MAGIC_OX、MAGIC_OY）
    this.magic = new MathMagic(ATTRS[this.attr]?.color ?? "#8a7cff", [(m ? m.x : 270) - MAGIC_OX, GROUND - 15 - MAGIC_OY], [MAGIC_OX, MAGIC_OY]);
    this.castT = 0;
    this.dimTo = 0.3; this.dimHold = 9;
    const run = this.magic.start(math);
    if (this.opt.shortMagic) this.magic.speed = 2.5;   // 設定：簡短演出
    return run.then(() => { this.dimHold = 0; });
  }

  /** 頁頁的表情：talk 說話、happy 開心、worried 擔心，維持 sec 秒後回到待機 */
  setPage(pose, sec = 1.2) {
    // 開心、擔心的表情還在的時候，說話不蓋掉它（頁頁會帶著那個表情說話）
    if (pose === "talk" && this.t < this.pageUntil && (this.pagePose === "happy" || this.pagePose === "worried")) return;
    this.pagePose = pose; this.pageUntil = this.t + sec;
  }

  /** 程式畫的角色、怪物某個姿勢、某一格的圖（快取） */
  sprite(name, pose, t) {
    const S = SPRITES[name], n = Math.floor((((t % S.loop) + S.loop) % S.loop) * 12);
    const form = name === "page" ? this.extra.pageForm ?? 0 : 0;      // 頁頁的樣子（萬題之書恢復幾章）
    const key = `${name}:${pose}:${n}:${form}`;
    let c = this.heroCache.get(key);
    if (!c) {
      const f = S.fn(pose, n / 12, form);
      const canvas = document.createElement("canvas"), px = new Uint32Array(f.px.buffer.slice(0));      // px 留著給顯示卡那張畫布用
      canvas.width = f.w; canvas.height = f.h;
      canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px.buffer), f.w, f.h), 0, 0);
      c = { canvas, px, w: f.w, h: f.h, ox: f.ox, oy: f.oy, k: f.k ?? CS };
      this.heroCache.set(key, c);
    }
    return c;
  }

  /** 寵物放魔法：cast 姿勢從第 0 格放一次（12 格＝1 秒：蓄力、跳起、屬性特效、落地） */
  petCast() { this.petCastAt = this.t; }
  /** 寵物開心（連擊每 5 下、打倒墨水怪、打贏）：happy 姿勢放兩輪；正在放魔法的話放完魔法優先 */
  petHappy() { this.petHappyAt = this.t; }
  /** 寵物這一格的圖（12 格／秒）；top＝頭頂比腳底高幾格、bw＝身體寬（都從原圖算，特效飄上去頁頁不會跟著跳、影子不會變大）。
   *  待機用連續的時間（不取 48 格的餘數）：火星、雪花、雷球繞圈的週期不是都整除 48，取餘數每 4 秒會跳一下。
   *  所以不快取每一格，只留一張畫布，換格時重畫一次（一隻寵物、每秒 12 次，很便宜）。 */
  petSprite() {
    const { id, form } = this.extra.pet, ct = this.t - (this.petCastAt ?? -9);
    const cast = ct >= 0 && ct < PET_LOOP.cast;
    const ht = this.t - (this.petHappyAt ?? -9), happy = !cast && ht >= 0 && ht < PET_LOOP.happy * 2;
    const pose = cast ? "cast" : happy ? "happy" : "idle";
    const f12 = cast ? Math.floor(ct * 12) : happy ? Math.floor(ht * 12) % Math.round(PET_LOOP.happy * 12) : Math.floor(this.t * 12);
    const key = `${id}:${form}:${pose}:${f12}`;
    let c = this.petCv;
    if (!c || c.id !== id || c.form !== form) {
      const box = petBox(id, form), canvas = document.createElement("canvas");
      c = this.petCv = { id, form, key: "", canvas, g: canvas.getContext("2d"), top: box.top, bw: box.bw, ox: 0, oy: 0, dyn: "pet" };
    }
    if (c.key !== key) {
      const f = petFrame(id, form, pose, f12 / 12);
      if (c.canvas.width !== f.w || c.canvas.height !== f.h) { c.canvas.width = f.w; c.canvas.height = f.h; }
      c.px = new Uint32Array(f.px.buffer.slice(0)); c.w = f.w; c.h = f.h;
      c.g.putImageData(new ImageData(new Uint8ClampedArray(c.px.buffer), f.w, f.h), 0, 0);
      c.key = key; c.ox = f.ox; c.oy = f.oy;
    }
    return c;
  }

  /** 主角某個姿勢、某一格的圖（12 格／秒，畫過就快取） */
  heroSprite(pose, t) {
    const n = Math.floor(t * 12) % (HERO_LOOP[pose] ?? 1);
    const key = `${pose}:${n}`;
    let c = this.heroCache.get(key);
    if (!c) {
      const f = heroFrame(this.look ?? "girl", pose, (n + 0.01) / 12, ATTRS[this.attr]?.color ?? "#8a7cff");
      const canvas = document.createElement("canvas"), px = new Uint32Array(f.px.buffer.slice(0));
      canvas.width = f.w; canvas.height = f.h;
      canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px.buffer), f.w, f.h), 0, 0);
      c = { canvas, px, w: f.w, h: f.h, ox: f.ox, oy: f.oy, glow: f.glow };
      this.heroCache.set(key, c);
    }
    return c;
  }

  /** 題目要掛在怪物頭上：回傳怪物頭頂在畫布上的位置（0～1） */
  monsterHead() {
    const m = this.monster;
    if (!m) return null;
    return { x: m.x / W, y: Math.max(26, GROUND - (HEAD[m.kind] ?? 42) * scaleOf(m.kind)) / H };
  }
}

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function mix(a, b, k) {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
// 一張角色圖的白色剪影（被打中閃白用），畫過就記起來
const whiteCache = new WeakMap();
function whiteOf(c) {
  let w = whiteCache.get(c);
  if (!w) { w = document.createElement("canvas"); w.width = c.width; w.height = c.height; const x = w.getContext("2d"); x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#ffffff"; x.fillRect(0, 0, w.width, w.height); whiteCache.set(c, w); }
  return w;
}
const tintCache = new Map();
function tintOf(c, col) {
  let byCol = tintCache.get(c); if (!byCol) { byCol = {}; tintCache.set(c, byCol); }
  if (!byCol[col]) { const w = document.createElement("canvas"); w.width = c.width; w.height = c.height; const x = w.getContext("2d"); x.drawImage(c, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, w.width, w.height); byCol[col] = w; }
  return byCol[col];
}
function rampOf(c) { return [mix(c, "#000000", 0.85), mix(c, "#000000", 0.6), mix(c, "#000000", 0.3), c, mix(c, "#ffffff", 0.4), mix(c, "#ffffff", 0.75), "#ffffff"]; }

// 傷害數字：先放大彈出、往右上跳再落下、最後淡掉；暴擊是金色、比較大，補血是綠色往上飄
const DMG_COLOR = { hit: ["#ffd23f", "#5a1a08"], crit: ["#ff6a3c", "#2a0800"], heal: ["#9df0b0", "#0e4a22"], block: ["#bfe0ff", "#14306a"] };   // 跟答案數字（白色、頭上）分開：傷害是黃／橘紅、在身體旁邊
class DmgNumber {
  /** kind：seg 多段的其中一段（小）、hit／crit 這一下總共扣多少（大）、heal 補血 */
  constructor(text, x, y, kind, align = "center") { Object.assign(this, { text, x, y, kind, align, t: 0 }); }
  update(dt) { this.t += dt; }
  get done() { return this.t > 0.95; }
  /** 跳出來、往上浮一點停住、淡掉（不往下掉：下面是血條，要看得清楚） */
  draw(p) {
    p.place(0, 0, false, 0);
    const u = this.t, crit = this.kind === "crit", e = 1 - Math.min(1, u / 0.3), size = this.kind === "seg" || this.kind === "heal" || this.text.length > 4 ? 2 : 3;
    const k = size + (u < 0.07 ? 1 : 0);      // 跳出來那一下大一號
    const x = this.x, y = this.kind === "heal" ? this.y - 26 * u : this.y - 4 * (1 - e * e) - 2 * u;
    const a = u > 0.68 ? Math.max(0, 1 - (u - 0.68) / 0.27) : 1;
    const [c, o] = DMG_COLOR[this.kind] ?? DMG_COLOR.hit;
    p.text(this.text, x, y, pfHex(c), { font: "big", scale: k, align: this.align, outline: pfHex(o), a });
    if (crit) p.glow(this.align === "left" ? x + p.measure(this.text, { font: "big", scale: size })[0] / 2 : x, y + 10, 18, pfHex("#ff7a2f"), 0.5 * a);
  }
}
