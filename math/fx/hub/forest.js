// 翠森苑：樹冠一團一團輕輕晃，葉子飄下來，兩隻蝴蝶在花間飛；大動作＝一陣風從左吹到右，樹冠一波一波倒過去、帶走一把葉子，吊籃跟著盪。
import { each, hash, mod, noise, clamp, TAU } from "./kit.js";

const front = (e) => (e ? -20 + e.p * 105 : -999);          // 風吹到哪一格
const gust = (x, e) => { if (!e) return 0; const d = front(e) - x; return d < 0 || d > 62 ? 0 : Math.sin((d / 62) * Math.PI); };
const cluster = (g, L, t, e) => {
  const cx = L.x + L.w / 2, s = L.x * 0.37 + L.y * 0.21, G = gust(cx, e);
  const dx = Math.round(Math.sin(t * (0.9 + 0.25 * hash(L.x, 3)) + s) * 0.75 + G * 2.2), dy = Math.round(Math.sin(t * 0.7 + s * 1.7) * 0.55 + G * 0.8);
  g.warp(L, (x, y, c) => ("K.".includes(g.B.at(x + dx, y + dy)) ? null : c), dx, dy);
};
const basket = (s) => (g, L, t, e) => g.bend(L, (x, y) => { const v = clamp((y - 77) / 20); return [Math.round((Math.sin(t * 1.5 + s) * 1.1 + gust(L.x, e) * 3.2 * Math.cos((e?.p ?? 0) * 5)) * v), 0]; });

/** 葉子：四個翻面的樣子 */
const LEAF = [[[0, 0, "l"], [1, 0, "f"], [1, 1, "f"]], [[0, 0, "l"], [1, 0, "l"]], [[0, 1, "f"], [1, 0, "l"], [1, 1, "f"]], [[0, 0, "f"], [0, 1, "l"]]];
const leaf = (g, x, y, k) => { const m = new Map(); for (const [i, j, c] of LEAF[mod(k, 4)]) m.set(`${Math.round(x) + i},${Math.round(y) + j}`, c); g.cells(m, { line: "z", over: true }); };

/** 蝴蝶：正面四片翅膀，開 → 半開 → 合 → 半開 */
const WING = [["aa.aa", "ab.ba", ".a.a."], [".a.a.", ".b.b.", ".a.a."], ["..a..", "..b..", "..a.."], [".a.a.", ".b.b.", ".a.a."]];
function butterfly(g, x, y, k, a, b) {
  const m = new Map(); x = Math.round(x); y = Math.round(y);
  WING[mod(k, 4)].forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") m.set(`${x + i - 2},${y + j - 1}`, c === "a" ? a : b); }));
  g.cells(m, { line: "v", over: true }); if (mod(k, 4) !== 2) { g.px(x, y - 1, "v"); g.px(x, y, "x"); g.px(x, y + 1, "v"); }
}

export default {
  id: "forest", pad: [16, 8, 22, 6], event: 2.4,
  layers: { ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [[`左團${i}`, cluster], [`右團${i}`, cluster]])), 左籃: basket(0), 右籃: basket(2.3) },
  front(g, t, e) {
    // 樹冠裡跳動的陽光
    each(t, 7, 11, 1.2, 2.4, (a, life, i, r) => { const x = 24 + r(0) * 104, y = 14 + r(1) * 32, c = g.B.at(Math.round(x), Math.round(y)); if (a < 0.7 && c === "l") { g.px(x, y, "y"); if (a > 0.15 && a < 0.55) g.px(x + 1, y, "y"); } });
    // 門燈
    [[50, 95, 1], [90, 95, 2]].forEach(([x, y, s]) => { const v = noise(t * 1.7, 40 + s); g.glow(x, y, v > 0.5 ? 7 : 6, "y", 0.14 + 0.12 * v); });
    // 溫室玻璃上慢慢滑過的反光
    const s = mod(t * 13, 78) - 8; g.recolor([127, 62, 162, 86], (x, y, c) => { const d = x - 127 + (y - 62) * 0.7 - s; return d > 0 && d < 5 ? { b: "u", u: "w" }[c] : null; });
    // 落葉
    each(t, 4, 21, 4.5, 7, (a, life, i, r) => { const p = a / life; leaf(g, 26 + r(0) * 104 + Math.sin(a * 2 + r(1) * TAU) * 5, 44 + p * 84, Math.floor(a * 3.2 + i)); });
    // 蝴蝶：繞著花叢飛，偶爾停一下
    [[14, 96, 17, 12, 1, "w", "y"], [112, 96, 20, 14, 2, "u", "b"]].forEach(([x, y, w, h, s, a, b]) => { const T = t * 0.62 + s * 3.1, rest = noise(t * 0.35, 60 + s) > 0.7; butterfly(g, x + Math.sin(T) * w + Math.sin(T * 2.7) * 3, y + Math.cos(T * 1.4) * h * 0.6 + Math.sin(T * 5.1) * 1.6, rest ? Math.floor(t * 2.5) : Math.floor(t * 10), a, b); });
    // 一陣風：一把葉子跟著飛走，加上兩道風痕
    if (e) {
      for (let i = 0; i < 16; i++) { const x0 = 22 + hash(i, 71 + e.k) * 105, a = e.p - (x0 + 20) / 105 - hash(i, 72 + e.k) * 0.2, L = 1.2; if (a < 0 || a > L) continue; leaf(g, x0 + a * (52 + 26 * hash(i, 73 + e.k)), 18 + hash(i, 74 + e.k) * 30 + Math.sin(a * 6 + i) * 4 + a * 16, Math.floor(a * 9 + i)); }
      [[24, 0], [38, 0.16]].forEach(([y, d]) => { const x = front(e) + 8 - d * 100; for (let i = 0; i < 26; i++) { const X = Math.round(x - i), Y = Math.round(y + Math.sin((x - i) * 0.09) * 3), v = 1 - i / 26; if (X > -14 && X < 184) g.mix(X, Y, "w", 0.75 * v * clamp((2 - e.p) * 2)); } });
    }
  },
};
