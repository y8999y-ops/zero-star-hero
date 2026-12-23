// 赤焰塔室內：塔頂的大火盆一直在燒，附近的磚跟著一明一暗；牆上的火把、樓下爐洞各燒各的；火星往上飄。大算盤的珠子自己撥過來、撥過去。
// 大動作「竄火」：火盆的火先縮一下再竄高，噴出一圈火星，整面牆亮起來。
import { X, beat, flame, each, noise, hash, bump, mod, TAU } from "./kit.js";

const BIG = [[-0.64, 0.34], [-0.55, 0.52], [-0.46, 0.4], [-0.37, 0.68], [-0.28, 0.54], [-0.19, 0.84], [-0.1, 0.66], [-0.01, 1], [0.08, 0.8], [0.17, 0.92], [0.26, 0.6], [0.35, 0.74], [0.44, 0.48], [0.53, 0.58], [0.64, 0.36]];          // 火舌：左右位置、高矮；兩邊收在火盆裡
const TORCH = [[-0.72, 0.42], [-0.46, 0.7], [-0.22, 0.55], [0.02, 1], [0.26, 0.74], [0.48, 0.6], [0.74, 0.38]], LICK = [[0, 1]];
const TORCHES = [[-176, 238], [-66, 238], [66, 238], [176, 238], [-259, 238], [259, 238], [-262, 118], [262, 118]];          // 第二支剛好在算盤後面：算盤在的時候不點，才不會從珠子中間透出來
const flare = (e) => (e?.id === "竄火" ? (e.p < 0.22 ? -0.35 * Math.sin((e.p / 0.22) * Math.PI) : bump(e.p - 0.22, 2.4) * (1 - (e.p - 0.22) * 0.12)) : 0);
// 算盤：每一列 5 顆珠子、6 個位置，空位來回跑；[暗、中、亮、反光、一開始空位在哪、幾秒撥一顆]
const ROWS = [["b", "R", "r", "p", 3, 2.9], ["q", "g", "y", "W", 2, 3.7], ["7", "5", "6", "8", 1, 2.5], ["3", "1", "2", "4", 4, 4.3]];

function ember(g, x, y, k, big) {        // 剛出來是亮黃大顆，飄遠變小變暗
  const s = big ? (k > 0.6 ? 3 : k > 0.3 ? 2 : 1) : k > 0.55 ? 2 : 1; g.rect(Math.round(x), Math.round(y), s, s, k > 0.55 ? "y" : k > 0.3 ? "g" : "r"); if (s === 3) g.px(Math.round(x), Math.round(y), "W");
}

export default {
  pad: [8, 8, 8, 4], events: [["竄火", 3.4]],
  back(R, t, e) {
    const k = flare(e), up = Math.max(0, k), q = beat(t, 9);
    // 牆：離火近的磚一整塊一整塊變亮、變暗
    const r = 0.94 + 0.16 * noise(q * 2.3, 1) + up * 1.1;
    for (const b of R.bands(1)) { const d = b.aux / 80; let n = 0; for (const s of [0.36, 0.62, 1.05, 1.6]) n += (d < s * r) - (d < s); if (n) R.step(b.i, "ABCDEe", n); }
    // 塔身的紅磚：靠近火盆的那幾塊偶爾被照亮，竄火的時候一路亮下來
    const lit = 0.68 + 0.2 * noise(q * 2.3, 1) + up * 0.75; for (const b of R.bands(4)) if (b.aux / 80 < lit) R.step(b.i, "sabcde", 1);
    // 樓下的爐洞：每一洞自己一明一暗
    for (const b of R.bands(2)) { const d = b.aux / 80, z = 0.86 + 0.34 * noise(beat(t, 7, b.grp * 0.37) * (1.5 + b.grp * 0.13) + b.grp * 9, 30 + b.grp) + up * 0.45; let n = 0; for (const s of [0.17, 0.36, 0.56, 0.76, 0.97]) n += (d < s * z) - (d < s); if (n) R.step(b.i, "sabcdOrg", n); }
    // 窗裡的光
    for (const b of R.bands(3)) { const v = noise(beat(t, 5, b.grp * 0.7) * (0.8 + (b.grp % 5) * 0.17) + b.grp * 5, 60 + b.grp) + up * 0.4; if (v > 0.7) R.step(b.i, "ArgyW", 1); }
    // 飄在塔裡的火星（在火後面）
    each(t, 26, 11, 3.4, 6.4, (a, life, i, h) => { const p = a / life, s = h(1) < 0.5 ? -1 : 1; ember(R, X + s * (34 + 22 * h(0) + 105 * p * (0.4 + h(5))) + Math.sin(a * (1.2 + h(2)) + h(3) * TAU) * 7, 34 - 28 * p + 165 * p * p * (0.6 + 0.5 * h(4)), 1 - p * 0.9, i % 3 === 0); });
    each(t, 12, 13, 4, 7, (a, life, i, h) => { const p = a / life; ember(R, X + (h(0) - 0.5) * 330 + Math.sin(a * 1.3 + h(3) * TAU) * 8, 262 - p * (90 + 60 * h(4)), 0.7 * (1 - p), false); });
    if (e?.id === "竄火") for (let i = 0; i < 44; i++) {
      const a = e.p - 0.42 - hash(i, 90 + e.k) * 0.25, life = 1.5 + hash(i, 91 + e.k) * 1.2; if (a < 0 || a > life) continue;
      const th = Math.PI * (0.98 + (1.04 * (i + hash(i, 92 + e.k) * 0.8)) / 44), v = 60 + 90 * hash(i, 93 + e.k); ember(R, X + Math.cos(th) * v * (1 - Math.exp(-2.2 * a)) * 1.5, 30 + Math.sin(th) * v * (1 - Math.exp(-2.2 * a)) * 0.42 + 34 * a * a, 1 - (a / life) * 0.8, i % 4 > 0);
    }
    // 火盆：主火＋脫離往上飛的小火苗
    flame(R, X, 51, 88 + up * 4, 66 * (1 + k * 0.5), beat(t, 11), 2, BIG);
    each(t, 4, 40, 0.8, 1.2, (a, life, i, h) => { const p = a / life; if (p < 0.7) flame(R, X + (h(0) - 0.5) * 66, 22 - p * 34 - up * 12, 9 * (1 - p), 15 * (1 - p), t, 9 + i, LICK, "Rrgy"); });
    for (const i of R.list(9)) R.buf[i] = R.base[i];          // 火盆的前緣、平台在火的前面
    TORCHES.forEach(([x, y], n) => { if (n === 1 && R.propOn) return; const T = beat(t * (0.92 + hash(n, 5) * 0.2), 10, n * 0.31) + n * 7.3; const big = y < 200 ? 1.45 : Math.abs(x) === 176 ? 0.8 : 1, g = noise(T * 1.7, n + 9); R.disc(X + x, y - 9 * big, (12 + 2 * g) * big, "r", 0.12); R.disc(X + x, y - 8 * big, (7 + 2 * g) * big, "g", 0.16); flame(R, X + x, y, (19 + up * 3) * big, (25 + 3 * noise(T, n)) * big * (1 + 0.4 * up), T, n * 3 + 4, TORCH); });
  },
  front(R, t) {
    // 地毯上的金火紋：一個接一個亮一下
    for (let n = 0; n < 6; n++) { const p = mod(t * 0.5 - n * 0.19, 3); if (p < 0.5) R.twinkle(98 + n * 120 + 3, 307, 1 + bump(p, 0.5) * 4, "W", "y", "g"); }
  },
  prop(P, t) {
    P.rect(20, 26, 60, 50, "s"); P.rect(20, 26, 60, 2, "K"); P.blit();          // 深色背板：珠子才清楚
    ROWS.forEach(([a, b, c, hi, off, sec], k) => {
      const n = Math.floor(t / sec + k * 0.27), f = (t / sec + k * 0.27 - n) * sec, tri = (m) => { const s = mod(m + off, 10); return s <= 5 ? s : 10 - s; }, gap = tri(n), next = tri(n + 1), p = Math.max(0, (f - (sec - 0.3)) / 0.3), y = 27 + k * 12;
      for (let s = 0; s < 6; s++) { if (s === gap) continue; bead(P, 20 + s * 10 + (s === next ? Math.round((gap - next) * 10 * p * p * (3 - 2 * p)) : 0), y, a, b, c, hi); }
    });
  },
};
function bead(P, x, y, a, b, c, hi) {   // 珠子：扁圓、左上反光
  for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.6, v = (j - 5) / 5.6, d = u * u + v * v; if (d > 1) continue; const q = -u * 0.55 - v * 0.8; P.px(x + i, y + j, d > 0.8 && q < 0.1 ? a : (u + 0.35) ** 2 + (v + 0.42) ** 2 < 0.07 ? hi : q > 0.3 ? c : q > -0.45 ? b : a); }
}
