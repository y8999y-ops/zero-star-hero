// 五個大招（集滿三顆數晶，下一題答對自動放）。比第 4 級再大一級：起 → 承 → 轉 → 合。
//   起（0～1 秒，每個屬性都一樣）　三顆數晶從腳下升起、繞著主角轉 → 合成一顆 → 直直射上天，開出蓋滿天空的大陣
//   承、轉（1～2.3 秒）　　　　　　每個屬性自己的，一拍一拍逼近
//   合（2.3 秒）　　　　　　　　　 最後一擊，之後 1.5 秒慢慢收
//   火 流星焚天：流星雨一顆比一顆近 → 最後一顆巨大的　　水 萬潮歸海：地上淹起來 → 兩道大浪從左右夾過來，撞成一根水柱
//   冰 千冰封界：全場結冰、冰牆圍起來 → 怪物被封進大冰塊 → 一起碎　　森 萬木參天：兩棵樹先長 → 腳下竄出世界樹，花漫天
//   雷 九天雷鳴：九道雷圍成一圈、連成九角星 → 正中間劈下最粗的一道
import { S, TAU, clamp, lerp, smooth, out3, noise, rad, tones, Layer } from "./core.js";
import { magicCircle } from "./circle.js";
import { spellOf } from "./parts.js";
import { crystal } from "./crystal.js";
import * as F from "./fire.js"; import * as A from "./water.js"; import * as I from "./ice.js"; import * as W from "./forest.js"; import * as T from "./thunder.js";
import { leaf, stem, flower } from "./plant.js"; import { bolt } from "./bolt.js";

const REL = 1, UP = -Math.PI / 2;
/** 數晶的九階（深→白） */
const GEM = {
  fire: tones(["#4a1020", "#7c1626", "#b82626", "#e4441c", "#fa7422", "#ffa53a", "#ffd070", "#fff0c0", "#ffffff"], [0, 0, 3, 8, 14, 22, 34, 60, 110]),
  water: A.P, ice: I.P,
  forest: tones(["#0b2e26", "#124a34", "#1a743e", "#2c9e48", "#54c652", "#8ce466", "#c6f890", "#f2ffd4", "#ffffff"], [0, 0, 3, 7, 12, 20, 32, 58, 110]),
  thunder: tones(["#22104e", "#38187e", "#5628b2", "#783ee0", "#9a62fa", "#ba8eff", "#dabeff", "#f6eaff", "#ffffff"], [0, 0, 3, 7, 12, 20, 32, 58, 110]),
};
/** 一顆數晶：上短下長的菱形寶石 */
function gem(L, P, x, y, r, { white = 0, glint = -1 } = {}) { crystal(L, P, x * S, y * S + 1, UP, r * 1.2 * S, r * 0.74 * S, { sh: 0.12, base: 1, frost: 0, white, glint }); crystal(L, P, x * S, y * S, -UP, r * 1.6 * S, r * 0.74 * S, { sh: 0.08, base: 1, frost: 0, white, glint: glint < 0 ? -1 : 1.4 - glint }); }

/** 共同的開場。回傳 { step, light, under, over }，每一招在自己的裡面先叫它 */
function opening(c, attr) {
  const P = GEM[attr], g = c.ground, px = c.px, G = c.G, C = c.theme.light, sky = [Math.min(c.W - 118, (px + c.hit[0]) / 2 + 40), 15];
  const at = (i, t) => { const up = smooth(0.06 + 0.07 * i, 0.64, t), near = smooth(0.7, 0.92, t), a = i * 2.094 + t * 5 + t * t * 2.4, r = 40 * (0.45 + 0.55 * up) * (1 - near), z = Math.sin(a); return [px + Math.cos(a) * r, lerp(g + 3, g - 88, up) + z * r * 0.24, z, up]; };
  return {
    sky,
    step(t, dt) {
      if (t < REL) { c.gather(t / REL, dt, { rate: 0.9 }); for (let i = 0; i < 3; i++) { const [x, y, z, up] = at(i, t); if (up > 0.02) c.emit(38, dt, () => c.ember({ x: x + G.range(-3, 3), y: y + G.range(0, 8), vx: G.range(-10, 10), vy: G.range(6, 40), life: G.range(0.25, 0.55), s: G.pick([1, 2]), back: z < 0 })); } }
      else if (!c.released) { c.released = true; c.shake = 5; c.wave({ x: px, y: g + 2, r0: 50, r1: 190, ys: 0.3, life: 0.5, th: 0.2, push: 6, i: 0.35 }); for (let i = 0; i < 46; i++) { const b = G.range(0, TAU), r = 62 * G.pick([1, 1.55]); c.ember({ x: px + Math.cos(b) * r, y: g + 2 + Math.sin(b) * r * 0.3, vx: Math.cos(b) * 40, vy: -G.range(60, 200), life: G.range(0.5, 1.1), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); } for (let i = 0; i < 30; i++) c.spark({ x: px + G.range(-4, 4), y: g - 90, vx: G.range(-160, 160), vy: -G.range(40, 260), life: G.range(0.2, 0.5), drag: 3, back: i % 2 === 0 }); }
    },
    light(t) { const off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t < REL + 0.16) { const y = lerp(g, g - 88, smooth(0.1, 0.64, t)), hot = smooth(0.84, 0.96, t); c.lights.push({ x: px, y, z: 22, r: 120 + 90 * hot, i: (0.5 * smooth(0.06, 0.4, t) + 0.6 * hot) * (1 - smooth(REL, REL + 0.16, t)) * c.fl, c: C.warm, cast: hot > 0.3 }); } if (t > REL) c.lights.push({ x: sky[0], y: sky[1] + 8, z: 18, r: 230, ry: 150, i: 0.55 * smooth(REL, REL + 0.3, t), c: C.floor }); c.dusk(1.42 * smooth(0, 0.42, t)); },
    under(t, close = 9) {
      const off = c.released ? clamp((t - REL) / 0.6) : 0; c.floorCircle(clamp(t / 0.5), off); if (t < REL) c.orb(Math.min(1, t / 0.7), 7);
      if (off < 1 && t > 0.2) magicCircle(c.back, Math.round(px * S), Math.round((g + 2) * S), Math.round(98 * S * (1 + 0.1 * out3(off))), 0.3, t, { k: clamp((t - 0.2) / 0.6), off: smooth(0.2, 1, off), elem: attr, spin: -0.8, base: false, pulse: t > 0.9 && off < 0.2 ? 1 : 0 });
      const k = clamp((t - REL - 0.06) / 0.4), o = clamp((t - close) / 0.6); if (k > 0 && o < 1) { magicCircle(c.back, Math.round(sky[0] * S), Math.round(sky[1] * S), Math.round(128 * S), 0.25, t * 0.9, { k, off: o, elem: attr, spin: 0.9, base: false, pulse: t < REL + 0.6 ? 1 : 0 }); magicCircle(c.back, Math.round(sky[0] * S), Math.round((sky[1] - 2) * S), Math.round(78 * S), 0.25, -t, { k: clamp(k * 1.4 - 0.3), off: o, elem: attr, spin: 1.4, base: false }); }
    },
    over(t) {
      if (t < 0.94) for (let i = 0; i < 3; i++) { const [x, y, z, up] = at(i, t); if (up > 0.01) gem(z < 0 ? c.back : c.front, P, x, y, 6.2 * (0.35 + 0.65 * up), { glint: (t * 2.2 + i * 0.33) % 1.6 }); }
      if (t >= 0.9 && t < REL + 0.02) gem(c.front, P, px, g - 90, lerp(7, 11, smooth(0.9, 0.96, t)), { white: 1 - smooth(0.9, 0.98, t) });
      if (t >= REL && t < REL + 0.16) { const y = lerp(g - 90, -40, (t - REL) / 0.13); if (y > -30) gem(c.front, P, px, y, 10); const tail = Math.min(90, g - 74 - y - 8); if (tail > 2) for (let i = -2; i <= 2; i++) c.front.streak((px + i * 1.6) * S, (y + 8) * S, UP, tail * S * (1 - Math.abs(i) * 0.22), i === 0, 3, 7 - Math.abs(i)); }      // 尾巴只到帽子上面，不蓋到臉
    },
  };
}
/** 打中的光：比第 4 級再亮一點、久一點 */
const bang = (c, u, x, y, k = 1.4, hold = 0.6) => { const C = c.theme.light, m = C.k ?? 1, hot = u < 0.05, p = 1 - smooth(hold, hold + 1, u); c.lights = c.lights.filter((q) => q.keep); c.lights.push({ x: x - (hot ? 0 : 14), y: y - 12, z: hot ? -18 : 21, r: hot ? 310 : 290, i: (hot ? 1.9 : 1.5 * p * c.fl) * m, c: u < 0.18 ? C.hot : C.warm, cast: true }, { x, y: 46, z: 14, r: 220, i: 0.9 * p * m, c: C.warm }, { x: c.px + 30, y: c.ground - 8, z: 18, r: 150, i: 0.5 * p * smooth(0.05, 0.3, u) * m, c: C.warm }); c.look = { ...c.hitLook(u, x, y - 10, k), bloom: 0.62 - 0.2 * smooth(0.6, 1.4, u), wide: 0.8 * (1 - smooth(0.02, 0.3, u)) }; };
const dim = (c, u, hold = 0.9) => c.dusk(u < 0.05 ? 1.5 : 1.42 * (1 - smooth(hold, hold + 1.3, u)));

// ── 火 流星焚天 ──
const FD = [Math.cos(rad(58)), Math.sin(rad(58))];      // 全部往同一個方向、直直落下
const fireUlt = spellOf(F.THEME)("流星焚天", { hit: 2.3, life: 4.6, R: 62, seed: 51 }, (c) => {
  const HIT = 2.3, FALL = 1.82, O = opening(c, "fire"), [hx, hy] = c.hit, G = c.G, g = c.ground, lo = c.px + 46, hi = c.W - 12, [dx, dy] = FD; let done = false;
  const falls = [[1.38, hx - 116], [1.54, hx + 66], [1.69, hx - 64], [1.86, hx + 34]].map(([t, x]) => ({ t, x: clamp(x, lo, hi), T: 0.3, D: 230 })), side = [[0.1, -66, 1], [0.17, 60, 1], [0.26, -118, 0.75], [0.33, 108, 0.75]].map(([t, x, k]) => ({ t, x: clamp(hx + x, lo, hi), k }));
  const pos = (x, D, T, t1, t, up = 9) => { const k = clamp((t - t1 + T) / T), e = D * (1 - k * 0.6 - k * k * 0.4); return [x - dx * e, g - up - dy * e]; }, big = (t) => pos(hx, 320, HIT - FALL, HIT, t, 27), room = (y, k) => Math.min(k, Math.max(0.6, (g - 4 - y) / 17));
  /** 一顆燒著的石頭：r 半徑（舞台格） */
  const rock = (x, y, r, t) => { const L = c.front, n = Math.floor(t * 24), X = x * S, Y = y * S, R = r * S, a0 = Math.atan2(dy, dx), m = r > 14 ? 13 : 8; for (let i = 0; i < m; i++) { const a = a0 + (i - (m - 1) / 2) * (3.6 / m); L.puff(X + Math.cos(a) * R * 0.84 + (n % 2), Y + Math.sin(a) * R * 0.84, R * 0.52, 8 + ((i + n) % 3), i + n, i & 1, 0, F.THEME.body); } if (R > 24) for (let i = 0; i < 7; i++) { const a = i * 0.9; L.puff(X - dx * R * 0.14 + Math.cos(a) * R * 0.46, Y - dy * R * 0.14 + Math.sin(a) * R * 0.46, R * 0.5, 3, i, i & 1, 0, F.ROCK); } L.puff(X - dx * R * 0.14, Y - dy * R * 0.14, R * 0.8, 3, 2, 0, 0, F.ROCK); for (let i = 0; i < 6; i++) { const a = a0 + (i - 2.5) * 0.4; L.puff(X + Math.cos(a) * R * 1.02, Y + Math.sin(a) * R * 1.02, R * 0.26, 11, i + n, i & 1, 0, F.THEME.body); } };
  return {
    step(t, dt) {
      O.step(t, dt); if (t > REL && t < HIT) c.emit(46, dt, () => c.ember({ x: G.next() * c.W, y: -4, vx: G.range(20, 60), vy: G.range(60, 150), life: G.range(0.7, 1.3), s: G.pick([1, 1, 2]), back: true }));
      for (const f of falls) { if (t >= f.t - f.T && t < f.t) { const [x, y] = pos(f.x, f.D, f.T, f.t, t); F.trail(c, x - dx * 8, y - dy * 8, dx, dy, f.D / f.T, dt * 0.55, room(y, 1.25)); } if (t >= f.t && !f.on) { f.on = true; c.shake = Math.max(c.shake, 12); F.boom(c, f.x, g - 12, 0.82, { ink: false, crack: 40, count: 22, runes: 3, wave: 0.7, spray: 0.5 }); } }
      if (t >= FALL && t < HIT) { const [x, y] = big(t); F.trail(c, x - dx * 26, y - dy * 26, dx, dy, 320 / (HIT - FALL), dt * 0.8, room(y - dy * 26, 3)); if (t > HIT - 0.2) c.emit(200, dt, () => { const s = G.pick([-1, 1]); c.puff({ smoke: true, x: hx + s * G.range(6, 26), y: g - 2, vx: s * G.range(140, 300), vy: -G.range(4, 20), drag: 3.4, r0: 2, r1: G.range(4, 7), h0: 2, h1: 4, life: G.range(0.3, 0.5) }); }); }
      if (t >= HIT && !done) { done = true; c.shake = 26; F.boom(c, hx, hy - 10, 2, { count: 84, crack: 124, runes: 22, wave: 1.8, spray: 0.7 }); c.wave({ t: -0.08, x: hx, y: g, r0: 40, r1: 300, life: 0.8, push: 7, i: 0.3 });
        for (let i = 0; i < 18; i++) { const a = UP + G.range(-1.3, 1.3), v = G.range(180, 420), r = G.range(1.8, 5); c.add({ x: hx, y: hy - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 430, drag: 0.5, floor: g - r * 0.6, life: G.range(1, 1.8), draw: (p, u) => { if (u > 0.85 && Math.floor(p.t * 24) % 2) return; c.front.puff(p.x * S, p.y * S, r * S, 3, i, i & 1, 0, F.ROCK); } }); }
        for (let i = 0; i < 30; i++) c.puff({ t: -0.1 - i * 0.02, x: hx + G.range(-24, 24), y: g - 26, vx: G.range(-30, 30), vy: -G.range(140, 240), drag: 1.4, r0: 9, r1: G.range(14, 19), h0: 7, h1: 1, life: G.range(0.8, 1.2), grow: 2, turn: 0.35, back: i % 2 === 0 }); }
      const u = t - HIT; for (const q of side) if (u >= q.t && !q.on) { q.on = true; F.boom(c, q.x, g - 14, q.k, { ink: false, crack: 40, count: 22, runes: 2, wave: 0.5, spray: 0.45 }); }
      if (u > 0.05 && u < 1.6) { const k = 1 - smooth(0.6, 1.6, u); c.emit(150 * k, dt, () => { const x = G.range(lo, c.W), d = 1 - Math.abs(x - hx) / 260; c.puff({ x, y: g - 1, vx: G.range(-8, 8), vy: -G.range(26, 84) * d, drag: 1, r0: G.range(3, 6) * d, r1: 0.8, h0: 9, h1: 3, life: G.range(0.24, 0.5), grow: 1, back: G.chance(0.45) }); }); c.emit(50 * k, dt, () => c.ember({ x: G.next() * c.W, y: G.range(0, 60), vx: G.range(-10, 14), vy: G.range(14, 50), life: G.range(0.8, 1.6), s: G.pick([1, 2]), back: G.chance(0.5) })); }
      if (u >= 0) F.burn(c, u, dt, { long: 1.9, wide: 2 });
    },
    light(t) { O.light(t); const u = t - HIT; if (u < 0) { let q = null, w = 0; for (const f of falls) if (t >= f.t - f.T && t < f.t + 0.3) { const on = t >= f.t, [x, y] = pos(f.x, f.D, f.T, f.t, Math.min(t, f.t)); q = { x, y: on ? g - 18 : y, z: on && t < f.t + 0.03 ? -12 : 14, r: 175, i: (on ? 1.15 * (1 - (t - f.t) / 0.3) : 0.8) * c.fl, c: F.THEME.light.warm, cast: true }; w = on ? 1 - (t - f.t) / 0.3 : 0; } if (q) c.lights.push(q); if (t >= FALL) { const [x, y] = big(t), k = (t - FALL) / (HIT - FALL); c.lights = c.lights.slice(-2); c.lights.push({ x, y, z: 14, r: 260 + 40 * k, i: (0.9 + 0.7 * k) * c.fl, c: F.THEME.light.warm, cast: true }); c.look = { ...c.look, bloom: 0.7, shafts: 0.7, cx: x, cy: y, rise: 0 }; } else if (q) c.look = { ...c.look, bloom: 0.66, shafts: 0.3 + 0.8 * w, cx: q.x, cy: q.y, rise: t > REL ? 0 : c.look.rise }; } else { bang(c, u, hx, hy, 1.7, 0.5); dim(c, u); } },
    under(t) { O.under(t, HIT + 0.1); },
    over(t) { O.over(t); for (const f of falls) if (t >= f.t - f.T && t < f.t) rock(...pos(f.x, f.D, f.T, f.t, t), 8.5, t); if (t >= FALL && t < HIT) rock(...big(t), 29, t); },
  };
});

// ── 水 萬潮歸海 ──
const waterUlt = spellOf(A.THEME)("萬潮歸海", { hit: 2.3, life: 4.6, R: 62, seed: 57 }, (c) => {
  const HIT = 2.3, GO = 1.5, O = opening(c, "water"), [hx, hy] = c.hit, G = c.G, g = c.ground, HI = 112, TOP = -14; let done = false;
  const level = (x, t) => { const d = Math.abs(x - hx), up = smooth(0, 0.6, t - 1.08 - d / 700), out = 1 - smooth(HIT + 0.9, HIT + 2, t + d / 900), u = t - HIT - d / 620, hump = u > 0 ? 15 * Math.exp(-(((u - 0.05) / 0.07) ** 2)) : 0; return (14 * up + hump) * out + 1.5 * Math.sin(x * 0.12 - t * 10) * up * out; };
  const q = (t) => clamp((t - GO) / (HIT - GO)), high = (t) => HI * (0.14 + 0.86 * smooth(0, 0.86, q(t))) * (t < HIT ? 1 : (1 - smooth(0, 0.34, t - HIT)) ** 1.3), left = (t) => lerp(c.px + 30, hx - 12, q(t)), right = (t) => lerp(c.W + 96, hx + 14, q(t));
  const shape = (v, t) => [hx + Math.sin(v * 6 - t * 9) * 3, lerp(30, 19, v ** 0.6) + Math.sin(v * 12 - t * 18) * 2.4];
  return {
    step(t, dt) {
      O.step(t, dt);
      if (t > 1.05 && t < HIT) { c.emit(60, dt, () => A.foam(c, { x: G.next() * c.W, y: g + 3 - level(G.next() * c.W, t), vx: G.range(-20, 20), vy: 0, r0: 1, r1: G.range(1.6, 3), life: G.range(0.3, 0.6) })); c.emit(70, dt, () => { const b = G.range(0, TAU), r = 60 * G.range(0.3, 1); c.bead({ x: hx + Math.cos(b) * r, y: g - 8 + Math.sin(b) * r * 0.18, vx: -Math.sin(b) * 90, vy: -G.range(40, 150), s: G.pick([1, 2]), life: 0.9, back: Math.sin(b) < 0 }); }); }
      if (t >= GO && t < HIT + 0.04) { const H = high(t), k = H / HI; for (const [x, s] of [[left(t), 1], [right(t), -1]]) { if (x > c.W + 40) continue; c.emit(120 * k, dt, () => A.foam(c, { x: x + s * G.range(-0.1, 0.36) * H, y: g - H * G.range(0.88, 1.04), vx: s * 240 * G.range(0.5, 1), vy: -G.range(0, 60), g: 200, drag: 1.4, r0: G.range(1.8, 3), r1: G.range(2.6, 5), life: G.range(0.2, 0.42), back: G.chance(0.3) })); c.emit(130 * k, dt, () => c.bead({ x: x + s * H * 0.34, y: g - H * 0.86, vx: s * 240 * G.range(0.6, 1.3), vy: -G.range(-20, 150), s: G.pick([1, 1, 2]), life: 1.2 })); c.emit(70, dt, () => A.foam(c, { x: x + G.range(-6, 10), y: g - 8 - G.range(0, 6), vx: s * G.range(120, 240), vy: -G.range(5, 50), g: 160, r0: 2, r1: G.range(3, 5), life: G.range(0.16, 0.34) })); } c.shake = Math.max(c.shake, 5 * k); }
      if (t >= HIT && !done) { done = true; c.shake = 26; A.splash(c, hx, hy - 8, 1.85, { fingers: 23, beads: 76, white: 44, runes: 22, puddle: 0, wave: 1.8, spread: 3 }); c.wave({ t: -0.08, x: hx, y: g, r0: 40, r1: 300, life: 0.8, push: 7, i: 0.25 }); }
      const u = t - HIT; if (u >= 0 && u < 1) { const k = 1 - smooth(0.6, 1, u); c.emit(110 * k, dt, () => { const s = G.pick([-1, 1]), a = G.range(0.3, 1.2), v = G.range(160, 360); c.water({ x: hx + s * G.range(10, 28), y: g - 6, vx: s * Math.cos(a) * v, vy: -Math.sin(a) * v, g: 560, drag: 1.2, r0: G.range(4, 7), r1: G.range(1.2, 2.4), life: G.range(0.4, 0.7), tone: G.range(-1, 1), floor: g, back: G.chance(0.5) }); }); c.emit(100 * k, dt, () => { const s = G.pick([-1, 1]); A.foam(c, { x: hx + s * G.range(4, 34), y: g - G.range(4, 16), vx: s * G.range(40, 220), vy: -G.range(10, 120), g: 220, r0: 2.4, r1: G.range(3.4, 6.4), life: G.range(0.24, 0.5), back: G.chance(0.35) }); }); }
      if (u > 0.25 && u < 1.8) c.emit(150 * (1 - smooth(1, 1.8, u)), dt, () => c.bead({ x: G.next() * c.W, y: -6, vx: G.range(-10, 10), vy: G.range(240, 420), g: 200, s: G.pick([1, 1, 2]), life: 1, back: G.chance(0.5) }));      // 噴上天的水落下來變成雨
      if (u >= 0) A.drip(c, u - 0.5, dt, { long: 1.8 });
    },
    light(t) { O.light(t); const u = t - HIT; if (u < 0) { if (t >= GO) { const H = high(t), k = H / HI; c.lights = c.lights.slice(-1); for (const x of [left(t), right(t)]) if (x < c.W + 60) c.lights.push({ x, y: g - H * 0.5, z: 15, r: 150 + H * 0.7, i: 0.75 * k + 0.15, c: A.THEME.light.warm, cast: true }); c.look = { ...c.look, bloom: 0.58, shafts: 0.4, cx: hx, cy: g - 50, rise: 0 }; } } else { bang(c, u, hx, hy - 10, 1.6, 0.7); dim(c, u, 1); } },
    under(t) { O.under(t, HIT + 0.2); },
    over(t) {
      O.over(t); const u = t - HIT, wk = smooth(1.02, 1.5, t) * (1 - smooth(HIT - 0.1, HIT + 0.1, t));
      if (wk > 0) for (let m = 0; m < 4; m++) for (let i = 0; i < 24; i++) { const s = i / 23, r = 66 * (0.16 + 0.84 * s) * wk, b = m * 1.571 + s * 3 - t * 8; c.wet(Math.sin(b) < 0).add((hx + Math.cos(b) * r) * S, (g - 5 + Math.sin(b) * r * 0.15) * S, lerp(3.8, 1.8, s) * wk * S, m % 2 ? 0.9 : -0.5, 1.1); }
      if (t > 1.05 && t < HIT + 2.1) A.floodFill(c, t, (x) => level(x, t));
      if (t >= GO && u < 0.34) { const H = high(t), cu = 0.66 * smooth(0.25, 1, q(t)), len = 62 * (0.55 + 0.45 * (H / HI)) + Math.max(0, u) * 90; if (H > 10) { A.wave(c, t, { xf: left(t), H, cu, len, HI, uu: Math.max(0, u) }); if (right(t) < c.W + 70) A.wave(c, t, { xf: right(t), H: H * 0.96, cu, len, HI, uu: Math.max(0, u), dir: -1 }); } }
      if (u >= 0 && u < 1.12) A.spout(c, t, { TOP, shape, rise: out3(u / 0.16), thin: smooth(0.7, 1.12, u) });
    },
  };
});

// ── 冰 千冰封界 ──
const iceUlt = spellOf(I.THEME)("千冰封界", { hit: 2.3, life: 4.6, R: 62, seed: 63 }, (c) => {
  const HIT = 2.3, SEAL = 1.86, O = opening(c, "ice"), [hx, hy] = c.hit, G = c.G, g = c.ground, P = I.P, W0 = c.W; let done = false;
  const bed = [], put = (x, len, w, tilt, t, back, seed) => bed.push({ x, y: g + (back ? 1 : 4), a: UP + tilt, len, w, t, off: HIT, back, seed });
  for (let x = c.px + 26; x < W0 + 6; x += G.range(8, 13)) { const h = G.range(9, 26); put(x, h, h * 0.13 + 1.2, G.range(-0.3, 0.5), 1.02 + (x - c.px) / 640 + G.range(0, 0.05), G.chance(0.5), Math.round(x)); }      // 霜往前爬，沿路冒出小冰刺
  const wall = (x, t, n, H, w, lean, wide, sx) => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - 0.5 : 0, m = 1 - Math.abs(q) * 1.1; put(clamp(x + q * wide, c.px + 30, W0 + 10), H * m * (i % 2 ? 0.72 : 1) + 10, w * (0.55 + 0.45 * m), lean + q * 0.9, t + Math.abs(q) * 0.05, i % 2 === 0, i * 23 + sx); } };
  wall(Math.min(W0 - 8, hx + 112), 1.32, 7, 104, 9, -0.3, 54, 3); if (hx - c.px > 130) wall(Math.max(c.px + 60, hx - 98), 1.5, 7, 96, 8.4, 0.3, 50, 11);      // 畫面窄（平板）時怪物離主角很近，左邊那面冰牆不長
  wall(hx, 1.68, 9, 128, 10, 0, 120, 17); const back = bed.filter((p) => p.seed % 23 === 17); for (const p of back) p.back = true;
  /** 封住怪物的大冰塊：後面一整塊、前面半透明（看得到裡面），k 長出來幾成、cr 裂痕幾成 */
  const block = (k, cr) => { const len = 118 * k, w = 33 * (0.5 + 0.5 * k); if (len < 6) return; crystal(c.back, P, hx * S, (g + 3) * S, UP, (len + 12) * S, (w + 3) * S, { sh: 0.76, frost: 0.05, seed: 5, base: 0.9 });
    const L = c.front, X0 = Math.round(hx * S), Y0 = Math.round((g + 4) * S), N = len * S, w1 = w * S; L.row(Math.max(0, Math.round(Y0 - N)), Y0); for (let i = 0; i <= N; i++) { const u = i / N, h = w1 * (u < 0.05 ? 0.9 + 2 * u : u < 0.74 ? 1 : (1 - u) / 0.26), Y = Y0 - i; if (Y < 0 || Y >= L.h) continue; for (let x = -Math.round(h); x <= h; x++) { const X = X0 + x; if (X < 0 || X >= L.w) continue; const o = (Y * L.w + X) * 4, e = Math.abs(x), r = x / Math.max(1, h); let v = 0; if (e > h - 1.4) v = x < 0 ? 8 : 3; else if (Math.abs(r + 0.42) * h < 0.7 || Math.abs(r - 0.3) * h < 0.7) v = 6; else if (Math.abs(i - N * 0.74 + r * r * 5) < 0.8) v = 6; else if (Math.abs(((x * 0.7 + i) % 74) - 20) < 2.2 || Math.abs(((x * 0.7 + i) % 74) - 27) < 0.8) v = 7; if (cr && Math.abs(noise(x * 0.1 + 3, i * 0.085, 13) - 0.5) < 0.03 * cr) v = 8; if (v) { L.b[o] = P[v]; L.b[o + 2] = [0, 0, 2, 5, 9, 15, 26, 50, 92][v]; } else if (!L.b[o]) L.b[o + 3] = 4; } } };
  return {
    step(t, dt) {
      O.step(t, dt); if (t > 0.6 && t < HIT) c.emit(110 * smooth(0.6, 1.4, t), dt, () => I.flake(c, { x: G.next() * W0, y: -4, vx: G.range(-60, -10), vy: G.range(80, 200), drag: 0, s: G.pick([0, 1, 1, 2]), life: G.range(0.6, 1.2), back: G.chance(0.6) }));
      for (const p of bed) if (!p.up && t >= p.t) { p.up = true; if (p.len > 60) { c.shake = Math.max(c.shake, 9); for (let i = 0; i < 4; i++) I.chip(c, { x: p.x, y: g - 2, vx: G.range(-140, 140), vy: -G.range(80, 260), life: G.range(0.4, 0.8) }); I.cold(c, { x: p.x, y: g, vx: G.range(-60, 60), vy: -8, r1: G.range(5, 9), life: 0.7, back: G.chance(0.5) }); } }
      if (t >= SEAL && !c.sealed) { c.sealed = true; c.shake = Math.max(c.shake, 13); c.wave({ x: hx, y: g - 30, r0: 20, r1: 150, ys: 0.8, life: 0.4, push: 5, i: 0.2 }); for (let i = 0; i < 16; i++) I.cold(c, { x: hx + G.range(-40, 40), y: g, vx: G.range(-160, 160), vy: -G.range(0, 12), r1: G.range(6, 10), life: G.range(0.5, 0.9), back: i % 2 === 0 }); }
      if (t >= HIT && !done) { done = true; c.shake = 26; for (const p of bed) I.burst(c, p, p.len > 60 ? 0.8 : 0.5); for (let i = 0; i < 46; i++) { const a = G.range(0, TAU), v = G.range(90, 420), y = g - G.range(4, 116); I.chip(c, { x: hx + G.range(-30, 30), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, len: G.range(6, 17), wd: G.range(2, 5), life: G.range(0.8, 1.6), back: i % 3 === 0 }); } I.shards(c, hx, hy - 16, 1.7, { chips: 18, flakes: 24, runes: 22, frost: 0, wave: 1.8 }); c.wave({ t: -0.06, x: hx, y: g, r0: 40, r1: 300, life: 0.8, push: 7, i: 0.3 }); }
      const u = t - HIT; if (u > 0.1 && u < 1.8) c.emit(60 * (1 - smooth(1, 1.8, u)), dt, () => I.flake(c, { x: G.next() * W0, y: G.range(-4, 90), vx: G.range(-12, 12), vy: G.range(10, 40), s: G.pick([1, 2, 2]), life: G.range(0.7, 1.4), back: G.chance(0.45) }));      // 細細的冰晶慢慢落下，一閃一閃
      if (u >= 0) I.chill(c, u, dt, 1.7);
    },
    light(t) { O.light(t); const u = t - HIT, C = I.THEME.light; if (u < 0) { if (t > REL) { const s = t < 1.68 ? lerp(c.px, hx, clamp((t - REL) / 0.6)) : hx, k = t >= SEAL ? 1 : 0.75; c.lights = c.lights.slice(-1); c.lights.push({ x: s - 20, y: g - 40, z: 20, r: 230, i: 0.66 * k, c: C.warm, cast: true }); if (t >= SEAL) c.lights.push({ x: hx, y: g - 50, z: 12, r: 170, i: 0.55 * (1 - smooth(SEAL, SEAL + 0.3, t)) + 0.3 * smooth(HIT - 0.16, HIT, t), c: C.hot }); c.look = { ...c.look, bloom: 0.5, shafts: 0.3 + 0.7 * smooth(HIT - 0.16, HIT, t), cx: hx, cy: g - 50, rise: 0 }; } } else { bang(c, u, hx, hy - 20, 1.7, 0.45); dim(c, u, 0.8); } },
    under(t) { O.under(t, HIT + 0.1); const L = c.back, reach = (t - REL) * 640, gone = smooth(HIT + 0.5, HIT + 1.7, t); if (t > REL && gone < 1) { L.row(Math.round((g - 1) * S), Math.round((g + 9) * S)); for (let X = Math.round((c.px - 30) * S); X < L.w; X++) { if (X < 0) continue; const d = X / S - c.px; if (d > reach) break; for (let Y = Math.round((g - 1 + 3 * noise(X * 0.07, 3, 8)) * S); Y <= (g + 5 + 4 * noise(X * 0.09, 7, 9)) * S; Y++) { if (noise(X * 0.12, Y * 0.3, 14) < gone * 1.1 || (d < 0 && noise(X * 0.2, Y * 0.3, 3) < -d / 30)) continue; const o = (Y * L.w + X) * 4; if (!L.b[o]) L.b[o + 3] = 4; if (Math.abs(noise(X * 0.08 + 4, Y * 0.36, 33) - 0.5) < 0.035) L.px(X, Y, d > reach - 14 ? 7 : 4); } } } },
    over(t) { O.over(t); I.spikes(c, bed, t); if (t >= SEAL && t < HIT) block(t < SEAL + 0.12 ? out3((t - SEAL) / 0.12) * 1.04 : 1, smooth(HIT - 0.22, HIT, t) * 1.5); },
  };
});

// ── 森 萬木參天 ──
const forestUlt = spellOf(W.THEME)("萬木參天", { hit: 2.3, life: 4.8, R: 62, seed: 71 }, (c) => {
  const HIT = 2.3, OUT = 3.7, O = opening(c, "forest"), [hx, hy] = c.hit, G = c.G, g = c.ground, W0 = c.W; let done = false, gone = false, meadow = null;
  const crown = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 26); crown.push([Math.cos(a) * q * 92, 22 + Math.sin(a) * q * 24 - (1 - q) * 8, 19 - 4 * q]); } crown.sort((a, b) => a[1] - b[1]);
  const trees = [{ t: 1.3, x: Math.max(c.px + 50, hx - 98), TOP: 58, sc: 0.74, r0: 11, r1: 6, bend: -1 }, { t: 1.54, x: Math.min(W0 - 26, hx + 88), TOP: 50, sc: 0.8, r0: 12, r1: 6.6, bend: 1 }].map((q) => ({ ...q, T: W.treeOf(c, { hx: q.x, TOP: q.TOP, sc: q.sc, r0: q.r0, r1: q.r1, bend: q.bend, lay: true, still: true }) }));
  const world = W.treeOf(c, { hx, TOP: 26, r0: 25, r1: 13, bend: 0.6, leaves: crown, still: true }), roots = [[-1, 92, 7], [1, 96, 7.4], [-1, 58, 9], [1, 62, 9], [-1, 124, 5], [1, 118, 5]];
  const field = []; for (let x = c.px + 20; x < W0; x += G.range(7, 12)) { const back = G.chance(0.55); field.push({ x, y: g + (back ? G.range(-3, 0) : G.range(3, 6)), h: G.range(5, 11), r: G.range(3.4, 5.6), t: 1.04 + (x - c.px) / 560 + G.range(0, 0.08), P: G.pick([W.PINK, W.CREAM, W.PINK]), rot: G.range(0, 6), back }); }
  return {
    step(t, dt) {
      O.step(t, dt);
      if (t > REL && t < 1.7) { const x = c.px + (t - REL) * 560; if (x < W0) { c.emit(90, dt, () => W.blow(c, { x: x + G.range(-16, 6), y: g - G.range(0, 12), vx: G.range(20, 140), vy: -G.range(20, 130), len: G.range(4, 8), life: G.range(0.4, 0.8) })); c.emit(80, dt, () => c.ember({ x: x + G.range(-10, 4), y: g, vx: G.range(0, 60), vy: -G.range(20, 90), life: G.range(0.3, 0.7), s: 2 })); } }
      for (const q of trees) if (!q.on && t >= q.t) { q.on = true; c.shake = Math.max(c.shake, 11); W.scatter(c, q.x, g - 10, 0.5, { leaves: 22, petals: 8, runes: 3, ink: false, wave: 0.8 }); }
      if (t > 1.8 && t < HIT) { c.emit(130 * smooth(1.8, HIT, t), dt, () => c.ember({ x: hx + G.range(-60, 60), y: g + G.range(-1, 5), vx: 0, vy: -G.range(40, 170), life: G.range(0.3, 0.7), s: G.pick([1, 2]), back: G.chance(0.5) })); c.shake = Math.max(c.shake, 5 * smooth(1.8, HIT, t)); }
      if (t >= HIT && !done) { done = true; c.shake = 25; W.scatter(c, hx, hy - 8, 1.8, { leaves: 34, petals: 26, runes: 22, wave: 1.7 }); c.wave({ t: -0.06, x: hx, y: g, r0: 40, r1: 300, life: 0.8, push: 7, i: 0.25 }); for (let i = 0; i < 22; i++) { const a = UP + G.range(-1.3, 1.3), v = G.range(140, 360), r = G.range(1.4, 3.6); c.add({ x: hx + G.range(-24, 24), y: g - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, drag: 0.5, floor: g - r * 0.5, life: G.range(0.6, 1.2), draw: (p, u) => { if (u > 0.8 && Math.floor(p.t * 24) % 2) return; c.front.puff(p.x * S, p.y * S, r * S, 3, i, i & 1, 0, W.WOOD); } }); } }
      const u = t - HIT; if (u > 0.24 && t < OUT + 0.4) { c.emit(120, dt, () => W.petal(c, { x: G.range(c.px - 40, W0), y: G.range(-4, 40), vx: G.range(-40, 40), vy: G.range(20, 80), g: 30, drag: 0.8, life: G.range(1, 1.9), floor: g + 2, back: G.chance(0.45) })); c.emit(30, dt, () => W.blow(c, { x: G.range(c.px - 20, W0), y: G.range(0, 50), vx: G.range(-30, 30), vy: G.range(10, 50), life: G.range(1, 1.8), floor: g + 2, back: G.chance(0.45) })); }
      if (t >= OUT && !gone) { gone = true; for (const [x, list, n] of [[hx, crown, 0.4], ...trees.map((q) => [q.x, q.T.crown, 0.3])]) for (const [dx, y, r] of list) for (let i = 0; i < r * n; i++) { const a = G.range(0, TAU); (i % 2 ? W.blow : W.petal)(c, { x: x + dx + Math.cos(a) * r * 0.8, y: y + 6 + Math.sin(a) * r * 0.7, vx: Math.cos(a) * G.range(20, 110), vy: Math.sin(a) * 60 - G.range(0, 60), life: G.range(0.6, 1), back: i % 2 === 0 }); } }
      if (u >= 0) W.bind(c, u, dt, 1.7);
    },
    light(t) { O.light(t); const u = t - HIT, C = W.THEME.light; if (u < 0) { if (t > REL) { let x = lerp(c.px, hx, clamp((t - REL) / 0.4)), y = g - 24; for (const q of trees) if (t >= q.t) { x = q.x; y = g - 50; } if (t > 1.8) { x = hx; y = g; } c.lights = c.lights.slice(-1); c.lights.push({ x, y, z: 18, r: 210, i: 0.8 * c.fl, c: C.warm, cast: true }); c.look = { ...c.look, bloom: 0.54, shafts: 0.4, cx: x, cy: y, rise: t > 1.8 ? 0.8 * smooth(1.8, HIT, t) : 0, riseY: [g - 12, g + 16] }; } } else { bang(c, u, hx, hy - 10, 1.5, 1); dim(c, u, 1.1); } },
    under(t) { O.under(t, HIT + 0.05); if (t > 1.76 && t < HIT + 0.6) magicCircle(c.back, Math.round(hx * S), Math.round((g + 2) * S), Math.round(64 * S), 0.28, t * 1.6, { k: clamp((t - 1.76) / 0.34), off: clamp((t - HIT) / 0.6), elem: "forest", spin: -1.2, pulse: 1 }); },
    over(t) {
      O.over(t); const down = smooth(OUT, OUT + 0.42, t), u = t - HIT, fall = smooth(OUT + 0.3, OUT + 0.9, t);
      for (const q of trees) if (t >= q.t && down < 1) q.T.draw(t - q.t, down, t);
      const grown = t > 2.1 && fall === 0; if (grown && meadow) { c.back.stamp(meadow[1]); c.front.stamp(meadow[0]); }
      else { const [FR, BK] = grown ? (meadow = [new Layer(c.front.w, c.front.h), new Layer(c.front.w, c.front.h)]) : [c.front, c.back]; for (const f of field) { if (t < f.t || fall >= 1) continue; const k = grown ? 1 : out3((t - f.t) / 0.24) * (1 - fall), L = f.back ? BK : FR, x = f.x * S, y1 = (f.y - f.h * k) * S; for (let y = Math.round(y1); y <= f.y * S; y++) L.dot(Math.round(x), y, W.LEAF[2]); leaf(L, W.LEAF, x + 3, f.y * S - 3, -0.7, 9 * k, 2.4); leaf(L, W.LEAF, x - 3, f.y * S - 3, -2.4, 9 * k, 2.4); if (t > f.t + 0.1) flower(L, f.P, W.GOLD, x, y1, f.r * S, k, { n: 5, rows: 1, rot: f.rot }); } if (grown) { c.back.stamp(meadow[1]); c.front.stamp(meadow[0]); } }      // 花田長好之後也存起來
      const rk = clamp((t - 1.84) / 0.42) * (1 - down); if (rk > 0) roots.forEach(([s, l, r], i) => stem(i % 2 ? c.front : c.back, W.WOOD, (v) => [(hx + s * (6 + l * v)) * S, (g - 11 * Math.sin(Math.min(1, v * 1.5) * Math.PI) * (1 - v * 0.6) + (i % 3) * 1.1) * S], r * S * 0.8, 1, rk, { bark: 1, seed: i, steps: 80, tip: 4 }));
      if (u >= 0 && down < 1) world.draw(u, down, t);
    },
    top(t) { W.wraps(c, t, HIT + 0.2, OUT); },
  };
});

// ── 雷 九天雷鳴 ──
const thunderUlt = spellOf(T.THEME)("九天雷鳴", { hit: 2.34, life: 4.5, R: 62, seed: 83 }, (c) => {
  const HIT = 2.34, PIL = 0.5, O = opening(c, "thunder"), [hx, hy] = c.hit, G = c.G, g = c.ground, W0 = c.W; let done = false;
  const sky = []; for (let x = -6; x < W0 + 10; x += G.range(13, 19)) sky.push({ x, y: G.range(2, 11), r: G.range(12, 18) }); for (let x = 4; x < W0; x += G.range(18, 28)) sky.push({ x, y: G.range(14, 23), r: G.range(8, 13) }); sky.sort((a, b) => Math.abs(a.x - hx) - Math.abs(b.x - hx));
  // 九道雷圍成一圈（躺在地上的橢圓），跳著劈：0、5、1、6…
  const ring = [0, 5, 1, 6, 2, 7, 3, 8, 4].map((n, i) => { const a = (n / 9) * TAU + 0.35; return { n, t: 1.12 + i * 0.094, x: clamp(hx + Math.cos(a) * 98, c.px + 38, W0 - 6), y: g + 1 + Math.sin(a) * 9, z: Math.sin(a), seed: n * 97 + 5 }; }), byN = [...ring].sort((a, b) => a.n - b.n);
  return {
    step(t, dt) {
      O.step(t, dt); if (t > 0.8 && t < HIT) c.emit(70, dt, () => c.ember({ x: G.next() * W0, y: g + G.range(-2, 6), vx: 0, vy: -G.range(50, 180), life: G.range(0.4, 0.8), s: G.pick([1, 1, 2]), back: G.chance(0.6) }));
      for (const f of ring) if (!f.on && t >= f.t) { f.on = true; c.shake = Math.max(c.shake, 8); for (let i = 0; i < 16; i++) { const a = UP + G.range(-1.4, 1.4), v = G.range(90, 300); c.spark({ x: f.x, y: f.y - 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.2, 0.55), g: 320, floor: g + 2, back: f.z < 0 }); } for (let i = 0; i < 4; i++) { const a = UP + G.range(-1.3, 1.3); c.puff({ x: f.x, y: g - 6, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, drag: 5, r0: 3.4, r1: G.range(4.5, 8), h0: 9, h1: 1, life: G.range(0.16, 0.3), grow: 4, floor: g - 5, back: f.z < 0 }); } T.crawl(c, f.x, f.x < hx ? 1 : -1, { v: 220, life: 0.36, len: 24, front: f.z > 0 }); }
      if (t > 1.98 && t < HIT) c.shake = Math.max(c.shake, 6 * smooth(1.98, HIT, t));
      if (t >= HIT && !done) { done = true; c.shake = 26; T.burst(c, hx, hy - 6, 1.9, { sparks: 90, plasma: 26, runes: 22, crack: 124, crawls: 22, wave: 1.8 }); c.wave({ t: -0.08, x: hx, y: g, r0: 40, r1: 300, life: 0.8, push: 7, i: 0.25 }); T.radiate(c, hx, g - 12, 20, 50, 116, 0.6, { w: 2.2, flat: 1 }); }
      const u = t - HIT; if (u >= 0 && u < PIL) { c.emit(150, dt, () => { const a = UP + G.range(-1.4, 1.4), v = G.range(160, 480); c.spark({ x: hx + G.range(-18, 18), y: g - G.range(0, 12), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.24, 0.7), g: 320, floor: g + 2, big: G.chance(0.2), back: G.chance(0.6) }); }); c.emit(60, dt, () => { const s = G.pick([-1, 1]); c.puff({ x: hx + s * 20, y: g - 8, vx: s * G.range(80, 240), vy: -G.range(10, 100), drag: 4, r0: 5, r1: G.range(7, 13), h0: 10, h1: 1, life: G.range(0.24, 0.44), grow: 3, floor: g - 8, back: G.chance(0.6) }); }); }
      if (u > 0.05 && u < 1.7) c.emit(40 * (1 - smooth(0.7, 1.7, u)), dt, () => T.crawl(c, G.next() * W0, G.pick([-1, 1]), { v: G.range(60, 180), life: G.range(0.2, 0.4), len: G.range(14, 30), front: G.chance(0.55) }));
      if (u >= 0) T.shock(c, u - 0.3, dt, 1.7);
    },
    light(t) { O.light(t); const u = t - HIT, C = T.THEME.light; if (u < 0) { let f = null; for (const q of ring) if (t >= q.t && t < q.t + 0.2) f = q; const near = f ? 1 - (t - f.t) / 0.2 : 0; c.lights = c.lights.slice(-2); if (f) c.lights.push({ x: f.x, y: g - 40, z: near > 0.86 ? -10 : 14, r: 150, i: 0.85 * near, c: near > 0.8 ? C.hot : C.warm, cast: true }); if (t > 1.98) c.lights.push({ x: hx, y: 40, z: 16, r: 220, i: 0.75 * smooth(1.98, HIT, t), c: C.warm }); if (t > REL) c.look = { ...c.look, bloom: 0.62, shafts: 0.6 * near + 0.5 * smooth(1.98, HIT, t), cx: t > 1.98 ? hx : f?.x ?? hx, cy: t > 1.98 ? 34 : g - 40, rise: 0 }; } else { bang(c, u < PIL ? Math.min(u, 0.3) : u - PIL + 0.3, hx, hy - 14, 1.6, 0.4); c.look.bloom = 0.36 + 0.06 * smooth(PIL, 1.2, u); c.look.wide *= 0.4; for (const q of c.lights) q.i *= u < 0.12 ? 0.66 : 0.8; dim(c, u, 0.9); } },
    under(t) { O.under(t, HIT + 0.2); },
    over(t) {
      O.over(t); const u = t - HIT, n = T.tick(t);
      for (const f of ring) { const q = t - f.t; if (q < 0 || u > 0.2) continue; const L = f.z < 0 ? c.back : c.front, on = q < 0.1 || (u >= 0 && u < 0.16); bolt(L, (f.x + (f.x - hx) * 0.06) * S, 10 * S, f.x * S, f.y * S, { w: on ? (u < 0 ? 2.2 : 1.2) : 0, v: on ? 7 : 5, forks: on ? 4 : 1, amp: on ? 0.09 : 0.06, seed: n * 61 + f.seed, thin: 1 }); if (q > 0.06 && u < 0) { const X = f.x * S, Y = (f.y - 3) * S; L.puff(X, Y, 5.5, 6, n + f.n, n & 1, 0, T.THEME.body); L.puff(X, Y, 3.4, 10, n, 0, 0, T.THEME.body); } }
      // 九個點連成九角星，越來越亮
      const k = smooth(1.96, 2.2, t); if (k > 0 && u < 0.12) for (let i = 0; i < 9; i++) { const a = byN[i], b = byN[(i + 4) % 9]; bolt(c.back, a.x * S, a.y * S, lerp(a.x, b.x, k) * S, lerp(a.y, b.y, k) * S, { w: 0.5 * k, v: t > 2.2 ? 7 : 6, forks: 1, amp: 0.05, seed: n * 73 + i, thin: 1 }); }
      if (t > 1.9 && u < 0) { const r = lerp(2, 13, smooth(1.9, HIT, t)); T.ball(c, hx, 34, r, 7); for (let i = 0; i < 4; i++) bolt(c.back, (hx + (i - 1.5) * 44) * S, 12 * S, hx * S, 34 * S, { w: 0.4, v: 6, forks: 2, amp: 0.14, seed: n * 79 + i }); }
      if (u >= 0 && u < PIL + 0.12) { const e0 = u < PIL ? 1 : 1 - (u - PIL) / 0.12, W1 = (u < 0.05 ? 17 : 13.5 + 2 * Math.sin(n * 2.4)) * e0 * S; for (let Y = 0; Y <= (g + 2) * S; Y++) { const y = Y / S, w = W1 * (1 + 0.5 * smooth(22, 0, g - y) + 0.1 * Math.sin(Y * 0.5 + n * 3)), X = hx * S + Math.sin(Y * 0.09 + n) * 1.6; for (let x = Math.round(X - w - 2); x <= X + w + 2; x++) { const e = Math.abs(x - X) / w, L = e > 0.6 ? c.back : c.front, m = noise(x * 0.4 + 9, Y * 0.016 - n * 1.7, 4); L.px(x, Y, e < 0.16 ? 7 : e < 0.6 ? (m > 0.58 ? 4 : m > 0.5 ? 5 : m > 0.38 ? 6 : 7) : e < 0.8 ? (m > 0.55 ? 4 : 5) : e < 1 ? 4 : 3); } } for (let i = 0; i < 4; i++) bolt(i % 2 ? c.front : c.back, (hx + (i - 1.5) * 22) * S, 10 * S, (hx + (i - 1.5) * 13) * S, (g + 2) * S, { w: 1.3 * e0, v: 7, forks: 5, amp: 0.12, seed: n * 71 + i * 13, thin: 1, spread: 1 }); }
    },
    top(t) { const u = t - HIT, k = smooth(0.5, 1.2, t) * (1 - smooth(1.2, 2, u)); let lit = 0.08; for (const f of ring) if (t >= f.t && t < f.t + 0.09) lit = 0.3; if (u >= 0 && u < PIL) lit = 0.5; if (k > 0.02) T.clouds(c.front, sky, k * 1.5, t < 1 ? 0 : lit, t); },
  };
});

/** 五個大招 */
export const ULTS = { fire: fireUlt, water: waterUlt, ice: iceUlt, forest: forestUlt, thunder: thunderUlt };
