// 五座學院室內動態的共用畫筆（2026-12-23 使用者：「讓室內動起來」）。
//   底圖（assets/academy/<學院>/back.png）裡會動的東西都沒畫，由各座的檔案一格一格補上；1 格＝底圖 1 格，顏色用那一座自己的色盤（pal.js）。
//   mask.png 記著每一格是什麼材質（R＝材質代號、G＝一個數值，例如離火多遠、B＝第幾組），所以水只畫在水上、天空只畫在窗戶裡，不會蓋到柱子。
//     上面 720×324 是室內，接著是教具，再接著是會搖的葉子層（有 leaf.png 的才有）。
//   每座檔案輸出：{ events:[[名稱, 幾秒]…], pad:[左,上,右,下]（教具四周多留的格子）, back(R,t,e), front(R,t,e)（地面畫好之後）, prop(P,t,e)（描黑框之前）, over(P,t,e)（描黑框之後） }
//   t＝秒，e＝大動作（null 或 { id, p:開始後幾秒, k:第幾次 }）。全部是 t 的函式，不用 Math.random。
import { hash, noise, each, bump, mod, clamp, TAU } from "../hub/kit.js";
export { hash, noise, each, bump, mod, clamp, TAU };

export const W = 720, H = 324, X = 360;
const rgba = (hex) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
/** 時間切成一格一格：fps＝一秒幾格，ph＝錯開 */
export const beat = (t, fps, ph = 0) => Math.floor(t * fps + ph) / fps;

export class Grid {
  constructor(w, h, pal, { ox = 0, oy = 0, wrap = false } = {}) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.wrap = wrap;
    this.buf = new Uint32Array(w * h); this.bytes = new Uint8ClampedArray(this.buf.buffer);
    this.c = new Uint32Array(128); for (const k in pal) this.c[k.charCodeAt(0)] = rgba(pal[k]);
  }
  i(x, y) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; if (this.wrap && (x < 0 || x >= this.w)) x = mod(x, this.w); return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  px(x, y, c) { const i = this.i(x, y); if (i >= 0) this.buf[i] = this.c[c.charCodeAt(0)]; }
  /** 半透明疊一格（一整片同一個透明度，不做漸層） */
  mix(x, y, c, a) { const i = this.i(x, y); if (i >= 0) this.mixAt(i, this.c[c.charCodeAt(0)], a); }
  mixAt(i, s, a) {
    const d = this.buf[i], da = (d >>> 24) / 255, oa = a + da * (1 - a); if (oa <= 0) return;
    const ch = (sh) => Math.round((((s >>> sh) & 255) * a + ((d >>> sh) & 255) * da * (1 - a)) / oa);
    this.buf[i] = ((Math.round(oa * 255) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
  }
  /** 橫的一段（一次填完，比一格一格快很多） */
  run(x, y, n, c) { x = Math.round(x); const a = x + this.ox; if (a < 0 || a + n > this.w) { for (let k = 0; k < n; k++) this.px(x + k, y, c); return; } y = Math.round(y) + this.oy; if (y >= 0 && y < this.h) this.buf.fill(this.c[c.charCodeAt(0)], y * this.w + a, y * this.w + a + n); }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) this.run(x, y + j, w, c); }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) for (let i = 0; i < w; i++) this.px(x0 + ((x1 - x0) * k) / n + i, y0 + ((y1 - y0) * k) / n, c); }
  /** 字串畫的小圖：「.」不畫；sx＝左右縮（翅膀拍動用）、sk(i)＝每一欄上下移幾格 */
  st(s, x, y, { flip = false, map = null, sx = 1, sk = null } = {}) {
    const L = typeof s === "string" ? (SPRITE.get(s) ?? (SPRITE.set(s, s.trim().split("\n")), SPRITE.get(s))) : s, n = L[0].length, m = (n - 1) / 2;
    L.forEach((l, j) => { for (let i = 0; i < n; i++) { const c = l[flip ? n - 1 - i : i]; if (c && c !== ".") this.px(x + (sx === 1 ? i : m + Math.round((i - m) * sx)), y + j + (sk ? sk(i - m) : 0), map?.[c] ?? c); } });
  }
  disc(x, y, r, c, a = 1, ry = r) { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(r); i <= r; i++) if ((i / (r + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2 <= 1) a >= 1 ? this.px(x + i, y + j, c) : this.mix(x + i, y + j, c, a); }
  /** 圓球：左上受光 */
  ball(cx, cy, r, R) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r + 0.3) continue; const v = (-x * 0.6 - y * 0.8) / r, h = Math.hypot(x + r * 0.38, y + r * 0.42) / r; this.px(cx + x, cy + y, R[d > r - 0.7 ? 0 : h < 0.26 ? 5 : h < 0.62 ? 4 : v > -0.12 ? 3 : v > -0.55 ? 2 : 1]); }
  }
  /** 星光：中間一點、四個角；s＝手臂長（0＝不畫） */
  twinkle(x, y, s, core = "W", arm = core, tip = arm) {
    s = Math.round(s); if (s <= 0) return; this.px(x, y, core);
    for (let k = 1; k < s; k++) { const c = k === s - 1 && s > 2 ? tip : k === 1 && s > 3 ? core : arm; this.px(x + k, y, c); this.px(x - k, y, c); this.px(x, y + k, c); this.px(x, y - k, c); }
  }
}
const SPRITE = new Map();

/** 把一張圖變成一格一格的顏色 */
const cells = (im) => { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); return new Uint32Array(g.getImageData(0, 0, im.width, im.height).data.buffer); };

/** 一座學院的室內：底圖、材質、地面，每一格畫面先 begin() 再讓那一座的檔案往上畫 */
export class Room extends Grid {
  constructor(img, pal) {
    super(W, H, pal.back, { wrap: true });
    this.base = cells(img.back); const m = cells(img.mask), n = W * H, G = cells(img.ground), ph = img.prop.height;
    this.id = new Uint8Array(n); this.aux = new Uint8Array(n); this.grp = new Uint8Array(n); this.code = new Uint8Array(n); this.gcode = new Uint8Array(n); this.solid = new Uint8Array(n);
    const back = new Map(), fr = new Grid(1, 1, pal.front).c, front = new Map(); for (let c = 127; c > 0; c--) { if (this.c[c]) back.set(this.c[c], c); if (fr[c]) front.set(fr[c], c); }
    const gi = [], gc = [];
    for (let i = 0; i < n; i++) { const v = m[i]; this.id[i] = v & 255; this.aux[i] = (v >>> 8) & 255; this.grp[i] = (v >>> 16) & 255; this.code[i] = back.get(this.base[i]) ?? 0; if (G[i] >>> 24) { this.solid[i] = 1; this.gcode[i] = front.get(G[i]) ?? 0; gi.push(i); gc.push(G[i]); } }
    // 地面：整排都是地的直接整排複製，只有邊緣那幾排一格一格補
    let y0 = H; while (y0 > 0 && gi.length && G.subarray((y0 - 1) * W, y0 * W).every((v) => v >>> 24)) y0--; this.gy = y0 * W; this.gfull = G.slice(this.gy); const cut = gi.findIndex((i) => i >= this.gy); if (cut >= 0) { gi.length = cut; gc.length = cut; }
    this.gi = Int32Array.from(gi); this.gc = Uint32Array.from(gc); this.fc = fr;
    this.sky = img.sky ? cells(img.sky) : null;
    this.propBase = { w: img.prop.width, h: ph, c: cells(img.prop), id: Uint8Array.from({ length: img.prop.width * ph }, (_, i) => m[(H + Math.floor(i / img.prop.width)) * W + (i % img.prop.width)] & 255) };
    // 葉子層：一片葉子一組，整片一起移動才不會裂開
    this.leaves = []; if (img.leaf) { const L = cells(img.leaf), o = (H + ph) * W, by = new Map(); for (let i = 0; i < n; i++) if (L[i] >>> 24) { const v = m[o + i] & 0xffffff, q = by.get(v) ?? { tag: v & 255, av: (v >>> 8) & 255, grp: v >>> 16, i: [], c: [] }; by.set(v, q); q.i.push(i); q.c.push(L[i]); } this.leaves = [...by.values()].sort((a, b) => a.grp - b.grp || a.av - b.av); }
    this.propOn = true; this.see(null);
  }
  /** 只記得看得到的格子（被清單蓋住的不用算）；vis(x, y)＝null 全部 */
  see(vis) {
    this.lists = new Map(); const by = new Map();
    for (let i = 0; i < W * H; i++) { const d = this.id[i]; if (!d || this.solid[i] || (vis && !vis(i % W, Math.floor(i / W)))) continue; if (!by.has(d)) by.set(d, []); by.get(d).push(i); }
    for (const [k, v] of by) this.lists.set(k, Int32Array.from(v)); this.sorted = new Map();
  }
  list(id) { return this.lists.get(id) ?? NONE; }
  /** 同一種材質照（組、數值）分好：[{ grp, aux, i:[…] }] */
  bands(id) { let B = this.sorted.get(id); if (!B) { const m = new Map(); for (const i of this.list(id)) { const k = this.grp[i] * 256 + this.aux[i]; if (!m.has(k)) m.set(k, []); m.get(k).push(i); } B = [...m].map(([k, i]) => ({ grp: k >> 8, aux: k & 255, i: Int32Array.from(i) })); this.sorted.set(id, B); } return B; }
  begin() { this.buf.set(this.base); }
  /** 這幾格往亮（暗）移 n 階；ramp＝由暗到亮，第一個是線，不動 */
  step(L, ramp, n) { const T = shift(ramp, n, this.c); for (const i of L) { const v = T[this.code[i]]; if (v) this.buf[i] = v; } }
  /** 葉子：dx(片) → 橫移幾格 */
  sway(f) { for (const q of this.leaves) { const [dx, dy = 0] = f(q), n = q.i.length; for (let k = 0; k < n; k++) { const i = q.i[k], x = (i % W) + dx, j = i - (i % W) + mod(x, W) + dy * W; if (j >= 0 && j < this.buf.length) this.buf[j] = q.c[k]; } } }
  floor() { const { gi, gc, buf } = this; for (let k = 0; k < gi.length; k++) buf[gi[k]] = gc[k]; buf.set(this.gfull, this.gy); }
  /** 水面晃動：每一格去看旁邊的格子（只看同一種材質） */
  wobble(id, dx, dy, fill) { const { base, buf } = this, w = this.id; for (const i of this.list(id)) { const x = i % W, y = (i - x) / W, sx = mod(x + dx[y], W), sy = y + dy[x], j = sy * W + sx; buf[i] = sy >= 0 && sy < H && w[j] === id ? base[j] : fill == null ? base[i] : fill; } }
}
const NONE = new Int32Array(0), SHIFT = new Map();
const shift = (ramp, n, c) => { const k = ramp + n + c[ramp.charCodeAt(1)]; let T = SHIFT.get(k); if (!T) { T = new Uint32Array(128); for (let i = 1; i < ramp.length; i++) T[ramp.charCodeAt(i)] = c[ramp.charCodeAt(clamp(i + n, 1, ramp.length - 1))]; SHIFT.set(k, T); } return T; };

/** 教具：底圖＋會動的零件，最後整個外圍描一圈黑 */
export class Prop extends Grid {
  constructor(R, pal, pad) { const b = R.propBase; super(b.w + pad[0] + pad[2], b.h + pad[1] + pad[3], { ...pal.front, K: "#11102e" }, { ox: pad[0], oy: pad[1] }); this.base = b; this.pad = pad; }
  begin() { this.buf.fill(0); }
  blit() { const { w, h, c } = this.base; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (c[i] >>> 24) this.buf[(y + this.oy) * this.w + x + this.ox] = c[i]; }
  is(x, y, id) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.base.w && y < this.base.h && this.base.id[y * this.base.w + x] === id; }
  outline() {
    const { w, h, buf } = this, K = this.c[75], out = []; const y0 = Math.max(0, this.oy - 6), y1 = Math.min(h, this.oy + this.base.h + 6);
    for (let y = y0; y < y1; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (!buf[i] && ((x > 0 && buf[i - 1]) || (x < w - 1 && buf[i + 1]) || (y > 0 && buf[i - w]) || (y < h - 1 && buf[i + w]))) out.push(i);
    for (const i of out) buf[i] = K;
  }
}

/** 火：一撮一撮火舌（位置、高矮手排），外紅→橘→黃→白；每一撮自己長高縮短、往上扭 */
export function flame(g, x, y, w, h, t, seed, L, cols = "RrgyW") {
  const S = [[1, 0.34, 1], [0.84, 0.29, 1], [0.62, 0.25, 0.82], [0.42, 0.21, 0.82], [0.24, 0.15, 0.6]];
  const T = L.map(([a, q], n) => [a, h * q * (0.74 + 0.5 * noise(t * (2.6 + (n % 3) * 0.7) + n * 3.1, seed * 17 + n)), n * 1.7 + seed - t * (5.2 + (n % 4) * 0.6)]);
  for (let s = 0; s < cols.length; s++) { const [k, ww, near] = S[s]; for (const [a, hq, ph] of T) { const Hh = hq * k; for (let j = 0; j <= Hh; j++) {
    const u = j / Math.max(1, Hh), wd = Math.max(1, Math.round(w * ww * (1 - u) ** 0.75 * (u > 0.12 ? 1 : 0.8 + u * 1.6))), xx = x + a * w * 0.5 * near + Math.sin(u * 4.2 + ph) * Math.min(w * 0.055, 2.6) * u * 2, x0 = Math.round(xx - wd / 2), Y = Math.round(y - j);
    if (Y >= -g.oy) g.run(x0, Y, wd, cols[s]);
  } } }
}

/** 往下流的水：每一欄自己的亮度、快慢、亮條；fall＝{ x, y0, y1, w, seed } */
export function waterfall({ x, y0, y1, w, seed }) {
  const cols = []; let a = 0, k = 0;
  while (a < w) { const ww = 1 + Math.floor(hash(k, seed) * 2.6); let tone = [1, 2, 2, 3, 3, 4][Math.floor(hash(k, seed + 1) * 6)]; if (a < 2 || a > w - 3) tone = Math.min(tone, 2); const v = 30 + hash(k, seed + 2) * 16; for (let i = a; i < Math.min(w, a + ww); i++) { const per = 22 + Math.floor(hash(i, seed + 3) * 14), len = 5 + Math.floor(hash(i, seed + 4) * 7); cols.push({ tone, v, per, len, len2: Math.floor(len / 2), off: hash(i, seed + 5) * per }); } a += ww; k++; }
  return { x, y0, y1, w, cols };
}
export const flowing = (c, y, t) => { const p = mod(y - t * c.v + c.off, c.per); return Math.min(4, c.tone + (p < c.len || (p > c.per * 0.6 && p < c.per * 0.6 + c.len2) ? 1 : 0)); };

/** 橫著漂的水光：每一列有幾段亮線，各自往左或往右 */
export const drift = (x, y, t, seed = 0) => { const k = seed * 1000 + y; let L = LANE[k]; if (!L) { const v = (hash(y, seed) - 0.5) * 9, a = 6 + hash(y, seed + 2) * 12, b = 44 + hash(y, seed + 3) * 20; L = LANE[k] = [v + Math.sign(v) * 1.5, hash(y, seed + 1) * 90, a, b, b + a * 0.7]; } const p = mod(x - t * L[0] + L[1], 90); return p < L[2] ? 1 : p > L[3] && p < L[4] ? 2 : 0; };
const LANE = [];
