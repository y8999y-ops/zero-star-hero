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
const SMALL = [[417, 10], [52, 63], [406, 128], [27, 58], [247, 26], [398, 123], [195, 44], [340, 31], [608, 15], [297, 72], [476, 78], [500, 65], [574, 70], [30, 88], [644, 90], [324, 25], [58, 113], [697, 25], [19, 45], [515, 11], [193, 86], [205, 124], [391, 80], [188, 107]];
const LARGE = [[-174, 80], [-112, 135], [-50, 9], [78, 45], [-159, 62], [180, 64], [-225, 21], [225, 90], [45, 12], [-309, 105], [318, 99], [-210, 126]];
const CON = [[[-135, 30], [-108, 17], [-126, 40], [-132, 50]], [[-164, 98], [-141, 87]], [[126, 18], [146, 26], [138, 45], [116, 38], [126, 18]], [[135, 81], [146, 72], [152, 86], [165, 81]], [[82, 154], [102, 136], [110, 142]], [[-294, 45], [-276, 27], [-264, 51], [-282, 66]], [[273, 33], [294, 51], [309, 36]], [[-96, 132], [-78, 146], [-60, 138]], [[196, 110], [212, 96], [226, 108]]];

/** 立體的圓環上的一點：incl＝斜多少、spin＝轉到哪；回傳 [左右, 上下, 前後] */
const at = (a, rad, incl, spin) => { const x = Math.cos(a), z0 = Math.sin(a), y = -Math.sin(incl) * z0, z1 = Math.cos(incl) * z0, X2 = x * Math.cos(spin) + z1 * Math.sin(spin), z = -x * Math.sin(spin) + z1 * Math.cos(spin); return [X2 * rad, (y * 0.975 + z * 0.22) * rad, z * 0.975 - y * 0.22]; };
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
      const p = e.p, on = p < 0.1 || (p > 0.2 && p < 0.34), glow = on ? 2 : p < 0.2 || (p > 0.34 && p < 0.62) ? 1 : 0, bx = X + [-150, 172, -64, 60, -262, 290][e.k % 6];
      if (glow) { const L = R.list(2), hit = [[], []]; for (const i of L) { const x = i % W, d = Math.hypot(x - bx, ((i - x) / W - 160) * 1.25); if (d < 66) hit[d < 36 ? 1 : 0].push(i); } R.step(hit[1], "auvwx", glow); R.step(hit[0], "auvwx", glow - 1); }
      if (on) { let x = bx, y = 118; const pts = [[x, y]]; for (let k = 0; k < 7; k++) { x += (hash(k, e.k * 3) - 0.5) * 22; y += 8 + hash(k, e.k * 3 + 1) * 7; pts.push([x, y]); } const [a, b] = pts[3], br = [[a, b], [a + 14, b + 9], [a + 11, b + 19]]; for (const [P, w] of [[pts, 3], [br, 2]]) { bolt(R, P, w, "y"); bolt(R, P, 1, "W"); } }
    }
    // 城市的窗：有人開燈、關燈
    for (const b of R.bands(3)) if (noise(t * 0.16 + b.grp * 7.7, 90 + b.grp) < 0.36) for (const i of b.i) R.buf[i] = R.c[R.code[i] === 65 ? 65 : 107];
    // 柱子上的燈籠
    for (const b of R.bands(4)) { const n = b.i[0] % W < X ? 0 : 1, r = 0.88 + 0.34 * noise(beat(t, 7, n * 0.4) * 1.9, 120 + n), d = b.aux / 100; if (d < 0.52 && d > 0.52 * r) for (const i of b.i) R.buf[i] = R.c[113]; else if (d >= 0.52 && d < 0.52 * r) for (const i of b.i) R.buf[i] = R.c[69]; }
    const v = noise(beat(t, 8) * 2.4, 130); if (v > 0.6) R.step(R.list(8), "AgyW", 1);
    sphere(R, t);
    for (const s of [-1, 1]) post(R, X + s * 96, t * 0.4 * s + s);
  },
  front(R, t) { for (let n = 0; n < 10; n++) { const p = mod(t * 0.8 - n * 0.21, 3.4); if (p < 0.5) R.twinkle(36 + n * 72, 309, 1 + bump(p, 0.5) * 5, "W", "y"); } },
  prop(P, t, e) {
    const w = 0.55, k = e?.id === "充電" ? bump(e.p, 2.6) : 0;
    gear(P, 84, 62, 20, 14, 6, w * t); P.ball(84, 62, 5, "ABgyyW"); gear(P, 55, 84, 11, 9, 4, (-w * t * 14) / 9 + 0.2); P.ball(55, 84, 3, "ABgyyW"); gear(P, 100, 90, 8, 8, 4, (-w * t * 14) / 8 + 0.35); P.ball(100, 90, 2, "ABgyyW");
    P.blit(); P.ball(84, 62, 5, "ABgyyW");
    [77, 66, 55, 44].forEach((y, n) => { const p = mod(t * 1.15 - n * 0.2, 1.5), C = k > 0.25 || p < 0.36 ? "gyWyg" : p < 0.7 ? "gyyyg" : "CgygC"; for (let i = -16; i <= 16; i++) for (let j = 0; j < 5; j++) P.px(28 + i, y + j + Math.round(1.6 * Math.sqrt(Math.max(0, 1 - (i / 16.5) ** 2))) - 1, Math.abs(i) < 15 ? C[j] : "g"); });
    // 球裡的小閃電
    const s = Math.floor(t * 9); for (let n = 0; n < 3; n++) { let x = 28 + (hash(n, s) - 0.5) * 6, y = 17 + (hash(n, s + 50) - 0.5) * 6; const th = hash(n, Math.floor(t * 2.2 + n * 0.4)) * TAU; for (let q = 0; q < 3; q++) { const X2 = x + Math.cos(th) * 4 + (hash(q + n * 5, s) - 0.5) * 5, Y2 = y + Math.sin(th) * 4 + (hash(q + n * 5, s + 9) - 0.5) * 5; if (Math.hypot(X2 - 28, Y2 - 16) > 12.4) break; P.line(x, y, X2, Y2, "y", 2); P.line(x, y, X2, Y2, "W"); x = X2; y = Y2; } }
  },
  over(P, t, e) {
    const k = e?.id === "充電" ? bump(e.p, 2.6) : 0, s = Math.floor(t * 10);
    if (k > 0) for (const [r, a] of [[24, 0.14], [20, 0.24]]) halo(P, 28, 16, r + k * 4, 14.6, "q", a * k + 0.05);
    // 球外面的電弧：一下在這邊、一下在那邊
    const n = k > 0.2 ? 6 : 3; for (let i = 0; i < n; i++) { if (hash(i, Math.floor(t * 5 + i * 0.37)) < 0.3 && k < 0.2) continue; const th = -Math.PI * (0.02 + 0.96 * mod(hash(i, Math.floor(t * 1.7 + i * 0.29)) + i / n, 1)); arc(P, 28 + Math.cos(th) * 15, 16 + Math.sin(th) * 15, 28 + Math.cos(th) * (26 + 8 * k), 16 + Math.sin(th) * (25 + 8 * k), s + i * 7, 4); }
    if (k > 0.45) arc(P, 42, 20, 80, 42 + 4 * hash(s, 3), s, 7);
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
function sphere(R, t) {
  const cy = 84, rings = [[84, 1.02, 0.4 + t * 0.13, 7], [70, 0.5, 2.1 - t * 0.17, 4], [58, 1.36, 1 + t * 0.21, 4]];
  const moons = [[70, 0.5, 2.1 - t * 0.17, t * 0.24 + 3.6, 9, "smnopq"], [84, 1.02, 0.4 + t * 0.13, 0.6 - t * 0.17, 7, "ABgyyW"], [58, 1.36, 1 + t * 0.21, 2.2 + t * 0.32, 5, "ABgyyW"]].map(([rad, incl, spin, a, r, c]) => [...at(a, rad, incl, spin), r, c]);
  for (let k = 0; k < 1100; k++) { const a = Math.PI + (Math.PI * k) / 1100, x = 110 * Math.cos(a), y = 88 + 25 * Math.sin(a); [3, 2, 1, 0].forEach((q, j) => R.px(X + x, y + j, BZ[q])); }
  rings.forEach(([rad, incl, spin, w]) => hoop(R, X, cy, rad, incl, spin, w, false)); moons.forEach(([x, y, z, r, c]) => z < 0 && R.ball(X + Math.round(x), Math.round(cy + y), r, c));
  globe(R, X, 81, 20, t * 0.35);
  rings.forEach(([rad, incl, spin, w]) => hoop(R, X, cy, rad, incl, spin, w, true)); moons.forEach(([x, y, z, r, c]) => z >= 0 && R.ball(X + Math.round(x), Math.round(cy + y), r, c));
  // 最大的一圈：寬帶，刻度和金星跟著轉
  const top = (u) => Math.round(77 + 24 * Math.sqrt(Math.max(0, 1 - u * u)) * 0.62), turn = t * 0.07;
  for (let x = -111; x <= 111; x++) { const u = x / 111.5, y = top(u), d = u < -0.35 ? 1 : u < 0.45 ? 0 : -1; for (let j = 0; j < 16; j++) R.px(X + x, y + j, BZ[j === 0 || j === 15 ? 0 : clamp((j === 1 ? 4 : j === 2 || j === 13 ? 3 : j === 3 || j === 12 ? 1 : 2) + d, 0, 4)]); }
  for (let n = 0; n < 72; n++) { const a = mod((n * TAU) / 72 + turn, TAU); if (a < Math.PI && Math.abs(Math.cos(a)) < 0.96) { const u = Math.cos(a), y = top(u); for (let j = 4; j < 7; j++) R.px(X + u * 111.5, y + j, "A"); } }
  for (let n = 0; n < 10; n++) { const a = mod((n * TAU) / 10 + turn, TAU), u = Math.cos(a); if (a > Math.PI || Math.abs(u) > 0.93) continue; const x = X + Math.round(u * 111.5), y = top(u); if (n % 5 === 0) R.st(STAR, x - 6, y + 1); else R.st(BIGSTAR, x - 5, y + 4, { sx: Math.abs(u) > 0.75 ? 0.6 : 1 }); }
}
function post(R, x, t) {
  globe(R, x, 193, 14, t);
  for (let u = -20; u <= 20; u++) { const y = Math.round(193 + 4.5 * Math.sqrt(1 - (u / 20.5) ** 2)); ["E", "D", "C", "A"].forEach((c, j) => R.px(x + u, y - 1 + j, c)); }
  for (let k = 0; k < 40; k++) { const a = Math.PI * (0.12 + (0.76 * k) / 39); R.px(x + 18 * Math.cos(a), 193 + 16.5 * Math.sin(a), "D"); R.px(x + 18 * Math.cos(a), 194 + 16.5 * Math.sin(a), "B"); }
}
