// 參天藤（魔數學院自己的特效，照 pixelfx 的寫法；森屬性的「柱」）：
// 一根粗藤從地裡猛地竄出來，扭成 S 形長到 height 那麼高，頂端「啪」地張開一叢葉子、葉片四散飄落；
// 藤停一下、葉子微微抖，最後縮回地裡。光從左上來：左邊亮、右邊暗。
// 時間：0～0.22 秒竄出（快進）、0.22 秒頂端張開（BURST，打中就是這一刻）、停到 0.95 秒、0.95～1.25 秒縮回（慢出）。
// 粗藤的畫法（一段一段的粗筆畫，一側受光、每隔幾格一圈節）參考 pixelfx 的 nature/vine-whip。

import { Particles, Lights, P, Rng, fit, sparkle, clamp, smooth, ease, TAU, WHITE } from "../../../pixelfx/src/core/index.js";
import { drawLeaf } from "../../../pixelfx/src/fx/nature/_lib.js";

export const BURST = 0.22;

export const meta = {
  name: "Great vine",
  desc: "A thick vine bursts out of the floor, twists up in an S to its full height and snaps open a crown of leaves that scatter; it holds, trembling, then sinks back.",
  tags: ["nature", "vine", "plant", "pillar", "one-shot"],
  size: [120, 176],
  origin: [60, 160],
  duration: 1.6,
  loop: false,
  fps: 30,
  bg: "ground",
  options: {
    palette: ["#0c1a10", "#173a1a", "#24582a", "#357a34", "#52a03e", "#86c84e", "#c4ec7a", "#f4ffd0"],
    soil: ["#120c0c", "#251917", "#3b2a24", "#553d31", "#715440", "#8f6e52", "#b8966e", "#e6d0a8"],
    height: 110,
    thick: 1,
    seed: 4,
  },
};

const N = 26;

export function create(o) {
  const C = fit(o.palette, 8), S = fit(o.soil, 8), R = new Rng(o.seed), floor = () => 0, H = o.height, TH = o.thick;
  const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]] });
  const lights = new Lights(), torn = [];
  const phase = R.range(0, TAU), amp = 7 + H * 0.05, dir = R.sign();
  // 藤上的葉子：第幾節、長在哪一邊、多大
  const leaves = [];
  for (let i = 5; i < N - 2; i += 3) leaves.push({ i, side: (i / 3) % 2 ? 1 : -1, len: R.range(8, 12), ph: R.range(0, TAU) });
  // 頂端那一叢：往四面張開
  const crown = [];
  for (let k = 0; k < 9; k++) crown.push({ a: -Math.PI / 2 + (k - 4) * 0.42 + R.range(-0.12, 0.12), len: R.range(12, 18) * (0.8 + 0.2 * TH), ph: R.range(0, TAU) });
  let t = 0, burst = false, popped = false, sunk = false;

  const grown = (tt) => ease.outExpo(clamp(tt / BURST)) * (1 - ease.inCubic(clamp((tt - 0.95) / 0.3)));
  const width = (s) => (2.4 + 8.6 * Math.pow(1 - s, 0.7)) * TH;
  // 藤的每一節在哪裡：長出來多少（g）就畫到多高，形狀是往上「展開」的 S 形，頂端隨時間輕輕搖
  function pose(tt) {
    const g = grown(tt), pts = [];
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * g;
      const x = dir * Math.sin(s * TAU * 0.9 + phase) * amp * Math.pow(s, 0.7) - dir * Math.sin(phase) * amp * Math.pow(s, 0.7) * (1 - s) + Math.sin(tt * 7 + s * 4) * 1.6 * s * s;
      pts.push([x, -s * H]);
    }
    return pts;
  }
  const dirt = (n, sp) => {
    for (let i = 0; i < n * 3; i++) {
      const a = -Math.PI / 2 + R.range(-1.1, 1.1), v = R.range(60, 210) * sp;
      ps.spawn(P.GRIT, R.range(-5, 5), -1, Math.cos(a) * v, Math.sin(a) * v, Math.min(R.range(0.45, 0.85), meta.duration - 0.05 - t), R.pick([S[5], S[4], S[3]]), R.chance(0.3) ? 2 : 1);
    }
    for (let i = 0; i < n; i++) ps.spawn(P.DUST, R.range(-6, 6), -R.range(0, 3), R.sign() * R.range(15, 60), -R.range(4, 20), Math.min(R.range(0.4, 0.8), meta.duration - 0.05 - t), S[5], R.range(2, 4));
  };

  return {
    update(dt) {
      t += dt;
      if (!burst) (burst = true), dirt(7, 1);
      if (!popped && t >= BURST) {
        popped = true;
        const [x, y] = pose(t)[N];
        lights.add(x, y, 24, WHITE, 0.45, 0.09);
        lights.add(x, y, 56, C[5], 0.4, 0.45);
        lights.add(0, -H * 0.4, 70, C[4], 0.22, 0.6);
        for (let i = 0; i < 16; i++) {
          const a = R.range(0, TAU), v = R.range(50, 170), life = R.range(0.6, 1.15);
          torn.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, a: R.range(0, TAU), va: R.range(-12, 12), fl: R.range(0, TAU), vf: R.range(5, 11), life, max: life, len: R.range(5, 8) });
        }
        for (let i = 0; i < 10; i++) ps.spawn(P.STAR, x + R.range(-10, 10), y + R.range(-10, 10), R.range(-24, 24), R.range(-30, 10), R.range(0.2, 0.5), C[7], R.range(0.6, 1.6));
      }
      if (!sunk && t >= 1.02) (sunk = true), dirt(3, 0.5);
      for (let i = torn.length - 1; i >= 0; i--) {
        const l = torn[i];
        if ((l.life -= dt) <= 0) { torn.splice(i, 1); continue; }
        l.vy += 170 * dt;                        // 葉子很輕：一下就被空氣拖慢，然後左右飄著落下
        l.vx -= l.vx * 3 * dt; l.vy -= l.vy * 2.2 * dt;
        l.x += l.vx * dt + Math.sin(l.fl) * 22 * dt; l.y = Math.min(-1, l.y + l.vy * dt);
        l.a += l.va * dt; l.fl += l.vf * dt;
      }
      ps.update(dt); lights.update(dt);
    },
    drawBack(p) {
      // 竄出來的地方：地面裂一個口
      const k = (1 - smooth(1.3, 1.5, t)) * TH;
      for (let x = -7; x <= 7; x++) p.dot(x, 0, Math.abs(x) < 4 ? S[0] : S[1], k * (1 - Math.abs(x) / 9));
      ps.draw(p, "back");
    },
    draw(p) {
      const g = grown(t);
      if (g > 0.02) {
        const pts = pose(t), LEAFPAL = [C[1], C[3], C[5], C[6]];
        // 藤上的葉子先畫（有一半會被藤蓋住，像從後面長出來）
        for (const L of leaves) {
          const [ax, ay] = pts[L.i], [bx, by] = pts[L.i + 1];
          if (ay > -3) continue;
          const a = Math.atan2(by - ay, bx - ax) + L.side * 1.15 + Math.sin(t * 8 + L.ph) * 0.18;
          const open = clamp((t - BURST * (L.i / N)) / 0.12);
          if (open <= 0) continue;
          const w = width((L.i / N) * g) / 2;
          drawLeaf(p, ax + Math.cos(a) * (w + 2), ay + Math.sin(a) * (w + 2), L.len * open, 3.2, a, 0.3 + Math.sin(t * 5 + L.ph) * 0.4, LEAFPAL);
        }
        // 藤：一段一段的粗筆畫。左邊受光（亮緣＋亮面），右邊背光（暗面＋暗緣），每隔幾格一圈節
        for (let i = 0; i < N; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
          if (L < 0.05) continue;
          const w0 = width((i / N) * g) / 2, w1 = width(((i + 1) / N) * g) / 2;
          const X0 = Math.floor(Math.min(ax, bx) - 7 * TH), X1 = Math.ceil(Math.max(ax, bx) + 7 * TH), Y0 = Math.floor(Math.min(ay, by) - 1), Y1 = Math.ceil(Math.max(ay, by) + 1);
          for (let y = Y0; y <= Y1; y++)
            for (let x = X0; x <= X1; x++) {
              if (y > 0) continue;
              const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * dx + py * dy) / (L * L);
              if (u < -0.2 || u > 1.2) continue;
              const d = px * nx + py * ny, w = w0 + (w1 - w0) * clamp(u) + 0.35;
              if (Math.abs(d) > w) continue;
              const lit = d * nx < 0 ? 1 : -1, q = Math.abs(d) / w, arc = -(ay + py);          // nx>0 時 d<0 是左邊
              let c = q > 0.78 ? (lit > 0 ? C[5] : C[1]) : lit > 0 ? (q > 0.3 ? C[4] : C[3]) : q > 0.35 ? C[2] : C[3];
              if (w > 1.8 && Math.abs(((arc + d * 0.7) % 6) - 3) < 0.5 && q < 0.78) c = C[2];
              p.px(x, y, c);
            }
        }
        // 頂端那一叢葉子：張開的那一下彈大一點再縮回來
        const e = t - BURST;
        if (e > -0.02) {
          const [x, y] = pts[N], pop = e < 0.1 ? 1 + 0.5 * (1 - e / 0.1) : 1, hold = 1 - smooth(0.9, 1.05, t);
          for (const c of crown) {
            const a = c.a + Math.sin(t * 6 + c.ph) * 0.12;
            drawLeaf(p, x + Math.cos(a) * 3, y + Math.sin(a) * 3, c.len * pop * hold * clamp((e + 0.02) / 0.06), 4, a, 0.2 + Math.sin(t * 4 + c.ph) * 0.3, LEAFPAL);
          }
          if (e >= 0 && e < 0.1) {             // 張開的那一格：白色的閃光和一圈氣浪
            const k = 1 - e / 0.1;
            p.ring(x, y, 4 + 12 * (1 - k), 1, C[7], k);
            sparkle(p, x, y, 9 * k, WHITE, C[6], 0.5);
          }
          p.glow(x, y, 16, C[5], 0.2 * hold);
        }
        p.glow(0, -H * g * 0.5, 20 + H * 0.2, C[4], 0.1 * g);
      }
      for (const l of torn) drawLeaf(p, l.x, l.y, l.len, 2, l.a, l.fl, [C[1], C[3], C[5], C[6]], Math.min(1, l.life / 0.3));
      ps.draw(p, "front");
      lights.draw(p);
    },
  };
}
