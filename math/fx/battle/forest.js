// 森屬性四級招式。森＝葉子、花瓣、藤、樹（plant.js）；東西從根長到尖、最後化成葉子散掉；飛行一律直線；光黃綠、柔，慢慢亮起來。
//   第 1 級 葉刃　　葉子繞著杖頭轉成一把刃 → 旋著直線飛 → 打中開出一朵大花 → 花瓣散開
//   第 2 級 巨木　　怪物腳下爬出樹根 → 一棵大樹往上竄、頂上長滿葉子 → 落花落葉 → 縮回地裡
//   第 3 級 荊棘路　三條荊棘貼著地面絞在一起往前衝，沿路長刺、開玫瑰 → 纏住怪物、收緊 → 炸成花瓣
//   第 4 級 花海綻放　天上掉下一顆發光的種子 → 落地，一朵巨大的花打開 → 花海往兩邊開滿整個地面 → 花瓣漫天
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, tones, RUNES, Layer } from "./core.js";
import { magicCircle } from "./circle.js";
import { smoke, spellOf } from "./parts.js";
import { leaf, stem, flower, snap } from "./plant.js";

export const LEAF = tones(["#123626", "#1b5632", "#2b843a", "#46ae44", "#76d452", "#b0ee76", "#e2ffb0", "#fbffe6"], [0, 0, 2, 5, 11, 22, 44, 78]);
export const PINK = tones(["#7c2050", "#ac3468", "#dc5486", "#f682a8", "#ffaec8", "#ffd2e0", "#fff0f5", "#ffffff"], [0, 0, 4, 8, 14, 22, 36, 56]);
export const CREAM = tones(["#8a5a3a", "#b88850", "#dcb878", "#f4dca6", "#fff0cc", "#fff9e6", "#ffffff", "#ffffff"], [0, 2, 6, 12, 20, 30, 44, 56]);
export const GOLD = tones(["#a05a10", "#e09420", "#ffc840", "#fff0a0"], [10, 26, 46, 76]);
const THORN = tones(["#4a1830", "#7c2844", "#b0425a", "#dc7076", "#f6a898", "#ffdcc4", "#fff4e4", "#ffffff"], [0, 0, 2, 6, 12, 22, 34, 50]);
export const VINE = tones(["#0f2c22", "#184a30", "#256c38", "#3a9442", "#62bc4c", "#9ade62", "#d4ff96", "#faffd8"], [0, 0, 0, 3, 6, 14, 60, 110]);
export const WOOD = tones(["#24161a", "#3c2424", "#5c3a2a", "#7e5434", "#a07444", "#c69a5e", "#d8ff9a", "#fbffdc"], [0, 0, 0, 0, 2, 6, 60, 110]);
const UP = -Math.PI / 2;
export const THEME = {
  elem: "forest", body: LEAF, smoke: smoke(["#6fae4a", "#93cc62", "#b6e284", "#d4f4ac", "#ecffd2", "#fbfff0"]), light: { warm: [210, 246, 164], hot: [240, 255, 208], deep: [146, 226, 116], floor: [150, 236, 112], k: 0.74 },
  tip(c, k, dt) { const G = c.G, [x, y] = c.tipA; c.emit(20 + 40 * k, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(14, 28), w = G.range(5, 9), T = G.range(0.3, 0.46), P = G.chance(0.25) ? PINK : LEAF, l = G.range(4, 7), f = G.range(0, 6); c.add({ life: T, draw: (p, u) => { if (c.released) return; const r = r0 * (1 - u) ** 1.1 + 4, a = a0 + p.t * w; leaf(c.on({ back: Math.sin(a) < 0 || Math.cos(a) < 0.1 }), P, (x + Math.cos(a) * r) * S, (y + Math.sin(a) * r * 0.7) * S, snap(a + 1.7), l * S * 0.7, 2.2, { flip: Math.cos(p.t * 14 + f) }); } }); }); },
  orb(c, k, size) { const [x, y] = c.tipA, R = lerp(2, size * 1.02, out2(k)); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + c.t * 5; leaf(Math.cos(a) < 0.15 ? c.back : c.front, i % 3 === 2 ? PINK : LEAF, (x + Math.cos(a) * R * 0.5) * S, (y + Math.sin(a) * R * 0.5) * S, snap(a + 0.9), R * 1.1 * S, R * 0.3 * S, { up: 1 }); } const r = Math.max(1, R * 0.26 * S); for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (Math.hypot(i, j) <= r) c.front.dot(Math.round(x * S + i), Math.round(y * S + j), GOLD[3]); },
};
const spell = spellOf(THEME), { warm: SUN, hot: HOT } = THEME.light;

/** 飄的葉子、花瓣：一邊轉一邊翻面；最後縮小 */
export const blow = (c, o) => { const G = c.G; return c.add({ floor: c.ground + 1, P: LEAF, len: G.range(5, 11), wd: G.range(1.6, 2.8), a: G.range(0, TAU), w: G.range(-7, 7), f: G.range(0, 6), fs: G.range(7, 16), g: 40, drag: 1.7, swirl: 3.4, sw: 90, ph: G.range(0, 6), life: G.range(0.7, 1.5), fat: 0.9, ...o, tick: (p, dt) => { p.a += p.w * dt; }, draw: (p, u) => { const k = u > 0.7 ? 1 - ((u - 0.7) / 0.3) * 0.8 : 1; leaf(c.on(p), p.P, p.x * S, p.y * S, snap(p.a), Math.max(2, p.len * S * 0.75 * k), p.wd * S * 0.75 * k, { flip: Math.cos(p.t * p.fs + p.f), fat: p.fat, vein: p.len > 8, up: u > 0.86 ? 2 : u < 0.1 ? 1 : 0 }); } }); };
export const petal = (c, o) => blow(c, { P: c.G.chance(0.76) ? PINK : CREAM, len: c.G.range(4, 7.5), wd: c.G.range(1.6, 2.6), fat: 1.3, g: 26, ...o });

/** 打散：葉子、花瓣旋著往外、光點、數字、墨滴、地上的塵 */
export function scatter(c, x, y, k = 1, { leaves = 34, petals = 30, runes = 12, ink = true, wave = 1, dust = true } = {}) {
  const G = c.G, g = c.ground;
  if (wave) { c.wave({ x, y: g, r0: 14 * k, r1: 150 * k, life: 0.5, push: 6 * wave, i: 0.35 }); c.wave({ x, y, r0: 30 * k, r1: 124 * k, ys: 0.92, life: 0.36, t: -0.02, th: 0.16, push: 3.2 * wave, i: 0.08 }); }
  for (let i = 0; i < leaves * k; i++) { const a = G.range(0, TAU), v = G.range(90, 330) * k ** 0.7; blow(c, { t: -G.range(0, 0.05), x: x + Math.cos(a) * 10 * k, y: Math.min(g - 3, y + Math.sin(a) * 9 * k), vx: Math.cos(a) * v - Math.sin(a) * v * 0.4, vy: Math.sin(a) * v * 0.8 + Math.cos(a) * v * 0.35 - 40, drag: 2.6, floor: g + 1, back: i % 3 === 0 }); }
  for (let i = 0; i < petals * k; i++) { const a = G.range(0, TAU), v = G.range(60, 280) * k ** 0.7; petal(c, { t: -G.range(0, 0.1), x: x + Math.cos(a) * 12 * k, y: Math.min(g - 3, y + Math.sin(a) * 10 * k), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 50, drag: 2.3, life: G.range(0.8, 1.7), floor: g + 1, back: i % 3 === 0 }); }
  for (let i = 0; i < 46 * k; i++) { const a = G.range(0, TAU), v = G.range(20, 170) * k; c.ember({ t: -G.range(0, 0.15), x: x + Math.cos(a) * 12, y: Math.min(g - 3, y + Math.sin(a) * 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 36, g: -30, life: G.range(0.7, 1.7), s: G.pick([1, 1, 2]), back: G.chance(0.3) }); }
  if (dust) for (let i = 0; i < 9 * k; i++) { const s = i % 2 ? 1 : -1; c.puff({ smoke: true, x: x + s * 8, y: g - 1, vx: s * G.range(60, 200) * k, vy: -G.range(4, 20), drag: 4, r0: 2.4, r1: G.range(4, 7), h0: 2, h1: 4, life: G.range(0.4, 0.8), back: i % 3 === 0 }); }
  if (ink) for (let i = 0; i < 7; i++) { const a = UP + (i / 6 - 0.5) * 2.8, v = G.range(200, 330); c.drop({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.8, 1.2) }); }
  for (let i = 0; i < runes; i++) { const a = UP + (i / Math.max(1, runes - 1) - 0.5) * 3, v = G.range(140, 240) * k; c.rune({ t: -G.range(0.02, 0.08), x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, g: -10, drag: 2.4, life: G.range(0.7, 1.15), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
}
/** 怪物被藤纏住：兩圈小藤繞在身上、長一兩片葉子，之後鬆開掉落 */
export function bind(c, u, dt, long = 1) { const G = c.G, m = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }, k = 1 - smooth(1 * long, 1.5 * long, u); if (!m || u < 0.2 || k <= 0) return; c.emit(9 * k, dt, () => blow(c, { x: m.x + G.range(-0.5, 0.5) * m.w, y: c.ground - m.h * G.range(0.4, 1), vx: G.range(-20, 20), vy: G.range(-10, 10), len: G.range(4, 7), life: G.range(0.5, 1), floor: c.ground + 1 })); c.emit(12 * k, dt, () => c.ember({ x: m.x + G.range(-0.6, 0.6) * m.w, y: c.ground - G.range(0, m.h), vx: G.range(-8, 8), vy: -G.range(14, 40), life: G.range(0.5, 1), s: G.pick([1, 2]) })); }
export const wraps = (c, t, t0, t1) => { const m = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }; if (!m || t < t0 || t > t1) return; const k = out3((t - t0) / 0.24), off = smooth(t1 - 0.25, t1, t); for (const [q, dir, seed] of [[0.24, 1, 1], [0.52, -1, 4], [0.76, 1, 7]]) { const w = m.w * (0.62 - 0.26 * q), cy = c.ground - m.h * q, N = 24; for (const front of [0, 1]) { const at = (s) => { const b = dir * (s * TAU * 0.98) + seed; return [(m.x + Math.cos(b) * w) * S, (cy + Math.sin(b) * w * 0.26 + (s - 0.5) * 7) * S, Math.sin(b)]; }; for (let i = 0; i < N * k * (1 - off); i++) { const a = at(i / N), z = a[2] > -0.05 ? 1 : 0; if (z !== front) continue; stem(front ? c.front : c.back, VINE, (s) => at((i + s) / N), 1.7, 1.7, 1, { steps: 4, tip: 0 }); if (i % 6 === 2) leaf(front ? c.front : c.back, LEAF, a[0], a[1] - 3, snap(UP + 0.6 * dir), 8, 2.6, { up: 1 }); } } } };
function release(c, k = 1) {
  if (c.quiet) return;
  const G = c.G, [x, y] = c.tipB; c.shake = 4; c.wave({ x: c.px, y: c.ground + 2, r0: c.R * 0.8, r1: c.R * 2.2, ys: 0.3, life: 0.4, th: 0.2, push: 5, i: 0.3 });
  for (let i = 0; i < 16 * k; i++) { const a = G.range(-0.9, 0.9), v = G.range(80, 280); blow(c, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, len: G.range(4, 8), life: G.range(0.3, 0.7) }); }
  for (let i = 0; i < 26; i++) { const b = G.range(0, TAU); c.ember({ x: c.px + Math.cos(b) * c.R, y: c.ground + 2 + Math.sin(b) * c.R * 0.3, vx: Math.cos(b) * 60, vy: -G.range(20, 90), life: G.range(0.5, 1), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); }
}

// ── 第 1 級 葉刃 ──
const blade = spell("葉刃", { hit: 0.8, life: 2.6, seed: 6 }, (c) => {
  const REL = 0.5, HIT = 0.8, OUT = HIT + 0.62, [hx, hy] = c.hit, G = c.G, at = (t) => c.line(c.tipB, [hx - 6, hy], clamp((t - REL) / (HIT - REL))), ang = Math.atan2(hy - c.tipB[1], hx - 6 - c.tipB[0]), V = (hx - 6 - c.tipB[0]) / (HIT - REL); let done = false, gone = false;
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const [x, y] = at(t); c.emit(110, dt, () => blow(c, { P: G.chance(0.2) ? PINK : LEAF, x: x - G.range(6, 26), y: y + G.range(-10, 10), vx: V * G.range(0.05, 0.3), vy: G.range(-50, 50), len: G.range(4, 8), life: G.range(0.3, 0.7), back: G.chance(0.4) })); c.emit(130, dt, () => c.ember({ x: x - G.range(0, 30), y: y + G.range(-8, 8), vx: V * 0.08, vy: G.range(-30, 20), life: G.range(0.3, 0.7), s: G.pick([1, 1, 2]) })); c.emit(20, dt, () => c.rune({ x: x - 14, y: y + G.range(-8, 8), vx: V * 0.1, vy: -G.range(8, 30), life: G.range(0.4, 0.7) })); c.emit(40, dt, () => blow(c, { x: x - G.range(0, 20), y: c.ground, vx: -G.range(0, 40), vy: -G.range(20, 70), len: G.range(3, 5), life: G.range(0.3, 0.6) })); }
      if (t >= HIT && !done) { done = true; c.shake = 14; scatter(c, hx, hy, 1, { petals: 18 }); }
      if (t >= OUT && !gone) { gone = true; c.shake = Math.max(c.shake, 5); for (let i = 0; i < 46; i++) { const a = G.range(0, TAU), v = G.range(50, 220); petal(c, { x: hx + Math.cos(a) * 18, y: hy - 4 + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: G.range(0.6, 1.2), back: i % 3 === 0 }); } }
      if (t >= HIT) bind(c, t - HIT, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t >= REL && u < 0) { const [x, y] = at(t); c.lights.push({ x, y, z: 9, r: 160, i: 0.85 * c.fl, c: SUN, cast: true }); c.look = { ...c.look, bloom: 0.64, shafts: 0.36, cx: x, cy: y }; } if (u >= 0) { const k = c.look; c.hitLight(u, hx, hy); c.look = { ...c.hitLook(u, hx, hy), rise: k.rise, riseY: k.riseY }; } c.dusk(t < HIT ? smooth(0, 0.34, t) : u < 0.045 ? 1.5 : 1.1 * (1 - smooth(0.6, 1.3, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL);
      // 打中開出來的大花：在怪物後面
      if (t >= HIT && t < OUT) { const u = t - HIT, k = u < 0.16 ? out3(u / 0.16) * 1.1 : 1.1 - 0.1 * smooth(0.16, 0.26, u); flower(c.back, LEAF, GOLD, hx * S, (hy - 17) * S, 42 * S, k * 0.96, { n: 7, rows: 1, rot: 0.4 - u * 0.4, fat: 0.8 }); flower(c.back, PINK, GOLD, hx * S, (hy - 17) * S, 37 * S, k, { n: 8, rows: 3, rot: u * 0.7 }); } },
    over(t) { if (t < REL || t >= HIT) return; const [x, y] = at(t), n = 30, draw = (half) => { for (let i = n - 1; i >= 0; i--) { const s = i / (n - 1), w = t * 34 - s * 8 + (i % 2) * Math.PI, r = (3 + 13 * Math.sin(Math.min(1, s * 1.3) * Math.PI * 0.72)) * (1 - s * 0.25), z = Math.cos(w); if (z > 0 !== half || x + 2 - s * 56 < c.tipB[0] + 2) continue; leaf(half ? c.front : c.back, i % 6 === 3 ? PINK : LEAF, (x + 2 - s * 56) * S, (y + Math.sin(w) * r) * S, snap(ang + Math.cos(w + 1.2) * 0.45), (19 - 8 * s) * S, (4.6 - 1.8 * s) * S, { flip: 0.55 + 0.45 * Math.abs(z), up: half ? 2 : 0 }); } }; draw(false);
      const l = clamp((x - c.tipB[0] + 16) / 50); leaf(c.front, LEAF, (x + 17 - 25 * l) * S, y * S, ang, 50 * l * S, 9 * S * (0.5 + 0.5 * l), { fat: 1.4, up: 2, flip: 0.8 + 0.2 * Math.sin(t * 50) }); leaf(c.front, LEAF, (x + 13 - 17 * l) * S, y * S, ang, 34 * l * S, 3 * S, { fat: 1.4, up: 4, vein: false }); draw(true); },      // 剛飛出去時短一點，不要往後蓋到主角
    top(t) { wraps(c, t, HIT + 0.24, HIT + 1.25); },
  };
});

/** 一棵樹。TOP 樹頂在畫面第幾格、sc 大小、r0 r1 樹幹上下的半寬、bend 歪多少、lay 整棵都畫在人物後面、leaves 自己給樹冠每一團 [左右, 高度, 半徑]、still 長好就不搖（省力氣，大招用）。回傳 draw(u 長出來幾秒, down 縮回去幾成, t) 和 crown 樹冠每一團的 [左右, 高度, 半徑] */
export function treeOf(c, { hx, TOP, sc = 1, r0 = 17, r1 = 9, bend = 1, lay = false, leaves = null, still = false }) {
  const g = c.ground;
  const lean = (q) => Math.sin(q * 3.1) * 7 * sc * q * bend, trunk = (q) => [(hx + lean(q)) * S, lerp(g + 3, TOP, q) * S];
  const arms = [[0.58, -1, 34, 20, 4.4], [0.68, 1, 38, 18, 4.6], [0.8, -1, 26, 18, 3.6], [0.86, 1, 24, 16, 3.4]].map(([q, s, dx, dy, r]) => [q, s, dx * sc, dy * sc, r * sc]);
  const crown = leaves ?? [[0, 26, 24], [-27, 32, 21], [29, 31, 21], [-46, 47, 16], [49, 46, 16], [-15, 13, 20], [16, 12, 20], [-34, 18, 16], [36, 17, 16], [-14, 42, 16], [16, 43, 16]].map(([dx, y, r]) => [dx * sc, TOP + (y - 30) * sc, r * sc]);
  const T = { crown, trunk, draw(u, down, t, front = c.front, back = c.back) {
    const gk = (u < 0.2 ? out3(u / 0.2) : 1) * (1 - down), L = back, F = lay ? back : front; stem(L, WOOD, trunk, r0 * S, r1 * S, gk, { bark: 1.6, seed: 3, steps: 150, tip: u < 0.2 ? 7 : 0 });
    const ak = clamp((u - 0.14) / 0.16) * (1 - down * 1.4); if (ak > 0) arms.forEach(([q, s, dx, dy, r], i) => { const [bx, by] = trunk(q); stem(L, WOOD, (v) => [bx + s * dx * S * v, by - dy * S * v ** 0.7], r * S, 2, ak, { bark: 1, seed: i + 5, steps: 50, tip: 3 }); });
    // 樹冠：一團一團長出來（後面的先、暗一點），上面開小花
    const top = clamp((u - 0.16) / 0.24) * (1 - down * 1.5); if (top > 0) { crown.forEach(([dx, y, r], i) => { const k = clamp(top * 1.7 - i * 0.07); if (k <= 0) return; const rr = r * S * (k < 1 ? out3(k) * 1.08 : 1), sw = Math.sin(t * 5 + i) * 0.8; (i > 6 ? F : L).puff((hx + lean(1) + dx + sw) * S, (y + 8) * S, rr, i > 4 ? 4 : 3, i, i & 1, 0, LEAF); }); if (u > 0.3 && down < 0.2) for (let i = 0; i < 15; i++) { const [dx, y, r] = crown[i % crown.length], a = i * 2.4, k = clamp((u - 0.3 - i * 0.012) / 0.14); flower(i % 2 ? F : L, i % 4 ? PINK : CREAM, GOLD, (hx + lean(1) + dx + Math.cos(a) * r * 0.55) * S, (y + 8 + Math.sin(a) * r * 0.5) * S, 5.2 * S, k, { n: 5, rows: 1, rot: i }); } }
    // 從樹幹前面繞上去的小藤
    if (u > 0.1) { const vk = clamp((u - 0.1) / 0.3) * (1 - down * 1.3); stem(F, VINE, (q) => { const [x, y] = trunk(q * 0.62 + 0.03), b = q * 13; return [x + Math.sin(b) * lerp(r0 - 1, r1 + 1, q) * S, y]; }, 2.4, 1.5, vk, { steps: 90, tip: 4 }); for (let i = 0; i < 7; i++) if (vk > (i + 1) / 8) { const q = (i + 0.7) / 8, [x, y] = trunk(q * 0.62 + 0.03); leaf(F, LEAF, x + Math.sin(q * 13) * lerp(r0 - 1, r1 + 1, q) * S + 3, y - 3, snap(UP + (i % 2 ? 0.9 : -0.9)), 9, 2.8, { up: 1 }); } }
  } };
  if (still) { const raw = T.draw; let kept = null; T.draw = (u, down, t) => { if (u < 0.64 || down) { raw(u, down, t); return; } if (!kept) { kept = [new Layer(c.front.w, c.front.h), new Layer(c.front.w, c.front.h)]; raw(0.7, 0, t, kept[0], kept[1]); } c.back.stamp(kept[1]); c.front.stamp(kept[0]); }; }
  return T;
}

// ── 第 2 級 巨木 ──
const tree = spell("巨木", { hit: 0.88, life: 3.1, seed: 17 }, (c) => {
  const REL = 0.56, HIT = 0.88, END = 1.95, [hx] = c.hit, G = c.G, g = c.ground, T = treeOf(c, { hx, TOP: 30 }), { crown } = T; let done = false, fell = false;
  const roots = [[-1, 44, 5], [1, 48, 5.4], [-1, 28, 6.4], [1, 30, 6], [-1, 62, 3.6], [1, 66, 3.8]].map(([s, l, r], i) => ({ s, l, r, i }));
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c, 0.7); }
      if (t > 0.42 && t < HIT) { c.emit(80 * (t - 0.42) / (HIT - 0.42), dt, () => c.ember({ x: hx + G.range(-44, 44), y: g + G.range(-1, 5), vx: 0, vy: -G.range(30, 110), life: G.range(0.3, 0.7), s: G.pick([1, 2]), back: G.chance(0.5) })); c.emit(30, dt, () => c.puff({ smoke: true, x: hx + G.range(-30, 30), y: g, vx: G.range(-30, 30), vy: -G.range(6, 30), r0: 1.6, r1: G.range(2.6, 4.4), h0: 1, h1: 3, life: 0.4, back: G.chance(0.5) })); }
      if (t >= HIT && !done) { done = true; c.shake = 16; scatter(c, hx, g - 12, 0.9, { leaves: 24, petals: 8, runes: 12 }); for (let i = 0; i < 14; i++) { const a = UP + G.range(-1.2, 1.2), v = G.range(120, 300); c.add({ x: hx + G.range(-14, 14), y: g - 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, drag: 0.5, floor: g + 2, life: G.range(0.5, 1), r: G.range(1.2, 2.8), draw: (p, u) => { if (u > 0.8 && Math.floor(p.t * 24) % 2) return; c.front.puff(p.x * S, p.y * S, p.r * S, 3, i, i & 1, 0, WOOD); } }); } }
      const u = t - HIT; if (u > 0.22 && t < END) { c.emit(46, dt, () => petal(c, { x: hx + G.range(-48, 52), y: G.range(24, 58), vx: G.range(-26, 26), vy: G.range(6, 30), g: 34, life: G.range(1, 1.9), floor: g + 2, back: G.chance(0.4) })); c.emit(16, dt, () => blow(c, { x: hx + G.range(-48, 52), y: G.range(26, 60), vx: G.range(-20, 20), vy: 10, life: G.range(1, 1.8), floor: g + 2, back: G.chance(0.4) })); }
      if (t >= END && !fell) { fell = true; for (const [dx, y, r] of crown) for (let i = 0; i < r * 0.55; i++) { const a = G.range(0, TAU); (i % 3 ? blow : petal)(c, { x: hx + dx + Math.cos(a) * r * 0.8, y: y + 6 + Math.sin(a) * r * 0.7, vx: Math.cos(a) * G.range(20, 110), vy: Math.sin(a) * 60 - G.range(0, 60), life: G.range(0.7, 1.15), back: i % 2 === 0 }); } for (let i = 0; i < 30; i++) c.ember({ x: hx + G.range(-10, 10), y: G.range(50, g), vx: G.range(-40, 40), vy: -G.range(10, 60), life: G.range(0.5, 1.1), s: 2, back: G.chance(0.4) }); }
      if (u >= 0) bind(c, u - 0.2, dt, 1.1);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0, open = smooth(0.34, HIT, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t > 0.34 && u < 0) c.lights.push({ x: hx, y: g + 4, z: 14, r: 95, ry: 52, i: 0.8 * open * c.fl, c: THEME.light.floor });
      if (u >= 0) { const hot = u < 0.045, p = 1 - smooth(END - HIT, END - HIT + 0.6, u); c.lights.push({ x: hx - (hot ? 0 : 20), y: g - 34, z: hot ? -16 : 20, r: hot ? 250 : 215, i: hot ? 1.3 : 0.95 * p * c.fl, c: u < 0.2 ? HOT : SUN, cast: true }, { x: hx, y: 44, z: 14, r: 170, i: 0.7 * p * smooth(0.1, 0.3, u), c: SUN }); c.look = { ...c.hitLook(u, hx, g - 40, 1.1), bloom: 0.52, rise: 0.5 * p, riseY: [g - 12, g + 16] }; }
      c.dusk(t < HIT ? 1.1 * smooth(0, 0.4, t) : u < 0.045 ? 1.5 : 1.08 * (1 - smooth(0.9, 1.8, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); if (t < REL) c.orb(t / REL); const k = clamp((t - 0.3) / 0.42), o = clamp((t - HIT - 0.4) / 0.5); if (k > 0) magicCircle(c.back, Math.round(hx * S), Math.round((g + 2) * S), Math.round(46 * S * (1 + 0.1 * o)), 0.3, t * 1.8, { k, off: o, elem: "forest", spin: -1.2, pulse: t > HIT ? 1 : 0 });
      if (t >= REL && t < REL + 0.24) { const e = clamp((t - REL) / 0.22), [x, y] = c.line(c.tipB, [hx, g], e), a = Math.atan2(g - c.tipB[1], hx - c.tipB[0]); leaf(c.front, LEAF, x * S, y * S, a, 18 * S, 3.4 * S, { fat: 1.2, up: 2 }); } },
    over(t) {
      const u = t - HIT, down = smooth(END, END + 0.42, t); if (t < 0.5 || t > END + 0.42) return; const sink = down * 60;
      // 樹根：打中之前先往兩邊爬
      const rk = clamp((t - 0.58) / 0.34) * (1 - down); for (const r of roots) stem(r.i % 2 ? c.front : c.back, WOOD, (q) => [(hx + r.s * (4 + r.l * q)) * S, (g + 1 - 9 * Math.sin(Math.min(1, q * 1.5) * Math.PI) * (1 - q * 0.6) + (r.i % 3) * 1.2 + sink * 0.1) * S], r.r * S * 0.8, 1, rk, { bark: 1, seed: r.i, steps: 60, tip: 4 }); if (u < 0) return;
      T.draw(u, down, t);
    },
  };
});

// ── 第 3 級 荊棘路 ──
const bramble = spell("荊棘路", { hit: 1.02, life: 3, seed: 25 }, (c) => {
  const REL = 0.54, HIT = 1.02, SQ = 1.24, OUT = 1.62, [hx, hy] = c.hit, G = c.G, g = c.ground, x0 = c.px + 28, L0 = hx + 10 - x0; let done = false, gone = false;
  // 三條絞在一起的荊棘：貼著地面直直往前，越往前越高
  const line = (m) => (q) => { const x = x0 + L0 * q, h = lerp(9, 34, q ** 1.2), w = q * 11 + m * 2.094; return [x * S, (g - 6 - h * 0.5 + Math.sin(w) * h * 0.5) * S, Math.cos(w)]; };
  const roses = Array.from({ length: 11 }, (_, i) => ({ q: 0.12 + i * 0.08, m: i % 3, r: G.range(6, 9), rot: G.range(0, 6) }));
  const coil = (m) => (q) => { const b = q * TAU * 1.2 + m * 3.14, w = lerp(28, 15, q), h = q * 56; return [(hx + Math.cos(b) * w) * S, (g - h - 1 + Math.sin(b) * w * 0.24) * S, Math.sin(b)]; };
  /** 一條荊棘：分成小段，朝前的畫在前面、朝後的畫在後面；沿路長刺和葉子 */
  const thorny = (path, r0, r1, k, seed, N = 34, leaves = true) => { for (let i = 0; i < N * k; i++) { const a = path(i / N), L = a[2] > 0 ? c.front : c.back, last = i + 1 >= N * k; stem(L, VINE, (s) => path(Math.min(k, (i + s) / N)), lerp(r0, r1, i / N), lerp(r0, r1, (i + 1) / N), 1, { steps: last ? 7 : 5, tip: last && k < 1 ? 5 : 0 }); if (i % 2 === 1) { const b = path((i + 1) / N), rr = lerp(r0, r1, i / N), an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (i % 4 === 1 ? -1.2 : 1.2); leaf(L, THORN, a[0] + Math.cos(an) * (rr + 3.6), a[1] + Math.sin(an) * (rr + 3.6), an, 11, 2.7, { fat: 0.42, vein: false, up: 1 }); } if (leaves && i % 8 === seed % 8) { leaf(L, LEAF, a[0] - 3, a[1] - 7, snap(UP - 0.7), 13, 3.8, { up: a[2] > 0 ? 2 : 0 }); leaf(L, LEAF, a[0] + 4, a[1] - 6, snap(UP + 0.8), 12, 3.6, { up: a[2] > 0 ? 1 : 0 }); } } };
  return {
    step(t, dt) {
      if (t < REL) { c.gather(t / REL, dt, { rate: 0.6 }); if (t > 0.34) c.emit(60, dt, () => c.ember({ x: x0 + G.range(-14, 14), y: g + G.range(0, 4), vx: 0, vy: -G.range(20, 80), life: G.range(0.3, 0.6), s: G.pick([1, 2]) })); } else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const x = x0 + L0 * ((t - REL) / (HIT - REL)); c.emit(80, dt, () => c.puff({ smoke: true, x: x + G.range(-8, 6), y: g, vx: G.range(-10, 90), vy: -G.range(10, 60), drag: 3, r0: 2, r1: G.range(3, 5.6), h0: 1, h1: 3, life: G.range(0.3, 0.6), back: G.chance(0.4) })); c.emit(70, dt, () => blow(c, { x: x + G.range(-10, 4), y: g - G.range(0, 18), vx: G.range(-20, 120), vy: -G.range(20, 150), len: G.range(4, 8), life: G.range(0.4, 0.8) })); c.emit(60, dt, () => c.ember({ x, y: g - G.range(0, 24), vx: G.range(-20, 60), vy: -G.range(10, 60), life: G.range(0.3, 0.7), s: 2 })); c.shake = Math.max(c.shake, 4); }
      if (t >= HIT && !done) { done = true; c.shake = 17; scatter(c, hx, hy, 0.9, { leaves: 22, petals: 12, runes: 12 }); }
      if (t >= OUT && !gone) { gone = true; c.shake = Math.max(c.shake, 13); scatter(c, hx, hy - 4, 1.2, { leaves: 26, petals: 46, runes: 0, ink: false, wave: 1 }); for (const r of roses) { const [x, y] = line(r.m)(r.q); for (let i = 0; i < 6; i++) petal(c, { x: x / S + G.range(-4, 4), y: y / S - 4, vx: G.range(-60, 60), vy: -G.range(20, 110), life: G.range(0.6, 1.2), back: i % 2 === 0 }); for (let i = 0; i < 3; i++) blow(c, { x: x / S + G.range(-10, 10), y: y / S, vx: G.range(-50, 50), vy: -G.range(10, 90), life: G.range(0.5, 1) }); } }
      if (t >= HIT) bind(c, t - HIT, dt, 1);
    },
    light(t) { const u = t - HIT, v = t - OUT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t >= REL && u < 0) { const x = x0 + L0 * ((t - REL) / (HIT - REL)); c.lights.push({ x: x - 4, y: g - 22, z: 14, r: 160, i: 0.9 * c.fl, c: SUN, cast: true }); c.look = { ...c.look, bloom: 0.6, shafts: 0.3, cx: x, cy: g - 20 }; }
      if (u >= 0) { const hot = u < 0.045, p = 1 - smooth(0.8, 1.6, u); c.lights.push({ x: hx - (hot ? 0 : 18), y: hy - 10, z: hot ? -16 : 18, r: hot ? 250 : 220, i: hot ? 1.3 : 0.9 * p * c.fl, c: u < 0.16 ? HOT : SUN, cast: true }, { x: lerp(x0, hx, 0.5), y: g - 14, z: 14, r: 140, i: 0.45 * p, c: SUN }); if (v > 0 && v < 0.5) c.lights.push({ x: hx, y: hy - 8, z: 14, r: 230, i: 1.1 * (1 - v / 0.5), c: HOT }); c.look = { ...c.hitLook(v > 0 ? v : u, hx, hy, v > 0 ? 1.1 : 0.8), bloom: 0.54 }; }
      c.dusk(t < HIT ? 1.05 * smooth(0, 0.36, t) : u < 0.045 ? 1.5 : v >= 0 && v < 0.045 ? 1.4 : 1.1 * (1 - smooth(1, 1.8, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) {
      if (t < REL || t >= OUT) return; const k = clamp((t - REL) / (HIT - REL)); for (let m = 0; m < 3; m++) thorny(line(m), 3.6, 6.2, k, m); for (const r of roses) { const q = clamp((k - r.q) * 7); if (q > 0) { const p = line(r.m)(r.q); flower(p[2] > -0.3 ? c.front : c.back, PINK, GOLD, p[0], p[1] - 5, r.r * S, out3(q), { n: 6, rows: 2, rot: r.rot }); } }
      if (t >= HIT) { const ck = out2((t - HIT) / (SQ - HIT)), sq = smooth(SQ, SQ + 0.14, t); for (let m = 0; m < 2; m++) { const base = coil(m); thorny((q) => { const p = base(q); return [hx * S + (p[0] - hx * S) * (1 - 0.24 * sq), p[1], p[2]]; }, 5.2, 3, ck, m + 1, 26, false); } if (t > SQ) for (let i = 0; i < 4; i++) { const p = coil(i % 2)(0.28 + i * 0.2); flower(p[2] > 0 ? c.front : c.back, PINK, GOLD, p[0], p[1], 8 * S, out3((t - SQ - i * 0.03) / 0.16), { n: 6, rows: 2, rot: i }); } }
    },
  };
});

// ── 第 4 級 花海綻放 ──
const bloom = spell("花海綻放", { hit: 1.3, life: 4, R: 58, seed: 33 }, (c) => {
  const REL = 0.7, FALL = 0.96, HIT = 1.3, OUT = 2.25, [hx, hy] = c.hit, G = c.G, g = c.ground, W = c.W, sky = [hx, 26]; let done = false, gone = false;
  // 花田：一叢一叢，離中間越遠越晚開；前排蓋到腳邊、後排在人物後面
  const field = []; for (let x = 4; x < W; x += G.range(5.5, 9)) { const d = Math.abs(x - hx), back = G.chance(0.55); field.push({ x, y: g + (back ? G.range(-3, 0) : G.range(3, 6)), h: G.range(5, 13) * (back ? 1.15 : 0.7), r: G.range(3.6, 6.4) * (back ? 1 : 0.9), t: HIT + 0.05 + d / 430 + G.range(0, 0.07), P: G.pick([PINK, PINK, CREAM]), rot: G.range(0, 6), n: G.pick([5, 6]), back, s: G.range(-1, 1) }); }
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.7 }); else if (!c.released) { c.released = true; release(c, 1.2); }
      if (t > 0.3 && t < HIT) c.emit(70 * smooth(0.3, 0.9, t), dt, () => { const b = G.range(0, TAU), r = 74 * G.range(0.3, 1); (G.chance(0.6) ? petal : blow)(c, { x: sky[0] + Math.cos(b) * r, y: sky[1] + Math.sin(b) * r * 0.3, vx: G.range(-14, 14), vy: G.range(20, 60), g: 20, life: G.range(0.8, 1.4), back: G.chance(0.6) }); });
      if (t >= FALL && t < HIT) { const y = lerp(sky[1] + 8, g - 4, in2((t - FALL) / (HIT - FALL))); c.emit(200, dt, () => c.ember({ x: hx + G.range(-6, 6), y: y - G.range(4, 34), vx: G.range(-26, 26), vy: -G.range(0, 40), life: G.range(0.3, 0.7), s: 2 })); c.emit(60, dt, () => petal(c, { x: hx + G.range(-8, 8), y: y - G.range(6, 30), vx: G.range(-50, 50), vy: G.range(-20, 30), life: G.range(0.4, 0.8), back: G.chance(0.5) })); }
      if (t >= HIT && !done) { done = true; c.shake = 21; scatter(c, hx, hy - 4, 1.5, { leaves: 24, petals: 30, runes: 18, wave: 1.5 }); c.wave({ t: -0.06, x: hx, y: g, r0: 30, r1: 260, life: 0.7, push: 7, i: 0.25 }); }
      if (t > HIT + 0.1 && t < OUT + 0.3) { c.emit(80, dt, () => petal(c, { x: G.next() * W, y: g + G.range(-6, 4), vx: G.range(-30, 50), vy: -G.range(50, 170), g: -6, drag: 0.9, life: G.range(1, 1.8), back: G.chance(0.45) })); c.emit(60, dt, () => c.ember({ x: G.next() * W, y: g - G.range(-4, 10), vx: G.range(-10, 10), vy: -G.range(20, 70), life: G.range(0.8, 1.6), s: G.pick([1, 2]), back: G.chance(0.5) })); }
      if (t >= OUT && !gone) { gone = true; c.shake = Math.max(c.shake, 7); for (let i = 0; i < 70; i++) { const a = -G.range(0.1, Math.PI - 0.1), r = G.range(14, 50); petal(c, { x: hx + Math.cos(a) * r, y: g - 8 + Math.sin(a) * r, vx: Math.cos(a) * G.range(40, 200), vy: Math.sin(a) * G.range(40, 180), len: G.range(6, 11), wd: G.range(2, 3.4), life: G.range(0.8, 1.5), back: i % 2 === 0 }); } }
      for (const f of field) if (!f.cut && t > OUT + 0.25 + Math.abs(f.x - hx) / 520) { f.cut = true; for (let i = 0; i < 2; i++) petal(c, { P: f.P, x: f.x, y: f.y - f.h, vx: G.range(-30, 60), vy: -G.range(30, 120), g: 0, life: G.range(0.6, 1.1), back: f.back }); }
      if (t >= HIT) bind(c, t - HIT - 0.2, dt, 1.5);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.6) : 0, open = smooth(0.35, 0.85, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t > 0.35 && u < 0) { const y = t < FALL ? sky[1] + 8 : lerp(sky[1] + 8, g - 4, in2((t - FALL) / (HIT - FALL))); c.lights.push({ x: hx, y, z: 14, r: 200, i: (0.6 + 0.35 * smooth(FALL, HIT, t)) * open * c.fl, c: SUN, cast: t > REL }); c.look = { ...c.look, bloom: 0.64, shafts: 0.5, cx: hx, cy: y, rise: t > REL ? 0 : c.look.rise }; }
      if (u >= 0) { const hot = u < 0.05, p = 1 - smooth(OUT - HIT + 0.2, OUT - HIT + 1.2, u), wide = smooth(0.1, 0.5, u); c.lights.push({ x: hx - (hot ? 0 : 18), y: hy - 14, z: hot ? -18 : 22, r: hot ? 300 : 260, i: hot ? 1.45 : 0.95 * p * c.fl, c: u < 0.2 ? HOT : SUN, cast: true }, { x: c.px + 10, y: g - 6, z: 18, r: 170, i: 0.5 * p * wide, c: [255, 214, 190] }, { x: W * 0.55, y: g - 6, z: 16, r: 190, ry: 90, i: 0.4 * p * wide, c: [255, 206, 190] }); c.look = { ...c.hitLook(u, hx, hy - 10, 1.4), bloom: 0.54, rise: 0.4 * p * wide, riseY: [g - 14, g + 12] }; }
      c.dusk(t < HIT ? 1.24 * smooth(0, 0.7, t) : u < 0.05 ? 1.5 : 1.14 * (1 - smooth(0.9, 2.1, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.7) : 0; c.floorCircle(clamp(t / 0.46), off); if (t < REL) c.orb(t / REL, 10); const k = clamp((t - 0.32) / 0.5), o = clamp((t - HIT - 0.1) / 0.5); if (k > 0 && o < 1) magicCircle(c.back, Math.round(sky[0] * S), Math.round(sky[1] * S), Math.round(80 * S), 0.31, t * 1.2, { k, off: o, elem: "forest", spin: 1.1, pulse: t > REL ? 1 : 0, base: false }); },
    over(t) {
      // 天上那顆發光的種子：花苞的樣子，筆直落下
      if (t > 0.5 && t < HIT) { const k = out3((t - 0.5) / 0.35), y = t < FALL ? sky[1] + 8 : lerp(sky[1] + 8, g - 6, in2((t - FALL) / (HIT - FALL))), R = lerp(8, 13, smooth(0.5, FALL, t)) * k; for (const [dx, a, P, u] of [[-0.5, 0.36, LEAF, 0], [0.5, -0.36, LEAF, 0], [-0.24, 0.16, PINK, 0], [0.24, -0.16, PINK, 1], [0, 0, PINK, 2]]) leaf(c.front, P, (hx + dx * R) * S, (y - R * 0.3) * S, UP + a, R * 2.3 * S, R * 0.56 * S, { fat: 1.35, up: u + 1 }); }
      const u = t - HIT; if (u < 0) return;
      // 花田
      const sway = Math.sin(t * 3); for (const f of field) { if (t < f.t || f.cut) continue; const k = out3((t - f.t) / 0.26), L = f.back ? c.back : c.front, x = (f.x + f.s * 1.5 * sway * k) * S, y1 = (f.y - f.h * k) * S; for (let y = Math.round(y1); y <= f.y * S; y++) { L.dot(Math.round(lerp(f.x * S, x, (f.y * S - y) / (f.h * S))), y, LEAF[2]); } leaf(L, LEAF, f.x * S + 3, f.y * S - 3, -0.7, 9 * k, 2.4, { up: 0 }); leaf(L, LEAF, f.x * S - 3, f.y * S - 3, -2.4, 9 * k, 2.4, { up: 0 }); flower(L, f.P, GOLD, x, y1, f.r * S, k, { n: f.n, rows: 1, rot: f.rot + sway * 0.05 }); }
      // 中間那朵巨大的花：花瓣一層一層打開，怪物站在花裡面
      if (t < OUT) { const open = u < 0.34 ? out3(u / 0.34) * 1.06 : 1.06 - 0.06 * smooth(0.34, 0.5, u), out = [[7, 60, 0.98, 13, c.back, LEAF, 0], [7, 58, 0.86, 14.5, c.back, PINK, 0], [6, 50, 0.62, 14, c.back, PINK, 1], [5, 40, 0.36, 12, c.back, PINK, 2]]; for (const [n, len, sp, w, L, P, up] of out) for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - 0.5 : 0, a = UP + q * Math.PI * sp * open + Math.sin(t * 2.4 + i) * 0.015, l = len * (0.55 + 0.45 * open) * (1 - Math.abs(q) * 0.12); leaf(L, P, (hx + Math.cos(a) * l * 0.5) * S, (g - 3 - Math.abs(q) * w * 1.25 + Math.sin(a) * l * 0.5) * S, a, l * S, w * S * (0.5 + 0.5 * open), { fat: 1.3, up }); }
        for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5, a = UP + q * 2.9 * open, l = 27 * (0.6 + 0.4 * open); leaf(c.front, PINK, (hx + Math.cos(a) * l * 0.5) * S, (g - 1 + Math.sin(a) * l * 0.42) * S, a, l * S, 9 * S * open, { fat: 1.4, up: 1 }); } for (const s of [-1, 1]) leaf(c.front, LEAF, (hx + s * 32 * open) * S, (g + 1) * S, s > 0 ? -0.14 : Math.PI + 0.14, 40 * open * S, 5.4 * S, { fat: 1.1, up: 1 }); }
    },
  };
});

/** 森的四級：SPELLS.forest[級數 - 1] */
export const FOREST = [blade, tree, bramble, bloom];
