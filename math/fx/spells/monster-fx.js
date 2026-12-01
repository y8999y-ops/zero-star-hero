// 怪物用的特效（魔數學院自己的，照 pixelfx 的寫法）——2026-12-01 特效優化第 4 批。
// 全部以「怪物腳下中央」為原點，選項 w、h 是怪物在畫面上的寬高（格），特效會跟著怪物的大小長。
//   五種屬性的受擊反應（打完的餘韻，0.8～1 秒）：
//     reactFire 身上幾處小火苗、火星往上飄      reactWater 水珠沿著身體滑下來、滴到地上濺起小水花
//     reactIce  身上結出幾顆冰晶、停一下再碎掉  reactLeaf  葉子繞著身體轉一圈、鬆開後飄落
//     reactZap  電弧在身上跳三下
//   inkSplat  怪物撞到主角：墨水往左潑開、幾滴落到地上
//   purify    淨化：墨水殼裂開四散 → 光點從身體裡升起來（boss＝更多、更久）
//   inkPuddle 地上一灘墨水冒出來再收掉（怪物從裡面浮出來／縮回去）

import { Particles, Lights, P, PF, Rng, fit, sparkle, clamp, smooth, ease, TAU, WHITE, hex } from "../../../pixelfx/src/core/index.js";
import { drawLeaf } from "../../../pixelfx/src/fx/nature/_lib.js";

const INK = ["#05040a", "#0f0b1c", "#1c1533", "#2d2350", "#463a78", "#7a6cb0", "#d8d0ff"];
const base = (name, desc, duration, options) => ({ name, desc, tags: ["monster", "one-shot"], size: [160, 176], origin: [80, 150], duration, loop: false, fps: 30, bg: "ground", options: { w: 26, h: 40, seed: 3, ...options } });
// 身體上的一個點：在一個橢圓裡隨機挑（偏上半身，才不會都擠在腳邊）
const onBody = (R, o, spread = 0.9) => { const a = R.range(0, TAU), d = Math.sqrt(R.range(0.05, 1)) * spread; return [Math.cos(a) * d * o.w * 0.5, -o.h * 0.52 + Math.sin(a) * d * o.h * 0.42]; };
const count = (o, n) => Math.round(n * clamp(Math.sqrt((o.w * o.h) / 1040), 0.8, 2.4));

// ── 火：身上幾處小火苗燒一下就熄，火星往上飄 ──
export const reactFire = {
  meta: base("Burn marks", "Small flames catch at a few points on the body, burn for a moment and go out; embers drift up.", 1.0, {}),
  create(o) {
    const R = new Rng(o.seed), ps = new Particles({ rng: R }), lights = new Lights();
    const spots = Array.from({ length: count(o, 4) }, (_, i) => ({ p: onBody(R, o, 0.8), start: i * 0.05, len: R.range(0.35, 0.55), s: R.range(1.7, 2.7) }));
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const s of spots) {
          const u = (t - s.start) / s.len;
          if (u < 0 || u > 1) continue;
          if (!s.lit) { s.lit = true; lights.add(s.p[0], s.p[1], 16, hex("#ff9a3c"), 0.4, s.len); }
          if (R.chance(dt * 46)) ps.spawn(P.FIRE, s.p[0] + R.range(-1.5, 1.5), s.p[1], R.range(-5, 5), R.range(-34, -16), R.range(0.18, 0.34), 0, s.s * (1 - u * 0.6));
          if (R.chance(dt * 5)) ps.spawn(P.EMBER, s.p[0], s.p[1] - 2, R.range(-12, 12), R.range(-40, -18), Math.min(R.range(0.35, 0.6), 0.95 - t), "#ffb347", 1);
        }
        ps.update(dt); lights.update(dt);
      },
      drawBack(p) { ps.draw(p, "back"); },
      draw(p) { ps.draw(p, "front"); lights.draw(p); },
    };
  },
};

// ── 水：水珠沿著身體滑下來，滴到地上濺一下 ──
export const reactWater = {
  meta: base("Soaked", "Beads of water run down the body, drip off and make small splashes and ripples on the floor.", 1.0, { palette: ["#0a1c3c", "#12386e", "#1f5fae", "#3f8fe0", "#7fc4ff", "#c8ecff", "#ffffff"] }),
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[6], C[5], C[4], C[3]] });
    const drops = Array.from({ length: count(o, 10) }, (_, i) => { const [x, y] = onBody(R, o, 0.95); return { x, y, vy: R.range(14, 26), delay: i * 0.04 + R.range(0, 0.05), len: R.int(3, 6), land: 0, done: false }; });
    const rings = [];
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const d of drops) {
          if (d.done || (d.delay -= dt) > 0) continue;
          d.vy += 260 * dt * (d.y > -o.h * 0.25 ? 1 : 0.25);          // 在身上滑得慢，離開身體才真的掉下去
          d.y += d.vy * dt;
          if (d.y >= -1) {
            d.done = true;
            if (t < 0.8) { rings.push({ x: d.x, t: 0 }); for (let i = 0; i < 3; i++) ps.spawn(P.SPARK, d.x, -1, R.range(-26, 26), R.range(-52, -26), R.range(0.14, 0.22), C[5], 1); }
          }
        }
        for (const r of rings) r.t += dt;
        ps.update(dt);
      },
      drawBack(p) {
        for (const r of rings) { const u = r.t / 0.3; if (u < 1) { const w = 1 + u * 5; p.dot(r.x - w, 0, C[4], 1 - u); p.dot(r.x + w, 0, C[4], 1 - u); p.dot(r.x - w + 1, 1, C[3], 1 - u); p.dot(r.x + w - 1, 1, C[3], 1 - u); } }
      },
      draw(p) {
        for (const d of drops) {
          if (d.done || d.delay > 0) continue;
          for (let i = 0; i < d.len; i++) p.dot(d.x, d.y - i, i === 0 ? C[6] : i < 3 ? C[5] : C[4], 1 - (i / d.len) * 0.4);
          p.dot(d.x + 1, d.y, C[5]); p.dot(d.x + 1, d.y - 1, C[4]);            // 水珠的頭兩格寬，才看得出是一滴
          p.glow(d.x, d.y, 4, C[4], 0.3);
        }
        ps.draw(p, "front");
      },
    };
  },
};

// ── 冰：身上結出幾顆冰晶（結出來那一格是白的），停一下，碎成冰屑掉下去 ──
export const reactIce = {
  meta: base("Frosted", "A few ice crystals snap onto the body with a white pop, hold, then crack off as chips; cold mist at the feet.", 1.0, { palette: ["#0a1830", "#16365e", "#2a5f96", "#4f96cc", "#8fd0f0", "#c9f0ff", "#ffffff"] }),
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[6], C[5], C[4]] }), lights = new Lights();
    const gems = Array.from({ length: count(o, 5) }, (_, i) => ({ p: onBody(R, o, 0.85), at: i * 0.04, hgt: R.range(4, 7), wid: R.range(1.6, 2.6), tilt: R.range(-0.5, 0.5), broke: false }));
    const BREAK = 0.6;
    let t = 0, mist = false;
    return {
      update(dt) {
        t += dt;
        if (!mist) { mist = true; for (let i = 0; i < count(o, 5); i++) ps.spawn(P.VAPOUR, R.range(-o.w * 0.5, o.w * 0.5), -R.range(0, 4), R.range(-10, 10), -R.range(2, 8), R.range(0.5, 0.85), C[5], R.range(2.5, 4)); }
        for (const g of gems) {
          if (!g.lit && t >= g.at) { g.lit = true; lights.add(g.p[0], g.p[1], 12, C[5], 0.45, 0.18); }
          if (!g.broke && t >= BREAK + g.at) {
            g.broke = true;
            for (let i = 0; i < 4; i++) ps.spawn(P.GRIT, g.p[0], g.p[1], R.range(-45, 45), R.range(-60, -5), R.range(0.2, 0.36), R.pick([C[6], C[5], C[4]]), 1);
          }
        }
        ps.update(dt); lights.update(dt);
      },
      drawBack(p) { ps.draw(p, "back"); },
      draw(p) {
        for (const g of gems) {
          const e = t - g.at;
          if (e < 0 || g.broke) continue;
          const pop = e < 0.08 ? 0.5 + 0.9 * (e / 0.08) : e < 0.16 ? 1.4 - 0.4 * ((e - 0.08) / 0.08) : 1, hh = g.hgt * pop, ww = g.wid * pop;
          const [x, y] = g.p, cs = Math.cos(g.tilt), sn = Math.sin(g.tilt), q = (a, b) => [x + a * cs - b * sn, y + a * sn + b * cs];
          const top = q(0, -hh), bot = q(0, hh * 0.6), l = q(-ww, 0), r = q(ww, 0), white = e < 0.06;
          p.poly([top, r, bot], white ? WHITE : C[3]);                 // 右半背光
          p.poly([top, l, bot], white ? WHITE : C[5]);                 // 左半受光
          if (!white) { p.line(top[0], top[1], bot[0], bot[1], C[6]); p.dot(l[0], l[1], C[4]); }
          if (e > 0.2 && Math.sin(t * 22 + g.hgt * 9) > 0.86) sparkle(p, top[0], top[1], 2, WHITE, C[5], 0.4);
        }
        ps.draw(p, "front"); lights.draw(p);
      },
    };
  },
};

// ── 森：葉子繞著身體轉一圈纏上去，鬆開後左右飄著落下 ──
export const reactLeaf = {
  meta: base("Leaf wrap", "Leaves spiral once around the body, let go and flutter down.", 1.1, { palette: ["#0c1a10", "#24582a", "#52a03e", "#c4ec7a"] }),
  create(o) {
    const C = fit(o.palette, 4), R = new Rng(o.seed);
    const n = count(o, 7), LET = 0.5;
    const leaves = Array.from({ length: n }, (_, i) => ({ a0: (i / n) * TAU + R.range(-0.3, 0.3), y0: -o.h * (0.15 + 0.7 * (i / n)), len: R.range(5, 7.5), ph: R.range(0, TAU), vf: R.range(5, 9), x: 0, y: 0, vx: 0, vy: 0, free: false, life: R.range(0.4, 0.55) }));
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const l of leaves) {
          if (!l.free) {
            const a = l.a0 + ease.outCubic(clamp(t / LET)) * TAU * 1.1, grow = clamp(t / 0.1);
            l.depth = Math.sin(a); l.x = Math.cos(a) * (o.w * 0.5 + 3) * grow; l.y = l.y0 - Math.sin(clamp(t / LET) * Math.PI) * 4; l.ang = a + Math.PI / 2;
            if (t >= LET) { l.free = true; l.vx = -Math.sin(a) * 40; l.vy = -R.range(10, 30); }
          } else {
            l.life -= dt; l.vy += 150 * dt; l.vx -= l.vx * 3 * dt; l.vy -= l.vy * 2.4 * dt;
            l.ph += l.vf * dt; l.x += l.vx * dt + Math.sin(l.ph) * 20 * dt; l.y = Math.min(-1, l.y + l.vy * dt); l.ang += 5 * dt;
          }
        }
      },
      draw(p) {
        for (const l of leaves) {
          if (l.free && l.life <= 0) continue;
          if (!l.free && l.depth < -0.25) continue;                 // 轉到身體後面那一段不畫（被身體擋住）
          drawLeaf(p, l.x, l.y, l.len, 2.6, l.ang, l.free ? l.ph : 0.3, C, l.free ? Math.min(1, l.life / 0.25) : 1);
        }
        if (t < 0.12) p.glow(0, -o.h * 0.5, o.w * 0.8, C[2], 0.25 * (1 - t / 0.12));
      },
    };
  },
};

// ── 雷：電弧在身上跳三下，一下比一下弱 ──
export const reactZap = {
  meta: base("Static arcs", "Three quick arcs jump across the body, each weaker than the last, sparks at their ends.", 0.8, { palette: ["#1a1040", "#4a2ea0", "#8a6cff", "#d8c8ff", "#ffffff"] }),
  create(o) {
    const C = fit(o.palette, 5), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[4], C[3], C[2]] }), lights = new Lights();
    const edge = (a) => [Math.cos(a) * o.w * 0.52, -o.h * 0.5 + Math.sin(a) * o.h * 0.46];
    const arcs = [0, 0.17, 0.36].map((at, i) => {
      const a = R.range(0, TAU), A = edge(a), B = edge(a + Math.PI + R.range(-0.9, 0.9)), pts = [], n = 6 + Math.round(o.h / 14);
      for (let k = 0; k <= n; k++) { const u = k / n, j = k === 0 || k === n ? 0 : R.range(-1, 1) * (4 + o.w * 0.1); pts.push([A[0] + (B[0] - A[0]) * u - (B[1] - A[1]) / (o.h + o.w) * j * 6, A[1] + (B[1] - A[1]) * u + (B[0] - A[0]) / (o.h + o.w) * j * 6]); }
      return { at, pts, k: 1 - i * 0.25, fired: false };
    });
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const a of arcs) if (!a.fired && t >= a.at) {
          a.fired = true;
          for (const e of [a.pts[0], a.pts[a.pts.length - 1]]) { lights.add(e[0], e[1], 14, C[2], 0.45 * a.k, 0.12); for (let i = 0; i < 3; i++) ps.spawn(P.SPARK, e[0], e[1], R.range(-70, 70), R.range(-70, 30), R.range(0.12, 0.22), C[3], 1); }
        }
        ps.update(dt); lights.update(dt);
      },
      draw(p) {
        for (const a of arcs) {
          const e = t - a.at;
          if (e < 0 || e > 0.1) continue;
          const hot = e < 0.04;
          if (hot) for (let i = 0; i < a.pts.length - 1; i++) p.glowLine(a.pts[i][0], a.pts[i][1], a.pts[i + 1][0], a.pts[i + 1][1], 5, C[2], 0.35 * a.k);
          p.polyline(a.pts.map(([x, y]) => [x + 1, y]), C[2], hot ? 1 : 0.5);
          p.polyline(a.pts, hot ? C[4] : C[3], hot ? 1 : 0.6);
        }
        ps.draw(p, "front"); lights.draw(p);
      },
    };
  },
};

// ── 墨水濺擊：怪物從右邊撞上來，墨水往左潑開；第一格是一個尖尖的濺痕，接著墨滴拋出去落地 ──
export const inkSplat = {
  meta: base("Ink splat", "Ink bursts to the left from a blow: a spiky splash for a frame, then blobs arc out and land as little puddles.", 0.8, { palette: INK, h: 30 }),
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed), cy = -o.h * 0.55;
    const blobs = Array.from({ length: 11 }, () => { const a = Math.PI + R.range(-1.0, 1.0), v = R.range(70, 210); return { x: 0, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: R.range(1.4, 3.4), land: -1 }; });
    const spikes = Array.from({ length: 7 }, (_, i) => ({ a: Math.PI + (i - 3) * 0.36 + R.range(-0.1, 0.1), len: R.range(15, 27) }));
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const b of blobs) {
          if (b.land >= 0) { b.land += dt; continue; }
          b.vy += 420 * dt; b.vx -= b.vx * 1.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.y >= 0) { b.y = 0; b.land = 0; }
        }
      },
      drawBack(p) {
        for (const b of blobs) if (b.land >= 0) { const a = 1 - smooth(0.2, 0.45, b.land), w = Math.round(b.r + 1); for (let x = -w; x <= w; x++) p.dot(b.x + x, 0, Math.abs(x) === w ? C[4] : C[2], a); }
      },
      draw(p) {
        if (t < 0.13) {            // 濺痕：只出現幾格。先畫一圈亮紫的邊再畫墨色，貼在深色的衣服上也看得出來
          const k = 0.55 + 0.45 * Math.min(1, t / 0.06);
          const spike = (s, w, len, c) => p.tri(Math.cos(s.a + 1.57) * w, cy + Math.sin(s.a + 1.57) * w, Math.cos(s.a - 1.57) * w, cy + Math.sin(s.a - 1.57) * w, Math.cos(s.a) * len, cy + Math.sin(s.a) * len, c);
          const hot = t < 0.035;                               // 第一格整個是亮的（打中的那一格）
          for (const s of spikes) spike(s, 5.5, s.len * k + 2.5, hot ? C[6] : C[5]);
          p.circle(0, cy, 8.5, hot ? C[6] : C[5]);
          for (const s of spikes) spike(s, 4, s.len * k, hot ? C[5] : C[2]);
          p.circle(0, cy, 7, hot ? C[5] : C[2]); p.circle(-2, cy - 2, 3, t < 0.07 ? C[6] : C[4]);
          p.glow(0, cy, 26, C[5], 0.35);
        }
        for (const b of blobs) {
          if (b.land >= 0) continue;
          p.circle(b.x, b.y, b.r, C[3]);
          if (b.r > 1.8) { p.circle(b.x + 0.5, b.y + 0.5, b.r - 1, C[2]); p.dot(b.x - 1, b.y - 1, C[6]); }   // 外圈亮一階、左上一點反光
          p.dot(b.x - b.vx * 0.012, b.y - b.vy * 0.012, C[3], 0.6);   // 拖一小段尾巴
        }
      },
    };
  },
};

// ── 淨化：墨水殼裂開往外飛 → 光點從身體裡一顆一顆升起來 → 頂端閃一下 ──
export const purify = {
  meta: base("Purify", "The ink shell cracks and flies off, then motes of light rise out of the body and twinkle away. boss: more of it, longer.", 1.5, { palette: ["#463a78", "#7a6cb0", "#b6a8f0", "#e8e2ff", "#fff3b0", "#ffffff"], ink: INK, boss: false }),
  create(o) {
    const C = fit(o.palette, 6), K = fit(o.ink, 7), R = new Rng(o.seed), lights = new Lights(), cy = -o.h * 0.5;
    const ps = new Particles({ rng: R, sparks: [C[5], C[4], C[3]] });
    const shards = Array.from({ length: count(o, 10) }, () => { const a = R.range(0, TAU), v = R.range(50, 150); const [x, y] = onBody(R, o, 0.6); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: R.range(1, 2.4), life: R.range(0.22, 0.4) }; });
    const motes = Array.from({ length: count(o, o.boss ? 20 : 12) }, (_, i) => { const [x, y] = onBody(R, o, 0.85); return { x, y, at: 0.08 + i * (o.boss ? 0.03 : 0.035) + R.range(0, 0.05), vy: R.range(34, 60), ph: R.range(0, TAU), life: R.range(0.55, 0.85), big: R.chance(0.3) }; });
    let t = 0, lit = false;
    return {
      update(dt) {
        t += dt;
        if (!lit) { lit = true; lights.add(0, cy, o.h * 0.9, C[3], 0.5, 0.25); lights.add(0, cy, o.h * 1.3, C[2], 0.25, 0.9); }
        for (const s of shards) { s.life -= dt; s.vy += 260 * dt; s.vx -= s.vx * 2 * dt; s.x += s.vx * dt; s.y = Math.min(0, s.y + s.vy * dt); }
        for (const m of motes) {
          const e = t - m.at;
          if (e < 0 || e > m.life) continue;
          m.y -= m.vy * dt * (0.4 + e * 1.6); m.x += Math.sin(e * 6 + m.ph) * 12 * dt;
          if (!m.popped && e > m.life - 0.05) { m.popped = true; if (m.big) ps.spawn(P.STAR, m.x, m.y, 0, -8, 0.18, C[5], 1.2); }
        }
        ps.update(dt); lights.update(dt);
      },
      drawBack(p) {
        // 腳下一圈淡淡的光往外散
        const u = t / 0.5;
        if (u < 1) { const w = o.w * (0.4 + 0.8 * ease.outCubic(u)); for (let x = -w; x <= w; x += 2) p.dot(x, Math.round(Math.sin((x / w) * 1.5) * 0) + 1, C[2], (1 - u) * (1 - Math.abs(x) / w) * 0.9); }
      },
      draw(p) {
        if (t < 0.07) { p.ring(0, cy, o.h * 0.25 + t * 160, 2, C[5], 1 - t / 0.07); sparkle(p, 0, cy, 7, WHITE, C[4], 0.5); }
        for (const s of shards) if (s.life > 0) { p.circle(s.x, s.y, s.r * Math.min(1, s.life / 0.15), K[2]); if (s.r > 1.5) p.dot(s.x - 1, s.y - 1, K[5], Math.min(1, s.life / 0.15)); }
        for (const m of motes) {
          const e = t - m.at;
          if (e < 0 || e > m.life) continue;
          const u = e / m.life, a = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1, c = u < 0.25 ? C[2] : u < 0.6 ? C[3] : C[4];
          p.rect(m.x, m.y, 2, 2, c, a); p.dot(m.x, m.y, C[5], a); p.rect(m.x, m.y + 2, 2, 1, C[1], a * 0.6); p.dot(m.x, m.y + 3, C[0], a * 0.4); p.dot(m.x + 1, m.y + 4, C[0], a * 0.2);
          if (m.big) { p.dot(m.x - 1, m.y, c, a); p.dot(m.x + 2, m.y + 1, c, a); p.dot(m.x, m.y - 1, C[5], a); p.dot(m.x + 1, m.y + 2, c, a); }
          p.glow(m.x + 1, m.y + 1, m.big ? 7 : 5, C[3], 0.3 * a);
        }
        p.glow(0, cy - t * 14, o.w * 0.9, C[3], 0.22 * (1 - smooth(0.5, 1.1, t)));
        ps.draw(p, "front"); lights.draw(p);
      },
    };
  },
};

// ── 墨水坑：地上一灘墨水擴開、冒兩個泡、濺幾滴，再收回去（怪物從這裡浮出來／縮回去）──
export const inkPuddle = {
  meta: base("Ink puddle", "A pool of ink spreads on the floor, bubbles, throws a few drops and draws back in.", 0.75, { palette: INK }),
  create(o) {
    const C = fit(o.palette, 7), R = new Rng(o.seed);
    const drops = Array.from({ length: count(o, 6) }, () => ({ x: R.range(-o.w * 0.4, o.w * 0.4), y: 0, vx: R.range(-40, 40), vy: -R.range(70, 150), at: R.range(0.08, 0.22), r: R.range(0.8, 1.8) }));
    let t = 0;
    return {
      update(dt) {
        t += dt;
        for (const d of drops) { if (t < d.at || d.y > 0) continue; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y >= 0 && d.vy > 0) d.y = 1; }
      },
      drawBack(p) {
        const g = ease.outCubic(clamp(t / 0.12)) * (1 - ease.inCubic(clamp((t - 0.45) / 0.28))), rx = o.w * 0.62 * g;
        if (rx < 1) return;
        p.ellipse(0, 1, rx, Math.max(1, 2.6 * g), C[1]);
        p.ellipse(-rx * 0.15, 0.5, rx * 0.6, Math.max(0.6, 1.2 * g), C[2]);
        for (let x = -rx * 0.5; x < -rx * 0.1; x += 2) p.dot(x, 0, C[4], g);                // 左上一道反光
        const b = (t * 5) % 1; if (g > 0.8) { p.dot(rx * 0.35, -b * 2, C[5], 1 - b); p.dot(-rx * 0.4, -((b + 0.5) % 1) * 2, C[4], 1 - ((b + 0.5) % 1)); }
      },
      draw(p) {
        for (const d of drops) if (t >= d.at && d.y <= 0) { p.circle(d.x, d.y, d.r, C[2]); p.dot(d.x - 1, d.y - 1, C[5], d.r > 1.2 ? 1 : 0); }
      },
    };
  },
};
