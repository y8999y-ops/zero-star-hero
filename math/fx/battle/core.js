// 戰鬥特效的像素畫具（2026-12-23 新做法：東西是像素、光是渲染；規則和用法看 .claude/skills/battle-fx）。
// 1 格＝舞台 0.75 格，跟墨水怪同一個像素大小。這裡只畫「東西」：火團、煙、火星、法陣的線、數字、墨滴。
// 光不在這裡畫：每一格只記「發多少光」，由 light.js 用顯示卡去照亮背景、人物、暈開。
//
// Layer 每一格 4 個位元組，直接整張傳給顯示卡：
//   [0] 顏色編號（色盤 PAL 的第幾色，0＝沒有東西）　[1] 亮線的階 1～7（＋屬性 ×8）　[2] 發多少光　[3] 半透明的底 1 法陣、2 焦痕、3 水膜、4 白霜

export const S = 4 / 3, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const out2 = (k) => 1 - (1 - clamp(k)) ** 2;
export const out3 = (k) => 1 - (1 - clamp(k)) ** 3;
export const out5 = (k) => 1 - (1 - clamp(k)) ** 5;
export const in2 = (k) => clamp(k) ** 2;
export const rad = (d) => (d * Math.PI) / 180;

/** 固定種子的亂數：同一招每次長得一樣，才能逐格檢查 */
export class Rng {
  constructor(s = 1) { this.s = (s * 2654435761) >>> 0; }
  next() { this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
  chance(p) { return this.next() < p; }
}
const hsh = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hsh(i, j, s), hsh(i + 1, j, s), u), lerp(hsh(i, j + 1, s), hsh(i + 1, j + 1, s), u), v); };

// ── 色盤：全部特效共用一張 256 色的表，每個顏色順便記它發多少光 ──
export const PAL = new Uint8Array(256 * 4), EMIT = new Uint8Array(256);
let used = 1; const seen = new Map();
/** 色盤用到第幾色（light.js 看它有沒有變，變了才重傳） */
export const palUsed = () => used;
/** 登記一串顏色（由冷到熱），回傳編號；emit＝每一階發多少光 0～255（煙、墨水＝不發光） */
export function tones(list, emit = null) {
  return Uint8Array.from(list, (h, i) => { const e = emit?.[i] ?? 0, key = `${h}/${e}`; let n = seen.get(key); if (n == null) { if (used > 255) throw new Error("特效色盤滿了（255 色）"); n = used++; seen.set(key, n); const v = parseInt(h.slice(1), 16); PAL.set([(v >> 16) & 255, (v >> 8) & 255, v & 255, 255], n * 4); EMIT[n] = e; } return n; });
}

/** 色盤裡最接近的顏色（只挑幾乎不發光的）。怪物的碎塊用：不用再多佔顏色。v＝圖的一個像素 */
const NEAR = new Map();
export function nearest(v) {
  v &= 0xffffff; let n = NEAR.get(v); if (n) return n; const r = v & 255, g = (v >> 8) & 255, b = v >> 16; let far = 1e9; n = 1;
  for (let i = 1; i < used; i++) { if (EMIT[i] > 10) continue; const x = PAL[i * 4] - r, y = PAL[i * 4 + 1] - g, z = PAL[i * 4 + 2] - b, d = 2 * x * x + 4 * y * y + 3 * z * z; if (d < far) { far = d; n = i; } }
  NEAR.set(v, n); return n;
}

// ── 火團、煙團：每種大小各算一張（不縮放，像素才乾淨）。好幾顆球疊成一團，有亮面、暗面，球和球的縫裡透火光 ──
const FIELD = new Map(), MAXR = 26;
function field(r, v) {
  const key = r * 16 + v; let F = FIELD.get(key); if (F) return F;
  const R = new Rng(97 + v * 31 + r * 7), D = r * 2 + 3, N = D * D, sh = new Int8Array(N).fill(-9), cr = new Uint8Array(N), er = new Float32Array(N), B = [[0, 0, r < 5 ? 0.78 : 0.62, 0.1]], n = r < 5 ? 3 : r < 9 ? 5 : 6 + (v % 3);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R.range(-0.35, 0.35), d = R.range(0.34, 0.52); B.push([Math.cos(a) * d, Math.sin(a) * d * 0.92, R.range(0.3, 0.46), R.range(-0.06, 0.16)]); }
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const px = (x - r - 1) / r, py = (y - r - 1) / r; let z1 = -1, z2 = -1, nx = 0, ny = 0, nz = 0;
    for (const [bx, by, q, bz] of B) { const dx = (px - bx) / q, dy = (py - by) / q, e = 1 - dx * dx - dy * dy; if (e <= 0) continue; const z = Math.sqrt(e) * q + bz; if (z > z1) { z2 = z1; z1 = z; nx = dx; ny = dy; nz = Math.sqrt(e); } else if (z > z2) z2 = z; }
    if (z1 < -0.5) continue; const i = y * D + x, lum = 0.5 + 0.5 * (nx * -0.42 + ny * -0.74 + nz * 0.4) + (r > 7 ? (noise(px * 5 + 9, py * 5 + 9, v) - 0.5) * 0.22 : 0);
    sh[i] = lum > 0.86 ? 2 : lum > 0.68 ? 1 : lum > 0.45 ? 0 : lum > 0.27 ? -1 : -2; cr[i] = z2 > -0.5 && z1 - z2 < 0.07 ? 1 : 0;
    er[i] = 0.6 * noise(px * 2.8 + 3, py * 2.8 + 5, v + 50) + 0.4 * clamp(1.05 - Math.hypot(px, py));
  }
  // 單獨一格的雜點併掉
  for (let k = 0; k < 2; k++) { const o = sh.slice(); for (let y = 1; y < D - 1; y++) for (let x = 1; x < D - 1; x++) { const i = y * D + x; if (o[i] === -9) continue; const a = o[i - 1], b = o[i + 1], c = o[i - D], d = o[i + D]; if (a !== o[i] && b !== o[i] && c !== o[i] && d !== o[i]) sh[i] = a === b ? a : c === d ? c : a === c ? a : b === d ? b : o[i]; if (a === -9 && b === -9 && (c === -9 || d === -9)) sh[i] = -9; } }
  FIELD.set(key, (F = { D, sh, cr, er })); return F;
}
/** 開場時先把每種大小的火團算好，第一次放招才不會頓一下 */
export function warm() { for (let r = 2; r <= MAXR; r++) for (let v = 0; v < 5; v++) field(r, v); }

// 5×7 像素字
const RAW = { 0: ".###.|#...#|#...#|#...#|#...#|#...#|.###.", 1: "..#..|.##..|..#..|..#..|..#..|..#..|.###.", 2: ".###.|#...#|....#|...#.|..#..|.#...|#####", 3: "####.|....#|....#|.###.|....#|....#|####.", 4: "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.", 5: "#####|#....|####.|....#|....#|#...#|.###.", 6: ".###.|#....|#....|####.|#...#|#...#|.###.", 7: "#####|....#|...#.|...#.|..#..|..#..|..#..", 8: ".###.|#...#|#...#|.###.|#...#|#...#|.###.", 9: ".###.|#...#|#...#|.####|....#|....#|.###.", "+": ".....|..#..|..#..|#####|..#..|..#..|.....", "-": ".....|.....|.....|#####|.....|.....|.....", "×": ".....|#...#|.#.#.|..#..|.#.#.|#...#|.....", "÷": ".....|..#..|.....|#####|.....|..#..|.....", "=": ".....|.....|#####|.....|#####|.....|.....", "√": "...##|...#.|...#.|#..#.|.#.#.|..##.|..#..", "π": ".....|#####|.#.#.|.#.#.|.#.#.|.#..#|.....", "△": ".....|..#..|.#.#.|.#.#.|#...#|#####|.....", "%": "##..#|##.#.|...#.|..#..|.#...|.#.##|#..##" };
const FONT = Object.fromEntries(Object.entries(RAW).map(([k, s]) => [k, s.split("|").flatMap((r, y) => [...r].flatMap((c, x) => (c === "#" ? [[x - 2, y - 3]] : [])))]));
/** 法陣上、飄散時用的數字和符號 */
export const RUNES = [..."3+5=8×7-2÷4√9π6%1△"];

export class Layer {
  constructor(w, h) { this.w = w; this.h = h; this.b = new Uint8Array(w * h * 4); this.y0 = h; this.y1 = -1; this.ramp = 0; }
  /** 有畫到哪幾列（清掉和上傳都只做這些列） */
  row(a, b) { a = a < 0 ? 0 : a; b = b >= this.h ? this.h - 1 : b; if (a < this.y0) this.y0 = a; if (b > this.y1) this.y1 = b; }
  clear() { if (this.y1 >= this.y0) this.b.fill(0, this.y0 * this.w * 4, (this.y1 + 1) * this.w * 4); this.y0 = this.h; this.y1 = -1; }
  /** 把另一張疊上來（有東西的格子才蓋過去）：長好就不動的東西先畫一次存起來，之後每一格直接貼 */
  stamp(o) { if (o.y1 < o.y0) return; const a = new Uint32Array(this.b.buffer), b = new Uint32Array(o.b.buffer), e = (o.y1 + 1) * this.w; for (let i = o.y0 * this.w; i < e; i++) if (b[i]) a[i] = b[i]; this.row(o.y0, o.y1); }
  /** 亮線的一格：v 1～7，亮的贏 */
  px(x, y, v) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4 + 1; if (v > (this.b[i] & 7)) this.b[i] = v | this.ramp; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; }
  /** 實心的一格：c＝色盤編號 */
  dot(x, y, c) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.b[i] = c; this.b[i + 2] = EMIT[c]; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; }
  /** 一格寬的曲線：把點連起來，轉角多出來的那一格拿掉；v 可以是函式 (0～1) */
  path(pts, v) {
    const m = pts.length - 1, fn = typeof v === "function"; let ax = NaN, ay = 0, bx = NaN, by = 0, bk = 0;      // a 已經確定的那一格、b 還可能被拿掉的最後一格
    const put = () => { const q = fn ? v(bk) : v; if (q > 0) this.px(bx, by, q); };
    for (let i = 0; i < m; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let j = 0; j <= n; j++) {
        const u = j / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u); if (x === bx && y === by) continue;
        if (!(Math.abs(ax - x) === 1 && Math.abs(ay - y) === 1 && (bx === ax || by === ay) && (bx === x || by === y))) { if (bx === bx) put(); ax = bx; ay = by; }
        bx = x; by = y; bk = (i + u) / m;
      }
    }
    if (bx === bx) put();
  }
  /** 壓暗的底：1 法陣下面、2 焦痕 */
  dark(cx, cy, rx, ry, v = 1) { if (rx < 1 || ry < 1) return; this.row(Math.ceil(cy - ry), Math.ceil(cy + ry)); for (let y = Math.max(0, Math.ceil(cy - ry)); y <= Math.min(this.h - 1, cy + ry); y++) { const s = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)); for (let x = Math.max(0, Math.round(cx - s)); x <= Math.min(this.w - 1, cx + s); x++) this.b[(y * this.w + x) * 4 + 3] = v; } }
  /** 收尖的光條（火星、收進來的光）：頭最亮、尾巴一階一階暗；big＝頭兩格粗 */
  streak(x, y, ang, len, big = false, lo = 3, hi = 7) { const c = Math.cos(ang), s = Math.sin(ang), n = Math.max(1, Math.round(len * Math.max(Math.abs(c), Math.abs(s)))); for (let i = 0; i <= n; i++) { const k = i / n, X = Math.round(x - c * len * k), Y = Math.round(y - s * len * k), v = k < 0.22 ? hi : k < 0.45 ? hi - 1 : k < 0.7 ? hi - 2 : lo; this.px(X, Y, v); if (big && k < 0.45) Math.abs(c) > Math.abs(s) ? this.px(X, Y + 1, v - 1) : this.px(X + 1, Y, v - 1); } }
  /** 火團、煙團：r 半徑（格）、h 溫度（L 的第幾階）、v 哪一種 0～4、flip 左右翻、e 破洞 0～3、L 色盤編號（冷→熱） */
  puff(cx, cy, r, h, v, flip, e, L) {
    r = Math.min(MAXR, Math.round(r)); if (r < 1) return; cx = Math.round(cx); cy = Math.round(cy); const m = L.length - 1;
    if (r < 2) { this.dot(cx, cy, L[clamp(h, 0, m)]); this.dot(cx + 1, cy, L[clamp(h - 1, 0, m)]); this.dot(cx, cy + 1, L[clamp(h - 1, 0, m)]); return; }
    this.row(cy - r - 1, cy + r + 1); const F = field(r, v % 5), D = F.D, cut = e ? 0.2 + 0.12 * e : -1, hot = m > 8 && h > 2 && h < 10 ? 2 : 0, b = this.b, w = this.w;
    for (let y = 0; y < D; y++) { const Y = cy - r - 1 + y; if (Y < 0 || Y >= this.h) continue; for (let x = 0; x < D; x++) { const i = y * D + x, s = F.sh[i]; if (s === -9 || F.er[i] < cut) continue; const X = cx + (flip ? r + 1 - x : x - r - 1); if (X < 0 || X >= w) continue; const q = h + s + (F.cr[i] ? hot : 0), c = L[q < 0 ? 0 : q > m ? m : q], o = (Y * w + X) * 4; b[o] = c; b[o + 2] = EMIT[c]; } }
  }
  /** 像素字（5×7） */
  text(ch, x, y, v) { x = Math.round(x); y = Math.round(y); for (const [i, j] of FONT[ch] ?? FONT["×"]) this.px(x + i, y + j, v); }
  /** 把一塊的亮線挖掉（數字後面，字才清楚） */
  wipe(x, y, rx, ry) { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.b[(Y * this.w + X) * 4 + 1] = 0; } }
}
