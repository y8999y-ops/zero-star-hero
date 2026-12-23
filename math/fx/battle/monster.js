// 墨水怪自己的特效（2026-12-24 使用者：「怪物攻擊和怪物散開的新特效」→「開始做」）。
//   散開　　墨水殼裂開、光從裡面透出來 → 墨水潑開 → 身體一格一格變成數字的光往上飄 → 凝成靈感星，直直飛向主角
//   王散開　連爆三下、一次比一次亮 → 光全部吸進去 → 整個炸開，數字像噴泉
//   攻擊　　身前捲起一團墨水 → 衝過來 → 整片潑過主角，身上滴墨
//   出場　　地上冒出一灘墨水、鼓起來 → 潑開，怪物從裡面彈出來　　縮回　沉下去，留下漣漪和泡泡
// 碎塊和一格一格消失用的都是怪物自己的像素（Shell），所以每一種怪物散開都不一樣，不用一種一種畫。
// 規則一樣：東西是像素、光只寫進 lights；墨水是實體會往下掉，淨化的光往上飄。
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, noise, Rng, tones, nearest, RUNES } from "./core.js";
import { spellOf } from "./parts.js";
import { ball } from "./water.js";
import { THEME as THUNDER } from "./thunder.js";

// 墨水：跟墨水怪同一組顏色（黑外框、深紫身體、藍色反光）
const INKP = tones(["#11102e", "#241a45", "#372858", "#48387a", "#6a59bd", "#8a7ad8", "#92deff", "#b9a9f4", "#e4f6ff"]), LIQUID = { film: false, edge: [0, 0, 0], inner: [5, 2, 3] };
const base = { water: INKP, liquid: LIQUID, smoke: THUNDER.smoke, steady: true };
const GOLD = { ...base, elem: "gold", light: { warm: [255, 206, 122], hot: [255, 232, 186], deep: [255, 176, 84], floor: [255, 214, 140], k: 0.8 } };
const INKY = { ...base, elem: "ink", light: { warm: [132, 112, 255], hot: [186, 170, 255], deep: [92, 72, 220], floor: [120, 104, 240], k: 0.8 } };

// ── 怪物的動作：遊戲（src/battle/stage.js）和開發頁用同一份 ──
export const MON_TIME = { wind: 0.3, lunge: 0.1, hold: 0.07, back: 0.42, bulge: 0.3, up: 0.34, sink: 0.32, melt: 0.1, gone: 0.52, meltBoss: 1.16, goneBoss: 2.15 };
/** 撞主角三拍：往後縮（壓低）→ 衝（拉長）→ 撞到停一格（擠扁）→ 慢慢退回去。t 秒、home 原本站的地方、hitX 撞到的地方 */
export function bumpPose(t, home, hitX) {
  const { wind, lunge, hold, back } = MON_TIME;
  if (t < wind) { const u = out3(t / wind), q = Math.sin(t * 60) * 0.8 * u; return { x: home + 11 * u + q, kx: 1 + 0.12 * u, ky: 1 - 0.12 * u, done: false }; }
  if (t < wind + lunge) { const u = (t - wind) / lunge; return { x: home + 11 + (hitX - home - 11) * u * u, kx: 1.16, ky: 0.88, done: false }; }
  if (t < wind + lunge + hold) return { x: hitX, kx: 0.86, ky: 1.12, done: false };
  const u = clamp((t - wind - lunge - hold) / back); return { x: hitX + (home - hitX) * out3(u), kx: 1, ky: 1, done: u >= 1 };
}
/** 撞到的地方：主角前面；王比較胖，停遠一點 */
export const bumpTo = (px, boss) => px + 32 + (boss ? 40 : 0);
/** 冒出來：u 0～1，由扁到高、彈過頭一點再回來 */
export function risePose(u) { const v = clamp(u) - 1, e = 1 + 2.70158 * v * v * v + 1.70158 * v * v; return { kx: 1 + (1 - Math.min(1, e)) * 0.4, ky: Math.max(0.02, e) }; }
/** 沉下去：t 秒 */
export function sinkPose(t) { const u = clamp(t / MON_TIME.sink); return { kx: 1 + 0.4 * u, ky: Math.max(0.02, 1 - in2(u)) }; }

/** 怪物現在在哪、多大（不在了就用最後一次看到的） */
const who = (c) => { const m = c.mon?.(); if (m) c.seen = m; return c.seen ?? { x: c.hit[0] + 1, w: 34, h: 40 }; };
/** 多大一隻：墨水滴＝1、大王約 1.7 */
const sizeOf = (c) => clamp(who(c).h / 40, 0.85, 1.75);

// ── 怪物的外殼：從胸口裂開、一格一格消失 ──
export class Shell {
  /** sp 怪物的圖 {px,w,h,ox,oy}、k 一格多大、cracks 幾條裂縫 */
  constructor(sp, k = 0.75, seed = 1, cracks = 7) {
    const { px, w, h } = sp, G = new Rng(seed), on = []; let sx = 0, sy = 0; for (let i = 0; i < px.length; i++) if (px[i] >>> 24 > 127) { on.push(i); sx += i % w; sy += (i / w) | 0; }
    const n = Math.max(1, on.length); Object.assign(this, { sp, k, w, h, n: 0, cur: px.slice(), buf: [new Uint32Array(px.length), new Uint32Array(px.length)], flip: 0, img: null, cx: sx / n, cy: sy / n + h * 0.03 });
    this.lines = Array.from({ length: cracks }, (_, i) => this.crack(G, (i / cracks) * TAU + G.range(-0.3, 0.3)));
    // 哪一格先不見：從上面往下、裂縫旁邊的先，邊緣不整齊
    const v = new Float32Array(px.length); for (const i of on) { const x = i % w, y = (i / w) | 0; v[i] = 0.6 * (y / h) + 0.34 * noise(x * 0.15 + 3, y * 0.15 + 7, seed) + 0.1 * noise(x * 0.7, y * 0.7, seed + 1); }
    for (const L of this.lines) for (const [x, y] of L) for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const X = x + q, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) v[Y * w + X] -= 0.12; }
    const box = Array.from({ length: 200 }, () => []); for (const i of on) box[clamp(Math.floor(v[i] * 190) + 6, 0, 199)].push(i); this.on = Int32Array.from(box.flat());
  }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.cur[y * this.w + x] >>> 24 > 127; }
  /** 一條裂縫：從胸口一路彎彎曲曲走到身體外面；一格一格列出來 */
  crack(G, a) {
    const out = []; let x = this.cx, y = this.cy, b = a; for (let i = 0; i < 40; i++) { b += G.range(-0.7, 0.7); b = a + clamp(b - a, -0.8, 0.8); const len = G.range(2.5, 6), dx = Math.cos(b), dy = Math.sin(b); for (let j = 0; j < len; j++) { x += dx; y += dy; const X = Math.round(x), Y = Math.round(y); if (!this.inside(X, Y)) return out; const l = out[out.length - 1]; if (!l || l[0] !== X || l[1] !== Y) out.push([X, Y]); } } return out;
  }
  /** 第幾格在畫面上的哪裡（像素格）；x 怪物腳下、g 地面 */
  cell(x, y, mx, g) { return [Math.round((mx + (x + 0.5 - this.sp.ox) * this.k) * S - 0.5), Math.round((g + (y + 0.5 - this.sp.oy) * this.k) * S - 0.5)]; }
  /** 裂縫亮起來：k 走到第幾成、v 多亮（1～7） */
  glow(L, mx, g, k, v) { for (const C of this.lines) { const m = Math.ceil(C.length * k); for (let i = 0; i < m; i++) { const [x, y] = C[i]; if (!this.inside(x, y)) continue; const [X, Y] = this.cell(x, y, mx, g), q = i > m - 3 ? v - 1 : v; L.px(X, Y, q); if (i < C.length * 0.45) L.px(X + (i % 2), Y + 1 - (i % 2), q - 1); } } }
  /** 消失到第幾成；每不見一格叫一次 fn(格子 x, y, 原本的顏色) */
  peel(p, fn = null) { const { on, cur, w } = this, end = Math.floor(clamp(p) * on.length); for (; this.n < end; this.n++) { const i = on[this.n]; fn?.(i % w, (i / w) | 0, cur[i]); cur[i] = 0; this.img = null; } }
  /** 正要消失的那一圈：亮金色 */
  rim(L, mx, g, size = 0.045) { const { on, w } = this, end = Math.min(on.length, this.n + Math.ceil(on.length * size)); for (let j = this.n; j < end; j++) { const i = on[j], [X, Y] = this.cell(i % w, (i / w) | 0, mx, g), q = (j - this.n) / (end - this.n); L.px(X, Y, q < 0.35 ? 7 : q < 0.7 ? 6 : 5); } }
  /** 還剩下的身體（給人物那一層畫）；全部不見了回傳 null */
  sprite() { if (this.n >= this.on.length) return null; if (!this.img) { const b = this.buf[(this.flip ^= 1)]; b.set(this.cur); this.img = { ...this.sp, px: b, dyn: "melt" }; } return this.img; }
  /** 挖一塊下來當碎塊：[[dx, dy, 顏色編號]…]，外面一圈黑框 */
  chunk(G, r) {
    for (let t = 0; t < 12; t++) { const i = this.on[Math.floor(G.next() * this.on.length)], x0 = i % this.w, y0 = (i / this.w) | 0, C = new Map(); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (Math.hypot(x, y * 1.15) > r + G.range(-0.7, 0.4)) continue; const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const v = this.sp.px[Y * this.w + X]; if (v >>> 24 > 127) C.set(`${x},${y}`, [x, y, nearest(v)]); }
      if (C.size < r * r) continue; for (const [x, y] of [...C.values()]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = `${x + a},${y + b}`; if (!C.has(q)) C.set(q, [x + a, y + b, INKP[0]]); } return [...C.values()]; }
    return [[0, 0, INKP[3]]];
  }
}

// ── 墨水 ──
/** 墨水潑開：中間一團、一根一根甩出去（自己會拉細、斷掉）、墨滴。dir 往哪邊、fan 張多開 */
function burst(c, x, y, k = 1, { dir = -Math.PI / 2, fan = 2.9, fingers = 11, drops = 16, push = 4, speed = 1, low = 14, all = false } = {}) {
  const G = c.G, g = c.ground, bk = (i) => !all && i % 3 === 0; if (push) c.wave({ x, y: g, r0: 12 * k, r1: 125 * k, life: 0.42, push, i: 0.2 });
  for (let i = 0; i < 12; i++) { const a = G.range(0, TAU), v = G.range(40, 180) * k; c.water({ x: x + Math.cos(a) * 5 * k, y: Math.min(g - 4, y + Math.sin(a) * 5 * k), vx: Math.cos(a) * v + Math.cos(dir) * 70 * k, vy: Math.sin(a) * v * 0.8 + Math.sin(dir) * 40 * k, drag: 4.6, g: 180, r0: G.range(3.8, 6) * k, r1: G.range(4.8, 7.8) * k ** 0.8, grow: 4, life: G.range(0.2, 0.4), tone: G.pick([-1, -0.5, 0, 0.7, 1]), floor: g - 1, back: !all && i % 3 !== 0 }); }
  for (let f = 0; f < fingers; f++) {
    const q0 = fingers > 1 ? f / (fingers - 1) - 0.5 : 0, a = dir + q0 * fan + G.range(-0.12, 0.12), v = G.range(210, 360) * k ** 0.8 * speed * (1 - 0.4 * Math.abs(q0)) * (f % 2 ? 1 : 0.7), n = 8, tone = f % 2 ? 0.8 : -0.7, life = G.range(0.42, 0.72) * (0.8 + 0.2 * k), ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j < n; j++) { const q = j / (n - 1), s = 0.2 + 0.8 * q; c.water({ x: x + ca * 6 * k, y: Math.min(g - 3, y + sa * 6 * k), vx: ca * v * s, vy: sa * v * s, g: 560, drag: 1.3, r0: lerp(6.8, 3.2, q) * k ** 0.6, r1: lerp(2.4, G.range(0.9, 2.1), q) * k ** 0.6, life: life * lerp(0.6, G.range(0.62, 1.05), q), tone: j % 3 === 1 ? tone : tone * 0.3, floor: g + 1, back: bk(f) }); }
  }
  for (let i = 0; i < low * k; i++) { const s = i % 2 ? 1 : -1, v = G.range(80, 230) * k; c.water({ x: x + s * 7, y: g - 1, vx: s * v, vy: -G.range(10, 60), g: 320, drag: 2.8, r0: G.range(2.8, 4.2), r1: 1.4, life: G.range(0.26, 0.48), tone: G.range(-0.8, 0.8), floor: g + G.range(0, 3), back: bk(i) }); }
  for (let i = 0; i < drops; i++) { const a = dir + G.range(-fan / 2, fan / 2), v = G.range(130, 360) * k ** 0.7 * speed; c.drop({ x: x + Math.cos(a) * 10 * k, y: Math.min(g - 2, y + Math.sin(a) * 10 * k), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.6, 1.1) }); }
}
/** 地上一灘墨水：黑外框、深紫、上緣一道反光，邊緣會動。size(p) 給現在多大（格） */
function pool(c, x, size, life) {
  return c.add({ life, draw: (p) => {
    const L = c.back, rx = size(p) * S, ry = Math.max(1, rx * 0.17), cx = Math.round(x * S), cy = Math.round((c.ground + 2) * S); if (rx < 2) return; L.row(cy - Math.ceil(ry) - 1, cy + Math.ceil(ry) + 1);
    for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) { const e = 1 - (j / (ry + 0.4)) ** 2; if (e <= 0) continue; const w = rx * Math.sqrt(e), a = Math.round(-w * (0.9 + 0.2 * noise(j * 0.7 + 4, p.t * 3, 3))), b = Math.round(w * (0.9 + 0.2 * noise(j * 0.7 + 9, p.t * 3, 5))); for (let i = a; i <= b; i++) { const edge = i === a || i === b || Math.abs(j) > ry - 1; L.dot(cx + i, cy + j, INKP[edge ? 0 : j < -ry * 0.25 && i > a + 2 && i < a + (b - a) * 0.42 ? 5 : j > ry * 0.4 ? 1 : 2]); } }
  } });
}
/** 漣漪：貼地的一圈亮線往外 */
const ripple = (c, x, r0, r1, life, t = 0) => c.add({ life, t, draw: (p, u) => { const r = lerp(r0, r1, out2(u)) * S, Q = [], n = Math.max(12, Math.ceil(r * 0.6)), v = u < 0.35 ? 5 : u < 0.7 ? 4 : 3; for (let i = 0; i <= n; i++) { const b = (i / n) * TAU; Q.push([x * S + Math.cos(b) * r, (c.ground + 2) * S + Math.sin(b) * r * 0.16]); } c.back.path(Q, (q) => (noise(q * 13, u * 2, 6) > 0.3 ? v : 0)); } });

// ── 淨化的光 ──
/** 不見的那一格變成往上飄的光；rate 幾格飄一顆（其他的直接消失）、digits 幾顆裡有一個數字 */
const rise_ = (c, sh, mx, rate, digits, up = 1) => (x, y) => { const G = c.G; if (!G.chance(1 / rate)) return; const X = mx + (x + 0.5 - sh.sp.ox) * sh.k, Y = c.ground + (y + 0.5 - sh.sp.oy) * sh.k; if (G.chance(1 / digits)) c.rune({ x: X, y: Y, vx: G.range(-14, 14), vy: -G.range(34, 84) * up, drag: 0.7, life: G.range(0.6, 1.05), back: G.chance(0.3) }); else c.ember({ x: X, y: Y, vx: G.range(-20, 20), vy: -G.range(26, 104) * up, drag: 0.8, life: G.range(0.4, 1), s: G.pick([1, 1, 2]), sw: 60, back: G.chance(0.25) }); };
/** 碎塊：怪物自己身上掉下來的一塊；飛到一半變成金光散掉 */
function shard(c, sh, x, y, vx, vy, r = 2, life = 0.7) {
  const C = sh.chunk(c.G, r), G = c.G, cut = G.range(0.5, 0.75); let lit = false;
  return c.add({ x, y, vx, vy, g: 420, drag: 0.7, floor: c.ground - 1, life, tick: (p) => { const u = p.t / p.life; if (u > cut && !lit) { lit = true; for (let i = 0; i < r + 1; i++) c.ember({ x: p.x + G.range(-r, r), y: p.y + G.range(-r, r), vx: G.range(-16, 16), vy: -G.range(30, 80), drag: 0.8, life: G.range(0.35, 0.7), s: G.pick([1, 2]), sw: 50 }); } },
    draw: (p, u) => { const L = c.front, X = Math.round(p.x * S), Y = Math.round(p.y * S), turn = Math.floor(p.t * 11) & 3; if (u > cut) { const e = (u - cut) / (1 - cut); for (let i = 0; i < C.length; i++) if ((i * 37) % 100 > e * 118) L.px(X + C[i][0], Y + C[i][1] - Math.round(e * 5), e < 0.35 ? 6 : e < 0.7 ? 5 : 4); return; }
      for (const [a, b, q] of C) { const [m, n] = turn === 0 ? [a, b] : turn === 1 ? [-b, a] : turn === 2 ? [-a, -b] : [b, -a]; L.dot(X + m, Y + n, q); } } });
}
const STAR = ["......#......", ".....###.....", ".....###.....", "....#####....", "#############", ".###########.", "..#########..", "...#######...", "...#######...", "..#########..", "..####.####..", ".###.....###.", ".#.........#."].flatMap((r, y) => [...r].flatMap((q, x) => (q === "#" ? [[x - 6, y - 6]] : [])));
/** 靈感星：在 from 凝成一顆，停一下，直直飛到 to。t 幾秒後開始 */
function star(c, t, from, to, { hang = 0.2, fly = 0.3 } = {}) {
  const G = c.G; let here = false; const at = (p) => (p.t < hang ? [from[0], from[1] - 8 * out3(p.t / hang)] : c.line([from[0], from[1] - 8], to, in2((p.t - hang) / fly)));
  return c.add({ t: -t, life: hang + fly + 0.02, top: true,
    tick: (p) => { if (p.t < 0) return; const [x, y] = at(p); c.glowAt = [x, y, clamp(p.t / 0.08)]; if (p.t > hang) for (let i = 0; i < 2; i++) c.ember({ x: x + G.range(-3, 3), y: y + G.range(-3, 3), vx: G.range(10, 50), vy: G.range(-20, 20), drag: 2, life: G.range(0.2, 0.5), s: G.pick([1, 2]) }); if (p.t > hang + fly - 0.02 && !here) { here = true; c.glowAt = null; c.got = c.t; for (let i = 0; i < 18; i++) { const a = G.range(0, TAU), v = G.range(30, 120); c.ember({ x: to[0], y: to[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, drag: 2.4, life: G.range(0.3, 0.7), s: G.pick([1, 2]) }); } } },
    draw: (p) => { const [x, y] = at(p), X = Math.round(x * S), Y = Math.round(y * S), L = c.front, tiny = p.t < 0.06; if (tiny) { L.px(X, Y, 7); L.px(X - 1, Y, 6); L.px(X + 1, Y, 6); L.px(X, Y - 1, 6); L.px(X, Y + 1, 6); return; }
      for (const [i, j] of STAR) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.dot(X + i + a, Y + j + b, INKP[0]); for (const [i, j] of STAR) { const o = ((Y + j) * L.w + X + i) * 4; if (X + i >= 0 && X + i < L.w && Y + j >= 0 && Y + j < L.h) L.b[o] = L.b[o + 1] = L.b[o + 2] = 0; L.px(X + i, Y + j, i + j < -4 || (j === -2 && i < 0) ? 6 : j > 3 || i > 3 ? 3 : i < 0 && j < 2 ? 5 : 4); } } });
}
/** 靈感星飛到的地方：主角的胸口 */
const heart = (c) => [c.px + 3, c.ground - 34];
/** 靈感星和主角收到星星時的光 */
function starLight(c, t) { if (c.glowAt) { const [x, y, k] = c.glowAt; c.lights.push({ x, y, z: 12, r: 74, i: 0.75 * k, c: GOLD.light.warm }); } else if (c.got != null && t - c.got < 0.45) { const [x, y] = heart(c); c.lights.push({ x, y, z: 14, r: 84, i: 0.8 * (1 - (t - c.got) / 0.45), c: GOLD.light.warm }); } }

const gold = spellOf(GOLD), inky = spellOf(INKY);

// ── 散開（小怪） ──
const melt = gold("散開", { hit: MON_TIME.melt, life: 1.75, seed: 41 }, (c) => {
  const POP = MON_TIME.melt, GONE = MON_TIME.gone, G = c.G, g = c.ground, k = sizeOf(c), sh = (c.shell = new Shell(c.sp, c.sk ?? 0.75, 7, 7)); let done = false; const chest = () => { const m = who(c); return [m.x + (sh.cx - sh.sp.ox) * sh.k, g + (sh.cy - sh.sp.oy) * sh.k]; };
  c.released = true;
  return {
    step(t, dt) {
      const [x, y] = chest(), m = who(c);
      if (t < POP) c.emit(90, dt, () => { const a = G.range(0, TAU), v = G.range(60, 170); c.spark({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.1, 0.2) }); });
      if (t >= POP && !done) { done = true; c.shake = 5; burst(c, x, y, 0.88 * k, { fingers: 13, drops: 16, push: 4 }); sh.peel(0.24, rise_(c, sh, m.x, 6, 60, 1.4));
        for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i / 12 - 0.5) * 3.5 + G.range(-0.15, 0.15), v = G.range(120, 260); shard(c, sh, x + Math.cos(a) * 9, Math.min(g - 6, y + Math.sin(a) * 12), Math.cos(a) * v, Math.sin(a) * v - 30, G.pick([1, 2, 2, 3]), G.range(0.45, 0.8)); }
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 9 - 0.5) * 3, v = G.range(110, 210); c.rune({ x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, drag: 2.4, life: G.range(0.6, 1.05), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
        star(c, GONE - POP - 0.06, [x, y], heart(c)); }
      if (t >= POP) sh.peel(lerp(0.24, 1, clamp((t - POP) / (GONE - POP)) ** 1.15), rise_(c, sh, m.x, 4.6, 17, 1.15));
      if (t > POP && t < GONE + 0.1) c.emit(12, dt, () => c.puff({ smoke: true, x: x + G.range(-0.5, 0.5) * m.w, y: g - G.range(2, 8), vx: G.range(-14, 14), vy: -G.range(10, 30), drag: 1.6, r0: 2, r1: G.range(2.6, 4.6), h0: 3, h1: 5, life: G.range(0.4, 0.7), back: true }));
    },
    light(t) {
      const [x, y] = chest(), u = t - POP, hot = u >= 0 && u < 0.05;
      if (u < 0) c.lights.push({ x, y, z: -13, r: 70 + 90 * (t / POP), i: 0.4 + 0.9 * (t / POP), c: GOLD.light.warm, cast: true }); else if (u < 0.75) c.lights.push({ x, y: y - 14 * u, z: hot ? -15 : 18, r: hot ? 210 : lerp(190, 120, clamp(u / 0.7)), i: hot ? 1.45 : 1.25 * (1 - smooth(0.05, 0.75, u)), c: hot ? GOLD.light.hot : GOLD.light.warm, cast: true });
      starLight(c, t); c.look = { bloom: 0.62 - 0.1 * smooth(0.3, 1, u), shafts: u < 0 ? 0.5 * (t / POP) : 1.1 * (1 - smooth(0.02, 0.5, u)), wide: hot ? 0.3 : 0, cx: x, cy: y, rise: 0 };
      c.dusk(0.68 * smooth(0, POP, t) * (1 - smooth(0.34, 0.95, u)));
    },
    over(t) { const m = who(c); if (t < POP) sh.glow(c.front, m.x, g, out2(t / POP), t < POP * 0.4 ? 5 : 7); else if (t < GONE) { sh.glow(c.front, m.x, g, 1, 6); sh.rim(c.front, m.x, g); } },
  };
});

// ── 王散開：連爆三下、一次比一次亮 → 吸進去 → 整個炸開 ──
const meltBoss = gold("王散開", { hit: MON_TIME.meltBoss, life: 3.5, seed: 43 }, (c) => {
  const BIG = MON_TIME.meltBoss, GONE = MON_TIME.goneBoss, HITS = [0.08, 0.4, 0.72], G = c.G, g = c.ground, k = sizeOf(c), sh = (c.shell = new Shell(c.sp, c.sk ?? 0.75, 9, 12)), spots = [[-0.3, 0.42], [0.32, 0.6], [-0.05, 0.75]]; let n = 0, done = false; const chest = () => { const m = who(c); return [m.x + (sh.cx - sh.sp.ox) * sh.k, g + (sh.cy - sh.sp.oy) * sh.k]; };
  c.released = true; const lit = (t) => HITS.reduce((v, h, i) => v + (t >= h ? [0.32, 0.3, 0.38][i] : 0), 0);
  return {
    step(t, dt) {
      const [x, y] = chest(), m = who(c), H = sh.h * sh.k;
      if (n < 3 && t >= HITS[n]) { const [a, b] = spots[n++], X = m.x + a * m.w, Y = g - b * H; c.shake = 5 + n * 2; burst(c, X, Y, 0.5 + n * 0.12, { fingers: 8, drops: 7, push: 3 + n, low: 0, dir: Math.atan2(Y - y - 8, X - x), fan: 2.2 }); sh.peel(0.02 * n, rise_(c, sh, m.x, 3, 24, 1.4));
        for (let i = 0; i < 7; i++) { const d = Math.atan2(Y - y, X - x) + G.range(-1, 1), v = G.range(110, 230); shard(c, sh, X, Y, Math.cos(d) * v, Math.sin(d) * v - 40, G.pick([1, 2, 2]), G.range(0.5, 0.8)); } for (let i = 0; i < 20; i++) { const d = G.range(0, TAU), v = G.range(80, 260), o = G.range(5, 16); c.spark({ x: X + Math.cos(d) * o, y: Y + Math.sin(d) * o, vx: Math.cos(d) * v, vy: Math.sin(d) * v, g: 120, life: G.range(0.16, 0.36), big: i % 4 === 0 }); } }
      // 裂縫一直漏光；最後一拍全部吸回身體裡
      if (t < BIG - 0.2) c.emit(40 * lit(t), dt, () => { const L = G.pick(sh.lines), q = G.pick(L.length ? L : [[sh.cx, sh.cy]]); c.ember({ x: m.x + (q[0] - sh.sp.ox) * sh.k, y: g + (q[1] - sh.sp.oy) * sh.k, vx: G.range(-24, 24), vy: -G.range(20, 80), life: G.range(0.3, 0.7), s: G.pick([1, 2]) }); });
      else if (t < BIG) c.emit(230, dt, () => { const a = G.range(0, TAU), r0 = G.range(46, 110); if (y + Math.sin(a) * r0 > g + 4) return; c.add({ life: G.range(0.12, 0.2), draw: (p, u) => { const e = u * u, r = lerp(r0, 8, e); c.back.streak((x + Math.cos(a) * r) * S, (y + Math.sin(a) * r) * S, a + Math.PI, lerp(3, 12, e) * S, false, 3, 6); } }); });
      if (t >= BIG && !done) { done = true; c.shake = 12; burst(c, x, y + 8, 1.5, { fingers: 19, drops: 34, push: 7, fan: 3.3, low: 24 }); c.wave({ x, y, r0: 30, r1: 170, ys: 0.92, life: 0.42, th: 0.16, push: 3.4, i: 0.1 }); sh.peel(0.3, rise_(c, sh, m.x, 8, 40, 1.6));
        for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (i / 39 - 0.5) * 3.7 + G.range(-0.1, 0.1), v = G.range(150, 390); shard(c, sh, x + Math.cos(a) * 20, Math.min(g - 6, y + Math.sin(a) * 26), Math.cos(a) * v, Math.sin(a) * v - 40, G.pick([2, 2, 3, 3, 4]), G.range(0.7, 1.35)); }
        for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (i / 29 - 0.5) * 3.1, v = G.range(140, 330); c.rune({ x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 40, drag: 2, life: G.range(0.8, 1.6), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
        for (let i = 0; i < 54; i++) { const a = G.range(0, TAU), v = G.range(160, 460), o = G.range(14, 46); c.spark({ t: -G.range(0, 0.06), x: x + Math.cos(a) * o, y: Math.min(g - 2, y + Math.sin(a) * o), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, drag: 2.4, life: G.range(0.25, 0.6), big: i % 3 === 0, floor: g + 2 }); }
        for (let i = 0; i < 3; i++) star(c, 0.72 + i * 0.13, [x + (i - 1) * 22, y - 10 - (i === 1 ? 16 : 0)], heart(c), { hang: 0.3, fly: 0.34 }); }
      if (t >= BIG) { sh.peel(lerp(0.3, 1, clamp((t - BIG) / (GONE - BIG)) ** 1.1), rise_(c, sh, m.x, 13, 11, 1.25)); const u = t - BIG;
        // 數字噴泉：從怪物站的地方一直往上湧；之後金光像雪一樣慢慢落下
        if (u < 1.1) c.emit(64 * (1 - u / 1.1), dt, () => c.rune({ x: x + G.range(-0.4, 0.4) * m.w, y: g - G.range(2, 26), vx: G.range(-26, 26), vy: -G.range(110, 230), drag: 1.1, life: G.range(0.7, 1.3), back: G.chance(0.4) }));
        if (u > 0.5 && u < 1.7) c.emit(54, dt, () => c.ember({ x: x + G.range(-130, 120), y: G.range(6, 60), vx: G.range(-10, 10), vy: G.range(14, 34), drag: 0.2, life: G.range(0.8, 1.5), s: G.pick([1, 1, 2]), sw: 40 })); }
    },
    light(t) {
      const [x, y] = chest(), u = t - BIG, hot = u >= 0 && u < 0.06; let near = 9; for (const h of HITS) if (t >= h) near = t - h;
      if (u < 0) { const q = clamp((t - BIG + 0.2) / 0.2), pop = 0.5 * (1 - smooth(0, 0.22, near)); c.lights.push({ x, y, z: -14, r: 120 + 110 * lit(t), i: Math.min(1.5, 0.15 + 0.95 * lit(t) + pop + 0.3 * q), c: GOLD.light.warm, cast: true }); }
      else c.lights.push({ x, y: y - 20 * clamp(u), z: hot ? -16 : 20, r: hot ? 285 : lerp(270, 190, clamp(u / 1.4)), i: hot ? 1.6 : 1.3 * (1 - smooth(0.1, 1.5, u)), c: hot ? GOLD.light.hot : GOLD.light.warm, cast: true }, { x, y: g + 4, z: 15, r: 150, ry: 60, i: 0.8 * (1 - smooth(0.1, 1.2, u)), c: GOLD.light.floor });
      starLight(c, t); c.look = { bloom: 0.62 + 0.1 * (1 - smooth(0, 0.4, Math.abs(u))) - 0.12 * smooth(0.6, 1.6, u), shafts: u < 0 ? 0.35 * lit(t) + 0.5 * (1 - smooth(0, 0.2, near)) : 1.5 * (1 - smooth(0.05, 0.9, u)), wide: hot ? 0.7 : 0, cx: x, cy: y, rise: 0 };
      c.dusk(u < 0 ? 0.35 + 0.75 * lit(t) + 0.35 * clamp((t - BIG + 0.2) / 0.2) : 1.35 * (1 - smooth(0.25, 1.7, u)));
    },
    over(t) { const m = who(c); if (t < BIG) sh.glow(c.front, m.x, g, clamp(lit(t) + 0.06), t > BIG - 0.2 ? 7 : 6); else if (t < GONE) { sh.glow(c.front, m.x, g, 1, 6); sh.rim(c.front, m.x, g, 0.03); } },
  };
});

// ── 攻擊：捲起一團墨水 → 衝 → 整片潑過主角 ──
const HIT = MON_TIME.wind + MON_TIME.lunge;
const hurt = inky("墨水撲擊", { hit: HIT, life: 1.7, seed: 47 }, (c) => {
  const W = MON_TIME.wind, G = c.G, g = c.ground, k = clamp(sizeOf(c), 0.9, 1.4), hx = c.px + 10, hy = g - 28, home = who(c).x, half = c.sp ? c.sp.w * (c.sk ?? 0.75) * 0.44 : who(c).w * 0.8; let done = false; c.released = true;
  const now = () => ({ ...who(c), x: bumpPose(c.t, home, bumpTo(c.px, k > 1.3)).x });      // 怪物在哪自己算，才不會慢一格
  /** 墨水團在怪物身前；衝的時候跟著跑 */
  const orb = (t) => { const q = out2(t / W); return [now().x - half - 4 * k, g - who(c).h * 0.48, lerp(1.6, 10.5, q) * k ** 0.7]; };
  return {
    step(t, dt) {
      const m = now(), [ox, oy] = orb(t);
      if (t < W) { c.emit(80, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(15, 30) * k, w = G.range(8, 13); c.water({ x: ox, y: oy, r0: G.range(1.6, 3) * k, r1: G.range(2.4, 3.8) * k, tone: G.range(-0.8, 0.9), life: G.range(0.2, 0.34), a: 1.2, tick: (p) => { const u = p.t / p.life, r = r0 * (1 - u) ** 1.2, [bx, by] = orb(c.t); p.x = bx + Math.cos(a0 - p.t * w) * r; p.y = Math.min(g - 2, by + Math.sin(a0 - p.t * w) * r * 0.85); if (done) p.t = 9; } }); });
        c.emit(60, dt, () => c.ember({ x: m.x + G.range(-0.6, 0.6) * m.w, y: g + G.range(0, 4), vx: G.range(-14, 14), vy: -G.range(20, 70), life: G.range(0.3, 0.6), s: G.pick([1, 2]), back: G.chance(0.5) })); }
      else if (t < HIT) { c.emit(260, dt, () => c.water({ x: m.x + G.range(-0.4, 0.5) * m.w, y: g - m.h * G.range(0.05, 0.8), vx: -G.range(20, 120), vy: G.range(-40, 40), g: 260, drag: 3, r0: G.range(3, 5.6) * k, r1: 1.2, life: G.range(0.2, 0.42), tone: G.range(-0.9, 0.9), floor: g, back: true })); c.emit(150, dt, () => c.spark({ x: m.x + G.range(-10, 40), y: g - m.h * G.range(0.1, 0.95), vx: G.range(260, 420), vy: 0, drag: 6, k: 0.07, life: G.range(0.1, 0.2), back: true })); }
      if (t >= HIT && !done) { done = true; c.shake = 9; burst(c, hx + 4, hy, 1.12 * k, { dir: Math.PI + 0.45, fan: 4.4, fingers: 19, drops: 26, push: 5, speed: 1.12, low: 18 });
        // 一整片墨水往後掃過主角
        for (let i = 0; i < 26; i++) { const q = i / 25; c.water({ x: hx + 10 - q * 6, y: g - 4 - q * 52 * k, vx: -G.range(150, 340) * (1 - 0.35 * q), vy: -G.range(10, 90) * (0.4 + q), g: 380, drag: 2, r0: G.range(5, 7.6) * k, r1: G.range(1.4, 3), life: G.range(0.3, 0.55), tone: i % 3 ? 0.4 : -0.7, floor: g + 1, back: i % 2 === 0 }); }
        for (let i = 0; i < 12; i++) { const a = Math.PI + 0.4 + (i / 11 - 0.5) * 2.4, v = G.range(90, 180); c.rune({ t: -G.range(0, 0.1), x: hx + Math.cos(a) * G.range(12, 34), y: hy + Math.sin(a) * G.range(12, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 90, drag: 2, life: G.range(0.5, 0.9), ch: G.pick(["×", "-", "?", "×", "0"]) }); }
        pool(c, c.px - 2, (p) => 26 * k * out3(p.t / 0.2) * (1 - in2(smooth(0.5, 1.15, p.t))), 1.2); }
      // 主角身上往下滴
      const u = t - HIT; if (u > 0.05 && u < 0.8) { c.emit(34 * (1 - u / 0.8), dt, () => c.drop({ x: c.px + G.range(-13, 11), y: g - G.range(12, 52), vx: G.range(-8, 8), vy: G.range(0, 30), g: 300, s: 1, life: 0.7 })); c.emit(20 * (1 - u / 0.8), dt, () => c.water({ x: c.px + G.range(-12, 10), y: g - G.range(16, 50), vx: 0, vy: G.range(14, 40), drag: 0.4, r0: G.range(2.4, 3.8), r1: 1.2, life: G.range(0.3, 0.5), tone: G.range(-0.4, 0.8), floor: g })); }
    },
    light(t) {
      const [ox, oy] = orb(t), u = t - HIT, L = INKY.light, hot = u >= 0 && u < 0.05;
      if (u < 0) c.lights.push({ x: ox, y: oy, z: 13, r: 60 + 60 * clamp(t / W), i: 0.95 * clamp(t / W), c: L.warm, cast: true }); else if (u < 0.7) c.lights.push({ x: hx + 6, y: hy, z: hot ? -14 : 17, r: hot ? 170 : 130, i: hot ? 1.3 : 0.9 * (1 - smooth(0.05, 0.7, u)), c: hot ? L.hot : L.warm, cast: true });
      c.look = { bloom: 0.5, shafts: hot ? 0.5 : 0, wide: 0, cx: hx, cy: hy, rise: 0 }; c.dusk(u < 0 ? 0.7 * smooth(0, W, t) : hot ? 0.95 : 0.7 * (1 - smooth(0.1, 0.8, u)));
    },
    over(t) { if (t < HIT) { const [x, y, R] = orb(t); ball(c, x, y, R, 16); } },
  };
});

// ── 出場：一灘墨水鼓起來 → 潑開，怪物彈出來 ──
const rise = inky("出場", { hit: MON_TIME.bulge, life: 1.5, seed: 53 }, (c) => {
  const UP = MON_TIME.bulge, G = c.G, g = c.ground, k = sizeOf(c), boss = k > 1.4; let done = false, land = false; c.released = true;
  const size = (p) => 24 * k * out3(p.t / 0.26) * (1 + 0.12 * Math.sin(p.t * 26) * (1 - smooth(0.2, 0.6, p.t))) * (1 - in2(smooth(0.66, 1.3, p.t)));
  return {
    step(t, dt) {
      const m = who(c); if (!c.wet0) { c.wet0 = true; pool(c, m.x, size, 1.35); ripple(c, m.x, 4, 40 * k, 0.5, -0.04); ripple(c, m.x, 4, 34 * k, 0.5, -0.16); }
      if (t < UP) { c.emit(70, dt, () => { const a = G.range(0, TAU), r = 22 * k * G.next(); c.drop({ x: m.x + Math.cos(a) * r, y: g + Math.sin(a) * r * 0.15, vx: G.range(-10, 10), vy: -G.range(40, 110), g: 420, s: 1, life: 0.5 }); }); }
      if (t >= UP && !done) { done = true; c.shake = boss ? 9 : 4; burst(c, m.x, g - 5, 0.66 * k, { fingers: 12, fan: 2.7, drops: 14, push: boss ? 6 : 3.4, speed: 1.12, low: 16 }); ripple(c, m.x, 14 * k, 60 * k, 0.5); }
      if (t >= UP + 0.02 && t < UP + 0.55) c.emit(60 * k * (1 - (t - UP) / 0.55), dt, () => { const q = G.range(-0.5, 0.5); c.water({ x: m.x + q * m.w * 1.1, y: g - m.h * G.range(0.3, 1.25) * clamp((t - UP) / 0.2), vx: q * 16, vy: G.range(30, 90), g: 260, drag: 0.6, r0: G.range(2.6, 4.4), r1: 1.3, life: G.range(0.26, 0.46), tone: G.range(-0.5, 0.9), floor: g }); });
      if (t >= UP + MON_TIME.up && !land) { land = true; ripple(c, m.x, 12 * k, 46 * k, 0.45); if (boss) c.shake = 6; }
    },
    light(t) { const m = who(c), q = smooth(0, 0.2, t) * (1 - smooth(0.5, 1, t)); if (q > 0) c.lights.push({ x: m.x, y: g - 2, z: 15, r: 70 * k, ry: 44 * k, i: (boss ? 1.1 : 0.7) * q, c: INKY.light.floor }); c.look = { bloom: 0.5, shafts: 0, wide: 0, cx: m.x, cy: g, rise: 0 }; c.dusk((boss ? 0.85 : 0.22) * q); },
    // 鼓起來的墨水：越來越高，破掉的那一刻怪物出來
    over(t) { if (t < 0.08 || t > UP + 0.1) return; const m = who(c), q = clamp((t - 0.08) / (UP - 0.08)), H = 17 * k * q * q * (t > UP ? 1 - (t - UP) / 0.1 : 1), W = (13 + 5 * q) * k; for (let i = -6; i <= 6; i++) { const e = 1 - (i / 6.6) ** 2, y = H * e; for (let j = 0; j <= y; j += 3) c.wet(false).add((m.x + (i / 6) * W) * S, (g - j) * S, (3.6 + 1.6 * e) * k * S, clamp(0.35 - i * 0.13 + (noise(i * 0.7 + 3, j * 0.1 - t * 5, 8) - 0.5) * 2.4, -1, 1), 0.9); }
      // 鼓起來那一坨左上角的反光
      if (t < UP) { const X = Math.round((m.x - W * 0.45) * S), Y = Math.round((g - H * 0.82 - 2) * S), n = Math.round(3 * k * q); for (let i = 0; i < n; i++) { c.front.dot(X + i, Y - Math.round(i * 0.5), INKP[8]); if (i < n - 1) c.front.dot(X + i - 1, Y + 1 - Math.round(i * 0.5), INKP[6]); } } },
    top() {},
  };
});

// ── 縮回墨水：沉下去，漣漪、泡泡，墨水自己收掉 ──
const sink = inky("縮回墨水", { hit: MON_TIME.sink, life: 1.15, seed: 59 }, (c) => {
  const D = MON_TIME.sink, G = c.G, g = c.ground, k = sizeOf(c); let done = false; c.released = true;
  return {
    step(t, dt) {
      const m = who(c); if (!c.wet0) { c.wet0 = true; pool(c, m.x, (p) => 26 * k * out3(p.t / 0.18) * (1 - in2(smooth(0.42, 0.95, p.t))), 1); for (let i = 0; i < 3; i++) ripple(c, m.x, 6, 46 * k, 0.55, -i * 0.13); }
      if (t < D) c.emit(70, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.water({ x: m.x + s * m.w * G.range(0.3, 0.6), y: g - G.range(1, 8), vx: -s * G.range(10, 50), vy: -G.range(10, 60), g: 300, r0: G.range(2, 3.4), r1: 1.2, life: G.range(0.2, 0.36), tone: G.range(-0.6, 0.8), floor: g }); });
      if (t >= D && !done) { done = true; burst(c, m.x, g - 3, 0.42 * k, { fingers: 7, fan: 1.7, drops: 8, push: 0, low: 6 }); }
      // 泡泡：冒出來、破掉
      if (t > D * 0.7 && t < 0.8) c.emit(16, dt, () => { const x = m.x + G.range(-15, 15) * k, r = G.pick([2, 2, 3]); c.add({ life: G.range(0.16, 0.3), draw: (p, u) => { const L = c.front, X = Math.round(x * S), Y = Math.round((g + 1) * S), q = Math.round(r * Math.min(1, u * 2.4)); if (u > 0.86) { L.dot(X - r - 1, Y - 1, INKP[4]); L.dot(X + r + 1, Y - 1, INKP[4]); return; } for (let j = -q; j <= 0; j++) for (let i = -q; i <= q; i++) { const d = Math.hypot(i, j); if (d <= q + 0.4) L.dot(X + i, Y + j, INKP[d > q - 0.6 ? 0 : i < 0 && j < -q * 0.3 ? 6 : 3]); } } }); });
    },
    light(t) { const m = who(c), q = smooth(0, 0.1, t) * (1 - smooth(0.4, 0.8, t)); if (q > 0) c.lights.push({ x: m.x, y: g - 2, z: 15, r: 62 * k, ry: 40 * k, i: 0.5 * q, c: INKY.light.floor }); c.look = { bloom: 0.5, shafts: 0, wide: 0, cx: m.x, cy: g, rise: 0 }; c.dusk(0.15 * q); },
  };
});

/** 怪物的特效：散開、王散開、攻擊、出場、縮回。make 的舞台數字多兩個：sp 怪物的圖、sk 一格多大（散開要用） */
export const MONSTER = { melt, meltBoss, hurt, rise, sink };
