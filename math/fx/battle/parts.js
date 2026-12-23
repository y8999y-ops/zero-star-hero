// 會動的零件：火團、煙、火星、餘燼、數字、墨滴、衝擊波。每一招都用這些組，顏色由屬性的 theme 決定。
// Cast＝一招的舞台：放零件、管時間、記光源，最後把一格需要的東西交給 light.js。
// 規則（使用者 2026-12-23）：光不畫；飛出去的魔法一律直線（line），沒有拋物線；沒有火舌。
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, noise, Rng, Layer, RUNES, tones } from "./core.js";
import { magicCircle, helix } from "./circle.js";
import { ELEMENTS, TINT } from "./light.js";

const INK = tones(["#11102e", "#4a378c", "#b7a4f4"]);
/** 煙的三套顏色：暗處、一般、被光照到（照到的顏色跟著屬性） */
export const smoke = (lit) => [["#3e3450", "#54465e", "#6e5c6c", "#8a767c", "#a8948e", "#c6b2a2"], ["#6a5464", "#8a6f74", "#ab8c84", "#c8aa98", "#e2c8ae", "#f6e6ca"], lit].map((l) => tones(l));

/** 畫面震動的強度。使用者 2026-12-23 看過試看頁後說「震動減弱 35%」→ 0.65。全部招式都吃這個數字，不要在招式裡另外乘 */
export const SHAKE = 0.65;

export class Cast {
  /**
   * g 舞台的數字：{ W, H, px 主角腳下 x, ground 地面 y, tipA 蓄力時的杖頭, tipB 出手時的杖頭, hit 打中的點 [x,y], mon() 怪物現在 {x,w,h}（不在了回傳 null）；back、front 要共用的畫布（不給就自己開） }
   * theme 屬性：{ elem, body 冷→熱的色盤編號, smoke 三套煙 }　seed 亂數種子
   */
  constructor(g, theme, seed = 21) { Object.assign(this, { back: null, front: null }, g, { theme, G: new Rng(seed), t: 0, ps: [], lights: [], waves: [], amb: [1, 1, 1], look: {}, shake: 0 }); this.shared = !!this.back; this.back ??= new Layer(Math.ceil(g.W * S), Math.ceil(g.H * S)); this.front ??= new Layer(Math.ceil(g.W * S), Math.ceil(g.H * S)); this.tint = TINT[theme.elem]; this.fl = 1; }
  on(p) { return p.back ? this.back : this.front; }
  /** 放一個零件；壽命不會超過招式結束的時間，結束時畫面一定是乾淨的 */
  add(p) { p.t ??= 0; p.life = Math.min(p.life, (this.end ?? 99) - this.t + p.t); if (p.life > 0.03) this.ps.push(p); return p; }
  emit(rate, dt, fn) { let n = rate * dt; while (n > 0) { if (n >= 1 || this.G.chance(n)) fn(); n--; } }
  /** 一點現在被照得多亮（煙用哪一套顏色） */
  lit(x, y) { let v = 0; for (const q of this.lights) { const d = Math.hypot(q.x - x, (q.y - y) * 1.1) / q.r; if (d < 1) v += q.i * (1 - d) ** 2; } return v > 0.62 ? 2 : v > 0.2 || this.amb[0] > 0.86 ? 1 : 0; }
  move(dt) {
    this.t += dt; this.fl = 1 + 0.1 * (noise(this.t * 26, 1, 5) - 0.5) + 0.06 * Math.sin(this.t * 71); this.shake = Math.max(0, this.shake - dt * (this.shake > 5 ? 34 : 14));
    for (const p of this.ps) { p.t += dt; if (p.t < 0) continue; if (p.vx != null) { const k = Math.exp(-(p.drag ?? 0) * dt); p.vx *= k; p.vy = p.vy * k + (p.g ?? 0) * dt; if (p.swirl) p.vx += Math.sin(p.t * p.swirl + p.ph) * p.sw * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; } } p.tick?.(p, dt); }
    this.ps = this.ps.filter((p) => p.t < p.life);
  }
  /** 這一格往哪裡晃幾格 [x, y]。clock＝真的過了幾秒（打中定格時也照晃；用時間算，螢幕一秒更新幾次都一樣快） */
  shaking(clock) { const s = this.shake * SHAKE; if (s < 0.5) return [0, 0]; const n = Math.floor(clock * 30); return [Math.round((n % 2 ? 1 : -1) * s * 0.42), Math.round((n % 3 ? -1 : 1) * s * 0.24)]; }
  /** 畫之前：清掉上一格（好幾招一起活著時，畫布是共用的，由外面清一次）；這一招的亮線用自己屬性的顏色 */
  begin() { if (!this.shared) { this.front.clear(); this.back.clear(); } this.front.ramp = this.back.ramp = ELEMENTS.indexOf(this.theme.elem) * 8; this.waves = []; }
  drawParts() { for (const p of this.ps) if (p.t >= 0) p.draw(p, p.t / p.life); }

  // ── 零件 ──
  /** 火團：先變大、由燙變冷；turn＝到第幾成翻成煙；shrink＝到第幾成開始縮小；back＝在人物後面 */
  puff(o) { const G = this.G; return this.add({ r0: 4, r1: 10, h0: 11, h1: 0, grow: 2.6, v: Math.floor(G.next() * 5), fx: G.chance(0.5), ex: 0.6, ...o, draw: (p, u) => {
    const sm = p.smoke || (p.turn && u > p.turn), L = sm ? this.theme.smoke[this.lit(p.x, p.y)] : p.body ?? this.theme.body, h = sm && !p.smoke ? lerp(0.6, 3.4, (u - p.turn) / (1 - p.turn)) : lerp(p.h0, p.h1, p.cool ? u ** p.cool : u), e = sm ? (u > 0.86 ? 2 : u > 0.72 ? 1 : 0) : u < p.ex ? 0 : Math.min(3, 1 + Math.floor(((u - p.ex) / (1 - p.ex)) * 3));
    let r = lerp(p.r0, p.r1, out3(u * p.grow)); if (p.shrink && u > p.shrink) r *= 1 - 0.9 * in2((u - p.shrink) / (1 - p.shrink)); if (sm && u > 0.66) r *= 1 - 0.8 * in2((u - 0.66) / 0.34); this.on(p).puff(p.x * S, p.y * S, r * S, Math.round(h), p.v, p.fx, e, L); } }); }
  spark(o) { return this.add({ k: 0.045, drag: 2, ...o, draw: (p, u) => { const v = Math.hypot(p.vx, p.vy), hi = u < 0.4 ? 7 : u < 0.65 ? 6 : u < 0.85 ? 5 : 4; this.on(p).streak(p.x * S, p.y * S, Math.atan2(p.vy, p.vx), Math.min(p.maxL ?? 26, Math.max(1, v * p.k)) * S, p.big && u < 0.5, 3, hi); } }); }
  ember(o) { return this.add({ s: 1, drag: 1.4, swirl: 7, sw: 90, ph: this.G.range(0, 6), ...o, draw: (p, u) => { if (u > 0.6 && Math.floor(p.t * 20 + p.ph) % 2) return; const L = this.on(p), x = Math.round(p.x * S), y = Math.round(p.y * S), v = u < 0.3 ? 6 : u < 0.6 ? 5 : u < 0.85 ? 4 : 3; L.px(x, y, v); if (p.s > 1 && u < 0.7) { L.px(x + 1, y, v); L.px(x, y + 1, v - 1); L.px(x + 1, y + 1, v - 1); } } }); }
  rune(o) { return this.add({ ch: this.G.pick(RUNES), drag: 1.2, ...o, draw: (p, u) => { if (u > 0.85 && Math.floor(p.t * 24) % 2) return; this.on(p).text(p.ch, p.x * S, p.y * S, u < 0.45 ? 7 : u < 0.65 ? 5 : u < 0.85 ? 4 : 3); } }); }
  /** 打飛的墨滴：黑框、紫身、一點反光；落地變成一灘 */
  drop(o) { return this.add({ g: 430, drag: 0.6, floor: this.ground + 1, s: 1, ...o, draw: (p, u) => { if (u > 0.8 && Math.floor(p.t * 24) % 2) return; const L = this.front, x = Math.round(p.x * S), y = Math.round(p.y * S), r = p.s; if (p.y >= p.floor - 0.1) { for (let i = -r - 2; i <= r + 2; i++) { L.dot(x + i, y, INK[0]); if (Math.abs(i) < r + 1) L.dot(x + i, y - 1, INK[i < 0 ? 1 : 0]); } return; } const v = Math.hypot(p.vx, p.vy) || 1, n = Math.round(Math.min(5, v * 0.02)); for (let i = n; i > 0; i--) L.dot(Math.round(x - (p.vx / v) * (i + r)), Math.round(y - (p.vy / v) * (i + r)), INK[0]); for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) { const d = Math.hypot(i, j); if (d <= r + 1.2) L.dot(x + i, y + j, INK[d > r + 0.2 ? 0 : 1]); } L.dot(x - 1, y - 1, INK[2]); } }); }
  /** 衝擊波：不畫圈，只記在哪、多大，light.js 會把那一圈的畫面往外推 */
  wave(o) { return this.add({ ys: 0.24, th: 0.22, push: 6, i: 0.4, ...o, draw: (p, u) => { const rx = lerp(p.r0, p.r1, out3(u)); this.waves.push({ x: p.x, y: p.y, rx, ry: rx * p.ys, th: p.th, push: p.push * (1 - u) ** 1.4, i: p.i * (1 - u) ** 2 }); } }); }
  /** 地裂＋焦痕：裂縫先白熱再慢慢暗掉 */
  crack(x, R = 52, n = 9, life = 1.5) { const G = this.G, gy = (this.ground + 2) * S, cr = []; for (let i = 0; i < n; i++) { const b = (i / n) * TAU + G.range(-0.25, 0.25), L = R * G.range(0.5, 1), P = [[x * S, gy]]; for (let j = 1; j <= 5; j++) P.push([(x + Math.cos(b + G.range(-0.28, 0.28)) * L * (j / 5)) * S, gy + Math.sin(b + G.range(-0.28, 0.28)) * L * (j / 5) * 0.2 * S]); cr.push(P); }
    return this.add({ life, draw: (p, u) => { const k = 1 - (1 - clamp(u * 7)) ** 5, v = u < 0.2 ? 7 : u < 0.4 ? 6 : u < 0.6 ? 5 : u < 0.78 ? 4 : 3; if (u < 0.92) this.back.dark(x * S, gy, R * 0.96 * k * (u > 0.75 ? 1 - (u - 0.75) * 2 : 1), R * 0.15 * k, 2); for (const P of cr) this.back.path(P.slice(0, 2 + Math.floor(k * 4)), (q) => (u > 0.7 && q > 1.6 - u ? 0 : v)); } }); }

  // ── 蓄力：每一招都從這裡開始 ──
  /** 四面八方的光往杖頭收、法陣升起火星；k＝蓄力進度 0～1 */
  gather(k, dt, { rate = 1 } = {}) {
    const G = this.G, [x, y] = this.tipA, R = this.R, cy = this.ground + 2;
    this.emit((34 + 120 * k) * rate, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(34, 80), life = G.range(0.2, 0.34); if (y + Math.sin(a0) * r0 > this.ground + 6) return; const L = Math.cos(a0) < -0.05 || Math.sin(a0) > 0.5 ? this.back : this.front; this.add({ life, tick: (p) => { if (this.released) p.t = 9; }, draw: (p, u) => { const e = u ** 2.1, r = r0 * (1 - e) + 5, a = a0 + u * 0.55; L.streak((x + Math.cos(a) * r) * S, (y + Math.sin(a) * r) * S, a + Math.PI - 0.12, (4 + 28 * u * u * (r0 / 80)) * S, u > 0.55, 3, u > 0.3 ? 7 : 5); } }); });
    this.emit((30 + 90 * k) * rate, dt, () => { const b = G.range(0, TAU), r = R * G.pick([1, 1, 0.62, 0.9, G.range(0.2, 1)]); this.ember({ x: this.px + Math.cos(b) * r, y: cy + Math.sin(b) * r * 0.3, vx: Math.cos(b + 1.57) * 14, vy: -G.range(26, 95), life: G.range(0.45, 1), s: G.pick([1, 1, 2]), back: Math.sin(b) < 0 }); });
    this.emit(70 * k + 14, dt, () => { const a = G.range(0, TAU), q = 3 + 6 * k; this.puff({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a + 1.9) * 46 * k, vy: Math.sin(a + 1.9) * 46 * k - 18, drag: 3, r0: 1.8 + 3.4 * k, r1: 0.8, h0: 10, h1: 4, life: G.range(0.16, 0.3), grow: 1 }); });
  }
  /** 杖頭那團越聚越大的火 */
  orb(k, size = 8.5) { const n = Math.floor(this.t * 24), x = this.tipA[0] * S, y = this.tipA[1] * S, q = lerp(1.5, size, out2(k)); for (let i = 1; i < 5; i++) { const a = i * 1.7 + n * 1.3; this.front.puff(x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.6, q * 0.6, 10, i + n, i & 1, 0, this.theme.body); } this.front.puff(x, y, q * 0.85, 11, n, n & 1, 0, this.theme.body); }
  /** 主角腳下的法陣＋數字螺旋；off＝出手之後收掉的進度 */
  floorCircle(k, off = 0) { if (off >= 1) return; const cx = Math.round(this.px * S), cy = Math.round((this.ground + 2) * S), R = Math.round(this.R * S), t = this.t, ck = clamp((t - 0.14) / 0.3), bu = out3(off * 1.2), ht = t * (1 + t * 0.6); magicCircle(this.back, cx, cy, R * (1 + 0.12 * out3(off)), 0.3, t * (1 + off), { k, off: smooth(0.3, 1, off), elem: this.theme.elem, pulse: this.released && off < 0.25 ? 1 : 0 }); helix(this.back, cx, cy, R, 0.3, ht, ck, -1, { burst: bu }); helix(this.front, cx, cy, R, 0.3, ht, ck, 1, { burst: bu }); }
  /** 直線飛行：從 a 到 b，k 0～1（先慢後快）。使用者：不要拋物線 */
  line(a, b, k) { const e = k * 0.7 + k * k * 0.3; return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; }
  /** 環境光：dk 0 白天～1 暗下來（讓光有對比）；>1 更暗（打中定格） */
  dusk(dk) { this.amb = [lerp(1, 0.4, dk), lerp(1, 0.4, dk), lerp(1, 0.6, dk)].map((v) => Math.max(0.13, v)); }
}
