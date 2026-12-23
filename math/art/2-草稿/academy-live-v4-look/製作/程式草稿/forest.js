// 翠森苑室內：圓窗的陽光斜斜照進來，光裡有細細的花粉；窗外和地上的葉子輕輕抖，垂藤搖，花燈晃、一明一暗；落葉慢慢飄，暗處有螢火蟲。日晷的影子一直在走。
// 大動作「蝴蝶」：飛進來停在日晷上，再飛走；「一陣風」：垂藤搖得大一點，一把葉子飄過去。
import { W, X, beat, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

const LAMP = `
.......hzh.......
......hlLhz......
.....ggyyygg.....
...ggyWWWWWygg...
..gyWWWWWWWWWyg..
.gyWWWyWWWyWWWyg.
.gyWWyyWWWyyWWyg.
gyWWWyWWWWWyWWWyg
gyWWyyWWWWWyyWWyg
gyWyygWWWWWgyyWyj
gyyygyWWWWWygyyyj
gyyggyWWWWyygggyj
.gyg.gyWWWyg.ggj.
..g..gyyWyyg..j..
......gyyyg......
.......ggg.......
`;
const LAMPS = [[128, 98, 0], [576, 98, 0], [178, 42, 24], [216, 18, 14], [486, 38, 26], [524, 22, 16]];
const LEAF = [`
...333..
.233332.
23332221
.2222211
..22211.
...211..
`, `
..33...
.3332..
233222.
332221.
.32221.
.22211.
..211..
...1...
`, `
.33..
3322.
32221
.2211
..11.
`], TONE = { 1: "h", 2: "l", 3: "L" };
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

export default {
  pad: [70, 150, 120, 6], events: [["蝴蝶", 9], ["一陣風", 4.2]],
  back(R, t, e) {
    const wind = e?.id === "一陣風" ? bump(e.p, 4.2) : 0;
    // 窗外的葉子、地上的草叢：抖一抖（只在自己那一叢裡）
    const q = beat(t, 6), dx = new Int8Array(324), dy = new Int8Array(W); for (let y = 0; y < 324; y++) dx[y] = Math.round(Math.sin(q * (1.7 + wind * 2) + y * 0.42) * (0.75 + wind) + Math.sin(q * 0.9 + y * 0.17) * 0.5);
    R.wobble(2, dx, dy); R.wobble(7, dx, dy);
    // 花燈：先把旁邊的木頭照亮，再畫燈
    const L = LAMPS.map(([x, y, cord], n) => { const s = Math.sin(t * (0.95 + n * 0.07) + n * 1.9) * (cord ? 1.6 + cord / 18 : 1) * (1 + wind * 1.4); return [Math.round(x + s), y, cord, s, 0.92 + 0.2 * noise(beat(t, 7, n * 0.3) * 1.6 + n * 7, 20 + n)]; });
    for (const [x, y, , , r] of L) for (let v = -20; v < 32; v++) for (let u = -20; u < 38; u++) { const d = Math.hypot((u - 8) / 19, (v - 9) / 16), i = d < 1.25 ? R.i(x + u, y + v) : -1; if (i < 0 || d > r) continue; const k = "abcde".indexOf(String.fromCharCode(R.code[i])); if (k >= 0) R.buf[i] = R.c["abcdef".charCodeAt(Math.min(5, k + (d < 0.6 * r ? 2 : 1)))]; }
    for (const [x, y, cord, s] of L) { for (let j = 0; j < cord; j++) { const o = Math.round(x - s + s * (j / cord) + 8 + Math.sin(j / 5)); R.px(o, y - cord + j, "z"); if (j % 6 < 2) R.px(o + 1, y - cord + j, "h"); } R.st(LAMP, x, y); }
    // 地上的光斑
    for (const i of R.list(5)) { const x = i % W, y = (i - x) / W; if (R.code[i] === 84 && noise(x * 0.07 + t * 0.6, y * 3) > 0.6) R.buf[i] = R.c[116]; }
    // 陽光：一整片平的淡色，分兩層；中間有窗格的影子
    const g = 0.09 + 0.045 * Math.sin(t * 0.55); for (let y = 176; y < 258; y++) { const k = (y - 176) / 82, a = 322 - 50 * k, b = 398 + 74 * k, m = (a + b) / 2; for (let x = Math.round(a); x < b; x++) { const i = R.i(x, y); if (R.solid[i] || Math.abs(x - m) < 3 + 3 * k || Math.abs(x - (a + (b - a) * 0.22)) < 1 + k || Math.abs(x - (a + (b - a) * 0.8)) < 1 + 2 * k) continue; R.mixAt(i, R.c[84], x > a + 14 + 8 * k && x < b - 14 - 8 * k ? g * 1.6 : g * 0.8); } }
    // 花粉
    each(t, 34, 41, 5, 11, (a, life, i, h) => { const p = a / life, f = Math.sin(a * 2.2 + h(5) * TAU); if (p < 0.06 || p > 0.94 || f < -0.55) return; const y = 250 - h(1) * 150 - p * 34, k = clamp((y - 118) / 138); R.rect(360 + (h(0) - 0.5) * (84 + 108 * k) + Math.sin(a * 0.8 + h(2) * TAU) * 9, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1, f > 0.3 ? "W" : "y"); });
    // 螢火蟲
    for (let n = 0; n < 8; n++) { const T = t * (0.2 + hash(n, 1) * 0.12) + n * 3, x = 150 + n * 62 + 34 * Math.sin(T * 1.7 + n) + 14 * Math.sin(T * 4.1), y = 200 + 30 * Math.sin(T * 1.3 + n * 2) + 9 * Math.sin(T * 5.3), b = noise(t * 1.5 + n * 5, 70 + n); if (b < 0.32) continue; if (b > 0.45) R.disc(x, y, 5, "u", 0.16); R.disc(x, y, 3, "u", 0.3); R.rect(x - 1, y - 1, 2, 2, b > 0.55 ? "W" : "y"); }
    R.sway((l) => (l.tag === 1 ? [Math.round(Math.sin(t * (0.8 + (l.grp % 5) * 0.11 + wind * 0.6) + l.grp * 1.3 - l.av / 30) * (l.av / 42) * (2 + wind * 3))] : [Math.round(Math.sin(t * 0.7 + l.grp * 2.1) * (0.62 + wind * 0.8))]));
    // 落葉
    const drop = (x, y, a, s, n) => { const f = Math.floor(a * 2.2 + n) % 4; if (y < 262) leaf(R, x + Math.sin(a * 1.5 + n) * 12, y, s === 0 ? 2 : f % 2, f > 1); };
    each(t, 5, 51, 9, 14, (a, life, i, h) => drop(170 + h(0) * 380, 16 + (a / life) * 262, a, i % 3, i * 2.4));
    if (wind) for (let n = 0; n < 16; n++) { const a = e.p - hash(n, 80 + e.k) * 1.4; if (a > 0) drop(150 + a * (120 + 60 * hash(n, 81 + e.k)), 40 + 150 * hash(n, 82 + e.k) + a * 22 + Math.sin(a * 3 + n) * 9, a * 1.8, n % 3, n); }
  },
  front() {},
  prop(P, t) {
    P.blit(); const Q = 56, a = t * 0.32 + 2.4, ex = Q + 27 * Math.cos(a), ey = 35.8 + 8.2 * Math.sin(a), n = 30;
    for (let k = 0; k <= n; k++) { const x = Q + 3 + ((ex - Q - 3) * k) / n, y = 35.5 + ((ey - 35.5) * k) / n; for (let i = -1; i <= 1; i++) for (let j = 0; j < (k > n - 6 ? 1 : 2); j++) if (P.is(x + i, y + j, 1)) P.px(x + i, y + j, "e"); }
    for (let k = 0; k < 29; k++) { const y = 36 - k, x0 = Math.round(Q - 4 + k * 0.78), x1 = Math.round(Q + 11 + k * 0.36); for (let x = x0; x <= x1; x++) { const u = (x - x0) / Math.max(1, x1 - x0); P.px(x, y, x === x0 ? "j" : u < 0.18 ? "W" : u < 0.62 ? "y" : u < 0.9 ? "g" : "j"); } }
    P.rect(Q - 5, 36, 18, 2, "j");
  },
  over(P, t, e) {
    // 影子走到哪一個刻度，那個刻度亮一下
    const a = mod(t * 0.32 + 2.4, TAU), k = Math.round(a / (TAU / 12)), d = Math.abs(a - k * (TAU / 12)); if (d < 0.09) P.twinkle(56 + 28 * Math.cos((k * TAU) / 12), 35.6 + 8.6 * Math.sin((k * TAU) / 12), 1 + (1 - d / 0.09) * 4, "W", "y", "g");
    [[14, 14], [94, 10], [36, 4]].forEach(([x, y], n) => { const p = mod(t * 0.45 + n * 0.8, 2.4); if (p < 0.6) P.twinkle(x, y, 1 + bump(p, 0.6) * 4, "W", "y", "g"); });
    if (e?.id !== "蝴蝶") return;
    const p = e.p, L = e.k % 2 ? 1 : -1, S = [78, 6], ease = (v) => v * v * (3 - 2 * v); let x, y, f;
    if (p < 3.4) { const v = ease(p / 3.4); x = S[0] + (1 - v) * (L > 0 ? 150 : -140) + Math.sin(p * 3.1) * 16 * (1 - v); y = S[1] - (1 - v) * 118 + Math.sin(p * 4.6) * 9 * (1 - v); f = p * 9; }
    else if (p < 5.6) { [x, y] = S; f = (p - 3.4) * 1.6 + 0.25; }
    else { const v = (p - 5.6) / 3.4; x = S[0] - v * v * (L > 0 ? 150 : -150) + Math.sin(p * 3.3) * 12 * v; y = S[1] - v * 150 + Math.sin(p * 4.4) * 8 * v; f = p * 9; }
    P.st(WING, x - 7, y - 10, { sx: [1, 0.74, 0.48, 0.74][Math.floor(mod(f, 1) * 4)] }); P.px(x - 2, y - 12, "K"); P.px(x - 1, y - 11, "K"); P.px(x + 1, y - 11, "K"); P.px(x + 2, y - 12, "K");
  },
};
function leaf(R, x, y, k, flip) {       // 一片葉子：外圈一條深綠
  const L = LEAF[k].trim().split("\n"), n = L[0].length, on = (i, j) => j >= 0 && j < L.length && i >= 0 && i < n && L[j][flip ? n - 1 - i : i] !== "."; x = Math.round(x); y = Math.round(y);
  for (let j = -1; j <= L.length; j++) for (let i = -1; i <= n; i++) if (on(i, j)) R.px(x + i, y + j, TONE[L[j][flip ? n - 1 - i : i]]); else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) R.px(x + i, y + j, "z");
}
