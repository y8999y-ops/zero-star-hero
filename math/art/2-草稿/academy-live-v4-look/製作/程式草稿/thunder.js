// 紫雷閣室內：大星象儀的環慢慢轉，金球和小行星跟著繞；星星一閃一閃，星座的線有光跑過去；遠方城市的窗戶有人開燈、關燈。雷光塔的線圈一圈一圈亮上去，齒輪咬著齒輪轉。
// 大動作「遠雷」：遠方一道閃電，只照亮旁邊那幾朵雲（不閃整個畫面）；「流星」；「充電」：線圈全亮，放出一道長電弧。
import { W, X, beat, each, noise, hash, bump, mod, clamp, TAU } from "./kit.js";

const BZ = "ABCDE";
const BIGSTAR = `
.....W.....
.....W.....
....WyW....
....yWy....
.WWyWWWyWW.
....yWy....
....WyW....
.....W.....
.....W.....
`, STAR = `
......y......
......y......
.....yyg.....
.....yyg.....
....yyygg....
..yyyyygggg..
yyyyyyygggggg
..yyyyygggg..
....yyggg....
.....ygg.....
.....ygg.....
......g......
......g......
`;
const SMALL = [[260, 26], [286, 29], [314, 34], [342, 19], [376, 19], [404, 13], [434, 29], [464, 24], [268, 61], [326, 61], [298, 10], [246, 45], [148, 59], [157, 45], [166, 35], [179, 65], [190, 12], [207, 27], [208, 79], [226, 101], [335, 160], [289, 158], [418, 141], [474, 35], [547, 43], [560, 88], [536, 16], [575, 30], [640, 44], [668, 60], [690, 24], [706, 96], [34, 96], [16, 52], [58, 26], [72, 110]];
const LARGE = [[-173, 80], [-50, 9], [-35, 17], [32, 9], [79, 46], [-108, 41], [-68, 37], [-112, 136], [-87, 150], [73, 145], [182, 65], [-136, 74], [-159, 63], [236, 104], [300, 20], [-330, 74], [326, 118]];
const CON = [[[-109, 16], [-136, 30], [-126, 41], [-131, 50]], [[-164, 98], [-142, 87]], [[127, 19], [146, 26], [139, 46], [116, 38], [127, 19]], [[135, 82], [146, 73], [152, 85], [166, 82]], [[83, 155], [102, 137], [110, 142]], [[-310, 44], [-296, 28], [-284, 52], [-300, 66]], [[290, 34], [310, 50], [326, 34]]];

/** 立體的圓環上的一點：incl＝斜多少、spin＝轉到哪；回傳 [左右, 上下, 前後] */
const at = (a, rad, incl, spin) => { const x = Math.cos(a), z0 = Math.sin(a), y = -Math.sin(incl) * z0, z1 = Math.cos(incl) * z0, X2 = x * Math.cos(spin) + z1 * Math.sin(spin), z = -x * Math.sin(spin) + z1 * Math.cos(spin); return [X2 * rad, (y * 0.975 - z * 0.22) * rad, z * 0.975 + y * 0.22]; };          // 站在下面往上看：前面的比較高
function hoop(R, cx, cy, rad, incl, spin, w, front) {        // 金屬環：有厚度，朝光的那一段亮，後面的暗一階
  const n = Math.ceil(rad * 7); for (let k = 0; k < n; k++) { const [x, y, z] = at((k * TAU) / n, rad, incl, spin); if (z >= 0 !== front) continue; const lt = (-x * 0.55 - y * 0.6) / rad, d = (lt > 0.28 ? 1 : lt < -0.34 ? -1 : 0) - (front ? 0 : 1); for (let j = 0; j < w; j++) { const u = j / w; R.px(cx + x, cy + y + j - w / 2, BZ[j === w - 1 ? 0 : clamp((u < 0.18 ? 4 : u < 0.4 ? 3 : u < 0.8 ? 2 : 1) + d, 0, 4)]); } }
}
function globe(R, cx, cy, r, t) {           // 會轉的球：直的經線往旁邊走
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d >= r) continue; const v = (-x * 0.6 - y * 0.8) / r, h = Math.hypot(x + r * 0.35, y + r * 0.4); R.px(cx + x, cy + y, d > r - 1 ? "B" : h < r * 0.4 ? "W" : h < r * 0.95 ? "y" : v > -0.7 ? "g" : "C"); }
  for (let k = 0; k < 8; k++) { const lon = mod(t + (k * TAU) / 8, TAU); if (Math.cos(lon) < 0.12) continue; for (let y = 1 - r; y < r; y++) R.px(cx + Math.sin(lon) * (r - 0.6) * Math.sqrt(1 - (y / (r + 0.5)) ** 2), cy + y, "C"); }
  for (const a of r > 16 ? [-9, 1, 10] : [-5, 5]) for (let x = 1 - r; x < r; x++) if (Math.hypot(x, a) < r - 1) R.px(cx + x, cy + a + Math.round(1.6 * (1 - (x / r) ** 2)), "C");
}

export default {
  pad: [24, 26, 24, 4], events: [["遠雷", 1.3], ["流星", 1.1], ["充電", 2.6], ["遠雷", 1.3]],
  back(R, t, e) {
    // 星星：每顆自己的快慢
    SMALL.forEach(([x, y], n) => { const v = noise(t * (0.9 + hash(n, 1)) + n * 5, n); sky(R, x, y, v < 0.25 ? 1 : v < 0.7 ? 2 : 3, "W", "p"); });
    LARGE.forEach(([x, y], n) => { const v = noise(t * (0.7 + hash(n, 2) * 0.7) + n * 9, 40 + n); if (v > 0.42 && R.id[R.i(X + x, y)] === 1) R.st(BIGSTAR, X + x - 5, y - 4); else sky(R, X + x, y, 3, "W", "y"); });
    // 星座：光沿著線跑
    CON.forEach((L, n) => {
      const p = mod(t * 0.34 + n * 0.37, 2.2); let s = 0; const len = L.slice(1).map(([x, y], k) => Math.max(Math.abs(x - L[k][0]), Math.abs(y - L[k][1]))), all = len.reduce((a, b) => a + b, 0), hot = p * all * 1.2;
      len.forEach((m, k) => { const [x0, y0] = L[k], [x1, y1] = L[k + 1]; for (let i = 0; i <= m; i++) { const d = hot - (s + i); if (d > 0 && d < 9) R.px(X + x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, d < 4 ? "W" : "q"); } s += m; });
      L.forEach(([x, y], k) => R.twinkle(X + x, y, 2 + (noise(t * 1.1 + k * 4, n) > 0.6 ? 1 : 0), "W", "y"));
    });
    if (e?.id === "流星") { const p = e.p / 1.1, dir = e.k % 2 ? 1 : -1, x = X + [(dir > 0 ? 140 : 330), (dir > 0 ? -290 : -110)][e.k % 3 ? 0 : 1] + 30 * hash(e.k, 3) + dir * 150 * p, y = 6 + 22 * hash(e.k, 4) + 60 * p, n = Math.round(34 * bump(p, 1)); for (let k = 0; k < n; k++) for (let w = 0; w < (k < 8 ? 2 : 1); w++) { const i = R.i(x - dir * k, y - k * 0.41 + w); if (R.id[i] === 1) R.buf[i] = R.c["WWyyqqpppo".charCodeAt(Math.floor((k / n) * 10))]; } }
    // 遠雷：閃兩下，只照亮附近的雲
    if (e?.id === "遠雷") {
      const p = e.p, on = p < 0.1 || (p > 0.2 && p < 0.34), glow = on ? 2 : p < 0.2 || (p > 0.34 && p < 0.62) ? 1 : 0, bx = X + [-174, 190, -96, 52, -300, 130][e.k % 6];
      if (glow) { const L = R.list(2), hit = [[], []]; for (const i of L) { const x = i % W, d = Math.hypot(x - bx, ((i - x) / W - 160) * 1.25); if (d < 66) hit[d < 36 ? 1 : 0].push(i); } R.step(hit[1], "auvwx", glow); R.step(hit[0], "auvwx", glow - 1); }
      if (on) { let x = bx, y = 118; const pts = [[x, y]]; for (let k = 0; k < 7; k++) { x += (hash(k, e.k * 3) - 0.5) * 22; y += 8 + hash(k, e.k * 3 + 1) * 7; pts.push([x, y]); } const [a, b] = pts[3], br = [[a, b], [a + 14, b + 9], [a + 11, b + 19]]; for (const [P, w] of [[pts, 3], [br, 2]]) { bolt(R, P, w, "y"); bolt(R, P, 1, "W"); } }
    }
    // 城市的窗：有人開燈、關燈
    for (const b of R.bands(3)) if (noise(t * 0.16 + b.grp * 7.7, 90 + b.grp) < 0.36) for (const i of b.i) R.buf[i] = R.c[R.code[i] === 65 ? 65 : 107];
    // 柱子上的燈籠
    for (const b of R.bands(4)) { const n = b.i[0] % W < X ? 0 : 1, r = 0.88 + 0.34 * noise(beat(t, 7, n * 0.4) * 1.9, 120 + n), d = b.aux / 100; if (d < 0.64 && d > 0.64 * r) for (const i of b.i) R.buf[i] = R.c[113]; else if (d >= 0.64 && d < 0.64 * r) for (const i of b.i) R.buf[i] = R.c[69]; }
    const v = noise(beat(t, 8) * 2.4, 130); if (v > 0.6) R.step(R.list(8), "AgyW", 1);
    sphere(R, t);
    for (const x of [264, 457]) post(R, x, t * 0.4 + x);
  },
  front(R, t) { for (let n = 0; n < 10; n++) { const p = mod(t * 0.8 - n * 0.21, 3.4); if (p < 0.5) R.twinkle(151 + n * 180, 313, 1 + bump(p, 0.5) * 5, "W", "y"); } },
  prop(P, t, e) {
    const w = 0.55, k = e?.id === "充電" ? bump(e.p, 2.6) : 0;
    gear(P, 84, 52, 20, 14, 8, w * t); gear(P, 51, 80, 12, 10, 5, (-w * t * 14) / 10 + 0.2);
    P.blit(); P.ball(84, 52, 5, "ABgyyW"); P.ball(51, 80, 3, "ABgyyW");
    // 三圈發光的線圈：後半圈藏在塔身後面，由下往上一圈一圈亮
    [70, 59, 48].forEach((y, n) => { const p = mod(t * 1.15 - n * 0.24, 1.5), C = k > 0.25 || p < 0.36 ? "gyWyg" : p < 0.7 ? "gyyyg" : "CgygC"; for (let i = -18; i <= 18; i++) { const o = Math.round(2.6 * Math.sqrt(Math.max(0, 1 - (i / 18.5) ** 2))); for (let j = 0; j < 5; j++) P.px(28 + i, y + j + o - 2, Math.abs(i) < 17 ? C[j] : "g"); if (Math.abs(i) > 8) for (let j = 0; j < 2; j++) P.px(28 + i, y - o + j - 1, j ? "g" : "y"); } });
    // 球裡的小閃電
    const s = Math.floor(t * 9); for (let n = 0; n < 3; n++) { let x = 28 + (hash(n, s) - 0.5) * 6, y = 14 + (hash(n, s + 50) - 0.5) * 6; const th = hash(n, Math.floor(t * 2.2 + n * 0.4)) * TAU; for (let q = 0; q < 3; q++) { const X2 = x + Math.cos(th) * 4 + (hash(q + n * 5, s) - 0.5) * 5, Y2 = y + Math.sin(th) * 4 + (hash(q + n * 5, s + 9) - 0.5) * 5; if (Math.hypot(X2 - 28, Y2 - 14) > 11.4) break; P.line(x, y, X2, Y2, "y", 2); P.line(x, y, X2, Y2, "W"); x = X2; y = Y2; } }
  },
  over(P, t, e) {
    const k = e?.id === "充電" ? bump(e.p, 2.6) : 0, s = Math.floor(t * 10);
    if (k > 0) for (const [r, a] of [[24, 0.14], [20, 0.24]]) halo(P, 28, 14, r + k * 4, 14, "q", a * k + 0.05);
    // 球外面的電弧：一下在這邊、一下在那邊
    const n = k > 0.2 ? 6 : 3; for (let i = 0; i < n; i++) { if (hash(i, Math.floor(t * 5 + i * 0.37)) < 0.3 && k < 0.2) continue; const th = -Math.PI * (0.02 + 0.96 * mod(hash(i, Math.floor(t * 1.7 + i * 0.29)) + i / n, 1)); arc(P, 28 + Math.cos(th) * 14, 14 + Math.sin(th) * 14, 28 + Math.cos(th) * (26 + 8 * k), 14 + Math.sin(th) * (24 + 8 * k), s + i * 7, 4); }
    if (k > 0.45) arc(P, 41, 18, 80, 33 + 4 * hash(s, 3), s, 7);
  },
};
const sky = (R, x, y, s, a, b) => { if (R.id[R.i(x, y)] === 1) R.twinkle(x, y, s, a, b); };
const bolt = (R, L, w, c) => L.slice(1).forEach(([x1, y1], k) => { const [x0, y0] = L[k], n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) { const q = R.i(x0 + ((x1 - x0) * i) / n + j - (w > 1 ? 1 : 0), y0 + ((y1 - y0) * i) / n); if (q >= 0 && (R.id[q] === 1 || R.id[q] === 2)) R.buf[q] = R.c[c.charCodeAt(0)]; } });
function arc(P, x0, y0, x1, y1, s, n) { let x = x0, y = y0; const L = []; for (let k = 1; k <= n; k++) { const u = k / n, j = k === n ? 0 : 7; const a = x0 + (x1 - x0) * u + (hash(k, s) - 0.5) * j, b = y0 + (y1 - y0) * u + (hash(k, s + 31) - 0.5) * j; L.push([x, y, a, b]); x = a; y = b; } for (const q of L) P.line(...q, "y", 2); for (const q of L) P.line(...q, "W"); }
function halo(P, cx, cy, r, r0, c, a) { for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x, y); if (d <= r && d > r0) P.mix(cx + x, cy + y, c, a); } }
function gear(P, cx, cy, R, n, sp, rot) {      // 齒輪：齒有亮邊暗邊、輪輻、軸心；光從左上，轉的時候亮的那邊不動
  for (let y = Math.floor(cy - R - 5); y <= cy + R + 6; y++) for (let x = Math.floor(cx - R - 5); x <= cx + R + 6; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); if (d >= R + 4.4) continue; const a = Math.atan2(dy, dx) - rot, k = mod((a * n) / TAU, 1), v = (-dx * 0.6 - dy * 0.8) / Math.max(1, d), tooth = k > 0.12 && k < 0.62; if (d >= R && !tooth) continue;
    const rim = d > R * 0.74, hub = d < R * 0.32, spoke = Math.abs(Math.sin((a * sp) / 2)) < 0.34; if (!rim && !hub && !spoke) { P.px(x, y, "A"); continue; }
    let q = v > 0.55 ? 4 : v > 0 ? 3 : v > -0.55 ? 2 : 1; if (rim && (d > R + 3.2 || d < R * 0.74 + 1.2)) q = v > 0 ? Math.min(4, q + 1) : Math.max(0, q - 1); if (spoke && !rim && !hub) q = Math.max(1, q - 1); if (tooth && d > R && k > 0.52) q = Math.max(0, q - 1); P.px(x, y, BZ[q]);
  }
}
// 大星象儀：由下往上看——大金環前面那一段拱起來、後面那一段垂下去；斜的環、小行星、金球在中間轉
function sphere(R, t) {
  const cy = 83, S = (x) => Math.sqrt(Math.max(0, 1 - (x / 111.5) ** 2)), rings = [[86, 1.0, 0.4 + t * 0.13, 8], [78, 0.42, 2.1 - t * 0.17, 4], [60, 1.32, 1 + t * 0.21, 5]];
  const moons = [[78, 0.42, 2.1 - t * 0.17, t * 0.24 + 3.6, 9, "smnopq"], [86, 1.0, 0.4 + t * 0.13, 0.6 - t * 0.17, 7, "ABgyyW"], [60, 1.32, 1 + t * 0.21, 2.2 + t * 0.32, 6, "ABCDEW"]].map(([rad, incl, spin, a, r, c]) => [...at(a, rad, incl, spin), r, c]);
  for (let x = -111; x <= 111; x++) { const s = S(x), a = Math.round(101 + 18.5 * s), b = Math.round(107.5 + 18 * s), u = x / 111.5; for (let y = a; y <= b; y++) R.px(X + x, y, BZ[y === b ? 0 : clamp((y === a ? 3 : y < a + 3 ? 2 : 1) + (Math.abs(u) < 0.3 ? 1 : 0), 0, 4)]); }
  rings.forEach(([rad, incl, spin, w]) => hoop(R, X, cy, rad, incl, spin, w, false)); moons.forEach(([x, y, z, r, c]) => z < 0 && R.ball(X + Math.round(x), Math.round(cy + y), r, c));
  globe(R, X, 82, 21, t * 0.35);
  rings.forEach(([rad, incl, spin, w]) => hoop(R, X, cy, rad, incl, spin, w, true)); moons.forEach(([x, y, z, r, c]) => z >= 0 && R.ball(X + Math.round(x), Math.round(cy + y), r, c));
  const top = (x) => Math.round(100 - 26.5 * S(x)), low = (x) => Math.round(113 - 21.5 * S(x)), turn = t * 0.07;
  for (let x = -111; x <= 111; x++) {
    const a = top(x), b = low(x), u = x / 111.5, lit = Math.abs(u + 0.06) < 0.2 ? 1 : 0;
    for (let y = a; y <= b; y++) { const j = y - a, k = b - y; R.px(X + x, y, k === 0 || j === 0 && Math.abs(x) > 109 ? "A" : j === 0 ? "E" : j < 3 ? "D" : j === 3 ? "B" : k < 2 ? "C" : k < 4 ? "D" : k === 4 ? "A" : lit ? (j < 8 ? "C" : "B") : Math.abs(u) > 0.82 ? "A" : j % 9 === 5 ? "A" : "B"); }
  }
  for (let n = 0; n < 60; n++) { const a = mod((n * TAU) / 60 + turn, TAU), u = Math.cos(a); if (a < Math.PI && Math.abs(u) < 0.95) { const x = Math.round(u * 111.5), y = low(x); for (let j = 5; j < 8; j++) R.px(X + x, y - j, "A"); } }          // 刻度
  for (let n = 0; n < 12; n++) { const a = mod((n * TAU) / 12 + turn, TAU), u = Math.cos(a); if (a > Math.PI || Math.abs(u) > 0.92) continue; const x = Math.round(u * 111.5), y = Math.round((top(x) + low(x)) / 2); if (n % 3 === 0) R.st(STAR, X + x - 6, y - 6); else R.st(BIGSTAR, X + x - 5, y - 4, { sx: Math.abs(u) > 0.75 ? 0.6 : 1 }); }          // 金星
}
function post(R, x, t) {
  // 欄杆上的地球儀：金球、一圈直的環、一圈平的環、小底座
  for (let k = 0; k < 120; k++) { const a = (k * TAU) / 120; for (const [r, c] of [[15.6, "A"], [14.6, k < 60 ? "D" : "C"], [13.8, "B"]]) R.px(x + r * Math.cos(a), 199 + r * Math.sin(a), c); }
  globe(R, x, 199, 11, t);
  for (let y = 0; y < 5; y++) for (let i = -2 - (y > 2 ? y : 0); i <= 2 + (y > 2 ? y : 0); i++) R.px(x + i, 211 + y, Math.abs(i) === 2 + (y > 2 ? y : 0) ? "A" : i < 0 ? "D" : "B");
  for (let u = -18; u <= 18; u++) { const y = Math.round(200.5 - 2.6 * Math.sqrt(1 - (u / 18.5) ** 2)) + (Math.abs(u) > 11 ? 0 : 1); ["E", "D", "B", "A"].forEach((c, j) => R.px(x + u, y + j, c)); }
}
