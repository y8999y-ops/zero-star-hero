// 雷屬性四級招式。雷＝折線閃電（bolt.js，每一格換新形狀）＋電漿團＋火星；飛行一律直線；光最亮但最短。
//   小朋友在玩：亮暗起伏一秒最多三下，畫面不整片閃白；連續打雷時每一道只照亮自己那一小塊。
//   第 1 級 雷球　　電漿聚成一顆 → 拖著一條閃電直線飛 → 打中往四面八方放電 → 怪物身上跳電
//   第 2 級 落雷　　怪物頭上聚起烏雲 → 細細的電先探下來 → 一道粗的劈下，再補兩下 → 電在地上爬
//   第 3 級 連鎖雷　閃電一個點接一個點跳過去，整條接通 → 所有的電衝進怪物身上炸開
//   第 4 級 萬雷　　烏雲蓋滿天空 → 一道一道越劈越近 → 最後一根巨大的雷柱 → 整個地面都是電
import { S, TAU, clamp, lerp, smooth, out2, out3, noise, tones, RUNES } from "./core.js";
import { magicCircle } from "./circle.js";
import { smoke, spellOf } from "./parts.js";
import { bolt, hug } from "./bolt.js";

const PLASMA = tones(["#221048", "#34186a", "#4c2494", "#6a36c2", "#8a50ea", "#aa74fc", "#c89cff", "#e2c6ff", "#f6e8ff", "#fffdf0", "#ffffff"], [0, 0, 2, 6, 14, 26, 42, 62, 88, 116, 140]);
const CLOUD = tones(["#16122e", "#221c42", "#332a5c", "#483c7a", "#625598", "#8276b6"]), LIT = tones(["#2c2458", "#443682", "#6456ac", "#8a7ad0", "#b2a2ea", "#dccffc"], [0, 2, 6, 12, 22, 36]);
const UP = -Math.PI / 2;
export const THEME = {
  elem: "thunder", body: PLASMA, smoke: smoke(["#5c4a92", "#7864b0", "#9886cc", "#b8a8e4", "#d6caf6", "#eee6ff"], [["#1e1834", "#2c2448", "#40345e", "#584a7a", "#746498", "#9284b4"], ["#362c54", "#4c406c", "#665888", "#8474a6", "#a496c2", "#c6bade"]]), light: { warm: [198, 158, 255], hot: [238, 226, 255], deep: [150, 108, 255], floor: [178, 130, 255], k: 0.76 },
  tip(c, k, dt) { const G = c.G, [x, y] = c.tipA; c.emit(26 + 60 * k, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(12, 30), T = G.range(0.1, 0.2); c.add({ life: T, draw: (p) => { if (c.released) return; bolt(Math.cos(a0) < 0.05 ? c.back : c.front, (x + Math.cos(a0) * r0) * S, (y + Math.sin(a0) * r0 * 0.9) * S, x * S, y * S, { w: 0, v: p.t < T * 0.5 ? 6 : 4, forks: 1, amp: 0.24, seed: Math.floor(a0 * 999) + tick(c.t) }); } }); }); },
  orb(c, k, size) { ball(c, c.tipA[0], c.tipA[1], lerp(1.4, size * 0.86, out2(k)), Math.ceil(5 * k)); },
};
const spell = spellOf(THEME), { warm: VIO, hot: HOT } = THEME.light, YEL = [255, 230, 150];
/** 第幾個形狀：一秒換 24 次 */
export const tick = (t) => Math.floor(t * 24);

/** 電漿球：白熱的核、外面一層紫，表面一直爬著電弧，偶爾往外伸一條 */
export function ball(c, x, y, R, arcs = 5) {
  const L = c.front, n = tick(c.t), X = x * S, Y = y * S, r = R * S; for (let i = 0; i < 5; i++) { const a = i * 1.257 + n * 1.1; L.puff(X + Math.cos(a) * r * 0.42, Y + Math.sin(a) * r * 0.42, r * 0.64, 5, i + n, i & 1, 0, PLASMA); } L.puff(X, Y, r * 0.74, 8, n, n & 1, 0, PLASMA); L.puff(X, Y, r * 0.46, 10, n + 2, n & 1, 0, PLASMA);
  for (let i = 0; i < arcs; i++) { const a = noise(i * 7.3, n * 0.31, 3) * TAU * 2 + i * 1.9; hug(L, X, Y, r * 1.12, r * 1.05, a, a + 1.5, { seed: n * 13 + i, v: i % 2 ? 6 : 7 }); if (i % 2 === 0) bolt(c.released || Math.cos(a + 0.2) > 0.05 ? L : c.back, X + Math.cos(a) * r, Y + Math.sin(a) * r, X + Math.cos(a + 0.3) * r * 2.3, Y + Math.sin(a + 0.3) * r * 2.1, { w: 0, v: 6, forks: 1, amp: 0.26, seed: n * 17 + i }); }
}
/** 往四面八方放電：n 道，長 l0～l1；活 life 秒，每一格換形狀 */
export const radiate = (c, x, y, n, l0, l1, life, { w = 1, back = 0.5, flat = 0 } = {}) => { const G = c.G; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + G.range(-0.2, 0.2), sa = Math.sin(a), l = G.range(l0, l1) * (sa > 0.25 ? 0.4 : 1), hide = G.chance(back), T = life * G.range(0.55, 1), id = Math.floor(G.next() * 9999); c.add({ life: T, draw: (p, u) => { if (u > 0.5 && (tick(p.t) + i) % 3 === 0) return; const k = out3(u * 5), b = a + (noise(p.t * 9, i, 2) - 0.5) * 0.5; bolt(hide ? c.back : c.front, x * S, y * S, (x + Math.cos(b) * l * k) * S, Math.min(c.ground + 1, y + Math.sin(b) * l * k * (flat ? 0.5 : 1)) * S, { w: w * (1 - u), v: u < 0.35 ? 7 : u < 0.65 ? 6 : 5, forks: 2, amp: 0.22, seed: id + tick(p.t) * 7 }); } }); } };
/** 在地上爬的電：貼著地面往外跑，一段一段的 */
export const crawl = (c, x, dir, { v = 260, life = 0.5, len = 26, front = true } = {}) => { const G = c.G, y = c.ground + G.range(0, 6), id = Math.floor(G.next() * 9999); return c.add({ x, y, vx: dir * v, vy: 0, drag: 2.2, life, draw: (p, u) => { bolt(front ? c.front : c.back, p.x * S, p.y * S, (p.x - dir * len * (1 - u * 0.5)) * S, (p.y + 1) * S, { w: 0, v: u < 0.4 ? 7 : u < 0.75 ? 5 : 4, forks: 2, amp: 0.2, seed: id + tick(p.t) * 3, spread: 0.6 }); } }); };

/** 打中：電漿炸開、火星、數字、墨滴、焦煙、地裂 */
export function burst(c, x, y, k = 1, { sparks = 90, plasma = 26, runes = 12, ink = true, crack = 50, wave = 1, crawls = 8 } = {}) {
  const G = c.G, g = c.ground;
  if (wave) { c.wave({ x, y: g, r0: 14 * k, r1: 150 * k, life: 0.44, push: 6 * wave, i: 0.4 }); c.wave({ x, y, r0: 30 * k, r1: 124 * k, ys: 0.92, life: 0.32, t: -0.02, th: 0.16, push: 3.4 * wave, i: 0.1 }); }
  for (let i = 0; i < plasma * k; i++) { const a = G.range(0, TAU), v = G.range(60, 260) * k ** 0.6; c.puff({ t: -G.range(0, 0.03), x: x + Math.cos(a) * 5, y: Math.min(g - 6, y + Math.sin(a) * 5), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 20, drag: 6, r0: G.range(4, 7) * k ** 0.5, r1: G.range(7, 13) * k ** 0.5, h0: 10, h1: 1, cool: 0.55, life: G.range(0.22, 0.46), grow: 4, ex: 0.35, floor: g - 6, back: i % 3 !== 0 }); }
  for (let i = 0; i < sparks * k; i++) { const a = UP + G.range(-2.2, 2.2), v = G.range(120, 480) * (0.6 + 0.4 * G.next()) * k ** 0.6; c.spark({ x: x + Math.cos(a) * 10, y: Math.min(g - 2, y + Math.sin(a) * 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.25, 0.9), g: 300, drag: 1.9, floor: g + 2, k: 0.05, maxL: 26, big: i % 6 === 0, back: i % 3 !== 0 }); }
  for (let i = 0; i < 40 * k; i++) { const a = G.range(0, TAU), v = G.range(20, 150) * k; c.ember({ t: -G.range(0, 0.12), x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20, life: G.range(0.4, 1.2), s: G.pick([1, 1, 2]), back: G.chance(0.3) }); }
  for (let i = 0; i < 8 * k; i++) { const s = i % 2 ? 1 : -1; c.puff({ smoke: true, t: -0.04 - i * 0.02, x: x + s * G.range(2, 16), y: g - G.range(2, 16), vx: s * G.range(14, 70), vy: -G.range(20, 60), drag: 2.4, r0: 3, r1: G.range(5, 9), h0: 0, h1: 3, life: G.range(0.6, 1.1), back: i % 3 !== 0 }); }
  for (let i = 0; i < crawls; i++) crawl(c, x + (i % 2 ? 8 : -8), i % 2 ? 1 : -1, { v: G.range(140, 330) * k, life: G.range(0.3, 0.6), len: G.range(18, 34), front: i % 3 !== 0 });
  if (ink) for (let i = 0; i < 7; i++) { const a = UP + (i / 6 - 0.5) * 2.8, v = G.range(210, 340); c.drop({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.8, 1.2) }); }
  for (let i = 0; i < runes; i++) { const a = UP + (i / Math.max(1, runes - 1) - 0.5) * 3, v = G.range(160, 260) * k; c.rune({ t: -G.range(0.02, 0.08), x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, g: 0, drag: 2.4, life: G.range(0.7, 1.1), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
  if (crack) c.crack(x, crack, 9, 1.2);
}
/** 怪物觸電：電弧在身上跳來跳去，越來越少 */
export function shock(c, u, dt, long = 1) { const G = c.G, m = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }, k = 1 - smooth(0.7 * long, 1.35 * long, u); if (!m || u < 0.1 || k <= 0) return;
  c.emit(34 * k, dt, () => { const a = G.range(0, TAU), b = a + G.range(1.4, 3), T = G.range(0.05, 0.13), id = Math.floor(G.next() * 9999), P = (q) => [(m.x + Math.cos(q) * m.w * 0.52) * S, (c.ground - m.h * 0.45 + Math.sin(q) * m.h * 0.46) * S], hide = G.chance(0.25); c.add({ life: T, draw: (p) => { const [ax, ay] = P(a), [bx, by] = P(b); bolt(hide ? c.back : c.front, ax, ay, bx, by, { w: 0, v: G.chance(0.5) ? 7 : 6, forks: 1, amp: 0.3, seed: id + tick(p.t) }); } }); });
  c.emit(26 * k, dt, () => { const a = G.range(0, TAU), v = G.range(60, 170); c.spark({ x: m.x + G.range(-0.4, 0.4) * m.w, y: c.ground - m.h * G.range(0.2, 0.9), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: G.range(0.14, 0.34), g: 300 }); });
  c.emit(5 * k, dt, () => crawl(c, m.x + G.range(-10, 10), G.pick([-1, 1]), { v: 120, life: 0.24, len: 14 })); }
function release(c, k = 1) {
  if (c.quiet) return;
  const G = c.G, [x, y] = c.tipB; c.shake = 4; c.wave({ x: c.px, y: c.ground + 2, r0: c.R * 0.8, r1: c.R * 2.2, ys: 0.3, life: 0.4, th: 0.2, push: 5, i: 0.3 });
  for (let i = 0; i < 26 * k; i++) { const a = G.range(-0.9, 0.9), v = G.range(100, 340); c.spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.14, 0.32), g: 100, drag: 4, big: i % 4 === 0 }); }
  radiate(c, x, y, 6, 12, 26, 0.16, { w: 0, back: 0.3 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) crawl(c, c.px + s * 20, s, { v: 200, life: 0.34, len: 20, front: i > 0 });
}
/** 一團烏雲：list [{ x, y, r, v }]，k 聚起來幾成、lit 0～1 被裡面的電照亮幾成 */
export function clouds(L, list, k, lit, t) { list.forEach((p, i) => { const q = clamp(k * 1.6 - i * 0.05); if (q <= 0) return; const on = lit > 0.05 && noise(i * 3.1, tick(t) * 0.7, 9) < lit; L.puff((p.x + Math.sin(t * 1.3 + i) * 1.2) * S, (p.y - (1 - q) * 18) * S, p.r * S * out3(q), on ? 3 : 2, i, i & 1, 0, on ? LIT : CLOUD); }); }

// ── 第 1 級 雷球 ──
const orb = spell("雷球", { hit: 0.78, life: 2.3, seed: 7 }, (c) => {
  const REL = 0.5, HIT = 0.78, [hx, hy] = c.hit, G = c.G, at = (t) => c.line(c.tipB, [hx - 4, hy], clamp((t - REL) / (HIT - REL))), V = (hx - 4 - c.tipB[0]) / (HIT - REL); let done = false;
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.7 }); else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const [x, y] = at(t); c.emit(200, dt, () => { const a = Math.PI + G.range(-0.9, 0.9), v = G.range(40, 260); c.spark({ x, y: y + G.range(-5, 5), vx: Math.cos(a) * v + V * 0.4, vy: Math.sin(a) * v, life: G.range(0.14, 0.4), g: 160, drag: 2.4, big: G.chance(0.15) }); }); c.emit(70, dt, () => c.puff({ x: x - G.range(4, 14), y: y + G.range(-4, 4), vx: V * 0.1, vy: G.range(-20, 20), drag: 3, r0: G.range(3, 5.4), r1: 1.2, h0: 8, h1: 2, life: G.range(0.14, 0.3), grow: 1, back: G.chance(0.5) })); c.emit(26, dt, () => { const T = 0.07, id = Math.floor(G.next() * 9999), dx = G.range(-16, 12); c.add({ life: T, draw: (p) => bolt(c.front, x * S, (y + 6) * S, (x + dx) * S, (c.ground + G.range(0, 4)) * S, { w: 0, v: 6, forks: 1, amp: 0.24, seed: id + tick(p.t) }) }); }); c.emit(20, dt, () => c.rune({ x: x - 8, y: y + G.range(-8, 8), vx: V * 0.1, vy: -G.range(8, 30), life: G.range(0.4, 0.7) })); }
      if (t >= HIT && !done) { done = true; c.shake = 15; burst(c, hx, hy); radiate(c, hx, hy, 13, 26, 58, 0.34, { w: 1.6 }); } if (t >= HIT) shock(c, t - HIT, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t >= REL && u < 0) { const [x, y] = at(t); c.lights.push({ x, y, z: 9, r: 165, i: 0.92 * c.fl, c: VIO, cast: true }); c.look = { ...c.look, bloom: 0.7, shafts: 0.42, wide: t < REL + 0.08 ? 0.3 : 0, cx: x, cy: y }; } if (u >= 0) { const k = c.look; c.hitLight(u, hx, hy); if (u > 0.2 && u < 1) c.lights.push({ x: hx, y: hy, z: 16, r: 90, i: 0.42 * (1 - u) * (noise(tick(t) * 0.9, 4, 6) > 0.5 ? 1 : 0.5), c: YEL }); c.look = { ...c.hitLook(u, hx, hy), rise: k.rise, riseY: k.riseY }; } c.dusk(t < HIT ? smooth(0, 0.34, t) : u < 0.045 ? 1.5 : 1.12 * (1 - smooth(0.4, 1.15, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) { if (t >= REL && t < HIT + 0.05) { const [x, y] = at(t), n = tick(t); bolt(c.back, c.tipB[0] * S, c.tipB[1] * S, x * S, y * S, { w: 1.2, v: 6, forks: 4, amp: 0.09, seed: n * 31, thin: 1 }); bolt(c.front, c.tipB[0] * S, c.tipB[1] * S, x * S, y * S, { w: 0, v: 5, forks: 2, amp: 0.14, seed: n * 37 + 5, thin: 1 }); if (t < HIT) ball(c, x, y, 9.4, 7); } },
  };
});

// ── 第 2 級 落雷 ──
const strike = spell("落雷", { hit: 0.88, life: 2.7, seed: 11 }, (c) => {
  const REL = 0.54, HIT = 0.88, [hx] = c.hit, G = c.G, g = c.ground, CY = 17; let done = false;
  const sky = [[0, 14, 17], [-22, 17, 14], [23, 16, 15], [-41, 14, 12], [43, 14, 12], [-11, 24, 11], [13, 25, 11], [-31, 23, 9], [33, 24, 9], [-57, 11, 9], [60, 11, 9]].map(([dx, y, r]) => ({ x: hx + dx, y, r })), HITS = [[0, 0.11, 4.4, 7], [0.16, 0.06, 1.8, 3], [0.3, 0.08, 2.8, 5]];
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c, 0.7); }
      if (t > 0.42 && t < HIT) c.emit(90 * (t - 0.42) / (HIT - 0.42), dt, () => { const b = G.range(0, TAU), r = 40 * G.range(0.3, 1); c.ember({ x: hx + Math.cos(b) * r, y: g + 2 + Math.sin(b) * r * 0.3, vx: -Math.cos(b) * 20, vy: -G.range(50, 160), life: G.range(0.3, 0.6), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); });
      if (t >= HIT && !done) { done = true; c.shake = 18; burst(c, hx, g - 14, 1.1, { sparks: 110, crack: 76, crawls: 12, runes: 14 }); radiate(c, hx, g - 6, 10, 26, 56, 0.4, { w: 1.2, flat: 1 }); }
      for (const h of HITS) if (h[0] > 0 && !h.on && t >= HIT + h[0]) { h.on = true; c.shake = Math.max(c.shake, 8); for (let i = 0; i < 26; i++) { const a = UP + G.range(-1.5, 1.5), v = G.range(100, 320); c.spark({ x: hx, y: g - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.2, 0.6), g: 320, floor: g + 2, back: i % 2 === 0 }); } for (let i = 0; i < 4; i++) crawl(c, hx + (i % 2 ? 6 : -6), i % 2 ? 1 : -1, { v: G.range(160, 280), life: 0.4, len: 22, front: i > 1 }); }
      if (t > HIT && t < HIT + 1) c.emit(9 * (1 - smooth(0.4, 1, t - HIT)), dt, () => crawl(c, hx + G.range(-36, 36), G.pick([-1, 1]), { v: 100, life: 0.26, len: 16, front: G.chance(0.6) }));
      if (t >= HIT) shock(c, t - HIT, dt, 1.1);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0, open = smooth(0.34, HIT, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t > 0.34 && u < 0) c.lights.push({ x: hx, y: g + 4, z: 14, r: 95, ry: 52, i: 0.8 * open * c.fl, c: THEME.light.floor }, { x: hx, y: CY + 6, z: 12, r: 110, i: 0.4 * open * (noise(tick(t) * 0.8, 1, 7) > 0.5 ? 1 : 0.4), c: VIO });
      if (u >= 0) { const hot = u < 0.045, again = HITS.slice(1).reduce((m, [a, d]) => Math.max(m, u >= a ? 1 - smooth(0, d + 0.12, u - a) : 0), 0), p = 1 - smooth(0.05, 0.5, u); c.lights.push({ x: hx, y: g - 30, z: hot ? -16 : 17, r: hot ? 260 : 230, i: hot ? 1.35 : Math.max(1.05 * p, 0.62 * again), c: u < 0.12 ? HOT : VIO, cast: true }, { x: hx, y: 60, z: 12, r: 170, i: Math.max(0.8 * p, 0.45 * again), c: VIO }); c.look = { ...c.hitLook(u, hx, g - 34, 1.1), bloom: 0.62 - 0.14 * smooth(0.5, 1, u), rise: 0.4 * p, riseY: [g - 12, g + 16] }; }
      c.dusk(t < HIT ? 1.24 * smooth(0, 0.44, t) : u < 0.045 ? 1.5 : 1.2 * (1 - smooth(0.6, 1.4, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); if (t < REL) c.orb(t / REL); const k = clamp((t - 0.3) / 0.42), o = clamp((t - HIT - 0.4) / 0.5); if (k > 0) magicCircle(c.back, Math.round(hx * S), Math.round((g + 2) * S), Math.round(46 * S * (1 + 0.1 * o)), 0.3, t * 2.2, { k, off: o, elem: "thunder", spin: -1.3, pulse: t > HIT ? 1 : 0 });
      if (t >= REL && t < REL + 0.2) { const a = tick(t) * 41; bolt(c.front, c.tipB[0] * S, c.tipB[1] * S, hx * S, (CY + 8) * S, { w: 0.8, v: 7, forks: 3, amp: 0.1, seed: a }); } },      // 杖頭一道電直直射進雲裡
    over(t) {
      const u = t - HIT, n = tick(t); if (u < 0 && t > REL + 0.06) { const q = smooth(REL + 0.06, HIT, t); for (let i = 0; i < 3; i++) { const x = hx + (i - 1) * 9; bolt(c.front, x * S, CY * S, (hx + (i - 1) * 9 * (1 - q)) * S, lerp(CY + 16, g - 44, q * (0.75 + 0.25 * noise(n, i, 3))) * S, { w: 0, v: i === 1 ? 6 : 5, forks: 2, amp: 0.12, seed: n * 19 + i }); } bolt(c.front, hx * S, (g - 40) * S, (hx + 3) * S, (g - 40 - 12 * q) * S, { w: 0, v: 5, forks: 1, seed: n * 7 }); }
      if (u >= 0) { for (const [a, d, w, forks] of HITS) { const q = u - a; if (q < 0 || q > d + 0.07) continue; const main = q < d, o = { forks: main ? forks : 2, amp: 0.13, seed: n * 23 + 9, thin: 0.85 }; if (main) bolt(c.back, hx * S, CY * S, hx * S, (g + 1) * S, { ...o, w: w + 2.4, v: 4 }); bolt(main ? c.front : c.back, hx * S, CY * S, hx * S, (g + 1) * S, { ...o, w: main ? w : 0, v: main ? 7 : 4 }); if (main) bolt(c.back, (hx + 8) * S, CY * S, (hx + 2) * S, (g + 1) * S, { w: 0.6, v: 6, forks: 4, amp: 0.16, seed: n * 29 + 3 }); } }
    },
    top(t) { const u = t - HIT, k = smooth(0.24, 0.6, t) * (1 - smooth(0.7, 1.2, u)); if (k > 0.02) clouds(c.front, sky, k, u < 0 ? 0.25 * smooth(REL, HIT, t) : u < 0.42 ? 0.5 : 0.1, t); },
  };
});

// ── 第 3 級 連鎖雷 ──
const chain = spell("連鎖雷", { hit: 1, life: 2.7, seed: 19 }, (c) => {
  const REL = 0.52, HIT = 1, RUSH = 1.12, OUT = 1.3, [hx, hy] = c.hit, G = c.G, g = c.ground, N = 5, x0 = c.tipB[0]; let done = false, rush = false;
  // 一上一下的電漿點，一個接一個被點亮；點和點之間是直的
  const nodes = [{ x: x0, y: c.tipB[1], t: REL }]; for (let i = 1; i <= N; i++) { const q = i / (N + 1); nodes.push({ x: lerp(x0, hx, q), y: g - [0, 58, 18, 76, 11, 48][i], t: REL + q * (HIT - REL) }); } nodes.push({ x: hx, y: hy, t: HIT });
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.7 }); else if (!c.released) { c.released = true; release(c); }
      nodes.forEach((p, i) => { if (i && i <= N && !p.on && t >= p.t) { p.on = true; c.shake = Math.max(c.shake, 5 + i); radiate(c, p.x, p.y, 6, 10, 24, 0.18, { w: 0.6 }); for (let j = 0; j < 16; j++) { const a = G.range(0, TAU), v = G.range(80, 260); c.spark({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.14, 0.4), g: 260, floor: g + 2, back: j % 3 === 0 }); } for (let j = 0; j < 5; j++) { const a = G.range(0, TAU); c.puff({ x: p.x, y: p.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, drag: 5, r0: 3.4, r1: G.range(4, 7), h0: 9, h1: 1, life: G.range(0.16, 0.3), grow: 4, back: j % 2 === 0 }); } if (!(i % 2)) for (const s of [-1, 1]) crawl(c, p.x, s, { v: 180, life: 0.36, len: 20 }); c.rune({ x: p.x, y: p.y - 8, vx: G.range(-20, 40), vy: -G.range(20, 60), life: 0.7 }); } });
      if (t >= HIT && !done) { done = true; c.shake = 15; burst(c, hx, hy, 0.8, { runes: 0, crack: 40 }); radiate(c, hx, hy, 9, 22, 44, 0.26, { w: 1.2 }); }
      if (t >= RUSH + 0.08 && !rush) { rush = true; c.shake = 20; burst(c, hx, hy - 4, 1.25, { sparks: 110, plasma: 30, crack: 78, crawls: 12, runes: 14, ink: false }); radiate(c, hx, hy, 16, 34, 78, 0.38, { w: 2 }); }
      if (t >= HIT) shock(c, t - HIT, dt, 1.25);
    },
    light(t) { const u = t - HIT, v = t - RUSH - 0.08, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t >= REL && u < 0) { let p = nodes[0]; for (const q of nodes) if (t >= q.t) p = q; const a = t - p.t; c.lights.push({ x: p.x, y: p.y, z: a < 0.03 ? -10 : 13, r: 165, i: 0.75 + 0.35 * (1 - smooth(0, 0.09, a)), c: a < 0.05 ? HOT : VIO, cast: true }); c.look = { ...c.look, bloom: 0.66, shafts: 0.6 * (1 - smooth(0, 0.1, a)), cx: p.x, cy: p.y }; }
      if (u >= 0) { if (v < 0) { c.lights.push({ x: hx, y: hy, z: u < 0.045 ? -15 : 16, r: 230, i: u < 0.045 ? 1.2 : 0.85, c: u < 0.05 ? HOT : VIO, cast: true }, { x: lerp(x0, hx, 0.5), y: g - 40, z: 14, r: 170, i: 0.6, c: VIO }); c.look = { ...c.hitLook(u, hx, hy, 0.7) }; } else { c.hitLight(v, hx, hy, 1.15); c.look = c.hitLook(v, hx, hy, 1.15); } }
      c.dusk(t < HIT ? 1.1 * smooth(0, 0.36, t) : v < 0 ? 1.3 : v < 0.045 ? 1.5 : 1.16 * (1 - smooth(0.4, 1.2, v))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) {
      if (t < REL || t >= OUT) return; const n = tick(t), full = t >= HIT, gone = smooth(RUSH, OUT - 0.06, t);
      for (let i = 0; i + 1 < nodes.length; i++) { const a = nodes[i], b = nodes[i + 1], q = (i + 0.5) / (nodes.length - 1); if (t < a.t || q < gone) continue; const e = clamp((t - a.t) / Math.max(0.01, b.t - a.t) * 1.5), fresh = t - a.t < 0.1 || full; bolt(c.front, a.x * S, a.y * S, lerp(a.x, b.x, e) * S, lerp(a.y, b.y, e) * S, { w: full ? 1.8 : fresh ? 1.4 : 0.5, v: fresh ? 7 : 6, forks: fresh ? 3 : 1, amp: 0.13, seed: n * 43 + i * 7, thin: 1 }); bolt(c.back, a.x * S, a.y * S, lerp(a.x, b.x, e) * S, lerp(a.y, b.y, e) * S, { w: full ? 1 : 0, v: 5, forks: 1, amp: 0.2, seed: n * 47 + i * 11, thin: 1 }); }
      nodes.forEach((p, i) => { if (!i || i > N || t < p.t || i / N < gone) return; ball(c, p.x, p.y, full ? 6.4 : 5, 3); if (i % 2) bolt(c.back, p.x * S, p.y * S, (p.x + 6 * Math.sin(n + i)) * S, (g + 2) * S, { w: 0, v: 4, forks: 2, amp: 0.14, seed: n * 53 + i }); });
    },
  };
});

// ── 第 4 級 萬雷 ──
const storm = spell("萬雷", { hit: 1.36, life: 3.7, R: 58, seed: 29 }, (c) => {
  const REL = 0.7, HIT = 1.36, PIL = 0.34, [hx, hy] = c.hit, G = c.G, g = c.ground, W = c.W; let done = false;
  const sky = []; for (let x = -6; x < W + 10; x += G.range(13, 19)) sky.push({ x, y: G.range(3, 12), r: G.range(12, 18) }); for (let x = 4; x < W; x += G.range(20, 30)) sky.push({ x, y: G.range(16, 24), r: G.range(8, 13) }); sky.sort((a, b) => Math.abs(a.x - hx) - Math.abs(b.x - hx));
  // 一道一道越劈越近（避開主角站的地方）
  const far = Math.max(hx - 128, c.px + 40), falls = [[0.8, Math.min(W - 8, hx + 112)], [0.89, far], [0.98, Math.min(W - 18, hx + 74)], [1.07, Math.max(hx - 84, c.px + 48)], [1.15, hx + 44], [1.23, Math.max(hx - 46, c.px + 56)], [1.78, Math.min(W - 10, hx + 96)], [2.02, Math.max(hx - 100, c.px + 44)]].map(([t, x], i) => ({ t, x, late: i > 5, seed: i * 101 + 7 }));
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.8 }); else if (!c.released) { c.released = true; release(c, 1.2); }
      if (t > 0.4 && t < HIT) c.emit(70, dt, () => c.ember({ x: G.next() * W, y: g + G.range(-2, 6), vx: 0, vy: -G.range(50, 170), life: G.range(0.4, 0.8), s: G.pick([1, 1, 2]), back: G.chance(0.6) }));
      for (const f of falls) if (!f.on && t >= f.t) { f.on = true; c.shake = Math.max(c.shake, f.late ? 3 : 8); for (let i = 0; i < 20; i++) { const a = UP + G.range(-1.4, 1.4), v = G.range(90, 300); c.spark({ x: f.x, y: g - 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.2, 0.6), g: 320, floor: g + 2, back: i % 2 === 0 }); } for (let i = 0; i < 5; i++) { const a = UP + G.range(-1.3, 1.3); c.puff({ x: f.x, y: g - 5, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, drag: 5, r0: 3.6, r1: G.range(5, 9), h0: 9, h1: 1, life: G.range(0.18, 0.34), grow: 4, floor: g - 5, back: i % 2 === 0 }); } for (const s of [-1, 1]) crawl(c, f.x + s * 5, s, { v: G.range(160, 260), life: 0.4, len: 24, front: G.chance(0.6) }); if (!f.late) c.crack(f.x, 24, 6, 0.8); }
      if (t >= HIT && !done) { done = true; c.shake = 26; burst(c, hx, hy - 4, 1.6, { sparks: 100, plasma: 28, runes: 20, crack: 108, crawls: 18, wave: 1.6 }); c.wave({ t: -0.08, x: hx, y: g, r0: 30, r1: 260, life: 0.7, push: 7, i: 0.25 }); radiate(c, hx, g - 10, 18, 44, 100, 0.5, { w: 2, flat: 1 }); }
      const u = t - HIT; if (u >= 0 && u < PIL) { c.emit(160, dt, () => { const a = UP + G.range(-1.4, 1.4), v = G.range(160, 460); c.spark({ x: hx + G.range(-12, 12), y: g - G.range(0, 12), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.24, 0.7), g: 320, floor: g + 2, big: G.chance(0.2), back: G.chance(0.6) }); }); c.emit(60, dt, () => { const s = G.pick([-1, 1]); c.puff({ x: hx + s * 14, y: g - 7, vx: s * G.range(60, 200), vy: -G.range(10, 90), drag: 4, r0: 5, r1: G.range(7, 12), h0: 10, h1: 1, life: G.range(0.24, 0.42), grow: 3, floor: g - 7, back: G.chance(0.6) }); }); }
      if (u > 0.05 && u < 1.5) c.emit(34 * (1 - smooth(0.6, 1.5, u)), dt, () => crawl(c, G.next() * W, G.pick([-1, 1]), { v: G.range(60, 180), life: G.range(0.2, 0.4), len: G.range(14, 30), front: G.chance(0.55) }));
      if (u >= 0) shock(c, u - 0.2, dt, 1.5);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.6) : 0, open = smooth(0.35, 0.85, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); let f = null; for (const q of falls) if (t >= q.t && t < q.t + 0.24) f = q; const near = f ? 1 - (t - f.t) / 0.24 : 0;
      if (f) c.lights.push({ x: f.x, y: g - 40, z: near > 0.88 ? -10 : 14, r: 150, i: (f.late ? 0.55 : 0.95) * near, c: near > 0.8 ? HOT : VIO, cast: !f.late });
      if (t > 0.35 && u < 0) { c.lights.push({ x: hx, y: 14, z: 16, r: 210, ry: 120, i: 0.5 * open, c: VIO }); c.look = { ...c.look, bloom: 0.66, shafts: f ? 0.7 * near : 0.2, cx: f?.x ?? hx, cy: f ? g - 40 : 20, rise: t > REL ? 0 : c.look.rise }; }
      if (u >= 0) { const hot = u < 0.05, p = u < PIL ? 1 : 1 - smooth(PIL, PIL + 0.5, u); c.lights.push({ x: hx, y: hy - 16, z: hot ? -18 : 20, r: hot ? 300 : 280, i: hot ? 1.45 : 1.15 * p * c.fl, c: u < 0.2 ? HOT : VIO, cast: true }, { x: hx, y: 40, z: 14, r: 210, i: 0.75 * p, c: VIO }); if (!f && u > PIL) c.lights.push({ x: hx, y: g - 6, z: 14, r: 150, ry: 60, i: 0.45 * (1 - smooth(0.6, 1.5, u)), c: YEL }); c.look = { ...c.hitLook(u < PIL ? u * 0.4 : u, hx, hy - 20, 1.6), bloom: 0.5 - 0.06 * smooth(PIL, 1.2, u), wide: 0.9 * (1 - smooth(0.02, 0.3, u)) }; }
      c.dusk(t < HIT ? 1.36 * smooth(0, 0.7, t) : u < 0.05 ? 1.5 : 1.3 * (1 - smooth(1.1, 2.1, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.7) : 0; c.floorCircle(clamp(t / 0.46), off); if (t < REL) c.orb(t / REL, 10); const k = clamp((t - 0.36) / 0.5), o = clamp((t - HIT - 0.3) / 0.5); if (k > 0 && o < 1) magicCircle(c.back, Math.round(hx * S), Math.round(34 * S), Math.round(66 * S), 0.28, t * 1.5, { k, off: o, elem: "thunder", spin: 1.3, pulse: t > REL ? 1 : 0, base: false }); },
    over(t) {
      const u = t - HIT, n = tick(t); for (const f of falls) { const q = t - f.t; if (q < 0 || q > 0.17) continue; const on = q < 0.1; bolt(f.x > hx ? c.back : c.front, (f.x + 5) * S, 14 * S, f.x * S, (g + 2) * S, { w: on ? (f.late ? 1 : 2.2) : 0, v: on ? (f.late ? 6 : 7) : 5, forks: on ? 5 : 2, amp: 0.1, seed: n * 61 + f.seed, thin: 0.8 }); }
      // 打中前：細細的電從四面八方往怪物頭上聚
      if (t > 1.1 && u < 0) for (let i = 0; i < 3; i++) bolt(c.front, (hx + (i - 1) * 22) * S, 16 * S, hx * S, lerp(30, g - 40, smooth(1.1, HIT, t)) * S, { w: 0, v: 5, forks: 2, amp: 0.14, seed: n * 67 + i });
      // 雷柱：中間一根又粗又直，外面三道絞著
      if (u >= 0 && u < PIL + 0.1) { const k = u < PIL ? 1 : 1 - (u - PIL) / 0.1, W1 = (u < 0.05 ? 15 : 10.5 + 2.2 * Math.sin(n * 2.4)) * k * S; for (let Y = 0; Y <= (g + 2) * S; Y++) { const y = Y / S, w = W1 * (1 + 0.5 * smooth(18, 0, g - y) + 0.12 * Math.sin(Y * 0.5 + n * 3)), X = hx * S + Math.sin(Y * 0.09 + n) * 1.6; for (let x = Math.round(X - w - 2); x <= X + w + 2; x++) { const e = Math.abs(x - X) / w, L = e > 0.62 ? c.back : c.front, m = noise(x * 0.5 + 9, Y * 0.018 - n * 1.7, 4); L.px(x, Y, e < 0.3 ? 7 : e < 0.62 ? (m > 0.6 ? 5 : m > 0.44 ? 6 : 7) : e < 0.8 ? (m > 0.55 ? 4 : 5) : e < 1 ? 4 : 3); } } for (let i = 0; i < 4; i++) bolt(i % 2 ? c.front : c.back, (hx + (i - 1.5) * 14) * S, 12 * S, (hx + (i - 1.5) * 9) * S, (g + 2) * S, { w: 1.6 * k, v: 7, forks: 6, amp: 0.12, seed: n * 71 + i * 13, thin: 1, spread: 1 }); }
    },
    top(t) { const u = t - HIT, k = smooth(0.2, 0.72, t) * (1 - smooth(1.1, 1.9, u)); let lit = 0.12; for (const f of falls) if (t >= f.t && t < f.t + 0.12) lit = 0.34; if (u >= 0 && u < PIL) lit = 0.55; if (k > 0.02) clouds(c.front, sky, k * 1.5, t < 0.5 ? 0 : lit, t); },
  };
});

/** 雷的四級：SPELLS.thunder[級數 - 1] */
export const THUNDER = [orb, strike, chain, storm];
