// 翠森苑室內：圓窗的陽光斜斜照進來，光裡有細細的花粉；窗外和地上的葉子輕輕抖，垂藤搖，花燈晃、一明一暗；落葉慢慢飄，暗處有螢火蟲。日晷的影子一直在走。
// 大動作「蝴蝶」：飛進來停在日晷上，再飛走；「一陣風」：垂藤搖得大一點，一把葉子飄過去。
import { W, X, beat, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

// 花燈：[左, 上, 垂下來多長, 葉子層的第幾組]；燈本身畫在葉子層，跟著藤一起搖
const LAMPS = [[245, 53, 42, 21], [273, 25, 14, 22], [444, 39, 28, 23], [668, 55, 42, 35], [20, 46, 35, 37], [210, 9, 1, 40], [74, 112, 6, 41], [622, 112, 6, 42]];
const CORD = new Map(LAMPS.map(([, , cord, grp], n) => [grp, [Math.max(6, cord), n]]));
const swing = (t, n, cord, wind) => Math.sin(t * (0.95 + n * 0.07) + n * 1.9) * (1 + cord / 22) * (1 + wind * 1.4);
const LEAF = ["...u..... ..uuuul.. .uuuuLL.. .uuuLLL.. .uuLLLL.. uuLLLll.. lLLLll... .lll.....", "..uuuu... .uuuuuu.. lLLuuuu.. lLLLLLul. .LLLLLLLl .llLLlll. ...l.....", ".uuuuu... .LLuuuu.. .LLLuuu.. lLLLLuu.. .lLLLLLl. ..llLLLl. .....ll..", "....uuu.. ...uuuuu. .luuuuuLu .uLLLLLLl lLLLLLLL. ..llLlLl. ....ll..."].map((s) => s.split(" "));
const WING = `
.KKKKK...KKKKK.
K44444K.K44444K
K455554K455554K
K4566554556654K
K4556655566554K
.K45566565554K.
..KK445K544KK..
..K4555K5554K..
..K4565K5654K..
...K444K444K...
....KKK.KKK....
`;

const Q = 60, CY = 39.2;          // 日晷的盤面中心（教具的格子）

export default {
  pad: [70, 150, 120, 6], events: [["蝴蝶", 9], ["一陣風", 4.2]],
  back(R, t, e) {
    const wind = e?.id === "一陣風" ? bump(e.p, 4.2) : 0;
    // 窗外的葉子、地上的草叢：抖一抖（只在自己那一叢裡）
    const q = beat(t, 6), dx = new Int8Array(324), dy = new Int8Array(W); for (let y = 0; y < 324; y++) dx[y] = Math.round(Math.sin(q * (1.7 + wind * 2) + y * 0.42) * (0.75 + wind) + Math.sin(q * 0.9 + y * 0.17) * 0.5);
    R.wobble(2, dx, dy); R.wobble(7, dx, dy);
    // 花燈的光：把旁邊的木頭照亮一階、兩階，一明一暗
    LAMPS.forEach(([x, y, cord], n) => {
      const X0 = x + 12 + swing(t, n, cord, wind), Y0 = y + 11, r = 0.9 + 0.22 * noise(beat(t, 7, n * 0.3) * 1.6 + n * 7, 20 + n);
      for (let v = -26; v <= 26; v++) for (let u = -30; u <= 30; u++) { const d = Math.hypot(u / 26, v / 22); if (d > r) continue; const i = R.i(X0 + u, Y0 + v), k = i < 0 ? -1 : "abcdef".indexOf(String.fromCharCode(R.code[i])); if (k >= 0) R.buf[i] = R.c["abcdeft".charCodeAt(Math.min(6, k + (d < 0.62 * r ? 2 : 1)))]; }
    });
    // 地上的光斑
    for (const i of R.list(5)) { const x = i % W, y = (i - x) / W; if (R.code[i] === 84 && noise(x * 0.07 + t * 0.6, y * 3) > 0.6) R.buf[i] = R.c[116]; }
    // 陽光：一整片平的淡色，分兩層；中間有窗格的影子
    const g = 0.09 + 0.045 * Math.sin(t * 0.55); for (let y = 188; y < 271; y++) { const k = (y - 188) / 83, a = 326 - 60 * k, b = 394 + 78 * k, m = (a + b) / 2; for (let x = Math.round(a); x < b; x++) { const i = R.i(x, y); if (R.solid[i] || Math.abs(x - m) < 3 + 3 * k || Math.abs(x - (a + (b - a) * 0.22)) < 1 + k || Math.abs(x - (a + (b - a) * 0.8)) < 1 + 2 * k) continue; R.mixAt(i, R.c[84], x > a + 14 + 8 * k && x < b - 14 - 8 * k ? g * 1.6 : g * 0.8); } }
    // 花粉
    each(t, 34, 41, 5, 11, (a, life, i, h) => { const p = a / life, f = Math.sin(a * 2.2 + h(5) * TAU); if (p < 0.06 || p > 0.94 || f < -0.55) return; const y = 250 - h(1) * 150 - p * 34, k = clamp((y - 150) / 110); R.rect(360 + (h(0) - 0.5) * (84 + 108 * k) + Math.sin(a * 0.8 + h(2) * TAU) * 9, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, f > 0.3 ? "W" : "y"); });
    // 螢火蟲
    for (let n = 0; n < 8; n++) { const T = t * (0.2 + hash(n, 1) * 0.12) + n * 3, x = 150 + n * 62 + 34 * Math.sin(T * 1.7 + n) + 14 * Math.sin(T * 4.1), y = 200 + 30 * Math.sin(T * 1.3 + n * 2) + 9 * Math.sin(T * 5.3), b = noise(t * 1.5 + n * 5, 70 + n); if (b < 0.32) continue; if (b > 0.45) R.disc(x, y, 5, "u", 0.16); R.disc(x, y, 3, "u", 0.3); R.rect(x - 1, y - 1, 2, 2, b > 0.55 ? "W" : "y"); }
    R.sway((l) => (l.tag === 3 ? [Math.round(swing(t, CORD.get(l.grp)?.[1] ?? 0, CORD.get(l.grp)?.[0] ?? 20, wind) * Math.min(1, l.av / (CORD.get(l.grp)?.[0] ?? 20)))] : l.tag === 1 ? [Math.round(Math.sin(t * (0.8 + (l.grp % 5) * 0.11 + wind * 0.6) + l.grp * 1.3 - l.av / 30) * (l.av / 42) * (2 + wind * 3))] : [Math.round(Math.sin(t * 0.7 + l.grp * 2.1) * (0.62 + wind * 0.8))]));
    // 落葉
    const drop = (x, y, a, s, n) => { const f = Math.floor(a * 2.2 + n) % 4; if (y < 262) leaf(R, x + Math.sin(a * 1.5 + n) * 12, y, s === 0 ? 2 + (f % 2) : f % 4, false); };
    each(t, 5, 51, 9, 14, (a, life, i, h) => drop(170 + h(0) * 380, 16 + (a / life) * 262, a, i % 3, i * 2.4));
    if (wind) for (let n = 0; n < 16; n++) { const a = e.p - hash(n, 80 + e.k) * 1.4; if (a > 0) drop(150 + a * (120 + 60 * hash(n, 81 + e.k)), 40 + 150 * hash(n, 82 + e.k) + a * 22 + Math.sin(a * 3 + n) * 9, a * 1.8, n % 3, n); }
  },
  front() {},
  prop(P, t) {
    // 日晷：影子從晷針腳邊走一圈；晷針是一片斜斜的金板
    P.blit(); const a = t * 0.32 + 2.4, ex = Q + 30 * Math.cos(a), ey = CY + 9.6 * Math.sin(a), n = 34;
    for (let k = 0; k <= n; k++) { const x = Q + 2 + ((ex - Q - 2) * k) / n, y = CY + ((ey - CY) * k) / n; for (let i = -1; i <= 1; i++) for (let j = 0; j < (k > n - 6 ? 1 : 2); j++) if (P.is(x + i, y + j, 1)) P.px(x + i, y + j, "e"); }
    for (let k = 0; k <= 33; k++) { const y = CY + 3 - k, x0 = Math.round(Q - 11 + k * 1.02), x1 = Math.round(Q + 13 + Math.max(0, k - 12) * 0.5); for (let x = x0; x <= x1; x++) { const u = x - x0; P.px(x, y, u === 0 ? "j" : u === 1 ? "W" : u < 5 ? "y" : x > x1 - 2 || k === 0 ? "j" : x > x1 - 5 ? "g" : u < 7 ? "g" : "g"); } }
    P.rect(Q - 11, CY + 4, 25, 1, "j");
  },
  over(P, t, e) {
    // 影子走到哪一個刻度，那個刻度亮一下
    const a = mod(t * 0.32 + 2.4, TAU), k = Math.round(a / (TAU / 8)), d = Math.abs(a - k * (TAU / 8)); if (d < 0.09) P.twinkle(Q + 32 * Math.cos((k * TAU) / 8), CY + 10.4 * Math.sin((k * TAU) / 8), 1 + (1 - d / 0.09) * 4, "W", "y", "g");
    [[18, 18], [102, 14], [40, 6]].forEach(([x, y], n) => { const p = mod(t * 0.45 + n * 0.8, 2.4); if (p < 0.6) P.twinkle(x, y, 1 + bump(p, 0.6) * 4, "W", "y", "g"); });
    if (e?.id !== "蝴蝶") return;
    const p = e.p, L = e.k % 2 ? 1 : -1, S = [Q + 22, 6], ease = (v) => v * v * (3 - 2 * v); let x, y, f;
    if (p < 3.4) { const v = ease(p / 3.4); x = S[0] + (1 - v) * (L > 0 ? 150 : -140) + Math.sin(p * 3.1) * 16 * (1 - v); y = S[1] - (1 - v) * 118 + Math.sin(p * 4.6) * 9 * (1 - v); f = p * 9; }
    else if (p < 5.6) { [x, y] = S; f = (p - 3.4) * 1.6 + 0.25; }
    else { const v = (p - 5.6) / 3.4; x = S[0] - v * v * (L > 0 ? 150 : -150) + Math.sin(p * 3.3) * 12 * v; y = S[1] - v * 150 + Math.sin(p * 4.4) * 8 * v; f = p * 9; }
    P.st(WING, x - 7, y - 10, { sx: [1, 0.74, 0.48, 0.74][Math.floor(mod(f, 1) * 4)] }); P.px(x - 2, y - 12, "K"); P.px(x - 1, y - 11, "K"); P.px(x + 1, y - 11, "K"); P.px(x + 2, y - 12, "K");
  },
};
function leaf(R, x, y, k) {       // 一片落葉：葉子上面一條葉脈，下面一圈深綠
  const L = LEAF[k], n = L[0].length, on = (i, j) => j >= 0 && j < L.length && i >= 0 && i < n && L[j][i] !== "."; x = Math.round(x); y = Math.round(y);
  for (let j = 0; j <= L.length; j++) for (let i = -1; i <= n; i++) if (on(i, j)) R.px(x + i, y + j, L[j][i]); else if (on(i - 1, j) || on(i, j - 1)) R.px(x + i, y + j, "z");
}
