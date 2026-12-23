// 水的畫法（2026-12-23）：一顆一顆的水珠先疊成一張「水量圖」，水量夠的格子才是水。
//   水珠靠近會黏成一片，被甩開會拉細、再斷成水滴，跟真的水一樣（火團做不到這件事）。
// 最後一格一格上色，全部是平塗的像素：
//   迎光（左上）的邊＝白色水沫　背光（右下）的邊＝深藍　裡面＝跟著水流走的亮紋　背光那一側往裡一點＝透出來的水光
import { EMIT, noise } from "./core.js";

/** 水量到多少才算水面；調高＝水變少、邊緣往內縮 */
export const WET = 0.42;

// 一顆水珠的水量：中間最多、往外變少。每種半徑只算一次
const KERN = [];
function kern(r) {
  if (KERN[r]) return KERN[r]; const x = [], y = [], k = [];
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = (i * i + j * j) / ((r + 0.5) * (r + 0.5)); if (d < 1) { x.push(i); y.push(j); k.push((1 - d) ** 2 * 1.25); } }
  return (KERN[r] = { x: Int16Array.from(x), y: Int16Array.from(y), k: Float32Array.from(k) });
}

export class Liquid {
  constructor(w, h) { this.w = w; this.h = h; this.f = new Float32Array(w * h); this.g = new Float32Array(w * h); this.reset(); }
  reset() { this.x0 = this.w; this.x1 = -1; this.y0 = this.h; this.y1 = -1; }
  mark(x0, y0, x1, y1) { if (x0 < this.x0) this.x0 = Math.max(1, x0); if (x1 > this.x1) this.x1 = Math.min(this.w - 2, x1); if (y0 < this.y0) this.y0 = Math.max(1, y0); if (y1 > this.y1) this.y1 = Math.min(this.h - 2, y1); }
  /** 放一顆水珠：(x,y) 中心、r 半徑（格）；tone -1 暗～1 亮（跟著水珠走的紋路）、a 水量幾倍 */
  add(x, y, r, tone = 0, a = 1) {
    r = Math.min(34, Math.round(r)); if (r < 1) return; x = Math.round(x); y = Math.round(y); const { w, h, f, g } = this; if (x < -r || y < -r || x >= w + r || y >= h + r) return;
    const K = kern(r), n = K.k.length; this.mark(x - r, y - r, x + r, y + r);
    for (let i = 0; i < n; i++) { const X = x + K.x[i], Y = y + K.y[i]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = Y * w + X, v = K.k[i] * a; f[o] += v; g[o] += v * tone; }
  }
  /** 直接給一格水量（水柱、大浪這種一整片的）；v 水量、tone 亮暗 */
  put(x, y, v, tone = 0) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const o = y * this.w + x; this.f[o] += v; this.g[o] += v * tone; }

  /**
   * 上色，畫進 Layer，然後清空。P＝九階色盤（深→白）、T＝水面的門檻
   * 薄薄的地方（水量剛過門檻、又不是邊）用半透明的水膜（film），看得到後面
   * edge 最外圈、inner 往裡一圈 [迎光, 背光, 其他] 用第幾階：水的外圈有亮有暗，墨水的外圈全黑（跟墨水怪一樣）
   */
  draw(L, P, { T = WET, film = true, t = 0, edge = [7, 1, 5], inner = [6, 2, 4] } = {}) {
    const { w, f, g, x0, x1, y0, y1 } = this; if (y1 < y0) return; L.row(y0, y1); const b = L.b;
    // 邊緣不規則：剛好在門檻附近的格子，水量加一點會流動的雜訊（邊會自己抖、破小洞）
    for (let y = y0; y <= y1; y++) for (let x = x0, o = y * w + x0; x <= x1; x++, o++) { const v = f[o]; if (v > T - 0.12 && v < T + 0.24) f[o] = v - (noise(x * 0.19 + 7, y * 0.19 - t * 2.6, 4) - 0.46) * 0.34; }
    const w3 = w * 3, top = y0 + 3, bot = y1 - 3;
    for (let y = y0; y <= y1; y++) for (let x = x0, o = y * w + x0; x <= x1; x++, o++) {
      const v = f[o]; if (v < T) continue;
      const l = f[o - 1], r = f[o + 1], u = f[o - w], d = f[o + w], gx = r - l, gy = d - u, m = Math.sqrt(gx * gx + gy * gy) + 1e-4, face = (gx * 0.52 + gy * 0.85) / m, q = g[o] / v; let k;
      if (l < T || r < T || u < T || d < T) k = face > 0.2 ? edge[0] : face < -0.4 ? edge[1] : edge[2];
      else if (v < T + 0.2) k = face > 0.35 ? inner[0] : face < -0.35 ? inner[1] : inner[2];
      else {
        // 體積：看遠一點（三格外）的水量往哪邊變多，左上亮、右下暗
        const a = y > top && y < bot ? (Math.min(2.4, f[o + 3]) - Math.min(2.4, f[o - 3])) * 0.52 + (Math.min(2.4, f[o + w3]) - Math.min(2.4, f[o - w3])) * 0.85 : 0;
        k = 3 + (a > 0.5 ? 1 : a < -0.55 ? -1 : 0) + (q > 0.62 ? 2 : q > 0.3 ? 1 : q < -0.55 ? -2 : q < -0.25 ? -1 : 0); if (v < T + 0.5 && face < -0.5 && k < 4) k = 4;      // 背光那一側往裡一點：透出來的水光
      }
      const i = o * 4; if (film && k === 3 && v < T + 0.34 && q < 0.3) { if (!b[i]) b[i + 3] = 3; continue; }
      const c = P[k < 0 ? 0 : k > 8 ? 8 : k]; b[i] = c; b[i + 2] = EMIT[c];
    }
    for (let y = y0 - 1; y <= y1 + 1; y++) { const a = y * w + x0 - 1, e = y * w + x1 + 2; f.fill(0, a, e); g.fill(0, a, e); } this.reset();
  }
}
// 前後兩張水量圖，同一個大小的畫布共用（每一招畫完就清空）
const POOL = new Map();
export const pool = (w, h, back) => { const k = `${w}×${h}${back ? "b" : "f"}`; if (!POOL.has(k)) { if (POOL.size > 5) POOL.clear(); POOL.set(k, new Liquid(w, h)); } return POOL.get(k); };
