// 會動的零件：火團、煙、火星、餘燼、數字、墨滴、衝擊波。每一招都用這些組，顏色由屬性的 theme 決定。
// Cast＝一招的舞台：放零件、管時間、記光源，最後把一格需要的東西交給 light.js。
// 規則（使用者 2026-12-23）：光不畫；飛出去的魔法一律直線（line），沒有拋物線；沒有火舌。
import { S, TAU, clamp, lerp, smooth, out2, out3, in2, noise, Rng, Layer, RUNES, tones } from "./core.js";
import { magicCircle, helix } from "./circle.js";
import { pool } from "./liquid.js";
import { RAMPS, TINT } from "./light.js";

const INK = tones(["#11102e", "#4a378c", "#b7a4f4"]);
/** 煙的三套顏色：暗處、一般、被光照到（照到的顏色跟著屬性）。暗處和一般給 cold 就是藍灰色的霧（水、冰），不給就是暖灰色的煙塵；也可以直接給兩套自己的顏色 */
const DUST = [["#3e3450", "#54465e", "#6e5c6c", "#8a767c", "#a8948e", "#c6b2a2"], ["#6a5464", "#8a6f74", "#ab8c84", "#c8aa98", "#e2c8ae", "#f6e6ca"]], FOG = [["#3a4676", "#4c5e94", "#6480b4", "#82a2d0", "#a6c4e6", "#cce0f6"], ["#5c7cb4", "#7a9ece", "#9abee4", "#b8d8f4", "#d4ecfc", "#eefaff"]];
export const smoke = (lit, cold = false) => [...(Array.isArray(cold) ? cold : cold ? FOG : DUST), lit].map((l) => tones(l));

/** 畫面震動的強度。使用者 2026-12-23 說了兩次太晃、各減 35%：1 → 0.65 → 0.42。全部招式都吃這個數字，不要在招式裡另外乘 */
export const SHAKE = 0.42;

export class Cast {
  /**
   * g 舞台的數字：{ W, H, px 主角腳下 x, ground 地面 y, tipA 蓄力時的杖頭, tipB 出手時的杖頭, hit 打中的點 [x,y], mon() 怪物現在 {x,w,h}（不在了回傳 null）；back、front 要共用的畫布（不給就自己開），quiet 組合技的副屬性：不放蓄力和法陣 }
   * theme 屬性：{ elem, body 冷→熱的色盤編號, smoke 三套煙, light 光的顏色 { warm 平常, hot 打中那一下, deep 餘韻, floor 法陣, k 幾倍亮（冷色光容易把東西照成死白，調低） },
   *   water 水的九階色盤（有給才會畫水）, liquid 水的畫法（墨水＝黑外框，見 liquid.js 的 draw）, tip(c,k,dt) 蓄力時杖頭放什麼, orb(c,k,size) 杖頭那一團（不給就是火）, web 水光晃動多強, steady 光不閃 }　seed 亂數種子
   */
  constructor(g, theme, seed = 21) { Object.assign(this, { back: null, front: null }, g, { theme, G: new Rng(seed), t: 0, ps: [], lights: [], waves: [], amb: [1, 1, 1], look: {}, shake: 0 }); this.shared = !!this.back; this.back ??= new Layer(Math.ceil(g.W * S), Math.ceil(g.H * S)); this.front ??= new Layer(Math.ceil(g.W * S), Math.ceil(g.H * S)); this.tint = TINT[theme.elem]; this.fl = 1; }
  on(p) { return p.back ? this.back : this.front; }
  /** 放一個零件；壽命不會超過招式結束的時間，結束時畫面一定是乾淨的 */
  add(p) { p.t ??= 0; p.life = Math.min(p.life, (this.end ?? 99) - this.t + p.t); if (p.life > 0.03) this.ps.push(p); return p; }
  emit(rate, dt, fn) { let n = rate * dt; while (n > 0) { if (n >= 1 || this.G.chance(n)) fn(); n--; } }
  /** 一點現在被照得多亮（煙用哪一套顏色） */
  lit(x, y) { let v = 0; for (const q of this.lights) { const d = Math.hypot(q.x - x, (q.y - y) * 1.1) / q.r; if (d < 1) v += q.i * (1 - d) ** 2; } return v > 0.62 ? 2 : v > 0.2 || this.amb[0] > 0.86 ? 1 : 0; }
  move(dt) {
    this.t += dt; this.fl = this.theme.steady ? 1 : 1 + 0.1 * (noise(this.t * 26, 1, 5) - 0.5) + 0.06 * Math.sin(this.t * 71); this.shake = Math.max(0, this.shake - dt * (this.shake > 5 ? 34 : 14));
    for (const p of this.ps) { p.t += dt; if (p.t < 0) continue; if (p.vx != null) { const k = Math.exp(-(p.drag ?? 0) * dt); p.vx *= k; p.vy = p.vy * k + (p.g ?? 0) * dt; if (p.swirl) p.vx += Math.sin(p.t * p.swirl + p.ph) * p.sw * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; } } p.tick?.(p, dt); }
    this.ps = this.ps.filter((p) => p.t < p.life);
  }
  /** 這一格往哪裡晃幾格 [x, y]。clock＝真的過了幾秒（打中定格時也照晃；用時間算，螢幕一秒更新幾次都一樣快） */
  shaking(clock) { const s = this.shake * SHAKE; if (s < 0.5) return [0, 0]; const n = Math.floor(clock * 30); return [Math.round((n % 2 ? 1 : -1) * s * 0.42), Math.round((n % 3 ? -1 : 1) * s * 0.24)]; }
  /** 畫之前：清掉上一格（好幾招一起活著時，畫布是共用的，由外面清一次）；這一招的亮線用自己屬性的顏色 */
  begin() { if (!this.shared) { this.front.clear(); this.back.clear(); } this.front.ramp = this.back.ramp = RAMPS.indexOf(this.theme.elem) * 8; this.waves = []; }
  /** 畫零件；top＝疊在水上面的那些（泡沫、水滴）最後才畫 */
  drawParts(top = false) { for (const p of this.ps) if (p.t >= 0 && !!p.top === top) p.draw(p, p.t / p.life); }
  /** 這一格的水量圖（liquid.js）；back＝在人物後面 */
  wet(back) { return pool(this.front.w, this.front.h, !!back); }
  /** 把水量圖上色、畫進前後兩層（只有水屬性要） */
  flush() { const P = this.theme.water; if (!P) return; const o = { t: this.t, ...this.theme.liquid }; this.wet(true).draw(this.back, P, o); this.wet(false).draw(this.front, P, o); }

  // ── 零件 ──
  /** 火團：先變大、由燙變冷；turn＝到第幾成翻成煙；shrink＝到第幾成開始縮小；back＝在人物後面 */
  puff(o) { const G = this.G; return this.add({ r0: 4, r1: 10, h0: 11, h1: 0, grow: 2.6, v: Math.floor(G.next() * 5), fx: G.chance(0.5), ex: 0.6, ...o, draw: (p, u) => {
    const sm = p.smoke || (p.turn && u > p.turn), L = sm ? this.theme.smoke[this.lit(p.x, p.y)] : p.body ?? this.theme.body, h = sm && !p.smoke ? lerp(0.6, 3.4, (u - p.turn) / (1 - p.turn)) : lerp(p.h0, p.h1, p.cool ? u ** p.cool : u), e = sm ? (u > 0.86 ? 2 : u > 0.72 ? 1 : 0) : u < p.ex ? 0 : Math.min(3, 1 + Math.floor(((u - p.ex) / (1 - p.ex)) * 3));
    let r = lerp(p.r0, p.r1, out3(u * p.grow)); if (p.shrink && u > p.shrink) r *= 1 - 0.9 * in2((u - p.shrink) / (1 - p.shrink)); if (sm && u > 0.66) r *= 1 - 0.8 * in2((u - 0.66) / 0.34); this.on(p).puff(p.x * S, p.y * S, r * S, Math.round(h), p.v, p.fx, e, L); } }); }
  spark(o) { return this.add({ k: 0.045, drag: 2, ...o, draw: (p, u) => { const v = Math.hypot(p.vx, p.vy), hi = u < 0.4 ? 7 : u < 0.65 ? 6 : u < 0.85 ? 5 : 4; this.on(p).streak(p.x * S, p.y * S, Math.atan2(p.vy, p.vx), Math.min(p.maxL ?? 26, Math.max(1, v * p.k)) * S, p.big && u < 0.5, 3, hi); } }); }
  ember(o) { return this.add({ s: 1, drag: 1.4, swirl: 7, sw: 90, ph: this.G.range(0, 6), ...o, draw: (p, u) => { if (u > 0.6 && Math.floor(p.t * 20 + p.ph) % 2) return; const L = this.on(p), x = Math.round(p.x * S), y = Math.round(p.y * S), v = u < 0.3 ? 6 : u < 0.6 ? 5 : u < 0.85 ? 4 : 3; L.px(x, y, v); if (p.s > 1 && u < 0.7) { L.px(x + 1, y, v); L.px(x, y + 1, v - 1); L.px(x + 1, y + 1, v - 1); } } }); }
  rune(o) { return this.add({ ch: this.G.pick(RUNES), drag: 1.2, ...o, draw: (p, u) => { if (u > 0.85 && Math.floor(p.t * 24) % 2) return; this.on(p).text(p.ch, p.x * S, p.y * S, u < 0.45 ? 7 : u < 0.65 ? 5 : u < 0.85 ? 4 : 3); } }); }
  /** 水珠：跟旁邊的水黏在一起，被甩開會拉細、斷成水滴。r0→r1 大小、tone 亮暗紋、a 水量幾倍 */
  water(o) { return this.add({ r0: 5, r1: 3, tone: 0, a: 1, drag: 1, ...o, draw: (p, u) => { let r = lerp(p.r0, p.r1, p.grow ? out3(u * p.grow) : u); if (u > 0.45) r *= 1 - 0.9 * ((u - 0.45) / 0.55) ** 1.5; const L = this.wet(p.back), v = Math.hypot(p.vx ?? 0, p.vy ?? 0); L.add(p.x * S, p.y * S, r * S, p.tone, p.a); if (v > 70) { const e = Math.min(1.5, v * 0.006) * r; L.add((p.x - (p.vx / v) * e) * S, (p.y - (p.vy / v) * e) * S, r * 0.66 * S, p.tone, p.a * 0.85); } } }); }      // 飛得快的拖一小段尾巴＝水滴形
  /** 飛出去的水滴：頭亮、後面拖一兩格；碰到地面濺開一下 */
  bead(o) { const P = this.theme.water; return this.add({ g: 460, drag: 0.5, s: 1, floor: this.ground + this.G.range(0, 5), top: true, ...o, tick: (p) => { if (p.floor != null && p.y >= p.floor - 0.01 && p.land == null) { p.land = p.t; p.vx = p.vy = p.g = 0; p.life = Math.min(p.life, p.t + 0.17); } }, draw: (p) => {
    const L = this.on(p), x = Math.round(p.x * S), y = Math.round(p.y * S); if (p.land != null) { const q = (p.t - p.land) / 0.17, e = 1 + Math.round(q * 3); L.dot(x - e, y - (q < 0.6 ? 1 : 0), P[7]); L.dot(x + e, y - (q < 0.6 ? 1 : 0), P[7]); if (q < 0.5) { L.dot(x, y - 1 - Math.round(q * 4), P[8]); L.dot(x - 1, y, P[5]); L.dot(x + 1, y, P[5]); } return; }
    const v = Math.hypot(p.vx, p.vy) || 1, n = Math.round(Math.min(5, v * 0.016)); for (let i = n; i > 0; i--) L.dot(Math.round(x - (p.vx / v) * i), Math.round(y - (p.vy / v) * i), P[i > n * 0.6 ? 3 : 4]); if (p.s > 1) { L.dot(x + 1, y, P[5]); L.dot(x, y + 1, P[5]); L.dot(x + 1, y + 1, P[3]); L.dot(x - 1, y, P[6]); L.dot(x, y - 1, P[7]); } L.dot(x, y, P[p.s > 1 ? 8 : 7]);
  } }); }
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
    if (this.quiet) return;
    const G = this.G, [x, y] = this.tipA, R = this.R, cy = this.ground + 2;
    this.emit((34 + 120 * k) * rate, dt, () => { const a0 = G.range(0, TAU), r0 = G.range(34, 80), life = G.range(0.2, 0.34); if (y + Math.sin(a0) * r0 > this.ground + 6) return; const L = Math.cos(a0) < -0.05 || Math.sin(a0) > 0.5 ? this.back : this.front; this.add({ life, tick: (p) => { if (this.released) p.t = 9; }, draw: (p, u) => { const e = u ** 2.1, r = r0 * (1 - e) + 5, a = a0 + u * 0.55; L.streak((x + Math.cos(a) * r) * S, (y + Math.sin(a) * r) * S, a + Math.PI - 0.12, (4 + 28 * u * u * (r0 / 80)) * S, u > 0.55, 3, u > 0.3 ? 7 : 5); } }); });
    this.emit((30 + 90 * k) * rate, dt, () => { const b = G.range(0, TAU), r = R * G.pick([1, 1, 0.62, 0.9, G.range(0.2, 1)]); this.ember({ x: this.px + Math.cos(b) * r, y: cy + Math.sin(b) * r * 0.3, vx: Math.cos(b + 1.57) * 14, vy: -G.range(26, 95), life: G.range(0.45, 1), s: G.pick([1, 1, 2]), back: Math.sin(b) < 0 }); });
    if (this.theme.tip) this.theme.tip(this, k, dt); else this.emit(70 * k + 14, dt, () => { const a = G.range(0, TAU), q = 3 + 6 * k; this.puff({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a + 1.9) * 46 * k, vy: Math.sin(a + 1.9) * 46 * k - 18, drag: 3, r0: 1.8 + 3.4 * k, r1: 0.8, h0: 10, h1: 4, life: G.range(0.16, 0.3), grow: 1 }); });
  }
  /** 杖頭那團越聚越大的火 */
  orb(k, size = 8.5) { if (this.quiet) return; if (this.theme.orb) { this.theme.orb(this, k, size); return; } const n = Math.floor(this.t * 24), x = this.tipA[0] * S, y = this.tipA[1] * S, q = lerp(1.5, size, out2(k)); for (let i = 1; i < 5; i++) { const a = i * 1.7 + n * 1.3; this.front.puff(x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.6, q * 0.6, 10, i + n, i & 1, 0, this.theme.body); } this.front.puff(x, y, q * 0.85, 11, n, n & 1, 0, this.theme.body); }
  /** 主角腳下的法陣＋數字螺旋；off＝出手之後收掉的進度 */
  floorCircle(k, off = 0) { if (off >= 1 || this.quiet) return; const cx = Math.round(this.px * S), cy = Math.round((this.ground + 2) * S), R = Math.round(this.R * S), t = this.t, ck = clamp((t - 0.14) / 0.3), bu = out3(off * 1.2), ht = t * (1 + t * 0.6); magicCircle(this.back, cx, cy, R * (1 + 0.12 * out3(off)), 0.3, t * (1 + off), { k, off: smooth(0.3, 1, off), elem: this.theme.elem, pulse: this.released && off < 0.25 ? 1 : 0 }); helix(this.back, cx, cy, R, 0.3, ht, ck, -1, { burst: bu }); helix(this.front, cx, cy, R, 0.3, ht, ck, 1, { burst: bu }); }
  /** 杖前立起來的陣：出手前張開，魔法從中間衝出去 */
  gate(t, REL) { if (this.quiet) return; const k = clamp((t - REL + 0.24) / 0.22), o = clamp((t - REL) / 0.34); if (k > 0 && o < 1) magicCircle(this.back, Math.round((this.tipB[0] + 13) * S), Math.round(this.tipB[1] * S), 35 * (0.55 + 0.45 * out3(k)) * (1 + 0.35 * out3(o)), 1, t * 1.6 + 2, { k, off: o * 0.8, elem: this.theme.elem, xs: 0.42, spin: -1.4, digits: false }); }

  // ── 光：每一招都一樣的部分（顏色從 theme.light 拿）──
  /** 腳下法陣、蓄力的杖頭。REL 第幾秒出手、off 法陣收掉的進度 */
  castLight(t, REL, off) { if (this.quiet) return; const k = clamp(t / REL), [x, y] = this.tipA, C = this.theme.light; if (t < REL) this.lights.push({ x, y, z: 12, r: 60 + 80 * k, i: (0.1 + 0.8 * k * k) * this.fl * (C.k ?? 1), c: C.warm, cast: true }); if (off < 1) this.lights.push({ x: this.px, y: this.ground + 4, z: 15, r: 82, ry: 46, i: 0.62 * smooth(0.05, 0.45, t) * (1 - off) * this.fl, c: C.floor }); }
  /** 出手前的氣氛：暈開、光線、法陣往上升的光 */
  castLook(t, REL, off) { if (this.quiet) return { bloom: 0.55, shafts: 0, wide: 0, cx: this.hit[0], cy: this.hit[1], rise: 0, riseY: [0, 1] }; return { bloom: 0.5 + 0.25 * clamp(t / REL), shafts: 0.4 * clamp(t / REL), wide: 0, cx: this.tipA[0], cy: this.tipA[1], rise: 1.15 * smooth(0.12, REL, t) * (1 - off), riseY: [this.ground + 2 - this.R * 0.3 - 2, this.ground + 2 + this.R * 0.3 + 2] }; }
  /** 打中的光：先在怪物背後（剪影）、再繞到前面；u 打中後幾秒、k 多強 */
  hitLight(u, x, y, k = 1) { const hot = u < 0.045, C = this.theme.light; this.lights.push({ x: x - (hot ? 6 : 0), y: y - 8 * clamp(u * 3), z: hot ? -15 : 17, r: (hot ? 250 : lerp(235, 150, clamp(u))) * Math.min(1.35, k), i: (hot ? 1.7 : 1.4 * (1 - smooth(0.08, 0.95 * k, u)) * this.fl) * Math.min(1.25, k) * (C.k ?? 1), c: u < 0.16 ? C.hot : C.warm, cast: true }); if (u > 0.1) this.lights.push({ x: x + 2, y: this.ground - 4, z: 14, r: 95 * k, ry: 50, i: 0.75 * smooth(0.1, 0.3, u) * (1 - smooth(0.6 * k, 1.35 * k, u)) * this.fl, c: C.deep }); }
  hitLook(u, x, y, k = 1) { return { bloom: 0.66 + 0.12 * (1 - smooth(0, 0.3, u)) - 0.3 * smooth(0.6, 1.2, u), shafts: 1.7 * (1 - smooth(0.06, 0.6 * k, u)), wide: 0.9 * (1 - smooth(0.02, 0.24, u)), cx: x, cy: y, rise: 0 }; }

  /** 直線飛行：從 a 到 b，k 0～1（先慢後快）。使用者：不要拋物線 */
  line(a, b, k) { const e = k * 0.7 + k * k * 0.3; return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; }
  /** 環境光：dk 0 白天～1 暗下來（讓光有對比）；>1 更暗（打中定格） */
  dusk(dk) { this.amb = [lerp(1, 0.4, dk), lerp(1, 0.4, dk), lerp(1, 0.6, dk)].map((v) => Math.max(0.13, v)); }
}

/** 做一招：name 名字、hit 第幾秒打中、life 全長、R 腳下法陣多大、seed 亂數。run(c) 回傳 { step(t,dt) 放零件, light(t) 只寫光, under(t) 先畫的, over(t) 後畫的, top(t) 疊在水上面的 } */
export const spellOf = (theme) => (name, { hit, life, R = 55, seed = 21 }, run) => ({ name, hit, life, make: (g) => { const c = new Cast({ ...g, R, end: life }, theme, seed), s = run(c); return { c, name, hit, life,
  update(dt) { s.step(c.t, dt); c.move(dt); c.lights = []; s.light(c.t); if (theme.web) { c.look.web = theme.web * (c.look.web ?? 1); c.look.t = c.t; } },
  draw() { c.begin(); s.under?.(c.t); c.drawParts(); s.over?.(c.t); c.flush(); c.drawParts(true); s.top?.(c.t); } }; } });
