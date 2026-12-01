// 百格板（課綱 N-4-7 二位小數；四年級素養任務企劃書 第 7.2 節 ⑫，第 4 批）
//   10×10 的格子，一整塊是 1：一直條是 0.1、一小格是 0.01。手指劃過去就塗色；點格子上面的箭頭一次塗一整條。
//     1 塗出一個二位小數（例如 0.37）
//     2 左邊塗 0.6、右邊塗 0.60，發現一樣大
//     3 加法：第一個數已經塗好，把第二個數接著塗上去（會滿出來到第二塊），再選答案
//   故意放的陷阱（課程手冊列的常見錯誤）：0.6＋0.75 小數點沒對齊算成 0.81；0.6 和 0.60 以為不一樣大；把 0.07 塗成 7 條。
// 題目是程式自己出的。

import { openBoard, rect, line, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const C = 10, GY = 20;          // 一小格 10 格寬；板子上面留一排箭頭
const dec = (n) => String(n / 100);          // 37 → 0.37、60 → 0.6、135 → 1.35
const two = (n) => (n / 100).toFixed(2);

/** 出一題。數字都用「幾個 0.01」記（37＝0.37） */
export function makeHundred(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level >= 3) { const a = int(7, 9) * 10, b = int(3, 4) * 10 + 5; return { type: "hundred", code: "N-4-7", level: 3, seed, mode: "add", a, b, target: a + b }; }
  if (level === 2) { const t = int(3, 8) * 10; return { type: "hundred", code: "N-4-7", level: 2, seed, mode: "same", target: t }; }
  return { type: "hundred", code: "N-4-7", level: 1, seed, mode: "paint", target: int(1, 6) * 10 + int(2, 9) };
}

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runHundred(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, showCount = false, badT = -1, asking = false, mode = 1, lastCell = null;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  // 兩塊板子：cells[b][i]＝0 沒塗、1 題目先塗好的、2 自己塗的。格子的順序：一直條一直條排（i＝直條 × 10＋第幾格，由上往下）
  const cells = [new Uint8Array(100), new Uint8Array(100)];
  const gx = [Math.round(Wu * 0.5 - 108), Math.round(Wu * 0.5 + 8)];
  if (def.mode === "add") for (let i = 0; i < def.a; i++) cells[0][i] = 1;
  const count = (b, v = 2) => cells[b].reduce((n, c) => n + (c === v ? 1 : 0), 0);
  let board;
  const say = (lv, text_) => { board.say("頁頁：" + text_); onHint?.(lv, text_); };
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par: def.mode === "add" ? 2 : 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const bad = (trap, text_) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + text_); giveHint(); };
  const autoFill = (b, n, from = 0) => { let k = 0; for (let i = from; i < 100 && k < n; i++) if (cells[b][i] === 0) { cells[b][i] = 2; k++; } return k; };
  function giveHint() {
    if (asking) return;
    if (tries >= 6 && hints < 3) {
      hints = 3; say(3, "我們一起塗：一直條是 0.1，一小格是 0.01。"); board.locked = true;
      for (const c of cells) for (let i = 0; i < 100; i++) if (c[i] === 2) c[i] = 0;
      setTimeout(() => {
        if (def.mode === "add") { const k = autoFill(0, def.b, 0); autoFill(1, def.b - k); }
        else { autoFill(0, def.target); if (def.mode === "same") autoFill(1, def.target); }
        board.locked = false; check(true);
      }, 900);
    } else if (tries >= 4 && hints < 2) { hints = 2; showCount = true; say(2, "我把你塗了幾格寫在下面。一直條有 10 格。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, def.mode === "add" ? `${two(def.b)} 是 ${Math.floor(def.b / 10)} 條再多 ${def.b % 10} 格。手指碰到哪一格，就塗到那一格。` : `${two(def.target)} 是 ${Math.floor(def.target / 10)} 條${def.target % 10 ? `再多 ${def.target % 10} 格` : ""}。手指碰到哪一格，就塗到那一格。`); }
  }
  function check(auto = false) {
    if (!auto) steps++;
    const n0 = count(0), n1 = count(1);
    if (def.mode === "paint") {
      if (n0 === def.target) return finish();
      const tens = Math.floor(def.target / 10), ones = def.target % 10;
      if (n0 === ones * 10 + tens || n0 === (tens + ones) * 10) return bad("place-value", `${two(def.target)} 的 ${tens} 是 ${tens} 條、${ones} 是 ${ones} 小格。看看哪個是條、哪個是格。`);
      return bad(null, `還不是 ${two(def.target)}。${n0 > def.target ? "塗太多了" : "還不夠"}，再數數看。`);
    }
    if (def.mode === "same") {
      if (n0 === def.target && n1 === def.target) return finish();
      if (n1 === def.target / 10 || n0 === def.target / 10) return bad("zero-changes-size", `0.${def.target / 10} 是 ${def.target / 10} 條，不是 ${def.target / 10} 小格。`);
      return bad(null, n0 !== def.target ? `左邊還不是 ${dec(def.target)}。` : `右邊還不是 ${two(def.target)}。${two(def.target)} 是 ${def.target} 小格。`);
    }
    if (n0 + n1 !== def.b) return bad(null, `要再塗上 ${two(def.b)}（${def.b} 小格），現在塗了 ${n0 + n1} 格。`);
    if (count(0, 0) > 0 && n1 > 0) return bad("not-packed", "先把左邊那一塊塗滿，滿了才換右邊，這樣才看得出一共多少。");
    ask();
  }
  // 加法：塗好之後選答案
  function ask() {
    asking = true;
    board.setTitle(`${dec(def.a)} ＋ ${two(def.b)} 是多少？（左邊滿了是 1）`);
    const T = def.target, wrong = (def.a / 10 + def.b) / 100;          // 小數點沒對齊：6＋75＝81 → 0.81
    const opts = [...new Set([two(T), wrong.toFixed(2), (T / 10).toFixed(1)])];
    board.choices(opts.sort().map((v) => ({ label: v, value: v })), (v, btn) => {
      steps++;
      if (v === two(T)) return finish();
      tries++; btn.disabled = true;
      if (v === wrong.toFixed(2)) traps.add("misaligned-point");
      if (++wrongPicks >= 2) { hints = 3; say(3, `左邊滿滿一塊是 1，右邊還有 ${T - 100} 格是 ${two(T - 100)}，合起來是 ${two(T)}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2400); }
      else { hints = Math.max(hints, 1); say(1, v === wrong.toFixed(2) ? `${dec(def.a)} 是 ${def.a / 10} 條，不是 ${def.a / 10} 格。條和條加、格和格加。` : "數數看：滿滿一塊是 1，再加上右邊塗的格子。"); }
    });
  }

  const title = def.mode === "add" ? `綠色的是 ${dec(def.a)}。再塗上 ${two(def.b)}：手指碰到哪一格，就塗到那一格。` : def.mode === "same" ? `左邊塗出 ${dec(def.target)}，右邊塗出 ${two(def.target)}：手指碰到哪一格，就塗到那一格。` : `塗出 ${two(def.target)}：手指碰到哪一格，就塗到那一格。（一整塊是 1）`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "clear", label: "重來", on: () => { for (const c of cells) for (let i = 0; i < 100; i++) if (c[i] === 2) c[i] = 0; } }] });
  board.handle = false;
  const nb = def.mode === "paint" ? 1 : 2;
  if (nb === 1) gx[0] = Math.round(Wu * 0.5 - 50);
  // 2026-12-01 使用者：操作要很直觀 → 「塗到手指的地方」：碰到哪一格，就從左上角一條一條塗到那一格。
  //   0.37 只要碰一下第 4 條的第 7 格；手指移到板子左邊外面＝全部擦掉
  const at = (x, y) => {
    for (let b = 0; b < nb; b++) {
      if (x < gx[b] - 12 || x > gx[b] + 106 || y < GY - 8 || y > GY + 108) continue;
      if (x < gx[b]) return { b, i: -1 };
      return { b, i: Math.min(9, Math.floor((x - gx[b]) / C)) * 10 + Math.max(0, Math.min(9, Math.floor((y - GY) / C))) };
    }
    return null;
  };
  const fillTo = (h) => {
    if (!h) return;
    if (def.mode === "add") { const idx = h.b * 100 + h.i; for (let k = def.a; k < 200; k++) cells[Math.floor(k / 100)][k % 100] = k <= idx ? 2 : 0; }
    else for (let k = 0; k < 100; k++) cells[h.b][k] = k <= h.i ? 2 : 0;
  };
  board.onDown = (x, y) => { if (asking) return false; const h = at(x, y); if (!h) return false; fillTo(h); lastCell = h; onCharge?.(0.5); return true; };
  board.onMove = (x, y) => { if (lastCell) fillTo(at(x, y)); };
  board.onUp = () => { lastCell = null; };
  { const b0 = def.mode === "add" ? 0 : 0, c0 = def.mode === "add" ? def.a / 10 : 0; board.demo([[gx[b0] + c0 * C + 5, GY + 6], [gx[b0] + c0 * C + 5, GY + 94], [gx[b0] + c0 * C + 15, GY + 30]]); }

  const COL = ["rgba(36,28,70,.75)", "#58d0b8", "#f2c24a"];
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flashBad = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    for (let b = 0; b < nb; b++) {
      const x0 = gx[b];
      for (let i = 0; i < 100; i++) { const v = cells[b][i]; rect(g, x0 + Math.floor(i / 10) * C, GY + (i % 10) * C, C, C, v === 2 && flashBad ? "#ff7a7a" : COL[v]); }
      for (let k = 0; k <= 10; k++) { line(g, x0 + k * C, GY, x0 + k * C, GY + 100, k % 10 ? "rgba(154,140,224,.55)" : "#ffffff", k % 10 ? 0.6 : 1.6); line(g, x0, GY + k * C, x0 + 100, GY + k * C, k % 10 ? "rgba(154,140,224,.55)" : "#ffffff", k % 10 ? 0.6 : 1.6); }
      if (showCount || asking || doneT >= 0) text(g, `${count(b) + count(b, 1)} 格`, x0 + 50, GY + 105, "#fff0a8", 7);
      if (def.mode === "same") text(g, b ? two(def.target) : dec(def.target), x0 - 4, GY - 8, "#ffffff", 8, true, "right");
    }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) for (let b = 0; b < nb; b++) rect(g, gx[b] - 1, GY - 1, 102, 102, null, "#fff3b0", 2.5);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.cells = cells; result.gx = gx; result.geom = { C, GY };
  return result;
}
