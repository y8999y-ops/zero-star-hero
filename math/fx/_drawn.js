// 手畫圖層的組圖器（2026-12-22 起，新的人物、墨水怪、頁頁都用這個；舊的程式畫法是 _grid.js）。
//
// fx/art/*.js 是一格一格手寫的圖層（身體、眼睛、翅膀…），這裡只做兩件事：
//   1. 把圖層搬到這一格動作該在的位置（整塊平移、一排一排或一欄一欄錯開、抽掉或重複幾排＝壓扁拉長），不縮放、不模糊。
//   2. 搬完照畫圖時的同一套規則收線：最外圈一律深藍黑、裡面的線用自己材質的暗色、線的轉角不多一格。
//      （規則跟 art/2-草稿/v4-工具/補線.py 一模一樣，所以完全不動的時候跟通過的那張圖一格不差——tests/drawn.test.mjs 有檢查。）
//
// 眼睛優先（使用者 2026-12-22）：眼睛、嘴巴永遠整塊搬，不跟著壓扁或扭曲。

const CLEAR = 46;        // "."＝透明
const u32 = (hex) => { const n = parseInt(hex.slice(1), 16); return ((0xff << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };

/** 讀進一張圖（只做一次）：每層變成 (x, y) → 顏色代號。k＝顯示倍率：1 格在 384×216 的畫面上佔幾格（墨水怪 0.75、頁頁 1.25）；
 *  每一格圖都會帶著 k 出去，戰鬥、關卡選單照它放大 */
export function drawn(art, k = 0.75) {
  const layers = new Map();
  for (const l of art.layers) {
    const w = l.rows[0].length, h = l.rows.length;
    // 同名的構件分幾次畫：後面那次疊在前面那次上面，前後順序照原稿；第二個叫「名字2」、第三個「名字3」…（四條尾巴）
    let key = l.n;
    for (let i = 2; layers.has(key); i++) key = `${l.n}${i}`;
    const cells = new Uint8Array(w * h);
    l.rows.forEach((r, j) => { for (let i = 0; i < w; i++) cells[j * w + i] = r[i] === "_" ? 0 : r.charCodeAt(i); });     // 0＝不畫
    layers.set(key, { n: key, x: l.x, y: l.y, w, h, cells, at: (x, y) => l.rows[y - l.y]?.[x - l.x] ?? "_" });
  }
  return { ...art, k, set: layers, names: [...layers.keys()], u32: Object.fromEntries(Object.entries(art.pal).map(([k, v]) => [k, u32(v)])) };
}

/** 抽掉或重複幾排：回傳「目標列 → 原本的列」。cut：抽掉哪幾排（變矮）；dup：重複哪幾排（變高）；腳底那一排不動。 */
export function rowMap(h, { cut = [], dup = [] } = {}) {
  const src = [];
  for (let y = 0; y < h; y++) { if (cut.includes(y)) continue; src.push(y); for (const d of dup) if (d === y) src.push(y); }
  const off = h - src.length;                    // 底對齊：少幾排，上面就往下移幾格
  const f = (y) => (y - off < 0 ? y - off : y - off >= src.length ? h + (y - off - src.length) : src[y - off]);
  f.top = off;                                    // 原本的第 0 排現在在第幾排
  f.move = (y) => { const i = src.indexOf(y); return i < 0 ? off : i + off - y; };   // 原本第 y 排的東西要往下移幾格（眼睛整塊搬用）
  return f;
}

/** 左右各加寬（n > 0，重複 xl、xr 那一欄）或縮窄（n < 0，抽掉那幾欄），中間不動：回傳「目標欄 → 原本的欄」 */
export const colMap = (xl, xr, n) => (x) => (n >= 0
  ? (x > xr + n ? x - n : x > xr ? xr : x < xl - n ? x + n : x < xl ? xl : x)
  : (x > xr + n ? x - n : x < xl - n ? x + n : x));

// 閉眼、被打到的眼睛（＞＜）：手寫的字元格，c 換成那隻的顏色
const EYE = {
  shut: ["cc.....cc", "ccc...ccc", ".ccccccc.", "..ccccc.."],
  shutS: ["cc...cc", "ccc.ccc", ".ccccc.", "..ccc.."],
  gt: ["ccc....", "cccc...", ".cccc..", "...cccc", "....ccc", "...cccc", ".cccc..", "cccc...", "ccc...."],
  lt: ["....ccc", "...cccc", "..cccc.", "cccc...", "ccc....", "cccc...", "..cccc.", "...cccc", "....ccc"],
};
export const eye = (kind, c) => EYE[kind].map((r) => r.replaceAll(".", "_").replaceAll("c", c));
/** 往下滴的墨滴（圓頭） */
export const DROP = ["_ii_", "iiii", "iiii", "_ii_"];

/** 一格動作的畫布：四邊可以多留空位（pad）給跳躍、搖擺用 */
export class Cel {
  constructor(D, { l = 1, t = 1, r = 1, b = 1 } = {}) {
    this.D = D; this.l = l; this.t = t;
    this.W = D.w + l + r; this.H = D.h + t + b;
    this.g = new Uint8Array(this.W * this.H).fill(CLEAR);
  }
  get(x, y) { x += this.l; y += this.t; return x >= 0 && y >= 0 && x < this.W && y < this.H ? String.fromCharCode(this.g[y * this.W + x]) : "."; }
  set(x, y, c) { x += this.l; y += this.t; if (c !== "_" && x >= 0 && y >= 0 && x < this.W && y < this.H) this.g[y * this.W + x] = c.charCodeAt(0); }

  /** 放一層（或好幾層）。dx、dy：整塊搬；
   *  row(y) → [這一排往右移幾格, 拿原本的哪一排]；col(x) → [拿原本的哪一欄, 這一欄往下移幾格]（一排、一欄只算一次，比 from 快很多）；
   *  from(x, y) → [原本的 x, 原本的 y]：兩個方向都要動的才用；
   *  ink(代號, 原本的 x, 原本的 y) → 新的代號：只換這一層的顏色（水晶閃一下、裂紋一亮一暗）；art：從另一張圖拿圖層（主角的換裝） */
  put(names, { dx = 0, dy = 0, row = null, col = null, from = null, only = null, ink = null, art = this.D } = {}) {
    for (const n of [].concat(names)) {
      const L = art.set.get(n);
      if (!L) throw new Error(`沒有圖層 ${n}（有：${art.names.join("、")}）`);
      // 只走這一層自己的範圍；會壓扁、搖擺的往外多走 24 格（動作最多移這麼多）
      const { W, H, l, t, g } = this, m = from || row || col ? 24 : 0, X0 = Math.max(-l, L.x + dx - m), X1 = Math.min(W - l, L.x + L.w + dx + m), Y0 = Math.max(-t, L.y + dy - m), Y1 = Math.min(H - t, L.y + L.h + dy + m);
      const { cells, w, h, x: lx, y: ly } = L;
      const one = (x, y, sx, sy) => { const i = sx - lx, j = sy - ly; if (i < 0 || j < 0 || i >= w || j >= h) return; const c = cells[j * w + i]; if (c && (!only || only(sx, sy))) g[(y + t) * W + x + l] = ink ? ink(String.fromCharCode(c), sx, sy).charCodeAt(0) : c; };
      if (from) for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const [sx, sy] = from(x - dx, y - dy); one(x, y, sx, sy); }
      else if (col) for (let x = X0; x < X1; x++) { const [sx, k] = col(x - dx); if (sx >= lx && sx < lx + w) for (let y = Y0; y < Y1; y++) one(x, y, sx, y - dy - k); }
      else for (let y = Y0; y < Y1; y++) { const [k, sy] = row ? row(y - dy) : [0, y - dy]; if (sy >= ly && sy < ly + h) for (let x = X0; x < X1; x++) one(x, y, x - dx - k, sy); }
    }
    return this;
  }
  /** 直接蓋一小塊手寫的字元格（閉眼、嘴型、墨滴）：_ 或空白不畫 */
  stamp(x, y, rows) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== " " && c !== "_") this.set(x + i, y + j, c); })); return this; }

  /** 換色：fn(x, y, 代號) 回傳新的代號（不換就回傳 null）；y0～y1 之間才看（冰冠的亮光、閃電閃一下） */
  paint(fn, y0 = 0, y1 = this.D.h - 1) {
    for (let y = Math.max(-this.t, y0); y <= Math.min(this.H - this.t - 1, y1); y++) for (let x = -this.l; x < this.W - this.l; x++) { const i = (y + this.t) * this.W + x + this.l, c = this.g[i]; if (c !== CLEAR) { const n = fn(x, y, String.fromCharCode(c)); if (n) this.g[i] = n.charCodeAt(0); } }
    return this;
  }

  /** 到目前為止畫上去的東西：把邊緣單獨凸出來的一格拿掉、單獨凹進去的一格補上（一欄一欄錯開時會出現的鋸齒） */
  smooth(rounds = 2) {
    const { g, W, H } = this, T = CLEAR;
    for (let r = 0; r < rounds; r++) {
      const o = g.slice();
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, l = o[i - 1] === T, q = o[i + 1] === T, u = o[i - W] === T, d = o[i + W] === T, n = l + q + u + d;
        if (o[i] !== T && n === 3) g[i] = T;
        else if (o[i] === T && n === 1) g[i] = u ? o[i + W] : d ? o[i - W] : l ? o[i + 1] : o[i - 1];
      }
    }
    return this;
  }

  /** 零件轉動、錯開時露出來的小縫（四周都被圍住、不超過 n 格）補成暗色 k，才不會閃出一小點一小點的天空 */
  plug(n, k = "v") {
    const { g, W, H } = this, T = CLEAR, seen = new Uint8Array(W * H), code = k.charCodeAt(0);
    const flood = (from) => { const st = [from], all = [from]; seen[from] = 1; while (st.length) { const i = st.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !seen[j] && g[j] === T) { seen[j] = 1; st.push(j); all.push(j); } } return all; };
    for (let x = 0; x < W; x++) for (const i of [x, (H - 1) * W + x]) if (!seen[i] && g[i] === T) flood(i);
    for (let y = 0; y < H; y++) for (const i of [y * W, y * W + W - 1]) if (!seen[i] && g[i] === T) flood(i);
    for (let i = 0; i < W * H; i++) if (!seen[i] && g[i] === T) { const a = flood(i); if (a.length <= n) for (const j of a) g[j] = code; }
    return this;
  }

  /** 四周 8 格都跟它不同色的單獨一格，改成旁邊最多的顏色 */
  tidy() {
    const { W, H } = this, o = this.g.slice(), N = [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, c = o[i]; if (c === CLEAR || N.some((d) => o[i + d] === c)) continue;
      let best = 0, m = 0; for (const d of N) { const k = o[i + d]; if (k === CLEAR) continue; let s = 0; for (const e of N) if (o[i + e] === k) s++; if (s > m) { m = s; best = k; } }
      if (best) this.g[i] = best;
    }
    return this;
  }

  /** 收線：外圈、內線、轉角（跟 補線.py 同一套規則）。nip：收完之後，把單獨多突一格的外框往內收（動作多的寵物用；不動的原圖不用）；
   *  over：{ 代號: "#rrggbb" }，這一格改用別的顏色（主角跟著屬性換色） */
  finish(ox, oy, nip = false, over = null) {
    const { g, W, H, D } = this, T = CLEAR, K = 75, E = D.edge ??= edgeRules(D);
    // 四周多一圈透明，掃描時不用一直檢查邊界（邊界外一律當透明）
    const w = W + 2, h = H + 2, a = new Uint8Array(w * h).fill(T);
    for (let y = 0; y < H; y++) a.set(g.subarray(y * W, y * W + W), (y + 1) * w + 1);
    const N4 = [1, -1, w, -w], N8 = [...N4, w + 1, 1 - w, w - 1, -w - 1], cnt = new Uint8Array(256);
    const each = (fn) => { for (let y = 1; y <= H; y++) for (let x = 1; x <= W; x++) fn(y * w + x, x, y); };
    const line = (i) => {
      let seen = [];
      for (const d of N8) { const c = a[i + d]; if (E.inner[c]) { if (!cnt[c]++) seen.push(c); } }
      if (!seen.length && D.h < 100) for (const d of N8)      /* 補線.py 也是只有小張的才看旁邊的材質 */ { const c = E.fam[a[i + d]]; if (c) { if (!cnt[c]++) seen.push(c); } }
      let best = 0, m = 0;
      for (const c of seen) { if (cnt[c] > m) { m = cnt[c]; best = c; } cnt[c] = 0; }
      return best || E.spare;
    };
    for (let round = 0; round < 12; round++) {
      let ch = 0;
      each((i) => { if (E.line[a[i]] && (a[i + 1] === T || a[i - 1] === T || a[i + w] === T || a[i - w] === T)) { a[i] = K; ch++; } });
      each((i) => { if (a[i] === K) { for (const d of N8) if (a[i + d] === T) return; a[i] = line(i); ch++; } });
      each((i) => {
        if (a[i] !== K) return;
        const r = a[i + 1] === K, l = a[i - 1] === K, d = a[i + w] === K, u = a[i - w] === K;
        if (r === l || d === u) return;
        const hx = r ? 1 : -1, vy = d ? w : -w, inn = a[i + hx + vy];
        if (inn === K) return;
        const p = a[i - hx], q = a[i - vy];
        if (p === T && q === T && inn !== T) { a[i] = T; ch++; }
        else if (inn === T && p !== T && q !== T) { a[i] = E.all[p] ? p : E.all[q] ? q : p; ch++; }
      });
      each((i) => { if (a[i] === T) for (const d of N4) { const c = a[i + d]; if (c !== T && c !== K) { a[i] = K; ch++; return; } } });
      if (!ch) break;
    }
    for (let round = 0; nip && round < 6; round++) {
      let ch = 0;
      each((i) => {
        if (a[i] !== K) return;
        const o = N4.filter((d) => a[i + d] !== T);
        if (o.length > 1) return;
        a[i] = T; ch++;
        for (const d of o) if (a[i + d] !== K) a[i + d] = K;
      });
      if (!ch) break;
    }
    const px = new Uint32Array(W * H), used = new Set(), rgb = over ? E.rgb.slice() : E.rgb;
    if (over) for (const [k, v] of Object.entries(over)) rgb[k.charCodeAt(0)] = u32(v);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = a[(y + 1) * w + x + 1]; if (c !== T) { px[y * W + x] = rgb[c]; used.add(rgb[c]); } }
    return { w: W, h: H, ox: ox + this.l, oy: oy + this.t, px, colors: used.size, k: D.k };
  }
}
/** 收線要查的表：哪些代號是線、每種面色配哪一色的內線、代號 → 顏色（算一次） */
function edgeRules(D) {
  const code = (c) => c.charCodeAt(0), inner = new Uint8Array(256), line = new Uint8Array(256), all = new Uint8Array(256), fam = new Uint8Array(256), rgb = new Uint32Array(256);
  for (const c of D.lines) { all[code(c)] = 1; if (c !== "K") inner[code(c)] = line[code(c)] = 1; }
  line[code("s")] = 1;
  for (const [k, v] of Object.entries(D.fam)) if (inner[code(v)]) fam[code(k)] = code(v);
  for (const [k, v] of Object.entries(D.u32)) rgb[code(k)] = v;
  return { inner, line, all, fam, rgb, spare: code([..."vxzTVa"].find((c) => inner[code(c)]) ?? (D.lines.replace("K", "")[0] || "K")) };
}

/** 循環時間 → 第幾格（每秒 12 格） */
export const tick = (t, frames) => ((Math.floor(t * 12 + 1e-6) % frames) + frames) % frames;
/** 每一格都算過就記起來（同一隻、同一個姿勢、同一格只算一次） */
/** 跟 memo 一樣，但一格只記「哪一格是第幾色」（1 格 1 位元組）：寵物的格數多，記整張圖手機記憶體會不夠 */
export function memoSmall(fn) {
  const m = new Map();
  return (key, ...a) => {
    let e = m.get(key);
    if (!e) {
      const f = fn(...a), cols = [0], at = new Map([[0, 0]]), ix = new Uint8Array(f.px.length);
      f.px.forEach((v, i) => { let n = at.get(v); if (n === undefined) { n = cols.length; cols.push(v); at.set(v, n); } ix[i] = n; });
      m.set(key, (e = { f, cols: Uint32Array.from(cols), ix })); f.px = null;
    }
    const px = new Uint32Array(e.ix.length);
    for (let i = 0; i < px.length; i++) px[i] = e.cols[e.ix[i]];
    return { ...e.f, px };
  };
}
export function memo(fn) {
  const m = new Map();
  return (key, ...a) => { let f = m.get(key); if (!f) m.set(key, (f = fn(...a))); return f; };
}
