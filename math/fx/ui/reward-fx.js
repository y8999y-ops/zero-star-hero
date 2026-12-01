// 戰鬥以外的獎勵特效（魔數學院自己的，照 pixelfx 的寫法）——2026-12-01 特效優化第 5 批。
// 都是疊在介面上的小畫布（src/ui-fx.js 的 uiFx），原點是「東西所在的那一點」。每個只有一個主題：
//   coinBurst  拿到／花掉晶幣：亮一下、一圈光，幾枚金幣往上噴、轉著落下、最後閃一下不見
//   treasure   開寶箱：幾道光從箱子往上散開、金幣和寶石噴成一個噴泉
//   levelGlow  升級：腳下一圈光往外擴、一道光柱往上衝、星星跟著升上去

import { Particles, Lights, P, Rng, fit, sparkle, clamp, smooth, ease, TAU, WHITE } from "../../../pixelfx/src/core/index.js";

const GOLD = ["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"];
const meta = (name, desc, size, origin, duration, options) => ({ name, desc, tags: ["ui", "reward", "one-shot"], size, origin, duration, loop: false, fps: 30, bg: "dark", options: { palette: GOLD, seed: 5, ...options } });

// 一枚金幣：會轉（寬度一直變），左上亮、右下暗，轉到側面時只剩一條線
function drawCoin(p, x, y, spin, C, a = 1, r = 3) {
  const w = Math.abs(Math.cos(spin)) * r;
  if (w < 0.7) { for (let i = -r + 1; i < r; i++) p.dot(x, y + i, C[5], a); return; }
  p.ellipse(x, y, w + 0.6, r + 0.6, C[1], a);
  p.ellipse(x, y, w, r, C[4], a);
  if (w > 1.4) { p.ellipse(x - 0.5, y - 0.5, w - 1, r - 1, C[5], a); p.dot(x + w - 1, y + 1, C[3], a); p.dot(x - w + 1, y - 1, C[6], a); }
}
const makeCoins = (R, n, y, up, spread) => Array.from({ length: n }, (_, i) => {
  const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * spread + R.range(-0.12, 0.12), v = R.range(up * 0.7, up);
  return { x: 0, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: R.range(0, TAU), vs: R.range(9, 16) * R.sign(), at: i * 0.02, life: R.range(0.62, 0.86), popped: false };
});
function stepCoins(coins, t, dt, ps, C) {
  for (const c of coins) {
    const e = t - c.at;
    if (e < 0 || e > c.life) continue;
    c.vy += 430 * dt; c.vx -= c.vx * 1.2 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.spin += c.vs * dt;
    if (!c.popped && e > c.life - 0.04) { c.popped = true; ps.spawn(P.STAR, c.x, c.y, 0, -6, 0.2, C[6], 1.4); }
  }
}
function drawCoins(p, coins, t, C) {
  for (const c of coins) { const e = t - c.at; if (e >= 0 && e <= c.life) drawCoin(p, c.x, c.y, c.spin, C, e > c.life - 0.12 ? (c.life - e) / 0.12 : 1); }
}

export const coinBurst = {
  meta: meta("Coin burst", "A bright pop and a ring, then a few coins fan upward, spin as they fall and wink out.", [130, 130], [65, 84], 1.1, { count: 7 }),
  create(o) {
    const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights();
    const coins = makeCoins(R, o.count, -2, 185, 1.7);
    let t = 0, lit = false;
    return {
      update(dt) {
        t += dt;
        if (!lit) { lit = true; lights.add(0, 0, 26, C[5], 0.55, 0.22); for (let i = 0; i < 6; i++) { const a = R.range(0, TAU); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * 80, Math.sin(a) * 80 - 20, R.range(0.15, 0.3), C[6], 1); } }
        stepCoins(coins, t, dt, ps, C); ps.update(dt); lights.update(dt);
      },
      draw(p) {
        if (t < 0.2) p.ring(0, 0, 4 + ease.outCubic(t / 0.2) * 16, 1.5, t < 0.06 ? WHITE : C[5], 1 - t / 0.2);
        if (t < 0.08) sparkle(p, 0, 0, 8 * (1 - t / 0.08) + 2, WHITE, C[6], 0.6);
        drawCoins(p, coins, t, C); ps.draw(p, "front"); lights.draw(p);
      },
    };
  },
};

export const treasure = {
  meta: meta("Treasure burst", "Rays of light fan up from an opened chest and a fountain of coins and gems goes up and rains back down.", [170, 170], [85, 126], 1.5, { count: 11, gems: ["#ff5a7a", "#5ad8ff", "#8aff8a"] }),
  create(o) {
    const C = fit(o.palette, 8), G = fit(o.gems, 3), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights();
    const coins = makeCoins(R, o.count, -4, 235, 1.5);
    const gems = makeCoins(R, 3, -4, 250, 1.0).map((g, i) => ({ ...g, c: G[i], at: 0.05 + i * 0.05 }));
    const rays = Array.from({ length: 5 }, (_, i) => ({ a: -Math.PI / 2 + (i - 2) * 0.42 + R.range(-0.06, 0.06), len: (i % 2 ? 30 : 48) + R.range(-5, 5), w: R.range(0.03, 0.05) }));
    let t = 0, lit = false;
    return {
      update(dt) {
        t += dt;
        if (!lit) { lit = true; lights.add(0, -6, 44, C[5], 0.6, 0.5); lights.add(0, -30, 70, C[4], 0.3, 1.0); }
        stepCoins(coins, t, dt, ps, C); stepCoins(gems, t, dt, ps, C);
        if (t < 0.7 && R.chance(dt * 18)) ps.spawn(P.STAR, R.range(-26, 26), -R.range(10, 60), 0, -10, R.range(0.2, 0.4), C[6], R.range(0.8, 1.5));
        ps.update(dt); lights.update(dt);
      },
      drawBack(p) {
        // 光：先衝出來、再慢慢淡掉；每道是細長的三角形，越外面越淡
        const g = ease.outCubic(clamp(t / 0.18)), fade = 1 - smooth(0.45, 1.0, t);
        if (fade < 0.03) return;
        for (const r of rays) {
          // 實心的細長光（不用半透明）：淡出＝從根部往外縮短、變細
          const L = r.len * g, a = r.a + Math.sin(t * 2 + r.len) * 0.03, L0 = L * (1 - fade) * 0.9, w = r.w * (0.4 + 0.6 * fade);
          const pt = (ang, d) => [Math.cos(ang) * d, -4 + Math.sin(ang) * d];
          p.poly([pt(a, L0), pt(a - w, L), pt(a + w, L)], C[5]);
          p.poly([pt(a, L0 + (L - L0) * 0.3), pt(a - w * 0.4, L), pt(a + w * 0.4, L)], C[7]);
          p.glowLine(...pt(a, L0), ...pt(a, L), 6, C[5], 0.25 * fade);
        }
      },
      draw(p) {
        if (t < 0.1) { sparkle(p, 0, -4, 10 * (1 - t / 0.1) + 3, WHITE, C[6], 0.7); p.ring(0, -4, 5 + t * 140, 2, WHITE, 1 - t / 0.1); }
        drawCoins(p, coins, t, C);
        for (const g of gems) {
          const e = t - g.at; if (e < 0 || e > g.life) continue;
          p.poly([[g.x, g.y - 4], [g.x + 3, g.y], [g.x, g.y + 4], [g.x - 3, g.y]], g.c); p.dot(g.x - 1, g.y - 1, WHITE); p.light(g.x, g.y, g.c, 0.6);
        }
        ps.draw(p, "front"); lights.draw(p);
      },
    };
  },
};

export const levelGlow = {
  meta: meta("Level glow", "A ring spreads on the floor, a pillar of light shoots up and thins away, stars climb with it.", [220, 190], [110, 150], 1.7, {}),
  create(o) {
    const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights();
    let t = 0, lit = false;
    return {
      update(dt) {
        t += dt;
        if (!lit) { lit = true; lights.add(0, -50, 90, C[5], 0.5, 0.5); lights.add(0, -10, 60, C[6], 0.5, 0.3); }
        if (t < 0.9 && R.chance(dt * 34)) ps.spawn(P.STREAK, R.range(-13, 13), -R.range(0, 20), 0, -R.range(60, 130), R.range(0.25, 0.45), R.pick([C[6], C[5], C[7]]), 1);
        if (t > 0.15 && t < 1.1 && R.chance(dt * 12)) ps.spawn(P.STAR, R.range(-40, 40), -R.range(20, 120), R.range(-6, 6), -R.range(10, 24), R.range(0.3, 0.55), C[6], R.range(0.8, 1.8));
        ps.update(dt); lights.update(dt);
      },
      drawBack(p) {
        // 腳下兩圈光：一圈快、一圈慢
        for (const [d, sp] of [[0, 1], [0.14, 0.7]]) {
          const u = clamp((t - d) / 0.7); if (u <= 0 || u >= 1) continue;
          const rx = 10 + ease.outCubic(u) * 84 * sp, ry = rx * 0.22;
          for (let a = 0; a < TAU; a += 0.02) p.dot(Math.cos(a) * rx, Math.sin(a) * ry, u < 0.15 ? WHITE : C[5], u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45);
        }
        // 光柱：先粗後細
        const g = ease.outExpo(clamp(t / 0.22)), thin = 1 - smooth(0.08, 0.6, t), w = 8 * thin + 1, H = 140 * g;
        if (thin > 0.02) {
          // 實心的三階顏色（不用半透明，才不會變成棋盤格）；變細＝淡出，頂端是尖的
          const col = (hw, c) => { const r = Math.round(hw); if (r < 1) return; p.rect(-r, -H + r, r * 2, H - r, c); p.tri(-r, -H + r, r, -H + r, 0, -H - r, c); };
          col(w, C[4]); col(w * 0.6, C[5]); col(Math.max(1, w * 0.25), C[7]);
          p.glowLine(0, 0, 0, -H, 30, C[5], 0.35 * thin);
        }
      },
      draw(p) { ps.draw(p, "front"); lights.draw(p); },
    };
  },
};
