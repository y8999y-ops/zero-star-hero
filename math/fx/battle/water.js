// 水屬性四級招式。水＝一顆一顆會黏在一起的水珠（liquid.js）＋水沫＋水滴；飛行一律直線；光只寫在 lights／look，照出來是一張會晃的水光。
//   第 1 級 水彈　　蓄（水滴往杖頭聚成一顆）→ 直線飛，兩條水帶繞著轉 → 打中炸成一頂水冠
//   第 2 級 水龍捲　怪物腳下起漩渦 → 水柱旋著往上 → 頂上開花，落成一場小雨
//   第 3 級 巨浪　　腳前湧起一道浪，一路變高 → 捲過去整個拍下來 → 退成一片水
//   第 4 級 天降洪流　地上的水滴倒著往天上飄、聚成一大顆 → 筆直砸下來 → 淹過整個地面 → 退掉
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, noise, tones, RUNES } from "./core.js";
import { magicCircle } from "./circle.js";
import { smoke, spellOf } from "./parts.js";
import { WET } from "./liquid.js";

/** 水的九階（深→白）、水沫、水霧 */
export const P = tones(["#171c6c", "#1f36aa", "#1d62de", "#2489f2", "#45b6ff", "#7ee2ff", "#bff6ff", "#eefeff", "#ffffff"], [0, 0, 6, 14, 28, 46, 74, 104, 130]);
const FOAM = tones(["#5a92d8", "#86bcf0", "#b2defc", "#d6f3ff", "#f2fdff", "#ffffff"], [0, 6, 12, 26, 44, 64]);
export const THEME = {
  elem: "water", water: P, web: 0.8, body: FOAM, smoke: smoke(["#6fa8e6", "#93c6f4", "#b4defc", "#d0eeff", "#e6f9ff", "#fafeff"], true), light: { warm: [120, 192, 255], hot: [184, 228, 255], deep: [56, 128, 255], floor: [70, 156, 255], k: 0.76 },
  // 蓄力：水滴繞著杖頭轉、越轉越近，最後黏進中間那顆
  tip(c, k, dt) { const G = c.G; c.emit(26 + 44 * k, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(12, 24), w = G.range(7, 11), [x, y] = c.tipA; c.water({ x, y, r0: G.range(1.6, 2.6), r1: G.range(2.4, 3.6), tone: G.range(-0.8, 0.8), life: G.range(0.24, 0.4), a: 1.2, tick: (p) => { const u = p.t / p.life, r = r0 * (1 - u) ** 1.3; p.x = x + Math.cos(a0 + p.t * w) * r; p.y = y + Math.sin(a0 + p.t * w) * r * 0.85; if (c.released) p.t = 9; } }); }); },
  orb(c, k, size) { ball(c, c.tipA[0], c.tipA[1], lerp(1.4, size * 0.82, out2(k)), 9); },
};
const spell = spellOf(THEME), { warm: COOL, hot: HOT, deep: DEEP } = THEME.light;

/** 一顆會晃的水球：邊緣一直在抖，裡面有流動的光紋（像陽光透過水面）；w 流多快 */
export function ball(c, x, y, R, w = 12, back = false) {
  const L = c.wet(back), t = c.t, cx = x * S, cy = y * S, r = R * S; if (r < 5) { L.add(cx, cy, r, 0, 1.3); return; }
  const m = Math.ceil(r * 1.14), big = r > 17, q = big ? 0.55 : 1; L.mark(Math.round(cx - m), Math.round(cy - m), Math.round(cx + m), Math.round(cy + m));
  for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
    const d = Math.sqrt(i * i + j * j), b = Math.atan2(j, i), rr = r * (1 + 0.06 * q * Math.sin(b * 3 + t * w) + 0.045 * q * Math.sin(b * 5 - t * w * 1.4)); if (d > rr) continue; const e = d / rr, n = noise(i * 0.13 + 20 + t * w * 0.12, j * 0.16 + 20 - t * w * 0.17, 5);
    L.put(Math.round(cx) + i, Math.round(cy) + j, WET + 1.7 * (1 - e * e), Math.abs(n - 0.5) < (big ? 0.03 : 0.045) ? 1 : n < 0.3 ? (big ? -0.3 : -0.65) : n > 0.72 ? 0.4 : 0);
  }
}
/** 水球上的反光：左上一小塊白、右下一小點 */
export function shine(c, x, y, R) { const L = c.front, X = Math.round((x - R * 0.36) * S), Y = Math.round((y - R * 0.42) * S), n = Math.max(1, Math.round(R * 0.3)); for (let j = 0; j < n; j++) for (let i = 0; i < n + 1 - j; i++) L.dot(X + i, Y + j, P[8]); L.dot(Math.round((x + R * 0.4) * S), Math.round((y + R * 0.38) * S), P[7]); }
export const foam = (c, o) => c.puff({ body: FOAM, h0: 4.4, h1: 1.2, ex: 0.45, r0: 1.6, r1: 3, life: 0.4, drag: 3, grow: 2.4, top: true, ...o });

/** 水花：中間炸開 → 一根一根甩出去的水（頭快尾慢，自己會拉細、斷掉）→ 貼地往兩邊衝 → 水滴、水沫、水霧、數字 → 地上一灘水 */
export function splash(c, x, y, k = 1, { fingers = 15, beads = 64, white = 26, runes = 12, puddle = 50, ink = true, wave = 1, spread = 2.7, up = 1 } = {}) {
  const G = c.G, g = c.ground;
  if (wave) { c.wave({ x, y: g, r0: 14 * k, r1: 150 * k, life: 0.5, push: 6 * wave, i: 0.4 }); c.wave({ x, y, r0: 34 * k, r1: 128 * k, ys: 0.92, life: 0.36, t: -0.03, th: 0.16, push: 3.4 * wave, i: 0.1 }); }
  for (let i = 0; i < 18; i++) { const a = G.range(0, TAU), v = G.range(50, 230) * k; c.water({ x: x + Math.cos(a) * 6 * k, y: Math.min(g - 6, y + Math.sin(a) * 6 * k), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 50 * k, drag: 4.4, g: 160, r0: G.range(4, 6.5) * k, r1: G.range(5.5, 9) * k ** 0.8, grow: 4, life: G.range(0.24, 0.46) * (0.75 + 0.25 * k), tone: G.pick([-1, -0.6, 0, 0.7, 1]), floor: g - 2, back: i % 3 !== 0 }); }
  for (let f = 0; f < fingers; f++) {
    const q0 = fingers > 1 ? f / (fingers - 1) - 0.5 : 0, a = -Math.PI / 2 + q0 * spread + G.range(-0.1, 0.1), v = G.range(270, 430) * k ** 0.8 * up * (1 - 0.56 * Math.abs(q0)) * (f % 2 ? 1 : 0.74), n = 9, tone = f % 2 ? 0.9 : -0.8, back = f % 3 === 0, life = G.range(0.58, 0.9) * (0.8 + 0.2 * k), ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j < n; j++) { const q = j / (n - 1), s = 0.2 + 0.8 * q; c.water({ x: x + ca * 7 * k, y: Math.min(g - 3, y + sa * 7 * k), vx: ca * v * s, vy: sa * v * s, g: 560, drag: 1.3, r0: lerp(7.4, 3.6, q) * k ** 0.6, r1: lerp(2.6, G.range(0.9, 2.3), q) * k ** 0.6, life: life * lerp(0.6, G.range(0.62, 1.05), q), tone: j % 3 === 1 ? tone : tone * 0.3, floor: g + 1, back }); }
    // 水沫只在尖端：跟著最前面那幾顆一起飛
    for (let j = 0; j < (white * k) / fingers; j++) { const s = G.range(0.86, 1.08), o = G.range(-0.05, 0.05); foam(c, { x: x + ca * 9 * k, y: Math.min(g - 3, y + sa * 9 * k), vx: Math.cos(a + o) * v * s, vy: Math.sin(a + o) * v * s, g: 560, drag: 1.3, r0: G.range(1.4, 2.4), r1: G.range(2, 3.6), life: life * G.range(0.6, 0.95), floor: g - 1, back }); }
  }
  for (let i = 0; i < 26 * k; i++) { const s = i % 2 ? 1 : -1, v = G.range(110, 300) * k; c.water({ x: x + s * 7, y: g - 1, vx: s * v, vy: -G.range(10, 70), g: 320, drag: 2.6, r0: G.range(3, 4.6), r1: 1.6, life: G.range(0.3, 0.55), tone: G.range(-0.8, 0.8), floor: g + G.range(0, 4), back: i % 3 === 0 }); }
  for (let i = 0; i < beads * k; i++) { const a = -Math.PI / 2 + G.range(-1.7, 1.7), v = G.range(120, 430) * k * up; c.bead({ t: -G.range(0, 0.06), x: x + Math.cos(a) * 9 * k, y: Math.min(g - 2, y + Math.sin(a) * 9 * k), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: 1.5, back: i % 4 === 0 }); }
  for (let i = 0; i < 12 * k; i++) { const s = i % 2 ? 1 : -1; foam(c, { x: x + s * G.range(4, 14) * k, y: g - G.range(0, 5), vx: s * G.range(60, 200) * k, vy: -G.range(5, 60), g: 200, r0: 1.8, r1: G.range(2.4, 4.4), life: G.range(0.24, 0.5), floor: g, back: i % 3 === 0 }); }
  for (let i = 0; i < 9 * k; i++) { const s = i % 2 ? 1 : -1; c.puff({ smoke: true, t: -0.05 - i * 0.01, x: x + s * G.range(4, 18) * k, y: g - G.range(2, 14), vx: s * G.range(20, 80) * k, vy: -G.range(10, 40), drag: 3, r0: 3, r1: G.range(5, 9) * k ** 0.6, h0: 3, h1: 5, life: G.range(0.4, 0.8), back: true }); }
  if (ink) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i / 7 - 0.5) * 2.8 + G.range(-0.1, 0.1), v = G.range(210, 340); c.drop({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: G.range(0.8, 1.25) }); }
  for (let i = 0; i < runes; i++) { const a = -Math.PI / 2 + (i / Math.max(1, runes - 1) - 0.5) * 3 + G.range(-0.12, 0.12), v = G.range(150, 250) * k; c.rune({ t: -G.range(0.02, 0.08), x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, g: 60, drag: 2.2, life: G.range(0.7, 1.15), ch: G.chance(0.3) ? "=" : G.pick(RUNES) }); }
  if (puddle) puddleOf(c, x, puddle);
}
/** 地上的一灘水：半透明、邊上一圈亮線、漣漪一圈一圈往外 */
export function puddleOf(c, x, R, life = 1.7) { return c.add({ life, draw: (p, u) => {
  const L = c.back, cx = Math.round(x * S), cy = Math.round((c.ground + 3) * S), k = out3(p.t * 5) * (1 - in2(smooth(0.55, 1, u))), rx = R * S * k, ry = rx * 0.15; if (rx < 4) return;
  L.dark(cx, cy, rx, ry, 3); const ring = (r, v) => { const Q = [], n = Math.max(12, Math.ceil(r * 0.5)); for (let i = 0; i <= n; i++) { const b = (i / n) * TAU; Q.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r * 0.15]); } L.path(Q, (q) => (noise(q * 14 + p.t * 3, r * 0.1, 3) > 0.34 ? v : 0)); };
  ring(rx, u < 0.4 ? 5 : 4); for (let i = 0; i < 3; i++) { const q = (p.t * 1.5 + i / 3) % 1; ring(rx * (0.15 + 0.8 * q), q < 0.4 ? 5 : q < 0.75 ? 4 : 3); }
} }); }
/** 怪物被淋濕：身上一直滴水、頭上偶爾冒一點水沫 */
export function drip(c, u, dt, { long = 1 } = {}) {
  const G = c.G, m = c.mon ? c.mon() : { x: c.hit[0], w: 30, h: 46 }, k = 1 - smooth(0.9 * long, 1.5 * long, u); if (!m || u < 0.2 || k <= 0) return;
  c.emit(34 * k, dt, () => { const q = G.range(-0.42, 0.42); c.bead({ x: m.x + q * m.w, y: c.ground - m.h * (0.86 - 1.1 * Math.abs(q)) * G.range(0.5, 1), vx: q * 20, vy: G.range(0, 30), g: 300, s: G.pick([1, 1, 2]), life: 0.8 }); });
  c.emit(12 * k, dt, () => foam(c, { x: m.x + G.range(-0.35, 0.35) * m.w, y: c.ground - m.h * G.range(0.3, 0.95), vx: 0, vy: 14, r0: 1, r1: G.range(1.4, 2.4), life: G.range(0.2, 0.36) }));
}
/** 出手：腳下的陣推出一圈氣浪、杖前噴水 */
function release(c, k = 1) {
  if (c.quiet) return;
  const G = c.G, [x, y] = c.tipB; c.shake = 4; c.wave({ x: c.px, y: c.ground + 2, r0: c.R * 0.8, r1: c.R * 2.2, ys: 0.3, life: 0.4, th: 0.2, push: 5, i: 0.3 });
  for (let i = 0; i < 24 * k; i++) { const a = G.range(-0.8, 0.8), v = G.range(90, 300); c.bead({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: G.pick([1, 1, 2]), life: 0.9 }); }
  for (let i = 0; i < 9 * k; i++) { const a = Math.PI + G.range(-1.1, 1.1), v = G.range(30, 110); c.water({ x: x - 2, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 5, r0: 3.4, r1: 2, life: G.range(0.2, 0.34), tone: G.range(-0.8, 0.8) }); }
  for (let i = 0; i < 22; i++) { const b = G.range(0, TAU); c.ember({ x: c.px + Math.cos(b) * c.R, y: c.ground + 2 + Math.sin(b) * c.R * 0.3, vx: Math.cos(b) * 60, vy: -G.range(20, 90), life: G.range(0.5, 1), s: G.pick([1, 2]), back: Math.sin(b) < 0 }); }
}

// ── 第 1 級 水彈 ──
const bolt = spell("水彈", { hit: 0.8, life: 2.4, seed: 5 }, (c) => {
  const REL = 0.5, HIT = 0.8, [hx, hy] = c.hit, G = c.G; let done = false; const at = (t) => c.line(c.tipB, [hx - 3, hy], clamp((t - REL) / (HIT - REL))), V = (hx - 3 - c.tipB[0]) / (HIT - REL);
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.7 }); else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT) { const [x, y] = at(t);
        c.emit(150, dt, () => c.water({ x: x - G.range(4, 12), y: y + G.range(-5, 5), vx: V * G.range(0.02, 0.2), vy: G.range(-30, 30), g: 40, drag: 3, r0: G.range(3.6, 5.6), r1: G.range(1, 1.8), life: G.range(0.2, 0.42), tone: G.range(-1, 1), back: G.chance(0.4) }));
        c.emit(110, dt, () => c.bead({ x: x - G.range(0, 12), y: y + G.range(-7, 7), vx: V * G.range(0, 0.3), vy: G.range(-70, 50), s: G.pick([1, 1, 2]), life: 0.9 }));
        c.emit(46, dt, () => foam(c, { x: x - G.range(6, 26), y: y + G.range(-6, 6), vx: V * 0.08, vy: G.range(-14, 14), r0: 1.4, r1: G.range(1.8, 3), life: G.range(0.16, 0.34) }));
        c.emit(20, dt, () => c.rune({ x: x - 8, y: y + G.range(-8, 8), vx: V * 0.1, vy: -G.range(8, 30), life: G.range(0.4, 0.7) }));
        c.emit(70, dt, () => c.bead({ x: x - G.range(0, 16), y: c.ground, vx: G.range(-40, 60), vy: -G.range(50, 130), g: 420, life: 0.6 })); }      // 貼地被帶起來的水花
      if (t >= HIT && !done) { done = true; c.shake = 14; splash(c, hx, hy); } if (t >= HIT) drip(c, t - HIT, dt);
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t >= REL && u < 0) { const [x, y] = at(t); c.lights.push({ x, y, z: 9, r: 165, i: c.fl, c: COOL, cast: true }); c.look = { ...c.look, bloom: 0.7, shafts: 0.42, wide: t < REL + 0.08 ? 0.3 : 0, cx: x, cy: y }; } if (u >= 0) { const k = c.look; c.hitLight(u, hx, hy); c.look = { ...c.hitLook(u, hx, hy), rise: k.rise, riseY: k.riseY }; } c.dusk(t < HIT ? smooth(0, 0.34, t) : u < 0.045 ? 1.5 : 1.12 * (1 - smooth(0.4, 1.15, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) { if (t < REL || t >= HIT) return; const [x, y] = at(t); ball(c, x, y, 10, 24); c.wet(false).add((x + 7) * S, y * S, 6 * S, 0.6); for (let i = 1; i < 6; i++) c.wet(false).add((x - i * 6) * S, (y + Math.sin(t * 40 - i) * 1.6) * S, lerp(8, 2.6, i / 5) * S, i % 2 ? -0.7 : 0.7);
      // 兩條水帶繞著飛行的直線轉：前面的一半畫在前、後面的一半畫在後
      const seen = Math.min(74, x - c.tipB[0] + 8); for (const ph of [0, Math.PI]) for (let i = 0; i < 52; i++) { const s = i / 51, w = ph + t * 36 - s * 7, A = (5 + 13 * Math.sin(Math.min(1, s * 1.5) * Math.PI * 0.62)) * (1 - s * 0.3); c.wet(Math.cos(w) < 0).add((x + 3 - s * seen) * S, (y + Math.sin(w) * A) * S, lerp(3.4, 1.5, s) * S, ph ? 0.9 : -0.6, 0.8); } },
    top(t) { if (t < REL && t > 0.2) shine(c, ...c.tipA, 6 * out2(t / REL)); if (t >= REL && t < HIT) { const [x, y] = at(t); shine(c, x, y, 10); } },
  };
});

/** 旋著往上的水柱（水龍捲的身體）：shape(q, t) 給高度 q（0～1）的 [中心, 半寬]，rise 長到第幾成、thin 收掉幾成 */
export function spout(c, t, { TOP, shape, rise, thin }) {
  const A = c.wet(true), B = c.wet(false), g = c.ground;
  for (let Y = Math.round((g + 1) * S), y1 = Math.round(lerp(g, TOP - 3, rise) * S); Y >= y1; Y--) { const q = clamp((g - Y / S) / (g - TOP)), [mx, hw] = shape(q, t), W = Math.max(2, Math.round(hw * S * (1 - 0.55 * thin) * (rise < 0.99 ? Math.sqrt(clamp((Y - y1 + 1) / (hw * 1.1))) : 1))), X = Math.round(mx * S), cap = clamp((Y - y1) / 7);
    for (let i = -W; i <= W; i++) {
      const e = i / W, a = Math.asin(e), hole = thin * 1.5 * noise((X + i) * 0.16, Y * 0.09 - t * 5, 7), v = (WET + 1.25 * (1 - e * e)) * (0.35 + 0.65 * cap) - hole; if (v <= 0) continue;
      // 水繞著軸轉：紋路是斜的、會扭、有粗有細；左邊迎光、右邊暗
      const wob = noise(a * 1.3 + 9, q * 6 - t * 3, 8) * 3.4, ph = a * 1.7 - q * 12 + t * 21 + wob, s1 = Math.sin(ph), s2 = Math.sin(ph + 2.5), w2 = noise(a * 0.9 + 3, q * 5 - t * 2.4, 11);
      A.put(X + i, Y, v, clamp((s1 > 0.62 ? 0.9 : s1 < -0.5 ? -0.8 : 0) - e * 0.4, -1, 1)); if (s2 > 0.1 + w2 * 0.9) B.put(X + i, Y, v * Math.min(1, 0.42 + (s2 - 0.1 - w2 * 0.9) * 2.2), clamp((s2 > 0.86 ? 0.9 : 0.1) - e * 0.5, -1, 1));
    } A.mark(X - W - 1, Y, X + W + 1, Y); B.mark(X - W - 1, Y, X + W + 1, Y); }
  // 外面兩圈甩出來的水環，斜斜地繞著水柱轉
  for (const [q, dir, len] of [[0.34, 1, 0.72], [0.7, -1, 0.6]]) { const kk = clamp((rise - q) * 5) * (1 - thin); if (kk <= 0) continue; const [mx, hw] = shape(q, t), R = hw + 11; for (let i = 0; i < 44; i++) { const s = i / 43, b = dir * (t * 13 - s * TAU * len) + q * 9, z = Math.sin(b); c.wet(z < 0).add((mx + Math.cos(b) * R) * S, (g - q * (g - TOP) + z * R * 0.26 + Math.cos(b) * 5 * dir) * S, lerp(3.4, 1.2, s) * kk * S, i % 5 ? 0.3 : 1, 0.85); } }
}

// ── 第 2 級 水龍捲：怪物腳下起漩渦，水旋著往上，頂上開花落成雨 ──
const twister = spell("水龍捲", { hit: 0.86, life: 2.9, seed: 9 }, (c) => {
  const REL = 0.56, HIT = 0.86, END = 1.62, [hx] = c.hit, G = c.G, g = c.ground, TOP = 20; let done = false;
  /** 水柱：q 高度 0～1 → 中心和半寬 */
  const shape = (q, t) => [hx + Math.sin(q * 5 - t * 9) * 6 * q, lerp(9, 27, q ** 1.5) + Math.sin(q * 10 - t * 15) * 2.4];
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.6 }); else if (!c.released) { c.released = true; release(c, 0.7); }
      if (t > 0.42 && t < HIT) c.emit(90 * (t - 0.42) / (HIT - 0.42), dt, () => { const b = G.range(0, TAU), r = 34 * G.range(0.4, 1); c.bead({ x: hx + Math.cos(b) * r, y: g + 2 + Math.sin(b) * r * 0.3, vx: -Math.sin(b) * 60, vy: -G.range(50, 130), g: 300, life: 0.7, floor: g + 4, back: Math.sin(b) < 0 }); });
      if (t >= HIT && !done) { done = true; c.shake = 15; splash(c, hx, g - 10, 0.8, { fingers: 10, beads: 40, white: 18, runes: 0, puddle: 58 }); for (let i = 0; i < 14; i++) c.rune({ t: -i * 0.035, x: hx + G.range(-26, 26), y: g - G.range(10, 60), vx: G.range(-20, 20), vy: -G.range(110, 200), drag: 0.9, life: G.range(0.7, 1.2) }); }
      const u = t - HIT; if (u >= 0 && t < END) { const up = smooth(0, 0.16, u), pow = 1 - smooth(0.5, END - HIT, u), [tx, tw] = shape(1, t);
        // 頂上開花：往兩邊翻出去，落下來變成雨
        if (up > 0.9) { c.emit(190 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1, v = G.range(40, 230); c.water({ x: tx + s * G.range(0, tw), y: TOP + G.range(-2, 6), vx: s * v, vy: -G.range(20, 150), g: 420, drag: 0.8, r0: G.range(4.5, 7.5), r1: G.range(1.4, 2.4), life: G.range(0.4, 0.75), tone: G.range(-1, 1), floor: g + 1, back: G.chance(0.5) }); });
          c.emit(120 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.bead({ x: tx + s * G.range(0, tw), y: TOP + G.range(-4, 6), vx: s * G.range(30, 230), vy: -G.range(10, 130), s: G.pick([1, 2]), life: 1.6, back: G.chance(0.4) }); });
          c.emit(60 * pow, dt, () => foam(c, { x: tx + G.range(-tw, tw), y: TOP + G.range(-3, 5), vx: G.range(-60, 60), vy: -G.range(0, 40), r0: 2, r1: G.range(2.6, 5), life: G.range(0.2, 0.4) })); }
        // 根部一直往外濺
        c.emit(80 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.water({ x: hx + s * 10, y: g - 1, vx: s * G.range(90, 220), vy: -G.range(20, 110), g: 420, drag: 2, r0: G.range(3, 4.6), r1: 1.6, life: G.range(0.3, 0.5), tone: G.range(-0.8, 0.8), floor: g + 2, back: G.chance(0.4) }); });
        c.emit(70 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; foam(c, { x: hx + s * G.range(4, 16), y: g - G.range(0, 5), vx: s * G.range(30, 120), vy: -G.range(5, 40), r0: 1.8, r1: G.range(2.4, 4.4), life: G.range(0.2, 0.42), back: G.chance(0.3) }); }); }
      // 收掉的時候：整柱水散成雨落下來
      if (t >= END - 0.22 && t < END + 0.1) c.emit(420, dt, () => { const q = G.next(), [x, w] = shape(q, t); c.bead({ x: x + G.range(-w, w), y: lerp(g - 4, TOP, q), vx: G.range(-30, 30), vy: G.range(-20, 60), s: G.pick([1, 1, 2]), life: 1.4, back: G.chance(0.4) }); });
      if (u >= 0) drip(c, u - 0.5, dt, { long: 1 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0, open = smooth(0.34, HIT, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t > 0.34 && u < 0) c.lights.push({ x: hx, y: g + 4, z: 14, r: 95, ry: 52, i: 1.05 * open * c.fl, c: THEME.light.floor });
      if (u >= 0) { const p = 1 - smooth(0.6, 1.3, u), hot = u < 0.045; c.lights.push({ x: hx, y: g - 26, z: hot ? -16 : 16, r: hot ? 260 : 235, i: (hot ? 1.7 : 1.35 * p) * c.fl, c: u < 0.2 ? HOT : COOL, cast: true }, { x: hx, y: g - 100, z: 10, r: 170, i: 0.9 * p * smooth(0.03, 0.12, u) * c.fl, c: COOL }); c.look = { ...c.hitLook(u, hx, g - 30, 1.2), bloom: 0.6 - 0.2 * smooth(0.7, 1.2, u), rise: 0.8 * p, riseY: [g - 12, g + 16] }; }
      c.dusk(t < HIT ? 1.1 * smooth(0, 0.4, t) : u < 0.045 ? 1.5 : 1.14 * (1 - smooth(0.7, 1.5, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); if (t < REL) c.orb(t / REL); const k = clamp((t - 0.3) / 0.42), o = clamp((t - HIT - 0.55) / 0.5); if (k > 0) magicCircle(c.back, Math.round(hx * S), Math.round((g + 2) * S), Math.round(46 * S * (1 + 0.1 * o)), 0.3, t * 2.2, { k, off: o, elem: "water", spin: -1.3, pulse: t > HIT ? 1 : 0 }); },
    over(t) {
      // 地上的漩渦：三條水往中間捲
      const wk = smooth(0.46, 0.8, t) * (1 - smooth(END - 0.1, END + 0.25, t)); if (wk > 0) for (let m = 0; m < 3; m++) for (let i = 0; i < 15; i++) { const s = i / 14, r = 36 * (0.2 + 0.8 * s) * wk, b = m * 2.094 + s * 2.8 - t * 9; c.wet(Math.sin(b) < 0).add((hx + Math.cos(b) * r) * S, (g + 2 + Math.sin(b) * r * 0.18) * S, lerp(3.2, 1.6, s) * wk * S, m === 1 ? 0.9 : -0.5, 1.1); }
      // 點水：杖頭一道水直直射到漩渦
      if (t >= REL && t < REL + 0.24) { const e = clamp((t - REL) / 0.16), e0 = clamp((t - REL - 0.08) / 0.16); for (let i = 0; i <= 16; i++) { const [x, y] = c.line(c.tipB, [hx, g], lerp(e0, e, i / 16)); c.wet(false).add(x * S, y * S, lerp(1.6, 3.4, i / 16) * S, i % 3 ? 0.6 : -0.6, 1.2); } }
      const u = t - HIT; if (u < 0 || t > END + 0.12) return; const rise = out3(u / 0.2), thin = smooth(END - 0.3, END + 0.12, t);
      spout(c, t, { TOP, shape, rise, thin });
    },
    top(t) { if (t < REL && t > 0.2) shine(c, ...c.tipA, 6 * out2(t / REL)); },
  };
});

/** 一道捲起來的大浪：xf 浪頭在哪、H 多高、cu 捲了幾成（0～1）、len 後面的坡多長、HI 最高多高、uu 拍下去之後幾秒（浪頭往下掉）、dir -1＝往左捲 */
export function wave(c, t, { xf, H, cu, len, HI, uu = 0, dir = 1 }) {
  const A = c.wet(true), B = c.wet(false), g = c.ground, m = 2 * xf * S, at = (X) => (dir > 0 ? X : Math.round(m - X));
  // 浪身：一列一列填。q 高度 0～1；前面是凹進去的牆、後面是長長的坡；後層再高一點、暗一點，看起來厚
  for (const [L, dh, dx, dk] of [[A, 7, 5, -0.35], [B, 0, 0, 0]]) for (let Y = Math.round((g + 3) * S), y1 = Math.round((g - H - dh * (H / HI)) * S); Y >= y1; Y--) { const q = clamp((g - Y / S) / (H + dh)), fr = xf + dx - H * 0.3 * Math.sin(q * Math.PI * 0.86) + H * 0.2 * q * q * cu, bk = xf + dx - H * 0.05 - len * Math.sqrt(Math.max(0, -Math.log(Math.max(0.02, q * 0.98 + 0.02)) / 1.5)), X0 = Math.round(bk * S), X1 = Math.round(fr * S); dir > 0 ? L.mark(X0 - 1, Y, X1 + 1, Y) : L.mark(at(X1) - 1, Y, at(X0) + 1, Y);
    for (let X = X0; X <= X1; X++) { const e = Math.min(X - X0, X1 - X, (Y - y1) * 1.4) + 1, d = X1 - X, w1 = Math.sin(d * 0.34 + q * 9 - t * 17), w2 = noise(d * 0.07 + 3, q * 4 + t * 2, 6); L.put(at(X), Y, WET + Math.min(1.1, e * 0.13), clamp((w1 > 0.72 && w2 > 0.36 ? 1 : w1 < -0.7 ? -0.75 : 0) + dk, -1, 1)); } }
  // 捲下來的浪頭
  const R = H * 0.23, ox = xf + H * 0.1 * Math.min(1.1, cu), oy = g - H * 0.79 + uu * 150; for (let i = 0; i < 17; i++) { const s = i / 16, a = rad(-128 + 182 * s * Math.min(1, cu)); B.add(at((ox + Math.cos(a) * R * 1.05) * S), Math.min(g, oy + Math.sin(a) * R) * S, lerp(H * 0.13, H * 0.045, s) * S, i % 2 ? 0.5 : 0, 1.15); }
}
const rad = (d) => (d * Math.PI) / 180;

// ── 第 3 級 巨浪：一道浪從腳前湧起，越走越高，捲過去拍下來 ──
const surf = spell("巨浪", { hit: 1, life: 2.8, seed: 14 }, (c) => {
  const REL = 0.52, HIT = 1, [hx, hy] = c.hit, G = c.G, g = c.ground, x0 = c.px + 34, V = (hx + 4 - x0) / (HIT - REL), HI = 82; let done = false;
  const front = (t) => (t < HIT ? x0 + V * (t - REL) : hx + 4 + 46 * out2((t - HIT) / 0.5)), high = (t) => (t < HIT ? HI * (0.16 + 0.84 * smooth(0, 0.86, (t - REL) / (HIT - REL))) : HI * (1 - smooth(0, 0.42, t - HIT)) ** 1.4), curl = (t) => (t < HIT ? smooth(0.2, 1, (t - REL) / (HIT - REL)) : 1 + (t - HIT) * 3);
  return {
    step(t, dt) {
      if (t < REL) { c.gather(t / REL, dt, { rate: 0.7 }); if (t > 0.3) c.emit(90, dt, () => c.bead({ x: x0 + G.range(-22, 16), y: g + 1, vx: G.range(-20, 20), vy: -G.range(40, 130), g: 360, s: G.pick([1, 2]), life: 0.7 })); } else if (!c.released) { c.released = true; release(c); }
      if (t >= REL && t < HIT + 0.06) { const x = front(t), H = high(t), k = H / HI, tip = [x + H * 0.34, g - H * 0.86];
        c.emit(150 * k, dt, () => foam(c, { x: x + G.range(-0.1, 0.36) * H, y: g - H * G.range(0.88, 1.04), vx: V * G.range(0.6, 1), vy: -G.range(0, 60), g: 200, drag: 1.4, r0: G.range(1.8, 3), r1: G.range(2.4, 4.6), life: G.range(0.2, 0.42), back: G.chance(0.3) }));
        c.emit(190 * k, dt, () => c.bead({ x: tip[0] + G.range(-12, 4), y: tip[1] + G.range(-6, 8), vx: V * G.range(0.6, 1.25), vy: -G.range(-20, 150), s: G.pick([1, 1, 2]), life: 1.3 }));
        c.emit(120, dt, () => foam(c, { x: x + G.range(-6, 10), y: g - G.range(0, 6), vx: V * G.range(0.7, 1.1), vy: -G.range(5, 60), g: 160, r0: 2, r1: G.range(2.6, 4.8), life: G.range(0.16, 0.34) }));
        c.emit(60, dt, () => c.water({ x: x - G.range(20, 80) * k, y: g - 1, vx: V * 0.3, vy: -G.range(20, 70), g: 300, r0: G.range(2.6, 4), r1: 1.6, life: G.range(0.3, 0.5), tone: G.range(-1, 1), floor: g + 3 }));
        c.emit(26, dt, () => c.rune({ x: x + G.range(-30, 20), y: g - H * G.range(0.3, 1), vx: V * 0.5, vy: -G.range(20, 70), life: G.range(0.4, 0.7) })); }
      if (t >= HIT && !done) { done = true; c.shake = 19; splash(c, hx + 2, hy, 1.24, { fingers: 17, beads: 70, white: 34, runes: 14, puddle: 92 }); } if (t >= HIT) drip(c, t - HIT, dt, { long: 1.15 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.5) : 0; c.castLight(t, REL, off); c.look = c.castLook(t, REL, off);
      if (t >= REL && u < 0) { const x = front(t), H = high(t); c.lights.push({ x: x - H * 0.1, y: g - H * 0.55, z: 14, r: 150 + H * 0.8, i: 1.05 * c.fl, c: COOL, cast: true }); c.look = { ...c.look, bloom: 0.6, shafts: 0.4, cx: x, cy: g - H * 0.6 }; }
      if (u >= 0) { c.hitLight(u, hx, hy, 1.2); c.look = c.hitLook(u, hx, hy, 1.15); } c.dusk(t < HIT ? 1.05 * smooth(0, 0.36, t) : u < 0.045 ? 1.5 : 1.14 * (1 - smooth(0.5, 1.4, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.62) : 0; c.floorCircle(clamp(t / 0.42), off); c.gate(t, REL); if (t < REL) c.orb(t / REL); },
    over(t) {
      if (t > 0.3 && t < REL) { const k = smooth(0.3, REL, t); for (let i = 0; i < 5; i++) c.wet(false).add((x0 - 14 + i * 7) * S, (g + 2 - k * 7 * Math.sin((i + 0.5) / 5 * Math.PI)) * S, (2 + 5 * k * Math.sin((i + 0.5) / 5 * Math.PI)) * S, i % 2 ? 0.7 : -0.5); }      // 出手前地上先鼓起來
      if (t < REL || t > HIT + 0.42) return; const xf = front(t), H = high(t), cu = curl(t), len = 70 * (t < HIT ? 0.55 + 0.45 * (H / HI) : 1 + (t - HIT) * 1.6); if (H < 10) return;
      wave(c, t, { xf, H, cu, len, HI, uu: Math.max(0, t - HIT) });
    },
    top(t) { if (t < REL && t > 0.2) shine(c, ...c.tipA, 6 * out2(t / REL)); },
  };
});

/** 淹水：level(x) 給水面離地幾格；後面半透明一整片，前面一條淹過腳 */
export function floodFill(c, t, level) { const g = c.ground, L = c.back, F = c.front, bot = Math.round((g + 8) * S); for (let X = 0; X < L.w; X++) { const h = level(X / S); if (h < 0.7) continue; const y = Math.round((g + 3 - h) * S), yf = Math.round((g + 5 - h * 0.3) * S), n = noise(X * 0.05 + t * 1.2, t * 0.7, 2); L.row(y, bot); F.row(yf, bot); for (let Y = Math.max(0, y); Y <= bot; Y++) { const o = (Y * L.w + X) * 4; if (!L.b[o]) L.b[o + 3] = 3; if (Y >= yf && !F.b[o]) F.b[o + 3] = 3; } L.px(X, y, h > 11 ? 7 : 6); L.px(X, y + 1, 4); if (n > 0.52) F.px(X, yf, n > 0.64 ? 6 : 5); if (n < 0.32) F.px(X, yf + 3, 4); } }

// ── 第 4 級 天降洪流：水滴倒著往天上飄、聚成一大顆，筆直砸下來，淹過整個地面 ──
const deluge = spell("天降洪流", { hit: 1.3, life: 3.8, R: 58, seed: 31 }, (c) => {
  const REL = 0.7, FALL = 1.08, HIT = 1.3, END = 1.95, [hx, hy] = c.hit, G = c.G, g = c.ground, W = c.W, sky = [hx, 24]; let done = false;
  /** 淹水：離中間越遠越晚到，最前面有一道浪頭；回傳水面離地幾格 */
  const flood = (x, u) => { const a = u - Math.abs(x - hx) / 560; if (a <= 0) return 0; return (10 * smooth(0, 0.1, a) * (1 - smooth(0.6, 1.45, a)) + 11 * Math.exp(-(((a - 0.05) / 0.06) ** 2)) + 1.3 * Math.sin(x * 0.13 - a * 11) * (1 - smooth(0.5, 1.3, a))); };
  return {
    step(t, dt) {
      if (t < REL) c.gather(t / REL, dt, { rate: 0.8 }); else if (!c.released) { c.released = true; release(c, 1.2); }
      // 全場的水滴倒著往天上飄，往那一大顆聚
      if (t > 0.3 && t < FALL) c.emit(150 * smooth(0.3, 0.8, t), dt, () => { const x = G.range(0.06, 0.98) * W, y = g + G.range(-2, 6), T = G.range(0.42, 0.7), [sx, sy] = [sky[0] + G.range(-12, 12), sky[1] + 16]; c.bead({ x, y, vx: 0, vy: 0, g: 0, floor: null, s: G.pick([1, 1, 2]), life: T, back: G.chance(0.6), tick: (p, d) => { const e = in2(p.t / T), nx = lerp(x, sx, e), ny = lerp(y - 26 * (p.t / T), sy, e); p.vx = (nx - p.x) / d; p.vy = (ny - p.y) / d; p.x = nx; p.y = ny; } }); });
      if (t >= HIT && !done) { done = true; c.shake = 25; splash(c, hx, hy - 4, 1.62, { fingers: 21, beads: 84, white: 40, runes: 20, puddle: 0, wave: 1.6, spread: 3 }); c.wave({ t: -0.1, x: hx, y: g, r0: 30, r1: 260, life: 0.7, push: 7, i: 0.25 }); }
      const u = t - HIT; if (u >= 0 && t < END) { const pow = 1 - smooth(END - 0.3, END, t);
        c.emit(130 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1, a = G.range(0.25, 1.15), v = G.range(150, 340); c.water({ x: hx + s * G.range(8, 20), y: g - 3, vx: s * Math.cos(a) * v, vy: -Math.sin(a) * v, g: 560, drag: 1.2, r0: G.range(4, 7), r1: G.range(1.6, 2.6), life: G.range(0.4, 0.7), tone: G.range(-1, 1), floor: g + 1, back: G.chance(0.45) }); });
        c.emit(120 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; foam(c, { x: hx + s * G.range(4, 28), y: g - G.range(0, 12), vx: s * G.range(40, 200), vy: -G.range(10, 110), g: 220, r0: 2.4, r1: G.range(3.4, 6.4), life: G.range(0.24, 0.5), back: G.chance(0.35) }); });
        c.emit(110 * pow, dt, () => { const s = G.chance(0.5) ? 1 : -1; c.bead({ x: hx + s * G.range(6, 22), y: g - G.range(2, 20), vx: s * G.range(60, 330), vy: -G.range(80, 330), s: G.pick([1, 2]), life: 1.5, back: G.chance(0.3) }); }); }
      // 淹水的浪頭：白沫跟著往外跑；之後水面上浮著幾團水沫
      if (u > 0 && u < 0.75) for (const s of [-1, 1]) c.emit(120, dt, () => { const x = hx + s * 560 * u + G.range(-8, 4) * s; if (x < -6 || x > W + 6) return; foam(c, { x, y: g + 2 - flood(x, u) * G.range(0.5, 1.1), vx: s * G.range(120, 300), vy: -G.range(0, 60), g: 200, r0: 2, r1: G.range(2.8, 5), life: G.range(0.18, 0.4) }); });
      if (u > 0.2 && u < 1.5) c.emit(46 * (1 - smooth(0.8, 1.5, u)), dt, () => { const x = G.next() * W; foam(c, { x, y: g + 3 - flood(x, u) + G.range(0, 3), vx: G.range(-14, 14), vy: 0, r0: 1, r1: G.range(1.4, 2.6), life: G.range(0.3, 0.7) }); });
      if (u >= 0) drip(c, u - 0.3, dt, { long: 1.5 });
    },
    light(t) { const u = t - HIT, off = c.released ? clamp((t - REL) / 0.6) : 0, open = smooth(0.35, 0.85, t); c.castLight(t, REL, off); c.look = c.castLook(t, REL, off); if (t > 0.35 && u < 0.3) c.lights.push({ x: sky[0], y: sky[1] + 10, z: 16, r: 200, ry: 160, i: 0.8 * open * (1 - smooth(-0.1, 0.3, u)) * c.fl, c: THEME.light.floor, cast: t > REL && t < FALL });
      if (t >= FALL && u < 0) { const y = lerp(40, g, in2((t - FALL) / (HIT - FALL))); c.lights.push({ x: hx, y, z: 12, r: 240, i: 1.25 * c.fl, c: COOL, cast: true }); c.look = { ...c.look, bloom: 0.7, shafts: 0.8, cx: hx, cy: y, rise: 0 }; } else if (t >= REL && u < 0) c.look = { ...c.look, bloom: 0.7, shafts: 0.5, cx: sky[0], cy: sky[1] + 10 };
      if (u >= 0) { c.hitLight(u, hx, hy - 10, 1.3); if (t < END) c.lights.push({ x: hx, y: g - 90, z: 12, r: 190, i: 0.6 * (1 - smooth(END - 0.3, END, t)) * c.fl, c: COOL }); c.look = { ...c.hitLook(u, hx, hy - 10, 1.6), wide: 1.1 * (1 - smooth(0.02, 0.34, u)) }; } c.dusk(t < HIT ? 1.3 * smooth(0, 0.7, t) : u < 0.05 ? 1.5 : 1.26 * (1 - smooth(1, 2.1, u))); },
    under(t) { const off = c.released ? clamp((t - REL) / 0.7) : 0; c.floorCircle(clamp(t / 0.46), off); if (t < REL) c.orb(t / REL, 10); const k = clamp((t - 0.32) / 0.5), o = clamp((t - HIT - 0.1) / 0.5); if (k > 0 && o < 1) magicCircle(c.back, Math.round(sky[0] * S), Math.round(sky[1] * S), Math.round(80 * S), 0.31, t * 1.3, { k, off: o, elem: "water", spin: 1.2, pulse: t > REL ? 1 : 0, base: false }); },
    over(t) {
      const u = t - HIT, B = c.wet(false), A = c.wet(true);
      // 天上那一大顆：越聚越大，快掉下來時往下拉長
      if (t > 0.42 && t < FALL + 0.08) { const k = smooth(0.42, FALL, t), pull = smooth(FALL - 0.1, FALL + 0.08, t); ball(c, sky[0], sky[1] + 16 + 6 * pull, lerp(2, 22, k) * (1 - 0.4 * pull), 7); }
      // 水柱：筆直往下。水流的紋路很長、很快；頭上鼓一團，尾巴從上面開始收
      if (t >= FALL && t < END + 0.06) { const y1 = lerp(34, g + 2, in2((t - FALL) / (HIT - FALL))), y0 = lerp(sky[1] + 4, g - 6, smooth(END - 0.26, END + 0.06, t)), hw0 = lerp(9, 21, smooth(FALL, HIT + 0.05, t)) * (1 - 0.3 * smooth(END - 0.4, END, t)); for (let Y = Math.round(y0 * S); Y <= y1 * S; Y++) { const y = Y / S, W1 = Math.round((hw0 + Math.sin(y * 0.16 - t * 30) * 1.1 + (u >= 0 ? 7 * smooth(26, 0, g - y) : 5 * smooth(20, 4, y1 - y))) * S * (t > END - 0.26 ? 0.15 + 0.85 * smooth(0, 40, y - y0 + 14 * noise(y * 0.3, t * 9, 3)) : 1)), X = Math.round(hx * S); A.mark(X - W1 - 1, Y, X + W1 + 1, Y); B.mark(X - W1 - 1, Y, X + W1 + 1, Y);
          for (let i = -W1; i <= W1; i++) { const e = i / W1, n = noise(i * 0.42 + 40, Y * 0.022 - t * 8.5, 5), v = WET + 1.2 * (1 - e * e); A.put(X + i, Y, v, n > 0.62 ? 0.95 : n < 0.34 ? -0.8 : 0); if (n > 0.56 && Math.abs(e) < 0.94) B.put(X + i, Y, WET + (n - 0.56) * 4.4, n > 0.68 ? 1 : 0.3); } } }
      // 淹水：後面半透明一整片，前面一條淹過腳
      if (u > 0 && u < 2.1) floodFill(c, t, (x) => flood(x, u));
    },
    top(t) { if (t < REL && t > 0.2) shine(c, ...c.tipA, 7 * out2(t / REL)); if (t > 0.6 && t < FALL) shine(c, sky[0], sky[1] + 16, 19 * smooth(0.42, FALL, t)); },
  };
});

/** 水的四級：SPELLS.water[級數 - 1] */
export const WATER = [bolt, twister, surf, deluge];
