// 畫線板（課綱 S-4-5 垂直與平行；四年級素養任務企劃書 第 7.2 節 ⑤，第 2 批）
//   一條金色的線、一把三角板。把三角板直角的一邊貼齊線（靠近會吸住），按「畫線」就沿著另一邊畫出垂直線。
//     1 金線是橫的：畫一條通過亮點的垂直線
//     2 金線是斜的：通過兩個亮點各畫一條垂直線（做完會看到兩條互相平行、距離到處一樣）
//     3 畫一條通過星星、跟金線平行的線（先畫垂直線，再靠著垂直線畫）
//   課程手冊寫的範圍：以操作為主；「垂直於同一條線的兩條線互相平行」「平行線之間的距離處處相等」靠觀察，不證明；垂足都落在線上。
//   故意放的陷阱：斜的線（學生以為平行、垂直一定是橫的直的）；三角板沒有貼齊就畫（看起來垂直、其實差幾度）。
// 題目是程式自己出的。

import { openBoard, shapePts, poly, drawPiece, line, disc } from "./board.js";

const RAD = Math.PI / 180;
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const TOOL = [[0, 0], [4, 0], [0, 2.6]];          // 三角板：第 0 個頂點是直角

/** 出一題。level 1～3。ang＝金線斜幾度（畫面上順時針）；pts＝亮點在線上的位置（離中間幾格）；q＝星星（沿線幾格、離線幾格） */
export function makeLines(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)];
  if (level >= 3) return { type: "lines", code: "S-4-5", level: 3, seed, ang: pick([15, -15]), pts: [], q: [pick([-42, 42]), 42] };
  if (level === 2) return { type: "lines", code: "S-4-5", level: 2, seed, ang: pick([15, -15, 30, -30]), pts: [-48, 42], q: null };
  return { type: "lines", code: "S-4-5", level: 1, seed, ang: 0, pts: [pick([-42, 0, 34])], q: null };
}

const cross = (ax, ay, bx, by) => ax * by - ay * bx;

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runLines(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), u = 13;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, ghost = null, badLine = null, toldNext = false;
  const result = new Promise((res) => (done = res));
  const bx = Math.round(Wu * 0.46), by = def.level >= 3 ? 98 : 84, bd = [Math.cos(def.ang * RAD), Math.sin(def.ang * RAD)];
  const base = { x: bx, y: by, dx: bd[0], dy: bd[1], kind: "base" };
  const lines = [base];
  const up = [bd[1], -bd[0]];                                // 金線「上面」那一側
  const goals = def.q ? [{ x: bx + bd[0] * def.q[0] + up[0] * def.q[1], y: by + bd[1] * def.q[0] + up[1] * def.q[1], star: true }] : def.pts.map((s) => ({ x: bx + bd[0] * s, y: by + bd[1] * s }));
  const par = def.level === 1 ? 1 : 2;
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };

  const passes = (L, g) => Math.abs(cross(g.x - L.x, g.y - L.y, L.dx, L.dy)) < 1.6;
  const isPar = (L, M) => Math.abs(cross(L.dx, L.dy, M.dx, M.dy)) < 0.02, isPerp = (L, M) => Math.abs(L.dx * M.dx + L.dy * M.dy) < 0.02;
  const drawn = () => lines.filter((L) => L.kind === "drawn");
  const hitGoal = (L, g) => passes(L, g) && (def.q ? isPar(L, base) : isPerp(L, base));
  const goalDone = (g) => drawn().some((L) => hitGoal(L, g));

  // 三角板現在的樣子：直角在哪裡、兩條直角邊各朝哪裡
  const pose = (p, x = p.tx, y = p.ty, ang = p.ang) => {
    const P = shapePts(TOOL, u, ang, false), n = (v) => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; };
    return { c: [x + P[0][0], y + P[0][1]], legs: [n([P[1][0] - P[0][0], P[1][1] - P[0][1]]), n([P[2][0] - P[0][0], P[2][1] - P[0][1]])], off: P[0] };
  };
  // 貼齊：直角邊跟某一條線同方向、而且夠近 → 吸到線上；再沿著線滑，另一條直角邊快要通過亮點時吸過去
  const snapTool = (p) => {
    const S = pose(p); let best = null;
    for (const L of lines) for (let k = 0; k < 2; k++) {
      if (Math.abs(cross(S.legs[k][0], S.legs[k][1], L.dx, L.dy)) > 0.02) continue;
      const d = cross(S.c[0] - L.x, S.c[1] - L.y, L.dx, L.dy);
      if (Math.abs(d) < 13 && (!best || Math.abs(d) < Math.abs(best.d))) best = { L, d, free: S.legs[1 - k] };
    }
    p.snap = null;
    if (!best) return;
    let cx = S.c[0] - best.d * best.L.dy, cy = S.c[1] + best.d * best.L.dx;
    for (const g of goals) { const s = (g.x - cx) * best.L.dx + (g.y - cy) * best.L.dy; if (Math.abs(s) < 11) { cx += s * best.L.dx; cy += s * best.L.dy; break; } }
    p.tx = cx - S.off[0]; p.ty = cy - S.off[1];
    p.snap = { L: best.L, free: best.free, c: [cx, cy] };
  };
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), def.level >= 2 ? 2100 : 900);
  };
  // 下一步該怎麼擺（提示、帶著做用）：回傳 { x, y, ang }
  const nextPose = () => {
    let c, dir;
    if (!def.q) { const g = goals.find((q) => !goalDone(q)); c = [g.x, g.y]; dir = bd; }
    else {
      const g = goals[0], M = drawn().find((L) => isPerp(L, base));
      if (!M) { const s = cross(g.x - bx, g.y - by, bd[0], bd[1]); c = [g.x - s * bd[1], g.y + s * bd[0]]; dir = bd; }        // 第一步：直角放在星星的正下方（垂足）
      else { const s = cross(g.x - M.x, g.y - M.y, M.dx, M.dy); c = [g.x - s * M.dy, g.y + s * M.dx]; dir = [M.dx, M.dy]; }      // 第二步：貼齊垂直線、滑到星星旁邊
    }
    const ang = Math.round(Math.atan2(dir[1], dir[0]) / RAD / 15) * 15, off = shapePts(TOOL, u, ang, false)[0];
    return { x: c[0] - off[0], y: c[1] - off[1], ang };
  };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) {
      hints = 3; say(3, "我們一起畫：三角板貼齊線、直角對準點，再畫。"); board.locked = true;
      const go = () => { if (doneT >= 0) return; const n = nextPose(); tool.ang = ((n.ang % 360) + 360) % 360; board.remask(tool); tool.tx = n.x; tool.ty = n.y; setTimeout(() => { snapTool(tool); draw(true); setTimeout(go, 900); }, 700); };
      setTimeout(go, 600);
    } else if (tries >= 4 && hints < 2) { hints = 2; ghost = true; say(2, "照著粉紅色的框擺三角板，再按「畫線」。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, def.q ? "先畫一條跟金線垂直的線；再把三角板貼齊那條新的線，滑到星星旁邊，畫第二條。" : "把三角板拖到金線上，直角的一邊貼齊金線（靠近會吸住），直角的尖尖對準亮點，再按「畫線」。"); }
  };
  function draw(auto = false) {
    const p = tool, S = pose(p);
    if (!p.snap) {
      // 沒有貼齊就畫：看起來垂直，其實不一定 → 這條線閃一下就消失
      tries++; traps.add("not-aligned"); badLine = { x: S.c[0], y: S.c[1], dx: S.legs[1][0], dy: S.legs[1][1], t: board.time };
      board.say("頁頁：三角板要先貼齊一條線（靠近會吸住），畫出來的才是垂直線。");
      return giveHint();
    }
    if (drawn().length >= 5) { board.say("頁頁：線太多了，按「復原」拿掉幾條。"); return; }
    const L = { x: p.snap.c[0], y: p.snap.c[1], dx: p.snap.free[0], dy: p.snap.free[1], kind: "drawn", born: board.time };
    const before = goals.filter(goalDone).length;
    lines.push(L); if (!auto) steps++;
    const now = goals.filter(goalDone).length;
    onCharge?.(now / goals.length);
    if (now === goals.length) return finish();
    if (now > before) { board.setTitle("很好！還有一個亮點。"); return; }
    if (def.q && isPerp(L, base)) { if (!toldNext) { toldNext = true; board.setTitle("這是一條垂直線。再靠著它，畫一條通過星星的線。"); } return; }
    if (auto) return;
    tries++; traps.add("missed-point");
    board.say(def.q ? "頁頁：這條線沒有通過星星。按「復原」，把三角板滑到星星旁邊再畫。" : "頁頁：這條是垂直線，可是沒有通過亮點。按「復原」再試一次。");
    giveHint();
  }

  const title = def.q ? "畫一條通過星星、跟金線平行的線。（三角板只能畫垂直線，想想看怎麼辦）" : def.level === 2 ? "通過兩個亮點，各畫一條跟金線垂直的線。金線是斜的，三角板要先轉。" : "把三角板貼齊金線，畫一條通過亮點、跟金線垂直的線。";
  board = openBoard(host, { W, title, buttons: [{ id: "draw", label: "畫線", gold: true, on: () => draw() }, "rot", "undo"] });
  board.rotStep = 15;
    const tool = board.add({ id: "tool", pts: TOOL, u, x: Math.round(Wu * 0.84), y: 30, ramp: ["#0e4a4a", "#2a9a8c", "#58d0b8", "#c8fff0"] });
  board.selected = tool;
  board.demo([[tool.x, tool.y], [tool.x - 46, tool.y + 34]]);
  board.onDragMove = (p) => { p.snap = null; };
  board.onDrop = (p) => snapTool(p);
  board.onChange = (kind, p) => { if (kind === "rot" || kind === "undo") snapTool(tool); board.selected = tool; };
  board.onUndo = () => { const i = lines.findLastIndex((L) => L.kind === "drawn"); if (i < 0) return false; lines.splice(i, 1); return true; };

  const K = { base: "#f2c24a", line: "#ffffff", ok: "#8ff0e0", bad: "#ff5a5a", hint: "#ff8ab0", goal: "#fff3b0", dk: "#2a2050" };
  // 一條線畫到板子的邊
  const span = (g, L, c, lw = 1.6, dash = null) => line(g, L.x - L.dx * 600, L.y - L.dy * 600, L.x + L.dx * 600, L.y + L.dy * 600, c, lw, dash);
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g;
    span(g, base, K.base, 3);
    for (const L of drawn()) span(g, L, goals.some((q) => hitGoal(L, q)) ? K.ok : K.line, 2);
    if (badLine && t - badLine.t < 0.7) { if (Math.floor(t * 12) % 2 === 0) span(g, badLine, K.bad, 2, [4, 3]); } else badLine = null;
    // 亮點、星星
    for (const q of goals) {
      const on = goalDone(q), r = on ? 3.5 : 3.5 + (Math.floor(t * 3) % 2), c = on ? K.ok : K.goal;
      if (q.star) { line(g, q.x - 8, q.y, q.x + 8, q.y, c, 1.6); line(g, q.x, q.y - 8, q.x, q.y + 8, c, 1.6); }
      disc(g, q.x, q.y, r, c, K.dk, 1.2);
    }
    // 做完：量三個地方，兩條平行線之間一樣寬（粉紅色的短線一條一條出現）
    if (doneT >= 0.3 && def.level >= 2) {
      const A = def.q ? base : drawn().find((L) => hitGoal(L, goals[0])), Bn = def.q ? drawn().find((L) => hitGoal(L, goals[0])) : drawn().find((L) => hitGoal(L, goals[1]));
      if (A && Bn) for (let k = 0; k < 3; k++) if (doneT > 0.3 + k * 0.35) {
        const s = (k - 1) * 30 + (def.q ? 0 : -8), x = A.x + A.dx * s, y = A.y + A.dy * s, d = cross(x - Bn.x, y - Bn.y, Bn.dx, Bn.dy);
        line(g, x, y, x - d * Bn.dy, y + d * Bn.dx, K.hint, 2.6);
      }
    }
    if (ghost && doneT < 0 && Math.floor(t * 3) % 2 === 0) { const n = nextPose(); poly(g, shapePts(TOOL, u, n.ang), n.x, n.y, null, K.hint, 1.8, [3, 2]); }
    // 三角板：半透明，看得到底下的線；貼齊了外框變白
    drawPiece(g, tool, tool.ramp, { alpha: 0.8, stroke: tool.snap && doneT < 0 ? "#ffffff" : tool.ramp[0], lw: tool.snap ? 2.2 : 1.4 });
    // 直角的記號
    const S = pose(tool, tool.x, tool.y);
    const e1 = [S.legs[0][0] * 6, S.legs[0][1] * 6], e2 = [S.legs[1][0] * 6, S.legs[1][1] * 6];
    line(g, S.c[0] + e1[0], S.c[1] + e1[1], S.c[0] + e1[0] + e2[0], S.c[1] + e1[1] + e2[1], K.dk, 1.2);
    line(g, S.c[0] + e2[0], S.c[1] + e2[1], S.c[0] + e1[0] + e2[0], S.c[1] + e1[1] + e2[1], K.dk, 1.2);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.tool = tool; result.lines = lines; result.goals = goals; result.nextPose = nextPose;
  return result;
}
