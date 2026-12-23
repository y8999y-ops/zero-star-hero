// 冰晶的畫法（2026-12-23）：硬的、有切面、會碎。一根一根照長度、粗細、角度算出來，邊永遠是一格一格的硬邊。
//   三個切面：迎光那面亮、正面最亮、背光那面暗；面和面之間一條亮線；尖端再亮一階；根部結白霜
import { EMIT, clamp, noise } from "./core.js";

const LX = -0.55, LY = -0.83;      // 光從左上來

/**
 * 畫一根冰晶。L 圖層、P 九階色盤（深→白）、(x,y) 根部、a 朝哪邊（弧度）、len 長、w 半寬，單位都是格
 * sh 從第幾成開始收尖、white 0～1 整根發白（剛長出來那幾格）、glint 0～1 一道反光掃到哪（<0＝沒有）、frost 根部結霜幾成、crack 裂痕多密、seed 花紋
 */
export function crystal(L, P, x, y, a, len, w, { sh = 0.7, white = 0, glint = -1, frost = 0.14, crack = 0, seed = 0, base = 0.72 } = {}) {
  if (len < 1.5) return; w = Math.max(0.8, w); const c = Math.cos(a), s = Math.sin(a), ex = x + c * len, ey = y + s * len, px = Math.abs(s) * w + 1.5, py = Math.abs(c) * w + 1.5;
  const x0 = Math.max(0, Math.floor(Math.min(x, ex) - px)), x1 = Math.min(L.w - 1, Math.ceil(Math.max(x, ex) + px)), y0 = Math.max(0, Math.floor(Math.min(y, ey) - py)), y1 = Math.min(L.h - 1, Math.ceil(Math.max(y, ey) + py)); if (x1 < x0 || y1 < y0) return; L.row(y0, y1);
  const lit = Math.round((s * LX - c * LY) * 1.9), b = L.b, up = white > 0.66 ? 9 : white > 0.33 ? 3 : white > 0.05 ? 1 : 0;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const dx = X - x, dy = Y - y, u = (dx * c + dy * s) / len; if (u < 0 || u > 1) continue;
    const v = dy * c - dx * s, h = w * (u < 0.1 ? base + (1 - base) * (u / 0.1) : u < sh ? 1 : (1 - u) / (1 - sh)), q = Math.abs(v); if (q > h + 0.35) continue;
    const r = v / Math.max(0.6, h), tip = u > sh ? 1 : 0; let k;
    if (q > h - 0.75 && w > 1.3) k = (v < 0 ? lit : -lit) >= 0 ? 7 : 1;      // 外圈：迎光白、背光深
    else {
      k = r < -0.42 ? 4 + lit : r < 0.16 ? 5 : 4 - lit; if (w > 3 && (Math.abs(r + 0.42) * h < 0.55 || Math.abs(r - 0.16) * h < 0.55)) k = 6; k += tip;
      if (crack && Math.abs(noise(u * len * 0.13 + seed, v * 0.22 + 9, seed) - 0.5) < 0.05 * crack) k = 7;
      if (w > 2.4 && noise(u * len * 0.09 + seed * 3, v * 0.12, 21) > 0.7) k -= 1;      // 裡面一塊一塊比較深的，才有透明的感覺
    }
    if (glint >= 0) { const g = (u + r * 0.1 - glint) * len; if (Math.abs(g) < 1.7 || Math.abs(g + 5) < 0.7) k = 8; }      // 一粗一細兩道反光
    if (frost && u < frost * (0.6 + 0.8 * noise(v * 0.6 + seed, seed, 5))) k = Math.max(k, 6 + (noise(X * 0.7, Y * 0.7, 3) > 0.5 ? 1 : 0));
    k = clamp(k + up, 0, 8); const o = (Y * L.w + X) * 4, col = P[k]; b[o] = col; b[o + 1] = 0; b[o + 2] = EMIT[col];
  }
}
/** 轉動的碎片：角度取 16 個方向，轉的時候才不會每一格都在抖 */
export const snap = (a) => Math.round(a / (Math.PI / 8)) * (Math.PI / 8);
