// 戰場的顯示卡畫布（2026-12-23）：近景、人物、新的魔法和光都畫在這一張（WebGL），夾在天空和 stage.js 原本那張 2D 畫布中間。
//   天空（花園）　　　還是網頁那一層，會動的雲海照舊；這裡只在上面壓暗、加光
//   遠景牆面（其他區）整張搬進來畫，光才照得到書架、齒輪
//   怪物的血條也在這張：平常在特效下面，開始扣血時提到最上面（lift）
//   傷害數字、算式光球、還沒換新的舊特效：照舊畫在上面那張 2D 畫布（數字等特效散開才出來，不會蓋住特效）
// 裝置不能用 WebGL、或顯示卡半路斷線：openView 回傳 null／ok 變 false，stage.js 用原本的 2D 畫法和舊特效，照樣能玩。
import { Light, SPELLS, ULTS, MONSTER, defOf, MARK, primeSteps, warm } from "../../fx/battle/index.js";
import { Layer, S as CELL } from "../../fx/battle/core.js";

// 使用者看過、說可以的屬性才放進來；做好但還沒看過的，網址加 ?newfx 才會用（tools/battle-live.mjs 會自己加）
const READY = new Set(["fire", "water", "ice", "forest", "thunder"]), TRY = new URLSearchParams(location.search).has("newfx");
/** 這個屬性的招式換成新的了嗎（沒有就用 spells.js 的舊特效） */
export const hasNew = (attr) => !!SPELLS[attr] && (TRY || READY.has(attr));
/** 這個屬性的大招換成新的了嗎（五個都換了，2026-12-23 使用者：「可以了推上吧」） */
export const hasNewUlt = (attr) => !!ULTS[attr] && hasNew(attr);

/** 怪物自己的特效（散開、攻擊、出場…，fx/battle/monster.js）換新的了嗎：使用者看過說可以就改成 true，之前網址加 ?newfx 才看得到 */
const MON_READY = false;
export const hasMon = () => TRY || MON_READY;

// 遠景受光多少：花園的天空很遠；室內是牆，照得到
const WALL = { garden: 0.14, greenhouse: 0.26, library: 0.4, clock: 0.4, vault: 0.4 };

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** 跟 style.css 的 .bghd 濾鏡一樣的算法（brightness、saturate、contrast 照順序），烤進圖裡 */
function tone(g, w, h, { bright = 1, sat = 1, con = 1, haze = false }) {
  const d = g.getImageData(0, 0, w, h), a = d.data, order = haze ? [["s"], ["b"], ["c"]] : [["b"], ["s"]];
  for (let y = 0; y < h; y++) {
    const u = y / h, z = haze ? (u < 0.55 ? 0.22 + (0.08 - 0.22) * (u / 0.55) : u < 0.62 ? 0.08 * (1 - (u - 0.55) / 0.07) : 0) : 0;      // .art::before 那層薄霧
    for (let i = y * w * 4, e = i + w * 4; i < e; i += 4) {
      if (!a[i + 3]) continue; let r = a[i], v = a[i + 1], b = a[i + 2];
      for (const [k] of order) {
        if (k === "b") { r = Math.min(255, r * bright); v = Math.min(255, v * bright); b = Math.min(255, b * bright); }
        else if (k === "s") { const l = 0.213 * r + 0.715 * v + 0.072 * b; r = Math.max(0, Math.min(255, l + (r - l) * sat)); v = Math.max(0, Math.min(255, l + (v - l) * sat)); b = Math.max(0, Math.min(255, l + (b - l) * sat)); }
        else { r = (r - 127.5) * con + 127.5; v = (v - 127.5) * con + 127.5; b = (b - 127.5) * con + 127.5; }
      }
      a[i] = r + (225 - r) * z; a[i + 1] = v + (233 - v) * z; a[i + 2] = b + (245 - b) * z;
    }
  }
  g.putImageData(d, 0, 0);
}
const made = new Map();
/** 一個區域的兩張：far 遠景（花園沒有）、near 中景＋地面。版面跟 stage.js 的 mountHD 一樣：水平置中、左右一直接下去 */
function layersOf(A, W, H) {
  const key = `${A.kind}:${W}`; if (made.has(key)) return made.get(key);
  const row = (g, im, y) => { for (let x = Math.round((W - im.naturalWidth) / 2) % im.naturalWidth - im.naturalWidth; x < W; x += im.naturalWidth) g.drawImage(im, x, y); };
  const near = sheet(W, H), g = near.getContext("2d", { willReadFrequently: true }); row(g, A.mid, A.groundTop + A.midSink - A.mid.naturalHeight); tone(g, W, H, { bright: 0.9, sat: 0.7 });
  row(g, A.ground, A.groundTop); for (let y = A.groundTop + A.ground.naturalHeight; y < H; y += 16) for (let x = Math.round((W - A.ground.naturalWidth) / 2) % A.ground.naturalWidth - A.ground.naturalWidth; x < W; x += A.ground.naturalWidth) g.drawImage(A.ground, 0, A.ground.naturalHeight - 16, A.ground.naturalWidth, 16, x, y, A.ground.naturalWidth, 16);
  let far = null; if (A.kind !== "garden") { far = sheet(W, H); const f = far.getContext("2d", { willReadFrequently: true }); f.drawImage(A.back, Math.round((W - A.back.naturalWidth) / 2), 0); tone(f, W, H, { sat: 0.6, bright: 1.03, con: 0.9, haze: true }); }
  const out = { near, far }; made.set(key, out); if (made.size > 4) made.delete(made.keys().next().value); return out;
}

// 整個遊戲共用一張：編譯顯示卡程式要時間，而且開太多張瀏覽器會把舊的收掉
let shared = null;
function screen(W, H, R) {
  if (shared?.lost) shared = null;
  if (shared) { shared.L.resize(W, H); return shared; }
  const cv = document.createElement("canvas"); cv.className = "stage gl"; cv.setAttribute("aria-hidden", "true");
  const me = (shared = { cv, L: new Light(cv, W, H, R, { over: true }), lost: false, hot: new Set() });
  cv.addEventListener("webglcontextlost", () => { me.lost = true; }); return me;
}

/** 開戰場畫布；不能用就回傳 null。over＝要疊在哪張畫布下面、box＝背景那一塊、A＝這一區的圖 */
export function openView(over, box, A, W, H, R) {
  if (!A?.hd || !A.pixel || new URLSearchParams(location.search).has("no3d")) return null;      // ?no3d：開發用，強迫走舊畫法
  try { return new View(over, box, A, W, H, R); } catch (e) { console.info("戰鬥畫面用一般畫法：", e.message); return null; }
}

class View {
  constructor(over, box, A, W, H, R) {
    const G = screen(W, H, R), { near, far } = layersOf(A, W, H); Object.assign(this, { G, L: G.L, cv: G.cv, box, W, H, casts: [], clock: 0, liveAt: -1 });
    this.L.scene(far, near, WALL[A.kind] ?? 0.3, 1); this.L.gray = 0; this.L.live(sheet(1, 1)); this.cv.style.transform = "";
    this.back = new Layer(this.L.w, this.L.h); this.front = new Layer(this.L.w, this.L.h); this.bits = sheet(W, H); this.bg = this.bits.getContext("2d", { willReadFrequently: true });
    over.before(this.cv); box.classList.add("gl"); if (far) box.classList.add("glall");
  }
  get ok() { return !this.G.lost; }
  /** 不用了（顯示卡斷線）：把原本的背景還回去；放到一半的招式直接當作打中，戰鬥才不會卡在那裡等 */
  close() { const left = this.casts.filter((q) => !q.done); this.box.classList.remove("gl", "glall"); this.cv.remove(); this.casts = []; for (const q of left) { q.onRelease?.(); q.onHit?.(); } }

  /** 開打前的暖機：站著等答案的時候每一格做一小步，同一個屬性整個遊戲只做一次 */
  warmUp(attr, place) { if (!hasNew(attr) || this.G.hot.has(attr)) return; this.G.hot.add(attr); warm(); this.heat = primeSteps(this.L, attr, { W: this.W, H: this.H, ...place, back: new Layer(this.L.w, this.L.h), front: new Layer(this.L.w, this.L.h) }, [], hasNewUlt(attr) ? [1, 4, 5] : [1, 4]); }

  /** 放一招；tier 1～4、5＝大招。place＝舞台的數字（fx/battle/parts.js 的 Cast）。回傳的物件：hit 第幾秒打中、onRelease 出手、onHit 打中
   *  wait 幾秒後才開始；minor＝組合技的副屬性，畫面的氣氛聽主招的 */
  cast(attr, tier, place, { wait = 0, minor = false } = {}) {
    const fx = defOf(attr, Math.max(1, Math.min(5, tier))).make({ W: this.W, H: this.H, ...place, back: this.back, front: this.front });
    const q = { fx, attr, wait, minor, stop: true, hit: fx.hit, onRelease: null, onHit: null }; this.casts.push(q); if (this.casts.length > 3) this.casts.shift(); return q;
  }
  /** 怪物自己的特效：melt 散開、meltBoss 王散開、hurt 攻擊、rise 出場、sink 縮回。place 多給 sp 怪物的圖、sk 一格多大 */
  play(kind, place) {
    const fx = MONSTER[kind].make({ W: this.W, H: this.H, ...place, back: this.back, front: this.front }), q = { fx, attr: null, wait: 0, minor: false, small: kind !== "meltBoss", stop: kind === "hurt" || kind === "meltBoss", hit: fx.hit, onRelease: null, onHit: null };
    this.casts.push(q); if (this.casts.length > 5) this.casts.shift(); return q;
  }
  /** 某一招第幾秒打中 */
  hitOf(attr, tier) { return defOf(attr, tier)?.hit; }
  /** 主招（最新、不是副屬性的那一個；都放完了就是剩下的那個） */
  get main() { for (let i = this.casts.length - 1; i >= 0; i--) if (!this.casts[i].minor) return this.casts[i]; return this.casts[this.casts.length - 1]; }
  /** 正在放招（或煙還沒散） */
  get busy() { return this.casts.length > 0; }
  /** 正在放大場面的招式（這時候天空的雲停一下，省力氣）；怪物出場、攻擊這種小的不算 */
  get heavy() { return this.casts.some((q) => !q.small); }
  /** 最新的那一招；打中之後幾秒（還沒打中是負的，沒有招式回傳 null） */
  get since() { const q = this.main; return q ? q.fx.c.t - q.hit : null; }

  /** 前面那層特效蓋住這一塊多少（0～1，舞台座標） */
  cover(x, y, w, h) {
    const F = this.front, b = F.b; let n = 0, all = 0; if (F.y1 < F.y0) return 0;
    for (let j = Math.floor(y * CELL); j < (y + h) * CELL; j++) for (let i = Math.floor(x * CELL); i < (x + w) * CELL; i++) { all++; if (i < 0 || j < 0 || i >= F.w || j >= F.h) continue; const k = (j * F.w + i) * 4; if (b[k] || b[k + 1]) n++; }
    return all ? n / all : 0;
  }

  update(dt) {
    this.clock += dt; if (this.heat && !this.busy && this.clock > 0.5 && this.heat.next().done) this.heat = null;
    for (const q of this.casts) {
      if (q.wait > 0) { q.wait -= dt; continue; }
      const { fx } = q, c = fx.c, n = Math.max(1, Math.ceil(dt / (Math.abs(c.t + dt - q.hit) < 0.07 ? 0.005 : 0.012)));
      // 一小步一小步走（打中前後走細一點）；打中那一下時間變慢＝定格（使用者看過的試看頁就是這樣）
      for (let i = 0; i < n; i++) { const u = c.t - q.hit; fx.update((dt / n) * (q.stop && u > 0.012 && u < 0.03 ? 0.14 : 1)); if (c.released && !q.out) { q.out = true; q.onRelease?.(); } if (c.t >= q.hit && !q.done) { q.done = true; q.onHit?.(); } }
    }
    this.casts = this.casts.filter((q) => q.fx.c.t < q.fx.life + 0.03);
  }

  /** 這一格要晃幾格（設定關掉晃動時外面不要用） */
  shake() { let x = 0, y = 0; for (const q of this.casts) { const [a, b] = q.fx.c.shaking(this.clock); if (Math.abs(a) > Math.abs(x)) [x, y] = [a, b]; } return [x, y]; }

  /** 畫一格。gray 墨水灰、dim 舊特效的壓暗 0～1、actors／shades 見 Light.render、tip 杖頭的光 { x, y, c }、soft 設定「閃光減弱」、ambience 場景的小動態 */
  draw({ gray = 0, dim = 0, actors, shades, rects = [], lift = false, shake = [0, 0], tip = null, soft = false, ambience = null }) {
    const { L, back, front } = this; L.gray = gray;
    if (ambience && this.clock - this.liveAt > (this.busy ? 1 / 16 : 1 / 31)) { this.liveAt = this.clock; this.bg.clearRect(0, 0, this.W, this.H); ambience.draw(this.bg, 0, 0, gray); L.live(this.bits); }
    const d = 1 - dim, base = { actors, shades, rects, lift, shake, who: [1, 1, 1] }, glow = tip ? [{ x: tip.x, y: tip.y, z: 13, r: 30, i: tip.i, c: tip.c }] : [];
    if (!this.busy) { L.render({ ...base, amb: [d, d, d], lights: glow }); return; }
    back.clear(); front.clear(); let amb = [d, d, d], lights = [], waves = []; const who = [1, 1, 1];
    for (const q of this.casts) { if (q.wait > 0) continue; q.fx.draw(); const c = q.fx.c; amb = amb.map((v, i) => Math.min(v, c.amb[i])); who.forEach((v, i) => (who[i] = Math.min(v, c.amb[i]))); lights.push(...c.lights); waves.push(...c.waves); }
    const top = this.main.fx.c; let look = top.look; if (soft) look = { ...look, bloom: (look.bloom ?? 0.6) * 0.6, wide: 0, shafts: (look.shafts ?? 0) * 0.5 };
    lights = lights.sort((a, b) => b.i * b.r - a.i * a.r).slice(0, 4); if (soft) lights = lights.map((q) => ({ ...q, i: q.i * 0.8 })); if (lights.length < 4) lights.push(...glow);
    L.render({ ...base, amb, who, lights, back, front, waves: waves.slice(-3), look, tint: top.tint });
  }
}
export { MARK };
