// 操作板的排版（2026-12-23）：圖形、卡片、轉的圓鈕都不能躲到右邊的按鈕底下，全等圖形的三片也不能互相疊到。
//   直接算位置，不開瀏覽器：按鈕欄在哪裡從 style.css 讀；板子寬幾格照戰鬥畫面的算法（battle.js 的 boardW）。
import "./setup.mjs";
import { seededRand } from "./setup.mjs";
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BH, shapePts, usableW } from "../src/tasks/board.js";
import { makeCongruent, layoutCongruent } from "../src/tasks/congruent.js";
import { BOARDS } from "../src/tasks/seal.js";
import { openFake, closeFake } from "./fixtures/board-canvas.mjs";

// 右邊的按鈕欄（.sbbtns）：寬占板子幾 %、離板子右邊幾點（同一個設定寫了好幾次的話，最後一次的算）
const css = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");
const rule = [...css.matchAll(/^\.sbbtns \{([^}]*)\}/gm)].map((m) => m[1]).join(";");
const last = (re) => Number([...rule.matchAll(re)].at(-1)[1]), COL = last(/(?:^|[;\s])width:\s*([\d.]+)%/g) / 100, GAP_PX = last(/(?:^|[;\s])right:\s*([\d.]+)px/g);

/** 一種螢幕：W＝板子寬幾格、btn＝按鈕欄從第幾格開始 */
const screen = (w, h) => {
  const zoom = Math.max(1, Math.min(3, Math.floor(Math.min(w / 860, h / 430) * 20) / 20)), cw = w / zoom, ch = h / zoom;      // 大螢幕整個放大（ui-scale.js）
  const W = Math.max(384, Math.ceil((BH * (cw - 20)) / Math.max(120, ch - 64)));
  return { name: `${w}×${h}`, W, btn: W * (1 - COL) - (GAP_PX * W) / (cw - 20) };
};
const MAIN = [[844, 390], [1024, 768], [915, 412]].map((s) => screen(...s));
const ALL = [...MAIN, ...[[667, 375], [740, 360], [800, 360], [932, 430], [960, 360], [1366, 768], [2560, 1440]].map((s) => screen(...s))];      // 小手機、很扁的螢幕、電腦
const seedOf = (i) => (i * 2654435761) >>> 0;

test("按鈕欄的位置讀得到；每一種螢幕上，圖能用的寬度（usableW）都在按鈕欄左邊", () => {
  assert.ok(COL > 0.1 && COL < 0.3 && GAP_PX >= 0, `按鈕欄的設定不對：寬 ${COL}、離右邊 ${GAP_PX}`);
  for (const s of ALL) assert.ok(usableW(s.W) <= s.btn, `${s.name}：圖可以畫到第 ${usableW(s.W)} 格，按鈕從第 ${s.btn.toFixed(1)} 格開始`);
});

test("全等圖形：每一種形狀、順序、大小、角度，三片和輪廓都不重疊、不被按鈕蓋住、不超出板子", () => {
  // 8 種形狀 × 三片的 6 種順序，全部收集到
  const defs = new Map();
  for (let i = 1; i < 5000 && defs.size < 48; i++) { const d = makeCongruent(1 + (i % 3), seedOf(i)); defs.set(`${d.shape.name}（${d.cand.map((c) => c.kind).join("、")}）`, d); }
  assert.equal(defs.size, 48);
  // 一片在原地轉一整圈（每 5°，正面和翻面），最左、最右、最上、最下會到哪裡
  const memo = new Map(), sweep = (pts) => {
    if (!memo.has(pts)) { const P = []; for (let a = 0; a < 360; a += 5) for (const f of [false, true]) P.push(...shapePts(pts, 1, a, f)); memo.set(pts, [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))]); }
    return memo.get(pts);
  };
  for (const s of ALL) for (const [name, def] of defs) {
    const L = layoutCongruent(def, s.W), tag = `${s.name} ${name}`, T = shapePts(def.shape.pts, L.u).map((p) => L.x + p[0]);
    const P = def.cand.map((c, i) => { const [l, r, t, b] = sweep(c.pts), k = L.u * c.scale; return { kind: c.kind, l: L.xs[i] + l * k, r: L.xs[i] + r * k, t: 68 + t * k, b: 68 + b * k, half: r * k }; });
    const row = [{ kind: "輪廓", l: Math.min(...T), r: Math.max(...T) }, ...P];
    for (let i = 1; i < row.length; i++) assert.ok(row[i].l - row[i - 1].r >= 4, `${tag}：${row[i - 1].kind} 和 ${row[i].kind} 太近（中間 ${(row[i].l - row[i - 1].r).toFixed(1)} 格）`);
    assert.ok(P[2].r <= s.btn - 4, `${tag}：最右邊那一片到第 ${P[2].r.toFixed(1)} 格，按鈕從第 ${s.btn.toFixed(1)} 格開始`);
    assert.ok(P.every((p) => p.t >= 1 && p.b <= BH - 1), `${tag}：超出板子的上面或下面`);
    // 每一片都會被拿去輪廓上疊疊看（大一號的也是）：在那裡怎麼轉都不會切到板子外面、不會碰到還沒動的第一片
    const big = Math.max(...P.map((p) => p.half));
    assert.ok(L.x - big >= 1 && L.x + big < P[0].l, `${tag}：放到輪廓上會切到或碰到別片`);
    assert.ok(L.u >= 14, `${tag}：圖形太小（一格 ${L.u.toFixed(1)}）`);
  }
});

// ── 下面真的把操作板跑起來（假的畫布，看 fixtures/board-canvas.mjs） ──
const withClock = (name, fn) => test(name, () => { mock.timers.enable({ apis: ["setTimeout"] }); try { fn(); } finally { mock.timers.reset(); closeFake(); } });
/** 畫進按鈕那一欄的東西。整條畫到底的直線（畫線板的金線，比板子還寬）不算 */
const under = (F, s) => (F.board.btns.kids.length ? F.drawn().filter((d) => d.r > s.btn && d.r - d.l < s.W) : []);
const clear = (F, s, what) => { const bad = under(F, s); assert.equal(bad.length, 0, `${s.name} ${what}：${bad.slice(0, 3).map((d) => `${d.what}畫到第 ${d.r.toFixed(1)} 格（按鈕從第 ${s.btn.toFixed(1)} 格開始）`).join("、")}`); };

withClock("全等圖形：按「轉」、按「翻面」一直試，每一片和轉的圓鈕都看得到", () => {
  for (const s of MAIN) for (let i = 1; i <= 12; i++) {
    const F = openFake(BOARDS.congruent, makeCongruent(1 + (i % 3), seedOf(i)), s.W);
    F.tick(2); clear(F, s, `第 ${i} 題一開始`);
    for (const p of F.run.pieces) for (let k = 0; k < 9; k++) {
      F.board.selected = p; F.press(k === 8 ? "翻面" : "轉"); F.tick(2); clear(F, s, `第 ${i} 題轉 ${p.ang}°`);
      const [kx, ky] = F.board.knobOf(p); assert.ok(kx + 10.5 <= s.btn && ky >= 10, `${s.name} 第 ${i} 題：轉的圓鈕被蓋住（${kx.toFixed(0)}, ${ky.toFixed(0)}）`);
    }
  }
});

withClock("拖到最右邊放開：三角板、量角器、數線的卡片、時間線的圓鈕都還整個看得到", () => {
  for (const s of MAIN) for (let i = 1; i <= 6; i++) {
    const L = openFake(BOARDS.lines, BOARDS.lines.make(1 + (i % 3), seedOf(i)), s.W), tool = L.run.tool;
    L.tick(2); for (const y of [40, 65, 100]) { L.drag(tool.x, tool.y, s.W - 5, y); L.tick(8); clear(L, s, "畫線板"); }
    const A = openFake(BOARDS.angle, BOARDS.angle.make(2, seedOf(i)), s.W);
    A.tick(2); clear(A, s, "量角盤"); A.drag(usableW(s.W) * 0.5, 80, s.W - 5, 80); A.tick(4); clear(A, s, "量角盤");
    const N = openFake(BOARDS.numline, BOARDS.numline.make(1 + (i % 3), seedOf(i)), s.W), { X0, X1, step } = N.run.geom;
    N.tick(2);
    for (const [k, x, tick] of [[0, X1 + 8, Math.round((X1 - X0) / step)], [1, X0 - 8, 0]]) { const c = N.run.cards[k]; N.drag(c.x, c.y, x, 80); N.tick(8); assert.equal(c.tick, tick, `${s.name}：最邊邊的刻度放不上去`); assert.ok(c.x - 32 >= 0, `${s.name}：最左邊的卡片切到板子外面`); }
    clear(N, s, "數線");
    const M = openFake(BOARDS.timeline, BOARDS.timeline.make(1 + (i % 3), seedOf(i)), s.W);
    M.tick(2); for (let k = 0; k < 5; k++) { M.press("好了"); M.tick(2); }          // 錯四次以後，圓鈕上面會寫「走了幾小時」
    M.drag(M.run.geom.xOf(M.run.state().at), M.run.geom.LY, s.W - 5, M.run.geom.LY); M.tick(3); clear(M, s, "時間線");
    assert.ok(M.drawn().some((d) => d.what.startsWith("字「走了")), "時間線的提示沒有出現");
  }
});

withClock("格子圖：找到最長的 16 × 1，旁邊寫的字不會被按鈕蓋住", () => {
  const def = Array.from({ length: 200 }, (_, i) => BOARDS.grid.make(1, seedOf(i + 1))).find((d) => d.target === 16);
  for (const s of MAIN) {
    const F = openFake(BOARDS.grid, def, s.W), { CELL, GX, GY } = F.run.geom, at = (c, r) => [GX + c * CELL, GY + r * CELL];
    F.tick(2); F.drag(...at(8, 6), ...at(16, 8)); F.press("就是它"); F.drag(...at(0, 0), ...at(16, 1)); F.press("就是它"); F.tick(3);
    assert.deepEqual(F.run.state().found, [[8, 2], [16, 1]]); clear(F, s, "格子圖");
  }
});

withClock("20 塊操作板：亂點、亂拖、亂按（一半拖到最右邊），都不會有東西躲到按鈕底下", () => {
  const s = MAIN[0];
  for (const id of Object.keys(BOARDS)) for (const lv of [1, 2, 3]) for (let i = 1; i <= 2; i++) {
    const R = seededRand(seedOf(i * 31 + lv)), F = openFake(BOARDS[id], BOARDS[id].make(lv, seedOf(i * 7 + lv)), s.W), tag = `${BOARDS[id].name} 第 ${lv} 級`;
    for (const n of [2, 12, 12]) { F.tick(n); clear(F, s, `${tag}（一開始、手指示範）`); }
    for (let k = 0; k < 16; k++) {
      const B = F.buttons(), P = F.board.pieces.filter((p) => !p.fixed), p = P[Math.floor(R() * P.length)];
      if (B.length && R() < 0.45) F.press(B[Math.floor(R() * B.length)]);
      else F.drag(p && R() < 0.7 ? p.x : R() * 300, p ? p.y : R() * BH, R() < 0.5 ? 270 + R() * 110 : R() * 300, R() * BH);
      F.tick(8); clear(F, s, `${tag}（第 ${k + 1} 個動作之後）`);
    }
  }
});
