// 火屬性四級招式。每招一句主題＋節奏；飛行一律直線；光只寫在 lights／look，由 light.js 渲染。
//   第 1 級 火球　　蓄 → 直線飛 → 定格 → 爆開
//   第 2 級 烈焰柱　怪物腳下開陣 → 點火 → 一根火柱旋著衝上天 → 散成煙
//   第 3 級 連環爆　地上一條火線直直燒過去：碰、碰、碰、轟
//   第 4 級 隕石　　天上開大陣、天色暗下來 → 隕石直直砸下 → 全場爆炸、地裂、餘火
import { S, TAU, clamp, lerp, smooth, out3, noise, tones, RUNES } from "./core.js";
import { magicCircle } from "./circle.js";
import { Cast, smoke } from "./parts.js";

const EMIT = [0, 0, 0, 0, 0, 6, 14, 26, 42, 62, 88, 120];
const THEME = { elem: "fire", body: tones(["#3a2440", "#4e2846", "#6a2844", "#8c2236", "#b4222a", "#d8361c", "#f25a14", "#ff8420", "#ffa830", "#ffcc50", "#ffe88c", "#fff8d0"], EMIT), smoke: smoke(["#a2483a", "#cc6a3c", "#ee9348", "#ffba62", "#ffdb92", "#fff2cc"]) };
// 隕石的石頭：暗紫色的岩塊，縫裡是熔岩
const ROCK = tones(["#1a1220", "#281a2c", "#3a2838", "#503846", "#6c4c54", "#94605a", "#ff6a18", "#ffae3c", "#ffdc80", "#fff0b0"], [0, 0, 0, 0, 0, 4, 40, 70, 100, 120]);
const WARM = [255, 176, 92], HOT = [255, 214, 150], DEEP = [255, 128, 48];

/** 飛行中的火球頭：一團白熱的火，外面幾團在滾；k 大小 */
function head(c, x, y, k = 1) { const n = Math.floor(c.t * 24), L = c.front, X = x * S, Y = y * S; for (let i = 0; i < 6; i++) { const a = i * 1.05 + n * 0.9, q = 6 * k; L.puff(X - 3 * k + Math.cos(a) * q, Y + Math.sin(a) * q * 0.9, (i < 3 ? 6.5 : 7.5) * k, i < 3 ? 7 : 9, i + n, i & 1, 0, THEME.body); } L.puff(X + 2 * k, Y, 7.5 * k, 10, n, n & 1, 0, THEME.body); L.puff(X + 4 * k, Y, 4.5 * k, 11, n + 2, n & 1, 0, THEME.body); }
/** 火球拖著的火團、煙、火星；(dx,dy) 飛的方向（長度 1）、V 速度 */
function trail(c, x, y, dx, dy, V, dt, k = 1) {
  const G = c.G; c.emit(250, dt, () => { const d = G.range(0, 9) * k, o = G.range(-5, 5) * k * (1 - d / (12 * k)), v = V * G.range(-0.02, 0.16); c.puff({ x: x - dx * d - dy * o, y: y - dy * d + dx * o, vx: dx * v - dy * G.range(-24, 24), vy: dy * v + dx * G.range(-24, 24), drag: 3.4, r0: G.range(5.5, 9) * k, r1: G.range(2.2, 4.6) * k, h0: d < 3 ? 9.6 : 8.6, h1: G.chance(0.5) ? 4 : 2, life: G.range(0.24, 0.52), grow: 1, cool: 0.85, ex: 0.55 }); });
  c.emit(30, dt, () => c.puff({ smoke: true, x: x - dx * G.range(8, 16) * k, y: y - dy * G.range(8, 16) * k + G.range(-4, 4), vx: dx * V * 0.08, vy: dy * V * 0.08 - G.range(6, 26), drag: 2, r0: 2.5 * k, r1: G.range(4.5, 7.5) * k, h0: 1, h1: 3, life: G.range(0.4, 0.75), back: true }));
  c.emit(170, dt, () => { const a = Math.atan2(-dy, -dx) + G.range(-0.5, 0.5), v = G.range(40, 260); c.spark({ x, y: y + G.range(-4, 4) * k, vx: Math.cos(a) * v + dx * V * 0.35, vy: Math.sin(a) * v + dy * V * 0.35, life: G.range(0.2, 0.5), g: 60, drag: 2.6, big: G.chance(0.15) }); });
}
/** 爆炸：白熱的核（在怪物後面）→ 爆炸雲（燙的翻成煙）→ 火星、餘燼、數字、墨滴、貼地的塵。k 大小、ink 有沒有打中怪物、spray 火星幾成 */
function boom(c, x, y, k = 1, { ink = true, crack = 52, count = 46, runes = 13, wave = 1, spray = 1 } = {}) {
  const G = c.G, g = c.ground;
  c.add({ life: 0.16, draw: (p, u) => { const n = Math.floor(p.t * 40); for (let i = 0; i < 9; i++) { const a = i * 2.4 + n, q = i ? lerp(6, 19, out3(u * 2)) * k : 0, r = (i ? 9 : 16) * k * (1 - u * 0.4); c.back.puff((x + Math.cos(a) * q) * S, Math.min(y + Math.sin(a) * q * 0.9, g + 1 - r * 0.86) * S, r * S, 11, i + n, i & 1, 0, THEME.body); } } });
  if (wave) { c.wave({ x, y: g, r0: 14 * k, r1: 150 * k, life: 0.5, push: 6 * wave, i: 0.5 }); c.wave({ x, y, r0: 34 * k, r1: 128 * k, ys: 0.92, life: 0.36, t: -0.03, th: 0.16, push: 3.6 * wave, i: 0.1 }); }
  for (let i = 0; i < count; i++) { const f = i / count, r1 = G.range(11, 18.5) * (1.1 - f * 0.25) * Math.min(1.12, k), a = G.range(0, TAU), up = Math.sin(a) > 0.25 ? 0.45 : 1, v = lerp(210, 40, f) * G.range(0.8, 1.15) * k; c.puff({ t: -0.028 - 0.05 * f * G.next(), x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v * 1.08 + 14, vy: Math.sin(a) * v * up - 16 - 26 * k, g: -34, drag: 5.2, r0: G.range(5, 8), r1, h0: 10, h1: 1.5, cool: 0.72, life: G.range(0.5, 0.98) * (0.8 + 0.2 * k), grow: 3, ex: 0.62, turn: 0.6, floor: g + 1 - r1 * 0.86 }); }
  for (let i = 0; i < 14 * k; i++) { const s = i % 2 ? 1 : -1; c.puff({ smoke: true, x: x + s * 8, y: g - 2, vx: s * G.range(90, 260) * k, vy: -G.range(4, 26), drag: 4.2, r0: 3, r1: G.range(5.5, 9.5), h0: 2, h1: 4, life: G.range(0.5, 0.85), back: i % 3 === 0 }); }
  for (let i = 0; i < 150 * k * spray; i++) { const a = -Math.PI / 2 + G.range(-2.1, 2.1), v = G.range(80, 430) * (0.6 + 0.4 * G.next()) * k, q = G.range(12, 24) * k; c.spark({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a) * v + 20, vy: Math.sin(a) * v, life: G.range(0.35, 1.05), g: 250, drag: 2, floor: g + 2, k: 0.05, maxL: 30, big: i % 5 === 0, back: i % 4 !== 0 }); }
  for (let i = 0; i < 90 * k * spray; i++) { const a = G.range(0, TAU), v = G.range(20, 150) * k; c.ember({ t: -G.range(0, 0.15), x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 40, g: -46, life: G.range(0.7, 1.7), s: G.pick([1, 1, 2]), back: G.chance(0.3) }); }
  if (ink) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.9 + G.range(-0.1, 0.1), v = G.range(210, 340); c.drop({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.8, 1.25) }); }
  for (let i = 0; i < runes; i++) { const a = -Math.PI / 2 + (i / Math.max(1, runes - 1) - 0.5) * 3.3 + G.range(-0.12, 0.12), v = G.range(170, 270) * k; c.rune({ t: -G.range(0.02, 0.08), x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, g: -20, drag: 2.4, life: G.range(0.7, 1.2), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
  if (crack) c.crack(x, crack);
}
/** 怪物被燒的反應：身上幾處小火（跟著牠動）、餘燼往上飄；u＝打中後幾秒 */
function burn(c, u, dt, { long = 1, wide = 1 } = {}) {
  const G = c.G, here = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }, m = here ?? { x: c.hit[0], w: 30, h: 26 }, k = 1 - smooth(0.9 * long, 1.6 * long, u); if (u < 0.12 || k <= 0) return;
  if (here) c.emit(78 * k, dt, () => { const n = Math.floor(G.next() * 6), a = n * 1.05 + 0.4, x = m.x + Math.cos(a) * m.w * 0.36, y = c.ground - m.h * (0.24 + 0.52 * ((n * 0.37) % 1)); c.puff({ x: x + G.range(-3, 3), y: y + G.range(-3, 3), vx: G.range(-6, 6), vy: -G.range(26, 60), drag: 0.8, r0: G.range(2.8, 5.2), r1: 0.8, h0: 8.3, h1: 3, life: G.range(0.26, 0.5), grow: 1, back: n % 3 === 0 }); });
  c.emit(40 * k * wide, dt, () => { const d = G.range(-34, 38) * wide, h = 1 - Math.abs(d) / (44 * wide); c.puff({ x: c.hit[0] + d, y: c.ground - 1, vx: G.range(-6, 6), vy: -G.range(20, 50) * h, drag: 1, r0: G.range(2.2, 4.4) * h, r1: 0.7, h0: 10, h1: 4, life: G.range(0.2, 0.42), grow: 1 }); });
  c.emit(16, dt, () => c.ember({ x: m.x + G.range(-20, 20) * wide, y: c.ground - G.range(0, m.h), vx: G.range(-10, 10), vy: -G.range(20, 60), life: G.range(0.6, 1.2), s: G.pick([1, 2]) }));
}

/** 一招：name 名字、hit 第幾秒打中、life 全部多久、R 腳下法陣多大；run(c) 回傳 { step(t,dt), light(t), draw(t) } */
const spell = (name, { hit, life, R = 55, seed = 21 }, run) => ({ name, hit, life, make: (g) => { const c = new Cast({ ...g, R, end: life }, THEME, seed), s = run(c); return { c, name, hit, life, update(dt) { s.step(c.t, dt); c.move(dt); c.lights = []; s.light(c.t); }, draw() { c.begin(); s.under?.(c.t); c.drawParts(); s.over?.(c.t); } }; } });
/** 每一招共用的光：腳下法陣、蓄力的杖頭 */
function castLight(c, t, REL, off) { const k = clamp(t / REL), [x, y] = c.tipA; if (t < REL) c.lights.push({ x, y, z: 12, r: 60 + 80 * k, i: (0.1 + 0.8 * k * k) * c.fl, c: WARM, cast: true }); if (off < 1) c.lights.push({ x: c.px, y: c.ground + 4, z: 15, r: 82, ry: 46, i: 0.62 * smooth(0.05, 0.45, t) * (1 - off) * c.fl, c: [255, 132, 52] }); }
/** 出手前的氣氛：暈開、光線、法陣往上升的光 */
const castLook = (c, t, REL, off) => ({ bloom: 0.5 + 0.25 * clamp(t / REL), shafts: 0.4 * clamp(t / REL), wide: 0, cx: c.tipA[0], cy: c.tipA[1], rise: 1.15 * smooth(0.12, REL, t) * (1 - off), riseY: [c.ground + 2 - c.R * 0.3 - 2, c.ground + 2 + c.R * 0.3 + 2] });
/** 打中的光：先在怪物背後（剪影）、再繞到前面；k 多強 */
function hitLight(c, u, x, y, k = 1) { const hot = u < 0.045; c.lights.push({ x: x - (hot ? 6 : 0), y: y - 8 * clamp(u * 3), z: hot ? -15 : 17, r: (hot ? 250 : lerp(235, 150, clamp(u))) * Math.min(1.35, k), i: (hot ? 1.7 : 1.4 * (1 - smooth(0.08, 0.95 * k, u)) * c.fl) * Math.min(1.25, k), c: u < 0.16 ? HOT : WARM, cast: true }); if (u > 0.1) c.lights.push({ x: x + 2, y: c.ground - 4, z: 14, r: 95 * k, ry: 50, i: 0.75 * smooth(0.1, 0.3, u) * (1 - smooth(0.6 * k, 1.35 * k, u)) * c.fl, c: DEEP }); }
const hitLook = (c, u, x, y, k = 1) => ({ bloom: 0.66 + 0.12 * (1 - smooth(0, 0.3, u)) - 0.3 * smooth(0.6, 1.2, u), shafts: 1.7 * (1 - smooth(0.06, 0.6 * k, u)), wide: 0.9 * (1 - smooth(0.02, 0.24, u)), cx: x, cy: y, rise: 0 });

// ── 第 1 級 火球 ──
const fireball = spell("火球", { hit: 0.8, life: 2.4 }, (c) => {
  const REL = 0.5, HIT = 0.8, [hx, hy] = c.hit; let boomed = false;
  const at = (t) => c.line(c.tipB, [hx - 3, hy], clamp((t - REL) / (HIT - REL))), D = Math.hypot(hx - 3 - c.tipB[0], hy - c.tipB[1]), dx = (hx - 3 - c.tipB[0]) / D, dy = (hy - c.tipB[1]) / D, V = D / (HIT - REL);
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt); else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const [x, y] = at(t); trail(c, x, y, dx, dy, V, dt); c.emit(22, dt, () => c.rune({ x: x - 6, y: y + c.G.range(-7, 7), vx: V * 0.1, vy: -c.G.range(8, 30), life: c.G.range(0.4, 0.7) })); c.emit(55, dt, () => c.puff({ smoke: true, x: x - c.G.range(0, 14), y: c.ground + 1, vx: -c.G.range(10, 60), vy: -c.G.range(8, 34), drag: 3, r0: 1.4, r1: c.G.range(2.4, 4.2), h0: 3, h1: 4, life: c.G.range(0.25, 0.45) })); }
      if (t >= HIT && !boomed) { boomed = true; c.shake = 15; boom(c, hx, hy); } if (t >= HIT) burn(c, t - HIT, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; castLight(c, t, REL, off); if (t >= REL && u < 0) { const [x, y] = at(t); c.lights.push({ x, y, z: 9, r: 165, i: c.fl, c: WARM, cast: true }); c.look = { ...castLook(c, t, REL, off), bloom: 0.8, shafts: 0.42, wide: t < REL + 0.08 ? 0.3 : 0, cx: x, cy: y }; } else c.look = castLook(c, t, REL, off); if (u >= 0) { hitLight(c, u, hx, hy); c.look = { ...hitLook(c, u, hx, hy), rise: c.look.rise, riseY: c.look.riseY }; } c.dusk(t < HIT ? smooth(0, 0.34, t) : u < 0.045 ? 1.5 : 1.12 * (1 - smooth(0.4, 1.15, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); gate(c, t, REL); if (t < REL) c.orb(t / REL); if (t >= REL && t < HIT) ribbons(c, t, at(t), c.tipB); },
    over(t) { if (t >= REL && t < HIT) { const [x, y] = at(t); head(c, x, y); } },
  };
});
/** 出手：腳下的陣推出一圈氣浪、杖前噴火星 */
function release(c, k = 1) {
  const G = c.G, [x, y] = c.tipB; c.shake = 4; c.wave({ x: c.px, y: c.ground + 2, r0: c.R * 0.8, r1: c.R * 2.2, ys: 0.3, life: 0.4, th: 0.2, push: 5, i: 0.35 });
  for (let i = 0; i < 32 * k; i++) { const a = G.range(-0.75, 0.75), v = G.range(90, 330); c.spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.range(0.16, 0.36), g: 60, drag: 4, big: i % 3 === 0 }); }
  for (let i = 0; i < 12 * k; i++) { const a = Math.PI + G.range(-1.1, 1.1), v = G.range(30, 90); c.puff({ x: x - 3, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 6, r0: 3, r1: 6, h0: 9, h1: 3, life: G.range(0.2, 0.36), grow: 2, shrink: 0.4 }); }
  for (let i = 0; i < 26; i++) { const b = G.range(0, TAU); c.ember({ x: c.px + Math.cos(b) * c.R, y: c.ground + 2 + Math.sin(b) * c.R * 0.3, vx: Math.cos(b) * 60, vy: -G.range(20, 90), life: G.range(0.5, 1), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); }
}
/** 杖前立起來的陣：出手前張開，火球從中間衝出去 */
function gate(c, t, REL) { const k = clamp((t - REL + 0.24) / 0.22), o = clamp((t - REL) / 0.34); if (k > 0 && o < 1) magicCircle(c.back, Math.round((c.tipB[0] + 13) * S), Math.round(c.tipB[1] * S), 35 * (0.55 + 0.45 * out3(k)) * (1 + 0.35 * out3(o)), 1, t * 1.6 + 2, { k, off: o * 0.8, elem: "fire", xs: 0.42, spin: -1.4, digits: false }); }
/** 兩條繞著直線轉的火帶（像素線） */
function ribbons(c, t, [x, y], from) { const bx = x * S, by = y * S, seen = Math.min(98, bx - from[0] * S + 10); for (const ph of [0, Math.PI]) for (let i = 0; i < 90; i++) { const s = i / 90; if (s > 0.75 && i % 3 === 0) continue; const w = ph + t * 40 - s * 8.5, A = (5 + 13 * Math.sin(Math.min(1, s * 1.6) * Math.PI * 0.62)) * (1 - s * 0.25), X = Math.round(bx + 5 - s * seen), Y = Math.round(by + Math.sin(w) * A), z = Math.cos(w), L = z > 0 ? c.front : c.back, v = s < 0.3 ? 7 : s < 0.55 ? 6 : s < 0.8 ? 5 : 4; L.px(X, Y, v); L.px(X, Y + 1, v - (z > 0 ? 0 : 2)); if (s < 0.5 && z > 0.3) L.px(X, Y - 1, v - 2); } }

/** 繞著一根直柱往上轉的火帶（像素線）：前面亮、後面暗 */
function coil(c, x, top, rad, t, pow) { if (pow <= 0.05) return; const X = x * S, Y0 = c.ground * S, H = (c.ground - top) * S * pow; for (let m = 0; m < 3; m++) for (let i = 0; i < 150; i++) { const s = i / 150, w = (m / 3) * TAU + s * 14 - t * 17, r = rad * S * (0.72 + 0.5 * s) * (0.9 + 0.1 * Math.sin(s * 20 - t * 30)), z = Math.sin(w), L = z > 0 ? c.front : c.back, v = s < 0.35 ? 7 : s < 0.62 ? 6 : s < 0.85 ? 5 : 4, px = Math.round(X + Math.cos(w) * r), py = Math.round(Y0 - s * H + z * r * 0.22); if (s > 0.8 && (i + m) % 3 === 0) continue; L.px(px, py, z > 0 ? v : Math.max(3, v - 2)); if (z > -0.2) L.px(px, py + 1, Math.max(3, v - 1)); if (z > 0.5) L.px(px + 1, py, v - 1); } }

// ── 第 2 級 烈焰柱：怪物腳下開陣，火柱旋著衝上天 ──
const pillar = spell("烈焰柱", { hit: 0.86, life: 2.7, seed: 8 }, (c) => {
  const REL = 0.56, HIT = 0.86, END = 1.5, [hx, hy] = c.hit, G = c.G; let boomed = false;
  /** 火柱裡繞著軸轉的火團：a 角度、rad 離軸多遠；轉到後面就畫在怪物後面 */
  const swirl = (o) => { const p = c.puff({ x: hx, y: c.ground, ...o }), draw = p.draw; p.tick = (q, dt) => { q.a += q.w * dt; q.rad *= 1 + q.open * dt; q.x = hx + Math.cos(q.a) * q.rad; q.back = Math.sin(q.a) < 0.1; }; p.draw = (q, u) => draw(q, u); return p; };
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.8 }); else if (!c.released) { c.released = true; release(c, 0.7); }
      // 目標的陣上先冒火星，越來越密
      if (t > 0.4 && t < HIT) c.emit(120 * (t - 0.4) / (HIT - 0.4), dt, () => { const b = G.range(0, TAU), r = 40 * G.range(0.3, 1); c.ember({ x: hx + Math.cos(b) * r, y: c.ground + 2 + Math.sin(b) * r * 0.3, vx: -Math.cos(b) * 20, vy: -G.range(40, 130), life: G.range(0.3, 0.6), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); });
      if (t >= HIT && !boomed) { boomed = true; c.shake = 16; boom(c, hx, c.ground - 10, 0.8, { count: 18, runes: 0, crack: 60 }); for (let i = 0; i < 14; i++) c.rune({ t: -i * 0.03, x: hx + G.range(-26, 26), y: c.ground - G.range(10, 60), vx: G.range(-20, 20), vy: -G.range(110, 210), drag: 0.9, life: G.range(0.7, 1.2) }); }
      // 火柱：中間一柱最燙的往上衝，外面兩股繞著轉
      const u = t - HIT; if (u >= 0 && t < END) { const pow = 1 - smooth(0.42, END - HIT, u);
        c.emit(230 * pow, dt, () => c.puff({ x: hx + G.range(-9, 9), y: c.ground - G.range(0, 8), vx: G.range(-14, 14), vy: -G.range(300, 470) * (0.55 + 0.45 * pow), drag: 1.5, r0: G.range(8, 11), r1: G.range(11, 17) * (0.6 + 0.4 * pow), h0: 10.6, h1: 2, cool: 0.8, life: G.range(0.34, 0.62), grow: 1.4, ex: 0.66, turn: 0.74, back: G.chance(0.45) }));
        c.emit(190 * pow, dt, () => { const n = G.chance(0.5) ? 0 : Math.PI; swirl({ a: n + t * 13 + G.range(-0.35, 0.35), w: 13, rad: G.range(15, 20), open: 0.7, vy: -G.range(210, 300), vx: 0, drag: 0.7, r0: G.range(5, 7.5), r1: G.range(3, 5), h0: 9, h1: 3, life: G.range(0.36, 0.6), grow: 1 }); });
        c.emit(200 * pow, dt, () => c.spark({ x: hx + G.range(-16, 16), y: c.ground - G.range(0, 30), vx: G.range(-60, 60), vy: -G.range(200, 520), life: G.range(0.3, 0.7), g: 120, drag: 1.4, big: G.chance(0.2), back: G.chance(0.5) }));
        c.emit(44 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.puff({ smoke: true, x: hx + s * 14, y: c.ground - 1, vx: s * G.range(90, 210), vy: -G.range(4, 22), drag: 4, r0: 2.4, r1: G.range(4.5, 8), h0: 2, h1: 4, life: G.range(0.4, 0.7) }); }); }
      if (u >= 0) burn(c, u - 0.45, dt, { long: 0.9 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0, open = smooth(0.34, HIT, t); castLight(c, t, REL, off); c.look = castLook(c, t, REL, off);
      if (t > 0.34 && u < 0) c.lights.push({ x: hx, y: c.ground + 4, z: 14, r: 95, ry: 52, i: 1.05 * open * c.fl, c: [255, 132, 52] });
      if (u >= 0) { const p = 1 - smooth(0.45, 1.15, u), hot = u < 0.045; c.lights.push({ x: hx, y: c.ground - 26, z: hot ? -16 : 16, r: hot ? 260 : 235, i: (hot ? 1.8 : 1.5 * p) * c.fl, c: u < 0.2 ? HOT : WARM, cast: true }, { x: hx, y: c.ground - 100, z: 10, r: 170, i: 0.95 * p * smooth(0.03, 0.12, u) * c.fl, c: WARM }); c.look = { ...hitLook(c, u, hx, c.ground - 30, 1.2), bloom: 0.62 - 0.2 * smooth(0.7, 1.2, u), rise: 0.9 * p, riseY: [c.ground - 12, c.ground + 16] }; }
      c.dusk(t < HIT ? 1.1 * smooth(0, 0.4, t) : u < 0.045 ? 1.5 : 1.16 * (1 - smooth(0.6, 1.4, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); if (t < REL) c.orb(t / REL); const k = clamp((t - 0.3) / 0.42), o = clamp((t - HIT - 0.5) / 0.5); if (k > 0) magicCircle(c.back, Math.round(hx * S), Math.round((c.ground + 2) * S), Math.round(46 * S * (1 + 0.1 * o)), 0.3, t * 2.2, { k, off: o, elem: "fire", spin: -1.3, pulse: t > HIT ? 1 : 0 });
      if (t >= HIT && t < END + 0.12) coil(c, hx, 4, 19, t, smooth(0, 0.16, t - HIT) * (1 - smooth(END - 0.2, END + 0.12, t)));
      // 點火：杖頭一道火光直直射到陣上
      if (t >= REL && t < HIT) { const e = clamp((t - REL) / 0.2), [x, y] = c.line(c.tipB, [hx, c.ground], e), a = Math.atan2(c.ground - c.tipB[1], hx - c.tipB[0]); if (e < 1) { c.front.streak(x * S, y * S, a, 60, true, 3, 7); c.front.puff(x * S, y * S, 5, 11, Math.floor(t * 24), 0, 0, THEME.body); } } },
  };
});

// ── 第 3 級 連環爆：地上一條火線直直燒過去，碰、碰、碰、轟 ──
const chain = spell("連環爆", { hit: 0.96, life: 2.6, seed: 13 }, (c) => {
  const REL = 0.56, HIT = 0.96, [hx, hy] = c.hit, x0 = c.px + 44, G = c.G, pops = [0, 1, 2].map((i) => ({ x: lerp(x0, hx, (i + 0.35) / 3.5), t: REL + 0.07 + i * 0.115, k: 0.52 + i * 0.1 })); let boomed = false; const done = [];
  const front = (t) => lerp(x0 - 14, hx, clamp((t - REL) / (HIT - REL)));
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt); else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const x = front(t); c.emit(150, dt, () => c.puff({ x: x + G.range(-6, 2), y: c.ground - G.range(0, 4), vx: 40, vy: -G.range(20, 90), drag: 3, r0: G.range(3, 6), r1: 1.4, h0: 10, h1: 4, life: G.range(0.16, 0.34), grow: 1 })); c.emit(120, dt, () => c.spark({ x, y: c.ground, vx: G.range(-60, 160), vy: -G.range(60, 240), life: G.range(0.2, 0.45), g: 260, drag: 2 })); }
      pops.forEach((p, i) => { if (t >= p.t && !done[i]) { done[i] = true; c.shake = Math.max(c.shake, 6 + i * 2); boom(c, p.x, c.ground - 14 - i * 3, p.k, { ink: false, crack: 26, count: 15, runes: 2, wave: 0.6, spray: 0.6 }); for (let j = 0; j < 13; j++) c.puff({ t: -j * 0.012, x: p.x + G.range(-5, 5), y: c.ground - 2, vx: G.range(-16, 16), vy: -G.range(230, 330) * (0.8 + i * 0.22), drag: 3.2, r0: G.range(4.5, 7), r1: G.range(6, 9) * (0.8 + i * 0.15), h0: 10.4, h1: 2, cool: 0.8, life: G.range(0.32, 0.5), grow: 1.6, ex: 0.6, turn: 0.72, back: j % 3 === 0 }); } });
      if (t >= HIT && !boomed) { boomed = true; c.shake = 19; boom(c, hx, hy, 1.22, { count: 52, crack: 72, runes: 15, wave: 1.2 }); } if (t >= HIT) burn(c, t - HIT, dt, { long: 1.15, wide: 1.3 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; castLight(c, t, REL, off); c.look = castLook(c, t, REL, off); let near = null; for (const p of pops) { const q = t - p.t; if (q >= 0 && q < 0.34) near = { ...p, q }; }
      if (t >= REL && u < 0) { const x = front(t); if (near) c.lights.push({ x: near.x, y: c.ground - 20, z: near.q < 0.03 ? -12 : 14, r: 170, i: 1.25 * (1 - near.q / 0.34) * c.fl, c: HOT, cast: true }); c.lights.push({ x, y: c.ground - 6, z: 14, r: 110, ry: 70, i: 0.8 * c.fl, c: WARM, cast: !near }); c.look = { ...c.look, bloom: 0.7, shafts: near ? 1.1 * (1 - near.q / 0.34) : 0.3, wide: near ? 0.5 * (1 - near.q / 0.2) : 0, cx: near?.x ?? x, cy: c.ground - 18 }; }
      if (u >= 0) { hitLight(c, u, hx, hy, 1.18); c.look = hitLook(c, u, hx, hy, 1.15); } c.dusk(t < HIT ? 1.05 * smooth(0, 0.36, t) : u < 0.045 ? 1.5 : 1.14 * (1 - smooth(0.5, 1.3, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); gate(c, t, REL); if (t < REL) c.orb(t / REL);
      // 地上那條火線（像素線，直的）：燒過的地方慢慢暗下去
      if (t >= REL && t < HIT + 0.7) { const X0 = (x0 - 14) * S, X1 = front(t) * S, y = Math.round((c.ground + 2) * S); for (let x = Math.round(X0); x <= X1; x++) { const age = t - REL - ((x - X0) / Math.max(1, hx * S - X0)) * (HIT - REL), v = age < 0.05 ? 7 : age < 0.14 ? 6 : age < 0.3 ? 5 : age < 0.5 ? 4 : age < 0.8 ? 3 : 0; if (!v) continue; const j = Math.round((noise(x * 0.16, 3, 4) - 0.5) * 5); c.back.px(x, y + j, v); c.back.px(x, y + j + 1, v - 1); } } },
  };
});

// ── 第 4 級 隕石：天上開大陣，隕石直直砸下來 ──
const meteor = spell("隕石", { hit: 1.34, life: 3.6, seed: 5 }, (c) => {
  const REL = 0.72, FALL = 0.92, HIT = 1.34, [hx] = c.hit, hy = c.ground - 12, from = [hx - 118, -46], G = c.G, D = Math.hypot(hx - from[0], hy - from[1]), dx = (hx - from[0]) / D, dy = (hy - from[1]) / D, V = D / (HIT - FALL), at = (t) => { const k = clamp((t - FALL) / (HIT - FALL)), e = k * 0.55 + k * k * 0.45; return [lerp(from[0], hx, e), lerp(from[1], hy, e)]; }, sky = [hx - 66, 26]; let boomed = false;
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 1.1 }); else if (!c.released) { c.released = true; release(c, 1.2); }
      // 天上的陣往下掉火星；隕石快到時地上的塵先被壓開
      if (t > 0.5 && t < HIT) c.emit(70 * smooth(0.5, 1, t), dt, () => { const b = G.range(0, TAU), r = 74 * G.range(0.2, 1); c.ember({ x: sky[0] + Math.cos(b) * r, y: sky[1] + Math.sin(b) * r * 0.3, vx: G.range(-12, 12), vy: G.range(30, 110), life: G.range(0.4, 0.9), s: G.pick([1, 1, 2]), back: true }); });
      if (t >= FALL && t < HIT) { const [x, y] = at(t); trail(c, x - dx * 10, y - dy * 10, dx, dy, V, dt, 2.1); if (t > HIT - 0.16) c.emit(160, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.puff({ smoke: true, x: hx + s * G.range(6, 20), y: c.ground, vx: s * G.range(120, 260), vy: -G.range(4, 20), drag: 3.6, r0: 2, r1: G.range(4, 7), h0: 2, h1: 4, life: G.range(0.3, 0.5) }); }); }
      if (t >= HIT && !boomed) {
        boomed = true; c.shake = 26; boom(c, hx, hy - 8, 1.7, { count: 84, crack: 104, runes: 20, wave: 1.7 }); c.wave({ t: -0.1, x: hx, y: c.ground, r0: 30, r1: 260, life: 0.7, push: 7, i: 0.3 });
        for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + G.range(-1.25, 1.25), v = G.range(160, 380), r = G.range(1.6, 4.4); c.add({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, drag: 0.5, floor: c.ground + 1, life: G.range(1, 1.6), draw: (p, u) => { if (u > 0.85 && Math.floor(p.t * 24) % 2) return; c.front.puff(p.x * S, p.y * S, r * S, 3, i, i & 1, 0, ROCK); }, tick: (p, q) => c.emit(p.y < p.floor - 1 ? 26 : 0, q, () => c.puff({ x: p.x, y: p.y, vx: 0, vy: -10, r0: r * 1.1, r1: 0.8, h0: 9, h1: 3, life: 0.26, grow: 1, back: true })) }); }
        for (let i = 0; i < 26; i++) c.puff({ t: -0.1 - i * 0.022, x: hx + G.range(-20, 20), y: c.ground - 20, vx: G.range(-26, 26), vy: -G.range(120, 210), drag: 1.5, r0: 8, r1: G.range(13, 18), h0: 7, h1: 1, life: G.range(0.7, 1.1), grow: 2, turn: 0.35, back: i % 2 === 0 });
      }
      if (t >= HIT) burn(c, t - HIT, dt, { long: 1.7, wide: 2.2 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.6) : 0, open = smooth(0.35, 0.85, t); castLight(c, t, REL, off); c.look = castLook(c, t, REL, off); if (t > 0.35 && u < 0.3) c.lights.push({ x: sky[0], y: sky[1] + 6, z: 16, r: 190, ry: 150, i: 0.75 * open * (1 - smooth(-0.1, 0.3, u)) * c.fl, c: [255, 132, 60], cast: t > REL && t < FALL });
      if (t >= FALL && u < 0) { const [x, y] = at(t), k = (t - FALL) / (HIT - FALL); c.lights.push({ x, y, z: 10, r: 210 + 60 * k, i: (0.8 + 0.7 * k) * c.fl, c: WARM, cast: true }); c.look = { ...c.look, bloom: 0.8, shafts: 0.8, wide: 0, cx: x, cy: y, rise: 0 }; } else if (t >= REL && u < 0) c.look = { ...c.look, bloom: 0.75, shafts: 0.5, cx: sky[0], cy: sky[1] };
      if (u >= 0) { hitLight(c, u, hx, hy - 10, 1.6); c.look = { ...hitLook(c, u, hx, hy - 10, 1.7), wide: 1.3 * (1 - smooth(0.02, 0.34, u)) }; } c.dusk(t < HIT ? 1.32 * smooth(0, 0.7, t) : u < 0.05 ? 1.5 : 1.3 * (1 - smooth(0.9, 2, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.7) : 0; c.floorCircle(clamp(t / 0.46), off); if (t < REL) c.orb(t / REL, 10); const k = clamp((t - 0.32) / 0.5), o = clamp((t - HIT + 0.12) / 0.4); if (k > 0 && o < 1) magicCircle(c.back, Math.round(sky[0] * S), Math.round(sky[1] * S), Math.round(80 * S), 0.31, t * 1.3, { k, off: o, elem: "fire", spin: 1.2, pulse: t > REL ? 1 : 0, base: false }); },
    over(t) { if (t >= FALL && t < HIT) { const [x, y] = at(t), n = Math.floor(t * 24), L = c.front, X = x * S, Y = y * S; for (let i = 0; i < 9; i++) { const a = Math.atan2(dy, dx) + (i - 4) * 0.42; L.puff(X + Math.cos(a) * 15 + (n % 2), Y + Math.sin(a) * 15, 10, 8 + ((i + n) % 3), i + n, i & 1, 0, THEME.body); } L.puff(X - dx * 3, Y - dy * 3, 20, 3, 2, 0, 0, ROCK); for (let i = 0; i < 5; i++) { const a = Math.atan2(dy, dx) + (i - 2) * 0.4; L.puff(X + Math.cos(a) * 20, Y + Math.sin(a) * 20, 5.5, 11, i + n, i & 1, 0, THEME.body); } } },
  };
});


/** 火的四級：SPELLS.fire[級數 - 1] */
export const FIRE = [fireball, pillar, chain, meteor];
