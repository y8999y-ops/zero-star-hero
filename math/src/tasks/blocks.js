// 積木堆（課綱 N-4-12 體積與「立方公分」、S-4-4 體積；四年級素養任務企劃書 第 7.2 節 ④，第 3 批）
//   1 立方公分的小方塊。點底板上的格子就往上疊一個；按「轉」從別的方向看。
//     1 照樣子堆：左邊一堆（每個方塊都看得到），在右邊堆出一樣的
//     2 照樣子堆：左邊有方塊被擋在後面，要轉過去看才知道
//     3 用剛好 N 個小方塊堆出一個長方體，再堆一個形狀不一樣的（形狀不同、體積一樣）
//   課程手冊寫的範圍：四年級只做初步認識和點數——用 1 立方公分的積木「複製」簡單的立體，再數有幾個；沒有長方體體積公式
//     （規則的形體可以用「一層幾個、有幾層」幫忙數）。
//   故意放的陷阱（手冊列的常見錯誤）：只數看得到的方塊、漏掉後面被擋住的；單位寫成平方公分或公分（放在發現題的選項裡）。
// 題目是程式自己出的。

import { openBoard, paintText, col, BH } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const HW = 12, HH = 6, CH = 11;          // 一個方塊：上面的菱形半寬、半高，側面的高

/** 出一題。level 1～3。h＝每一格疊幾個（h[y][x]，y 越大越靠近我們） */
export function makeBlocks(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level >= 3) { const n = R() < 0.5 ? 12 : 8; return { type: "blocks", code: "N-4-12", level: 3, seed, mode: "cuboid", n, nx: 4, ny: 3, max: 4 }; }
  const nx = 3, ny = 3, h = Array.from({ length: ny }, () => Array(nx).fill(0));
  if (level === 1) {
    // 樓梯形：越後面、越左邊越高 → 從正面看每一個都看得到
    const a = int(2, 3);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) h[y][x] = Math.max(0, a - y - (x > 1 ? 1 : 0) - (R() < 0.25 ? 1 : 0));
    h[0][0] = a; if (h[1][0] === 0) h[1][0] = 1;
  } else {
    // 前面高、後面矮：後面的被擋住
    for (let x = 0; x < nx; x++) { h[2][x] = int(2, 3); h[1][x] = int(1, h[2][x]); h[0][x] = R() < 0.7 ? int(1, h[1][x]) : 0; }
    h[2][int(0, 2)] = 3; h[0][1] = Math.max(1, h[0][1]);
  }
  return { type: "blocks", code: "N-4-12", level, seed, mode: "copy", h, nx, ny, max: 3, n: h.flat().reduce((a, b) => a + b, 0) };
}

/** 是不是一個實心的長方體：有疊東西的格子排成一個長方形、每一格一樣高。回傳 [長, 寬, 高]（由小到大）或 null */
function cuboidOf(h) {
  let x0 = 9, x1 = -1, y0 = 9, y1 = -1, k = 0;
  h.forEach((row, y) => row.forEach((v, x) => { if (v) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); k = k || v; } }));
  if (x1 < 0) return null;
  for (let y = 0; y < h.length; y++) for (let x = 0; x < h[0].length; x++) { const inside = x >= x0 && x <= x1 && y >= y0 && y <= y1; if ((inside && h[y][x] !== k) || (!inside && h[y][x])) return null; }
  return [x1 - x0 + 1, y1 - y0 + 1, k].sort((a, b) => a - b);
}

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runBlocks(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), { nx, ny } = def, copy = def.mode === "copy";
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, view = 0, turned = false, showNum = false, badT = -1;
  const result = new Promise((res) => (done = res));
  const mine = Array.from({ length: ny }, () => Array(nx).fill(0)), order = [], kept = [];
  const total = () => mine.flat().reduce((a, b) => a + b, 0);
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par: 1 + (copy ? 0 : 1), tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps], turned }), 900);
  };
  const autoBuild = (target) => {
    board.locked = true; mine.forEach((r) => r.fill(0)); order.length = 0;
    const cells = []; target.forEach((row, y) => row.forEach((v, x) => { for (let k = 0; k < v; k++) cells.push([x, y]); }));
    let i = 0; const go = () => { const c = cells[i++]; if (!c) { board.locked = false; return check(true); } mine[c[1]][c[0]]++; setTimeout(go, 130); };
    setTimeout(go, 600);
  };
  function check(auto = false) {
    if (!auto) steps++;
    const bad = (trap, text) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + text); giveHint(); };
    if (copy) {
      const diff = []; def.h.forEach((row, y) => row.forEach((v, x) => { if (v !== mine[y][x]) diff.push([x, y]); }));
      if (!diff.length) return finish();
      // 只差在「從正面看被擋住」的格子 → 漏掉後面的
      const hidden = ([x, y]) => { for (let yy = y + 1; yy < ny; yy++) if (def.h[yy][x] >= def.h[y][x] + (yy - y)) return true; return false; };
      if (def.level >= 2 && diff.every(hidden)) return bad("missed-hidden", "從前面看一樣了，可是後面有被擋住的。按「轉」，從別的方向看看。");
      return bad(total() !== def.n ? "wrong-count" : null, "還不一樣喔。一格一格對：每一格疊了幾個？");
    }
    const c = cuboidOf(mine);
    if (!c) return bad("not-cuboid", "這還不是長方體：每一層都要排得一樣、不能缺角。");
    if (total() !== def.n) return bad("wrong-count", `這個長方體用了 ${total()} 個，要剛好 ${def.n} 個。`);
    if (kept.some((k) => k.join() === c.join())) { board.say("頁頁：這跟剛剛那個是同一種，只是換個方向擺。堆一個長、寬、高不一樣的。"); return; }
    kept.push(c); onCharge?.(kept.length / 2);
    if (kept.length >= 2) return finish();
    mine.forEach((r) => r.fill(0)); order.length = 0;
    board.setTitle(`很好！一樣用 ${def.n} 個，再堆一個形狀不一樣的長方體。`);
  }
  const giveHint = () => {
    if (tries >= 6 && hints < 3) {
      hints = 3;
      if (copy) { say(3, "我們一起堆：一格一格照著疊。"); autoBuild(def.h); }
      else {
        // 挑一個還沒堆過的：[一排幾個, 幾排, 幾層]
        const [w, d, k] = (def.n === 12 ? [[3, 2, 2], [4, 3, 1]] : [[2, 2, 2], [4, 2, 1]]).find((c) => !kept.some((q) => q.join() === [...c].sort((p, r) => p - r).join()));
        say(3, `我們一起堆：一層 ${w * d} 個、疊 ${k} 層，就是 ${def.n} 個。`);
        autoBuild(mine.map((r, y) => r.map((_, x) => (x < w && y < d ? k : 0))));
      }
    } else if (tries >= 4 && hints < 2) { hints = 2; showNum = true; say(2, copy ? "我把左邊每一格疊了幾個寫在上面，照著疊。" : `先排滿一層（排成長方形），再往上疊一樣的。想想 ${def.n} 可以怎麼分：一層幾個、幾層？`); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, copy ? "一格一格對，看每一格疊了幾個。按「轉」可以從別的方向看。" : "長方體的每一層都一樣多。先排好一層，再一層一層往上疊。"); }
  };

  const title = copy ? "照左邊的樣子，在右邊堆出一樣的。點方塊或右邊的平面圖就疊一個，按「轉」換方向看。" : `用剛好 ${def.n} 個小方塊，堆出一個長方體（每一層都一樣）。`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "turn", label: "轉", gold: true, on: () => { view = (view + 1) % 4; turned = true; } }, "undo", { id: "clear", label: "重來", on: () => { mine.forEach((r) => r.fill(0)); order.length = 0; } }] });
  board.handle = false;
  board.onUndo = () => { const c = order.pop(); if (c) mine[c[1]][c[0]]--; return true; };
  const D = board.D, pick = new Int16Array(W * BH);

  // 換方向看：把格子 (x, y) 轉 view 次 90° → 畫面上的 (i, j)；i＋j 越大越靠近我們
  const rot = (x, y) => { let a = x, b = y, w = nx, hh = ny; for (let k = 0; k < view; k++) { [a, b] = [hh - 1 - b, a]; [w, hh] = [hh, w]; } return [a, b, w, hh]; };
  const RAMP = { tgt: [col("#c8fff0"), col("#58d0b8"), col("#2a9a8c"), col("#0e4a4a")], mine: [col("#fff0a8"), col("#f2c24a"), col("#c8922a"), col("#5a3a10")], base: [col("#4a4080"), col("#352c60")], bad: [col("#ffd0d0"), col("#ff7a7a"), col("#c84a4a"), col("#5a1a1a")] };
  // 畫一個方塊：上面（亮）、左面（中）、右面（暗）、邊線。id＞0 的話同時記在 pick 上（之後點得到）
  const cube = (cx, cy, [top, left, right, line], id) => {
    for (let dx = -HW; dx < HW; dx++) {
      const e = Math.round(HH * (1 - Math.abs(dx + 0.5) / HW)), X = cx + dx; if (X < 0 || X >= W) continue;
      for (let y = cy - e; y <= cy + e + CH; y++) {
        if (y < 0 || y >= BH) continue;
        const onTop = y <= cy + e, edge = y === cy - e || y === cy + e || y === cy + e + CH || dx === -HW || dx === HW - 1 || (!onTop && (dx === 0 || dx === -1));
        D[y * W + X] = edge ? line : onTop ? top : dx < 0 ? left : right;
        if (id) pick[y * W + X] = id;
      }
    }
  };
  const tile = (cx, cy, id) => { for (let dx = -HW; dx < HW; dx++) { const e = Math.round(HH * (1 - Math.abs(dx + 0.5) / HW)), X = cx + dx; if (X < 0 || X >= W) continue; for (let y = cy - e; y <= cy + e; y++) { if (y < 0 || y >= BH) continue; D[y * W + X] = y === cy - e || y === cy + e ? RAMP.base[0] : RAMP.base[1]; if (id) pick[y * W + X] = id; } } };
  // 畫一堆：ox, oy＝最後面那一格（畫面上 i＝0、j＝0）地面的位置
  const pile = (h, ox, oy, ramp, pickable, nums) => {
    const cells = [];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const [i, j] = rot(x, y); cells.push({ x, y, i, j }); }
    cells.sort((a, b) => a.i + a.j - (b.i + b.j));
    for (const c of cells) {
      const sx = ox + (c.i - c.j) * HW, sy = oy + (c.i + c.j) * HH, id = pickable ? 1 + c.y * nx + c.x : 0;
      tile(sx, sy, id);
      for (let k = 0; k < h[c.y][c.x]; k++) cube(sx, sy - CH - k * CH, ramp, id);
    }
    if (nums) for (const c of cells) if (h[c.y][c.x]) paintText(D, W, BH, h[c.y][c.x], ox + (c.i - c.j) * HW, oy + (c.i + c.j) * HH - h[c.y][c.x] * CH, RAMP.tgt[3]);
  };
  const oyBase = BH - 10 - (nx + ny - 2) * HH;
  // 從上面看的平面圖（跟著「轉」一起轉）：每一格寫著你疊了幾個；點它也可以疊——被擋在後面、點不到的格子用這個
  const MC = 11, MAPC = [col("#2c2658"), col("#7a6cc0"), col("#f2c24a"), col("#fff0a8"), col("#2a1b05")];
  const plan = (mx, my) => {
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const [i, j] = rot(x, y), x0 = mx + i * MC, y0 = my + j * MC, v = mine[y][x], id = 1 + y * nx + x;
      for (let yy = 0; yy < MC; yy++) for (let xx = 0; xx < MC; xx++) {
        const X = x0 + xx, Y = y0 + yy; if (X < 0 || Y < 0 || X >= W || Y >= BH) continue;
        D[Y * W + X] = xx === 0 || yy === 0 ? MAPC[1] : v ? MAPC[2] : MAPC[0]; pick[Y * W + X] = id;
      }
      if (v) paintText(D, W, BH, v, x0 + MC / 2 + 0.5, y0 + MC / 2 + 0.5, MAPC[4]);
    }
  };
  board.onDown = (x, y) => {
    const id = pick[Math.floor(y) * W + Math.floor(x)]; if (!id) return false;
    const cx = (id - 1) % nx, cy = Math.floor((id - 1) / nx);
    if (mine[cy][cx] >= def.max) { board.say(`頁頁：一格最多疊 ${def.max} 個。`); return true; }
    mine[cy][cx]++; order.push([cx, cy]); onCharge?.(Math.min(0.9, total() / def.n));
    return true;
  };
  const labelA = copy ? board.label("照這個", Wu * 0.24, 8, ".sub") : board.label(`要用 ${def.n} 個`, Wu * 0.22, 40);
  const labelB = board.label("", Wu * 0.72, 8, ".sub");
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    pick.fill(0);
    const bad = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    if (copy) pile(def.h, Math.round(Wu * 0.24), oyBase, RAMP.tgt, false, showNum);
    else kept.forEach((k, i) => paintText(D, W, BH, k.join("x"), Math.round(Wu * 0.22), 56 + i * 10, RAMP.tgt[0]));
    pile(mine, Math.round(Wu * (copy ? 0.72 : 0.62)), oyBase, bad ? RAMP.bad : doneT >= 0 && doneT < 0.2 ? [RAMP.tgt[0], RAMP.tgt[0], RAMP.tgt[0], RAMP.mine[3]] : RAMP.mine, true, false);
    { const [, , w, d] = rot(0, 0); plan(Math.round(Wu * (copy ? 0.72 : 0.62)) + (nx + ny) * HW / 2 + 12, Math.round(BH / 2 - (d * MC) / 2) + 6); void w; }
    const n = total(); if (labelB.dataset.n !== String(n)) { labelB.dataset.n = n; labelB.textContent = `你疊了 ${n} 個`; }
  };
  void labelA;
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.mine = mine; result.tap = (x, y) => { if (mine[y][x] < def.max) { mine[y][x]++; order.push([x, y]); } }; result.pickAt = (x, y) => pick[Math.floor(y) * W + Math.floor(x)];
  return result;
}
