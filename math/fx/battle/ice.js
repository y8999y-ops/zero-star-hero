// 冰屬性四級招式。冰＝硬的冰晶（crystal.js）＋碎片＋寒氣＋雪花；飛行一律直線；光冷白、不閃，碎掉的那一下最亮。
//   第 1 級 冰槍　　杖前凝出一把冰槍 → 筆直射出 → 打中開成一朵冰花 → 停一下，碎掉
//   第 2 級 冰柱突刺　怪物腳下結霜 → 一叢大冰柱竄出來把牠凍住 → 出現裂痕 → 從上往下碎
//   第 3 級 冰河　　地上的霜往前爬，冰刺一叢接一叢竄起來，越來越高 → 依序碎掉
//   第 4 級 絕對零度　天上落下一片巨大的雪花 → 碰到地面，全場瞬間結冰、一切靜止 → 一起碎開
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, noise, tones, RUNES } from "./core.js";
import { magicCircle } from "./circle.js";
import { smoke, spellOf } from "./parts.js";
import { crystal, snap } from "./crystal.js";

export const P = tones(["#152c60", "#214a9a", "#3270c6", "#4e9ae6", "#7ac2f8", "#a6defe", "#ccf1ff", "#eefcff", "#ffffff"], [0, 0, 2, 5, 9, 15, 26, 50, 92]);
const MIST = tones(["#7fa8d8", "#a4c8ee", "#c4e0f8", "#dcf0fe", "#eefaff", "#ffffff"], [0, 2, 6, 12, 20, 30]);
const UP = -Math.PI / 2;
export const THEME = {
  elem: "ice", steady: true, body: MIST, smoke: smoke(["#8fb8e4", "#aed2f4", "#c8e4fa", "#dcf2ff", "#edfaff", "#fbfeff"], true), light: { warm: [170, 218, 255], hot: [206, 236, 255], deep: [104, 164, 255], floor: [142, 202, 255], k: 0.72 },
  tip(c, k, dt) { const G = c.G, [x, y] = c.tipA; c.emit(18 + 40 * k, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(14, 26), w = G.range(4, 7), l = G.range(3, 6), T = G.range(0.26, 0.42); c.add({ life: T, draw: (p, u) => { if (c.released) return; const r = r0 * (1 - u) ** 1.2, a = a0 + p.t * w; crystal(c.front, P, (x + Math.cos(a) * r) * S, (y + Math.sin(a) * r * 0.85) * S, snap(a + Math.PI), l * S, 1.6, { frost: 0 }); } }); }); },
  orb(c, k, size) { const n = 6, R = lerp(2, size * 1.5, out2(k)) * S, [x, y] = c.tipA; for (let i = 0; i < n; i++) crystal(c.front, P, x * S, y * S, (i / n) * TAU + c.t * 1.2 + 0.2, R * (i % 2 ? 0.75 : 1), Math.max(1.2, R * 0.2), { frost: 0.3, sh: 0.45, base: 0.4 }); },
};
const spell = spellOf(THEME), { warm: COOL, hot: HOT } = THEME.light;

/** 雪花：小的一點、大的五格寬，一閃一閃慢慢飄 */
const PAT = [[[0, 0]], [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]], [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]];
export const flake = (c, o) => c.add({ floor: c.ground + c.G.range(-1, 5), s: 1, drag: 1.6, swirl: 4, sw: 50, ph: c.G.range(0, 6), life: 0.9, ...o, draw: (p, u) => { const L = c.on(p), x = Math.round(p.x * S), y = Math.round(p.y * S), f = Math.floor(p.t * 9 + p.ph) % 3, s = u > 0.8 ? 0 : Math.min(p.s, f === 2 ? Math.max(0, p.s - 1) : p.s); for (const [i, j] of PAT[s]) L.dot(x + i, y + j, P[i || j ? 6 : 8]); } });
/** 碎冰：轉著飛、掉到地上彈一下 */
export const chip = (c, o) => c.add({ g: 520, drag: 0.7, floor: c.ground + c.G.range(-3, 1), len: c.G.range(3, 8), wd: c.G.range(1.2, 2.6), a: c.G.range(0, TAU), w: c.G.range(-16, 16), life: c.G.range(0.5, 1.1), ...o, tick: (p, dt) => { if (p.floor != null && p.y >= p.floor - 0.1) p.w *= 0.8; p.a += p.w * dt; }, draw: (p, u) => { if (u > 0.82 && Math.floor(p.t * 24) % 2) return; const a = snap(p.a), k = u > 0.7 ? 1 - (u - 0.7) * 1.6 : 1, l = p.len * S * k; crystal(c.on(p), P, p.x * S - Math.cos(a) * l * 0.5, p.y * S - Math.sin(a) * l * 0.5, a, l, p.wd * S * k, { frost: 0, sh: 0.55, base: 0.3, glint: Math.floor(p.t * 11 + p.len) % 5 === 0 ? 0.5 : -1 }); } });
/** 寒氣：貼著地面往外爬的白霧 */
export const cold = (c, o) => { const f = c.ground + 3 - (o.r1 ?? 7) * 0.85; return c.puff({ smoke: true, h0: 3, h1: 5, r0: 3, r1: 7, drag: 2.4, life: 0.9, floor: f, ...o, y: Math.min(o.y, f) }); };

/** 一叢冰刺。list：[{ x, y, a 角度, len, w, t 第幾秒長出來, off 第幾秒碎, back, seed }]，單位是舞台格 */
export function spikes(c, list, t) {
  for (const p of list) { const q = t - p.t; if (q < 0 || (p.off != null && t >= p.off)) continue; const k = q < 0.1 ? out3(q / 0.1) * 1.06 : 1.06 - 0.06 * smooth(0.1, 0.18, q), near = p.off != null ? smooth(p.off - 0.24, p.off, t) : 0; crystal(p.back ? c.back : c.front, P, p.x * S, p.y * S, p.a, p.len * S * k, p.w * S * (0.6 + 0.4 * clamp(q / 0.06)), { white: q < 0.03 && p.seed % 2 ? 1 : q < 0.05 ? 0.4 : 0, glint: q > 0.16 ? (q - 0.16) * 3.4 - (p.seed % 5) * 0.12 : -1, crack: near * 1.4, seed: p.seed, frost: 0.12 }); }
}
/** 一根冰刺碎掉：沿著它的長度散成碎片、一點雪花 */
export function burst(c, p, k = 1) { const G = c.G, n = Math.max(2, Math.round((p.len / 9) * k)), ca = Math.cos(p.a), sa = Math.sin(p.a); for (let i = 0; i < n; i++) { const u = (i + G.next()) / n, v = G.range(40, 190), b = p.a + G.range(-1.5, 1.5); chip(c, { x: p.x + ca * p.len * u, y: Math.min(c.ground - 1, p.y + sa * p.len * u), vx: Math.cos(b) * v, vy: Math.sin(b) * v * 0.8 - G.range(20, 90), len: G.range(3, Math.min(13, 4 + p.w * 1.5)), wd: G.range(1.2, Math.max(1.8, p.w * 0.6)), back: p.back && G.chance(0.7) }); } if (G.chance(0.6)) flake(c, { x: p.x + ca * p.len * 0.6, y: p.y + sa * p.len * 0.6, vx: G.range(-50, 50), vy: -G.range(10, 80), s: 2, life: G.range(0.6, 1.2), back: p.back }); }
/** 地上的霜：從中間往外爬，邊緣是枝狀的；R 半徑、life 多久 */
export const rime = (c, x, R, life = 1.6, spread = 4) => c.add({ life, draw: (p, u) => { const L = c.back, cx = x * S, cy = (c.ground + 3) * S, k = out3(p.t * spread) * (1 - in2(smooth(0.7, 1, u))), rx = R * S * k, ry = Math.max(3, rx * 0.15); if (rx < 3) return; const y0 = Math.max(0, Math.ceil(cy - ry)), y1 = Math.min(L.h - 1, Math.floor(cy + ry)); L.row(y0, y1); for (let Y = y0; Y <= y1; Y++) for (let X = Math.max(0, Math.ceil(cx - rx)); X <= Math.min(L.w - 1, cx + rx); X++) { const d = Math.hypot((X - cx) / rx, (Y - cy) / ry), n = noise(X * 0.11, Y * 0.5, 12); if (d > 0.62 + 0.42 * n) continue; const o = (Y * L.w + X) * 4; if (!L.b[o]) L.b[o + 3] = 4; if (Math.abs(noise(X * 0.09 + 5, Y * 0.42, 31) - 0.5) < 0.04 && d < 0.95) L.px(X, Y, d > 0.7 ? 4 : 5); } } });

/** 打中的共同收尾：碎片、雪花、寒氣、數字、墨滴 */
export function shards(c, x, y, k = 1, { chips = 34, flakes = 20, runes = 12, ink = true, frost = 54, wave = 1 } = {}) {
  const G = c.G, g = c.ground;
  if (wave) { c.wave({ x, y: g, r0: 14 * k, r1: 150 * k, life: 0.5, push: 6 * wave, i: 0.4 }); c.wave({ x, y, r0: 30 * k, r1: 120 * k, ys: 0.92, life: 0.34, t: -0.02, th: 0.14, push: 3.4 * wave, i: 0.1 }); }
  for (let i = 0; i < chips * k; i++) { const a = UP + G.range(-1.9, 1.9), v = G.range(110, 400) * k ** 0.7; chip(c, { t: -G.range(0, 0.03), x: x + Math.cos(a) * 9 * k, y: Math.min(g - 2, y + Math.sin(a) * 9 * k), vx: Math.cos(a) * v, vy: Math.sin(a) * v, back: i % 3 === 0 }); }
  for (let i = 0; i < 40 * k; i++) { const a = UP + G.range(-2, 2), v = G.range(140, 420) * k ** 0.6; c.spark({ x: x + Math.cos(a) * 12, y: Math.min(g - 2, y + Math.sin(a) * 12), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.2, 0.5), g: 200, drag: 2.4, floor: g + 2, back: i % 3 !== 0 }); }
  for (let i = 0; i < flakes * k; i++) { const a = G.range(0, TAU), v = G.range(20, 130) * k; flake(c, { t: -G.range(0, 0.2), x: x + Math.cos(a) * 14, y: Math.min(g - 6, y + Math.sin(a) * 12), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 26, s: G.pick([0, 1, 1, 2]), life: G.range(0.8, 1.7), back: G.chance(0.35) }); }
  for (let i = 0; i < 12 * k; i++) { const s = i % 2 ? 1 : -1; cold(c, { t: -0.02 * i, x: x + s * G.range(4, 16) * k, y: g - G.range(0, 4), vx: s * G.range(50, 190) * k, vy: -G.range(0, 12), r1: G.range(5, 9), life: G.range(0.6, 1.1), back: i % 3 === 0 }); }
  if (ink) for (let i = 0; i < 7; i++) { const a = UP + (i / 6 - 0.5) * 2.8, v = G.range(200, 330); c.drop({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.8, 1.2) }); }
  for (let i = 0; i < runes; i++) { const a = UP + (i / Math.max(1, runes - 1) - 0.5) * 3, v = G.range(150, 250) * k; c.rune({ t: -G.range(0.02, 0.08), x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, g: 10, drag: 2.4, life: G.range(0.7, 1.15), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
  if (frost) rime(c, x, frost);
}
/** 怪物結霜：身上冒寒氣、掉冰屑 */
export function chill(c, u, dt, long = 1) { const G = c.G, m = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }, k = 1 - smooth(0.9 * long, 1.5 * long, u); if (!m || u < 0.2 || k <= 0) return; c.emit(16 * k, dt, () => cold(c, { x: m.x + G.range(-0.5, 0.5) * m.w, y: c.ground - m.h * G.range(0.05, 0.6), vx: G.range(-14, 14), vy: -G.range(4, 22), r0: 1.6, r1: G.range(3, 5), life: G.range(0.4, 0.8), back: G.chance(0.4) })); c.emit(12 * k, dt, () => chip(c, { x: m.x + G.range(-0.4, 0.4) * m.w, y: c.ground - m.h * G.range(0.3, 0.9), vx: G.range(-20, 20), vy: 0, len: G.range(2, 4), wd: 1.2, life: 0.6 })); c.emit(9 * k, dt, () => flake(c, { x: m.x + G.range(-20, 20), y: c.ground - G.range(4, m.h), vx: G.range(-12, 12), vy: -G.range(6, 30), s: G.pick([1, 2]), life: G.range(0.6, 1) })); }
function release(c, k = 1) {
  if (c.quiet) return;
  const G = c.G, [x, y] = c.tipB; c.shake = 4; c.wave({ x: c.px, y: c.ground + 2, r0: c.R * 0.8, r1: c.R * 2.2, ys: 0.3, life: 0.4, th: 0.2, push: 5, i: 0.3 });
  for (let i = 0; i < 14 * k; i++) { const a = G.range(-0.9, 0.9), v = G.range(80, 260); chip(c, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, len: G.range(2, 5), life: G.range(0.3, 0.6) }); }
  for (let i = 0; i < 10 * k; i++) cold(c, { x: x + G.range(-4, 8), y: y + G.range(-5, 5), vx: G.range(20, 110), vy: G.range(-26, 26), r0: 2, r1: G.range(3.5, 6), life: G.range(0.24, 0.5) });
  for (let i = 0; i < 22; i++) { const b = G.range(0, TAU); c.ember({ x: c.px + Math.cos(b) * c.R, y: c.ground + 2 + Math.sin(b) * c.R * 0.3, vx: Math.cos(b) * 60, vy: -G.range(20, 90), life: G.range(0.5, 1), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); }
}

// ── 第 1 級 冰槍 ──
const lance = spell("冰槍", { hit: 0.78, life: 2.4, seed: 4 }, (c) => {
  const REL = 0.54, HIT = 0.78, OFF = HIT + 0.34, [hx, hy] = c.hit, G = c.G, LEN = 46, at = (t) => c.line([c.tipB[0] + 12, c.tipB[1]], [hx - 12, hy], clamp((t - REL) / (HIT - REL)) ** 1.25), ang = Math.atan2(hy - c.tipB[1], hx - 12 - c.tipB[0] - 12), V = (hx - 24 - c.tipB[0]) / (HIT - REL); let done = false, broke = false;
  // 打中的冰花：往四面八方的冰刺，長短粗細都不一樣
  const flower = Array.from({ length: 17 }, (_, i) => { const a = UP + ((i / 16) - 0.5) * 4.1 + G.range(-0.1, 0.1), big = i % 3 === 1; return { x: hx + 2, y: hy + 2, a, len: (big ? G.range(38, 50) : G.range(18, 33)) * (Math.sin(a) > 0.2 ? 0.45 : 1), w: big ? G.range(4, 5.4) : G.range(2.2, 3.6), t: HIT + 0.012 * (i % 4), off: OFF + 0.02 * (i % 5), back: i % 2 === 0, seed: i * 7 + 3 }; });
  return {
    step(t, dt) {
      if (t < REL) { c.gather(t / REL, dt, { rate: 0.6 }); if (t > 0.26) c.emit(60, dt, () => { const a = G.range(0, TAU), r = G.range(12, 26), x = c.tipB[0] + 14, y = c.tipB[1], T = 0.2; flake(c, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / T, vy: -Math.sin(a) * r / T, drag: 0, sw: 0, s: G.pick([0, 1, 2]), life: T }); }); } else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const [x, y] = at(t); c.emit(130, dt, () => cold(c, { x: x - G.range(4, 30), y: y + G.range(-3, 3), vx: V * 0.06, vy: G.range(-16, 16), r0: 1.6, r1: G.range(2.6, 5), life: G.range(0.24, 0.5), back: G.chance(0.6) })); c.emit(90, dt, () => chip(c, { x: x - G.range(0, 26), y: y + G.range(-4, 4), vx: V * G.range(0.05, 0.4), vy: G.range(-80, 60), len: G.range(2, 5), life: G.range(0.3, 0.6) })); c.emit(90, dt, () => flake(c, { x: x - G.range(6, 40), y: y + G.range(-9, 9), vx: V * 0.05, vy: G.range(-20, 20), s: G.pick([0, 1, 1, 2]), life: G.range(0.3, 0.7) })); c.emit(20, dt, () => c.rune({ x: x - 20, y: y + G.range(-8, 8), vx: V * 0.1, vy: -G.range(8, 30), life: G.range(0.4, 0.7) })); c.emit(40, dt, () => cold(c, { x: x - G.range(0, 20), y: c.ground, vx: -G.range(0, 30), vy: -2, r0: 1.4, r1: 3.4, life: 0.5 })); }
      if (t >= HIT && !done) { done = true; c.shake = 14; shards(c, hx, hy, 1, { chips: 22 }); }
      if (t >= OFF && !broke) { broke = true; c.shake = Math.max(c.shake, 8); c.wave({ x: hx, y: hy, r0: 20, r1: 90, ys: 0.9, life: 0.3, push: 3 }); for (const p of flower) burst(c, p, 0.8); for (let i = 0; i < 6; i++) cold(c, { x: hx + G.range(-24, 24), y: hy + G.range(-16, 12), vx: G.range(-40, 40), vy: -G.range(0, 30), r1: G.range(6, 10), life: G.range(0.5, 0.9) }); }
      if (t >= HIT) chill(c, t - HIT, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t >= REL && u < 0) { const [x, y] = at(t); c.lights.push({ x, y, z: 10, r: 160, i: 0.85, c: COOL, cast: true }); c.look = { ...c.look, bloom: 0.62, shafts: 0.3, cx: x, cy: y }; } if (u >= 0) { const k = c.look; c.hitLight(u, hx, hy); if (t > OFF && t < OFF + 0.4) c.lights.push({ x: hx, y: hy - 10, z: 14, r: 150, i: 0.7 * (1 - (t - OFF) / 0.4), c: HOT }); c.look = { ...c.hitLook(u, hx, hy), rise: k.rise, riseY: k.riseY }; } c.dusk(t < HIT ? smooth(0, 0.34, t) : u < 0.045 ? 1.5 : 1.12 * (1 - smooth(0.55, 1.25, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL);
      // 冰槍在杖前凝出來：從中間往兩頭長
      if (t > 0.3 && t < REL) { const k = out3((t - 0.3) / (REL - 0.34)); crystal(c.front, P, (c.tipB[0] + 12 - LEN * 0.4 * k) * S, c.tipB[1] * S, ang, LEN * k * S, 4.2 * (0.5 + 0.5 * k) * S, { sh: 0.5, white: 1 - k, glint: k * 1.2, frost: 0.2, base: 0.2 }); } },
    over(t) { if (t >= REL && t < HIT) { const [x, y] = at(t), ca = Math.cos(ang), sa = Math.sin(ang); for (let i = 0; i < 7; i++) { const s = i / 6, w = t * 34 - s * 5.5, r = 9 + 5 * s, X = x - 8 - s * 34, z = Math.cos(w); crystal(z > 0 ? c.front : c.back, P, X * S, (y + Math.sin(w) * r) * S, ang, (9 - 4 * s) * S, 1.8 * S, { frost: 0, sh: 0.4, base: 0.2 }); } crystal(c.front, P, (x - ca * LEN * 0.62) * S, (y - sa * LEN * 0.62) * S, ang, LEN * S, 5.6 * S, { sh: 0.5, glint: (t * 7) % 1.2, frost: 0.24, base: 0.2, seed: 2 }); } spikes(c, flower, t); },
  };
});

// ── 第 2 級 冰柱突刺 ──
const pillars = spell("冰柱突刺", { hit: 0.86, life: 2.9, seed: 12 }, (c) => {
  const REL = 0.56, HIT = 0.86, OFF = 1.62, [hx] = c.hit, G = c.G, g = c.ground; let done = false; const broke = new Set();
  // 中間三根最高，旁邊往外斜；後排先畫、前排矮一點，怪物夾在中間看得到
  const bed = [[0, 0, 122, 11, 1], [-13, -0.13, 98, 9, 1], [14, 0.12, 104, 9, 1], [-27, -0.3, 70, 7.5, 1], [29, 0.28, 76, 8, 1], [-40, -0.52, 46, 5.5, 1], [42, 0.5, 50, 6, 1], [-20, -0.2, 44, 7, 0], [21, 0.2, 48, 7, 0], [-33, -0.46, 30, 5, 0], [35, 0.44, 34, 5.4, 0], [-4, -0.06, 24, 6, 0], [7, 0.1, 19, 5, 0], [-50, -0.74, 26, 4, 0], [53, 0.72, 28, 4, 0]].map(([dx, tilt, len, w, back], i) => ({ x: hx + dx, y: g + (back ? 1 : 4), a: UP + tilt + G.range(-0.03, 0.03), len, w, t: HIT + Math.abs(dx) * 0.0016, off: OFF + 0.02 * (i % 4) + (122 - len) * 0.0016, back: !!back, seed: i * 11 + 5 }));
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c, 0.7); }
      if (t > 0.42 && t < HIT) { c.emit(60, dt, () => cold(c, { x: hx + G.range(-40, 40), y: g + G.range(0, 4), vx: G.range(-20, 20), vy: -G.range(2, 14), r0: 1.4, r1: G.range(2.6, 4.6), life: G.range(0.3, 0.6), back: G.chance(0.5) })); c.emit(60, dt, () => flake(c, { x: hx + G.range(-36, 36), y: g - G.range(0, 6), vx: 0, vy: -G.range(20, 80), s: G.pick([0, 1, 2]), life: G.range(0.3, 0.7) })); }
      if (t >= HIT && !done) { done = true; c.shake = 17; shards(c, hx, g - 14, 1, { chips: 30, runes: 14, frost: 74 }); }
      for (const p of bed) if (t >= p.off && !broke.has(p)) { if (!broke.size) { c.shake = Math.max(c.shake, 11); c.wave({ x: hx, y: g - 40, r0: 20, r1: 130, ys: 0.8, life: 0.36, push: 4 }); } broke.add(p); burst(c, p, 1); }
      if (t > HIT && t < OFF) c.emit(40, dt, () => cold(c, { x: hx + G.range(-50, 50), y: g + G.range(-2, 4), vx: G.range(-40, 40), vy: -G.range(0, 10), r0: 2, r1: G.range(4, 7), life: G.range(0.5, 0.9), back: G.chance(0.4) }));
      if (t >= OFF) chill(c, t - OFF + 0.2, dt);
    },
    light(t) { const u = t - HIT, v = t - OFF, off = c.released ? clamp((t - REL) / 0.5) : 0, open = smooth(0.34, HIT, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t > 0.34 && u < 0) c.lights.push({ x: hx, y: g + 4, z: 14, r: 95, ry: 52, i: 0.8 * open, c: THEME.light.floor });
      if (u >= 0) { const hot = u < 0.045, p = 1 - smooth(OFF - HIT, OFF - HIT + 0.7, u); c.lights.push({ x: hx - (hot ? 0 : 22), y: g - 44, z: hot ? -16 : 20, r: hot ? 250 : 220, i: (hot ? 1.3 : 0.92 * p), c: u < 0.16 ? HOT : COOL, cast: true }); if (v > 0 && v < 0.4) c.lights.push({ x: hx, y: g - 60, z: 14, r: 210, i: 0.9 * (1 - v / 0.4), c: HOT }); c.look = { ...c.hitLook(u, hx, g - 40, 1.1), bloom: 0.5 + 0.2 * (v > 0 ? 1 - smooth(0, 0.4, v) : 0), rise: 0.5 * p, riseY: [g - 12, g + 16] }; }
      c.dusk(t < HIT ? 1.1 * smooth(0, 0.4, t) : u < 0.045 ? 1.5 : 1.1 * (1 - smooth(0.9, 1.7, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); if (t < REL) c.orb(t / REL); const k = clamp((t - 0.3) / 0.42), o = clamp((t - HIT - 0.4) / 0.5); if (k > 0) magicCircle(c.back, Math.round(hx * S), Math.round((g + 2) * S), Math.round(46 * S * (1 + 0.1 * o)), 0.3, t * 1.6, { k, off: o, elem: "ice", spin: -1, pulse: t > HIT ? 1 : 0 });
      if (t >= REL && t < REL + 0.22) { const e = clamp((t - REL) / 0.2), [x, y] = c.line(c.tipB, [hx, g], e), a = Math.atan2(g - c.tipB[1], hx - c.tipB[0]); crystal(c.front, P, (x - Math.cos(a) * 14) * S, (y - Math.sin(a) * 14) * S, a, 16 * S, 2.4 * S, { sh: 0.4, base: 0.2, glint: 0.6 }); } },
    over(t) { spikes(c, bed, t); },
  };
});

// ── 第 3 級 冰河 ──
const glacier = spell("冰河", { hit: 1, life: 2.9, seed: 21 }, (c) => {
  const REL = 0.54, HIT = 1, OFF = 1.56, [hx, hy] = c.hit, G = c.G, g = c.ground, x0 = c.px + 40, N = 9; let done = false; const broke = new Set(), bed = [];
  for (let i = 0; i < N; i++) { const q = i / (N - 1), x = lerp(x0, hx - 24, q), tm = REL + 0.03 + q * (HIT - REL - 0.08), H = lerp(18, 58, q ** 1.2); for (let j = 0; j < 4; j++) bed.push({ x: x + (j - 1.5) * 6 + G.range(-2, 2), y: g + (j % 2 ? 4 : 1), a: UP + 0.34 + (j - 1.5) * 0.2 + G.range(-0.06, 0.06), len: H * [0.62, 1, 0.8, 0.5][j] * G.range(0.9, 1.1), w: H * 0.085 + 1.4, t: tm + j * 0.012, off: OFF + q * 0.2 + j * 0.01, back: j % 2 === 0, seed: i * 13 + j * 5 }); }
  for (let i = 0; i < 13; i++) { const q = i / 12 - 0.5, mid = 1 - Math.abs(q) * 1.3; bed.push({ x: hx + q * 58, y: g + (i % 2 ? 4 : 1), a: UP + q * 1.5 + 0.12, len: (i % 2 ? 54 : 98) * mid + 12, w: (i % 2 ? 5 : 8.6) * (0.6 + 0.4 * mid), t: HIT + Math.abs(q) * 0.05, off: OFF + 0.26 + Math.abs(q) * 0.06, back: i % 2 === 0, seed: i * 17 + 2 }); }
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c); rime(c, (x0 + hx) / 2, (hx - x0) / 2 + 40, 2, 2.4); }
      for (const p of bed) if (!p.up && t >= p.t) { p.up = true; if (p.len > 20 && G.chance(0.6)) { for (let i = 0; i < 3; i++) chip(c, { x: p.x, y: g - 2, vx: G.range(-60, 150), vy: -G.range(80, 220), len: G.range(2, 5), life: G.range(0.3, 0.7) }); cold(c, { x: p.x, y: g, vx: G.range(-40, 60), vy: -6, r1: G.range(4, 7), life: 0.6, back: G.chance(0.5) }); if (t < HIT) c.shake = Math.max(c.shake, 5); } }
      if (t >= HIT && !done) { done = true; c.shake = 19; shards(c, hx, hy, 1.15, { chips: 34, runes: 14, frost: 80 }); }
      for (const p of bed) if (t >= p.off && !broke.has(p)) { broke.add(p); burst(c, p, p.len > 40 ? 0.9 : 0.55); if (broke.size % 9 === 1) c.shake = Math.max(c.shake, 7); }
      if (t > HIT && t < OFF + 0.2) c.emit(50, dt, () => cold(c, { x: G.range(x0, hx + 40), y: g + G.range(-1, 4), vx: G.range(-20, 40), vy: -G.range(0, 10), r0: 2, r1: G.range(4, 7), life: G.range(0.5, 0.9), back: G.chance(0.4) }));
      if (t >= OFF + 0.3) chill(c, t - OFF - 0.1, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0, v = t - OFF; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t >= REL && u < 0) { const x = lerp(x0, hx, (t - REL) / (HIT - REL)); c.lights.push({ x: x - 8, y: g - 34, z: 16, r: 170, i: 0.9, c: COOL, cast: true }); c.look = { ...c.look, bloom: 0.56, shafts: 0.3, cx: x, cy: g - 30 }; }
      if (u >= 0) { const hot = u < 0.045, p = 1 - smooth(0.7, 1.4, u); c.lights.push({ x: hx - (hot ? 0 : 20), y: hy - 14, z: hot ? -16 : 18, r: hot ? 260 : 230, i: hot ? 1.35 : 0.95 * p, c: u < 0.16 ? HOT : COOL, cast: true }, { x: (x0 + hx) / 2, y: g - 20, z: 14, r: 150, i: 0.5 * p, c: COOL }); if (v > 0.1 && v < 0.6) c.lights.push({ x: hx, y: g - 40, z: 14, r: 200, i: 0.8 * (1 - (v - 0.1) / 0.5), c: HOT }); c.look = { ...c.hitLook(u, hx, hy, 1.1), bloom: 0.52 }; }
      c.dusk(t < HIT ? 1.05 * smooth(0, 0.36, t) : u < 0.045 ? 1.5 : 1.12 * (1 - smooth(0.8, 1.6, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) { spikes(c, bed, t); },
  };
});

// ── 第 4 級 絕對零度 ──
const zero = spell("絕對零度", { hit: 1.3, life: 3.9, R: 58, seed: 40 }, (c) => {
  const REL = 0.7, FALL = 0.98, HIT = 1.3, OFF = 2.02, [hx, hy] = c.hit, G = c.G, g = c.ground, W = c.W, sky = [hx, 26]; let done = false, broke = false;
  // 全場的冰：中間一大叢，兩邊一路長到畫面邊
  const bed = Array.from({ length: 17 }, (_, i) => { const q = i / 16 - 0.5, mid = 1 - Math.abs(q) * 1.2, b = i % 2; return { x: hx + q * 86, y: g + (b ? 5 : 1), a: UP + q * 1.35, len: (b ? 58 : 112) * mid + 14, w: (b ? 6 : 10.5) * (0.55 + 0.45 * mid), t: HIT + Math.abs(q) * 0.07, off: OFF, back: !b, seed: i * 19 + 7 }; });
  for (let x = 10; x < W; x += G.range(9, 15)) { const d = Math.abs(x - hx); if (d < 44 || Math.abs(x - c.px) < 20) continue; const h = G.range(9, 24) * (1.2 - d / (W * 1.3)); bed.push({ x, y: g + G.range(1, 6), a: UP + Math.sign(x - hx) * G.range(0.05, 0.4), len: h, w: h * 0.13 + 1.2, t: HIT + d / 620, off: OFF, back: G.chance(0.5), seed: Math.round(x) }); }
  /** 大雪花：六根主枝、每根兩對小枝，全部用冰晶拼 */
  const snow = (x, y, R, rot, k, white) => { for (let i = 0; i < 6; i++) { const a = rot + (i / 6) * TAU, ca = Math.cos(a), sa = Math.sin(a) * 0.96, L = i % 3 ? c.front : c.back; crystal(L, P, x * S, y * S, a, R * k * S, 3.4 * S, { sh: 0.8, white, frost: 0, base: 0.5, glint: (c.t * 1.6 + i * 0.17) % 1.6 }); for (const [u, l] of [[0.42, 0.36], [0.66, 0.26]]) for (const s of [-1, 1]) crystal(L, P, (x + ca * R * u * k) * S, (y + sa * R * u * k) * S, a + s * 0.95, R * l * k * S, 2.2 * S, { sh: 0.5, white, frost: 0, base: 0.5 }); } for (let i = 0; i < 6; i++) crystal(c.front, P, x * S, y * S, rot + ((i + 0.5) / 6) * TAU, R * 0.24 * k * S, 2.6 * S, { sh: 0.4, white, frost: 0.3 }); };
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.7 }); else if (!c.released) { c.released = true; release(c, 1.2); }
      if (t > 0.3 && t < HIT) c.emit(90 * smooth(0.3, 0.9, t), dt, () => flake(c, { x: G.next() * W, y: -4, vx: G.range(-16, 16), vy: G.range(60, 170), drag: 0, s: G.pick([0, 1, 1, 2]), life: G.range(0.7, 1.3), back: G.chance(0.6) }));      // 全場開始飄雪
      if (t >= FALL && t < HIT) { const y = lerp(sky[1] + 10, hy - 6, in2((t - FALL) / (HIT - FALL))); c.emit(120, dt, () => cold(c, { x: hx + G.range(-30, 30), y: y - G.range(0, 30), vx: G.range(-12, 12), vy: -G.range(0, 20), r0: 2, r1: G.range(3, 6), life: G.range(0.24, 0.5), back: true })); }
      if (t >= HIT && !done) { done = true; c.shake = 22; shards(c, hx, hy - 6, 1.5, { chips: 26, flakes: 24, runes: 18, frost: 0, wave: 1.6 }); c.wave({ t: -0.06, x: hx, y: g, r0: 30, r1: 260, life: 0.7, push: 7, i: 0.25 }); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) cold(c, { t: -i * 0.022, x: hx + s * (20 + i * 11), y: g + G.range(-2, 4), vx: s * G.range(60, 160), vy: -G.range(0, 10), r0: 3, r1: G.range(6, 11), life: G.range(0.6, 1.1), back: i % 2 === 0 }); }
      // 凍住的那段：幾乎不動，只有寒氣和一點點雪
      if (t > HIT + 0.2 && t < OFF) c.emit(24, dt, () => flake(c, { x: G.next() * W, y: G.range(10, 120), vx: G.range(-5, 5), vy: G.range(4, 14), s: G.pick([1, 2]), life: G.range(0.5, 1) }));
      if (t >= OFF && !broke) { broke = true; c.shake = 25; c.wave({ x: hx, y: g - 30, r0: 20, r1: 220, ys: 0.8, life: 0.5, push: 7, i: 0.3 }); for (const p of bed) burst(c, p, p.len > 50 ? 1 : 0.7); for (let i = 0; i < 26; i++) flake(c, { x: hx + G.range(-60, 60), y: g - G.range(10, 100), vx: G.range(-120, 120), vy: -G.range(20, 140), g: 40, s: 2, life: G.range(0.9, 1.7), back: G.chance(0.4) }); for (let i = 0; i < 14; i++) c.rune({ x: hx + G.range(-40, 40), y: g - G.range(20, 90), vx: G.range(-110, 110), vy: -G.range(40, 160), g: 30, life: G.range(0.8, 1.3) }); }
      if (t >= OFF) chill(c, t - OFF + 0.2, dt, 1.2);
    },
    light(t) { const u = t - HIT, v = t - OFF, off = c.released ? clamp((t - REL) / 0.6) : 0, open = smooth(0.35, 0.85, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t > 0.35 && u < 0) { const y = t < FALL ? sky[1] + 8 : lerp(sky[1] + 10, hy - 6, in2((t - FALL) / (HIT - FALL))); c.lights.push({ x: hx, y, z: 16, r: 200, i: (0.6 + 0.3 * smooth(FALL, HIT, t)) * open, c: COOL, cast: t > REL }); c.look = { ...c.look, bloom: 0.6, shafts: 0.45, cx: hx, cy: y, rise: t > REL ? 0 : c.look.rise }; }
      if (u >= 0) { const hot = u < 0.05, p = 1 - smooth(OFF - HIT + 0.2, OFF - HIT + 1.1, u); c.lights.push({ x: hx - (hot ? 0 : 24), y: hy - 24, z: hot ? -18 : 22, r: hot ? 300 : 280, i: hot ? 1.2 : 0.95 * p, c: u < 0.16 ? HOT : COOL, cast: true }, { x: c.px + 20, y: g - 10, z: 18, r: 150, i: 0.4 * p * smooth(0.1, 0.4, u), c: COOL }); if (v > 0 && v < 0.6) c.lights.push({ x: hx, y: g - 46, z: 12, r: 280, i: 1.1 * (1 - v / 0.6), c: HOT }); c.look = { ...c.hitLook(u, hx, hy - 14, 1.4), bloom: 0.42 + 0.26 * (v > 0 ? 1 - smooth(0, 0.5, v) : 0), wide: 0.3 * (1 - smooth(0.02, 0.24, u)), shafts: Math.max(1.4 * (1 - smooth(0.04, 0.5, u)), v > 0 ? 1.3 * (1 - smooth(0, 0.5, v)) : 0) }; }
      c.dusk(t < HIT ? 1.22 * smooth(0, 0.7, t) : u < 0.05 ? 1.5 : 1.16 * (1 - smooth(1.2, 2.2, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.7) : 0; c.floorCircle(clamp(t / 0.46), off); if (t < REL) c.orb(t / REL, 10); const k = clamp((t - 0.32) / 0.5), o = clamp((t - FALL - 0.1) / 0.5); if (k > 0 && o < 1) magicCircle(c.back, Math.round(sky[0] * S), Math.round(sky[1] * S), Math.round(80 * S), 0.31, t, { k, off: o, elem: "ice", spin: 1, pulse: t > REL ? 1 : 0, base: false });
      // 霜從落點往兩邊爬滿整個地面
      if (t > HIT && t < OFF + 1.1) { const L = c.back, reach = (t - HIT) * 700, gone = smooth(OFF + 0.2, OFF + 1.1, t); L.row(Math.round((g - 1) * S), Math.round((g + 9) * S)); for (let X = 0; X < L.w; X++) { const d = Math.abs(X / S - hx); if (d > reach) continue; const top = g - 1 + 3 * noise(X * 0.07, 3, 8); for (let Y = Math.round(top * S); Y <= (g + 5 + 4 * noise(X * 0.09, 7, 9)) * S; Y++) { if (noise(X * 0.12, Y * 0.3, 14) < gone * 1.1) continue; const o2 = (Y * L.w + X) * 4; if (!L.b[o2]) L.b[o2 + 3] = 4; if (Math.abs(noise(X * 0.08 + 4, Y * 0.36, 33) - 0.5) < 0.035) L.px(X, Y, d > reach - 14 ? 7 : 4); } } } },
    over(t) {
      if (t > 0.5 && t < HIT) { const k = out3((t - 0.5) / 0.4), y = t < FALL ? sky[1] + 10 : lerp(sky[1] + 10, hy - 6, in2((t - FALL) / (HIT - FALL))); snow(hx, y, lerp(20, 40, smooth(0.5, HIT, t)), t * 1.7, k, t < 0.56 ? 0.6 : 0); }
      spikes(c, bed, t);
    },
  };
});

/** 冰的四級：SPELLS.ice[級數 - 1] */
export const ICE = [lance, pillars, glacier, zero];
