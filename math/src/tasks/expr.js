// 算式拼卡（課綱 R-4-1 兩步驟問題併式、R-4-2 四則計算規律；四年級素養任務企劃書 第 7.2 節 ⑩，第 5 批）
//   一條算式排成卡片：數字卡、圓形的符號。**點你要先算的那個符號**，兩邊的數字就合成一張；一步一步算到剩一個數。一題三條算式。
//     1 沒有括號：先乘除後加減、一樣的由左往右
//     2 有括號：括號裡的先算
//     3 三個數相乘：可以把數字卡拖去換位置，找比較好算的順序（積不變）
//   課程手冊寫的範圍：限整數、除法限整除；最常見的錯是括號該加沒加（48 ÷ (3 ＋ 5) 當成 48 ÷ 3 ＋ 5）；
//     不做 a − (b − c) 去括號；不出現「交換律、結合律」這些名詞。
// 題目是程式自己出的。

import { openBoard, rect, disc, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const isOp = (t) => typeof t === "string" && "＋－×÷".includes(t), hi = (o) => o === "×" || o === "÷";
const calc = (a, o, b) => (o === "＋" ? a + b : o === "－" ? a - b : o === "×" ? a * b : a / b);

export function makeExpr(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];
  let list;
  if (level >= 3) list = [pick([[25, 7, 4], [4, 9, 25]]), pick([[5, 9, 2], [2, 7, 5], [5, 13, 2]]), pick([[125, 3, 8], [8, 7, 125], [50, 9, 2]])].map(([a, b, c]) => [a, "×", b, "×", c]);
  else if (level === 2) {
    const a = int(2, 6), b = int(2, 5), c = int(2, 5), d = int(3, 8), e = int(2, 4);
    list = [["(", a * 3, "＋", a * 2, ")", "÷", a], [d * 10, "－", "(", b * 3, "＋", c * 2, ")"], [(d + e) * b, "÷", "(", d, "＋", e, ")"]];
  } else {
    const a = int(3, 9), b = int(2, 6), c = int(2, 6), d = int(2, 5);
    list = [[a * 2, "＋", b, "×", c], [b * c * 3, "－", b * c, "＋", a], [a * b + 20, "－", b * c * d, "÷", d]];
  }
  return { type: "expr", code: level >= 3 ? "R-4-2" : "R-4-1", level: Math.min(3, level), seed, mode: level >= 3 ? "reorder" : level === 2 ? "parens" : "order", list };
}

// 這個符號現在可不可以先算。回傳 null＝可以；不然回傳為什麼不行
function whyNot(tok, i) {
  // 先找它在哪一個括號裡
  let depth = 0, d0 = 0; for (let k = 0; k < i; k++) { if (tok[k] === "(") depth++; if (tok[k] === ")") depth--; } d0 = depth;
  const maxDepth = (() => { let d = 0, m = 0; for (const t of tok) { if (t === "(") m = Math.max(m, ++d); if (t === ")") d--; } return m; })();
  if (d0 < maxDepth) return "parens";
  // 同一個括號裡的其他符號
  let s = i, e = i; while (s > 0 && tok[s - 1] !== "(") s--; while (e < tok.length - 1 && tok[e + 1] !== ")") e++;
  const ops = []; for (let k = s; k <= e; k++) if (isOp(tok[k])) ops.push(k);
  const all = (f) => ops.every((k) => f(tok[k]));
  if (all((o) => o === "×") || all((o) => o === "＋")) return null;                       // 全部是乘、或全部是加：先算哪個都一樣
  if (!hi(tok[i]) && ops.some((k) => hi(tok[k]))) return "muldiv-first";
  const left = ops.filter((k) => k < i && hi(tok[k]) === hi(tok[i]));
  return left.length ? "left-first" : null;
}

export function runExpr(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.93), CY = 70;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, qi = 0, tok = [...def.list[0]], badAt = -1, badT = -1, glow = false, nice = 0, drag = null, wait = false, firstStep = true;
  const result = new Promise((res) => (done = res));
  const total = def.list.reduce((n, l) => n + l.filter(isOp).length, 0);
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: total, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps], nice }), 900); };
  // 排版：每一張的位置
  const layout = () => {
    const w = tok.map((t) => (typeof t === "number" ? Math.max(40, String(t).length * 14 + 18) : isOp(t) ? 36 : 14)), gap = 5;
    const sum = w.reduce((a, b) => a + b, 0) + gap * (tok.length - 1); let x = (Wu - sum) / 2 + 4;
    return tok.map((t, i) => { const r = { t, i, x: x + w[i] / 2, w: w[i] }; x += w[i] + gap; return r; });
  };
  const MSG = { "muldiv-first": "有乘、有除的時候，要先算乘和除，再算加和減。", "left-first": "一樣是加減（或一樣是乘除）的時候，從左邊開始算。", parens: "有括號的時候，括號裡面的要先算。" };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) { hints = 3; say(3, "我們一起算：亮起來的符號先算。"); glow = true; }
    else if (tries >= 4 && hints < 2) { hints = 2; glow = true; say(2, "現在可以先算的符號會發亮。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, "順序是：括號裡面 → 乘和除 → 加和減；一樣的就從左到右。"); }
  };
  const tapOp = (i) => {
    steps++;
    const why = whyNot(tok, i);
    if (why) { tries++; badAt = i; badT = board.time; traps.add(why); board.say("頁頁：" + MSG[why]); return giveHint(); }
    const v = calc(tok[i - 1], tok[i], tok[i + 1]);
    if (def.mode === "reorder" && firstStep && v % 10 === 0) nice++;          // 先湊出整十、整百
    firstStep = false;
    tok.splice(i - 1, 3, v);
    // 括號裡只剩一個數：括號拿掉
    for (let k = 0; k < tok.length - 2; k++) if (tok[k] === "(" && tok[k + 2] === ")") tok.splice(k, 3, tok[k + 1]);
    onCharge?.((qi + 0.5) / def.list.length);
    if (tok.length === 1) {
      wait = true;
      setTimeout(() => { wait = false; qi++; if (qi >= def.list.length) return finish(); tok = [...def.list[qi]]; firstStep = true; board.setTitle(title()); }, 1100);
    }
  };
  const title = () => (def.mode === "reorder" ? `第 ${qi + 1}／${def.list.length} 條：點符號把它算完。可以把數字卡拖去換位置，找好算的順序。` : `第 ${qi + 1}／${def.list.length} 條：點你要「先算」的那個符號。`);
  board = openBoard(host, { W, title: title(), buttons: [] });
  board.handle = false;
  board.onDown = (x, y) => {
    if (wait || Math.abs(y - CY) > 32) return false;
    const L = layout(), h = L.find((r) => Math.abs(x - r.x) <= r.w / 2 + 3);
    if (!h) return false;
    if (isOp(h.t)) { tapOp(h.i); return true; }
    if (typeof h.t === "number" && def.mode === "reorder") { drag = { i: h.i, x, y }; return true; }
    if (typeof h.t === "number") board.say("頁頁：點中間圓圓的符號，不是數字。");
    return true;
  };
  board.onMove = (x, y) => { if (drag) { drag.x = x; drag.y = y; } };
  board.onUp = () => {
    if (!drag) return; const L = layout(), to = L.find((r) => typeof r.t === "number" && r.i !== drag.i && Math.abs(drag.x - r.x) <= r.w / 2 + 6);
    if (to) { [tok[drag.i], tok[to.i]] = [tok[to.i], tok[drag.i]]; steps++; }
    drag = null;
  };
  board.demo(() => { const L = layout().filter((r) => isOp(r.t)); return L.length ? [[(L[0].x + L[L.length - 1].x) / 2, CY + 38]] : null; });      // 手指點在符號的下面（示範「點一下」，不指出是哪一個）
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, L = layout();
    for (const r of L) {
      if (typeof r.t === "number") {
        const dragging = drag && drag.i === r.i, x = dragging ? drag.x : r.x, y = dragging ? drag.y : CY;
        g.beginPath(); g.roundRect(x - r.w / 2, y - 25, r.w, 50, 7); g.fillStyle = tok.length === 1 ? "#fff0a8" : "#f1ecff"; g.fill(); g.strokeStyle = dragging ? "#f2c24a" : "#5b4a8a"; g.lineWidth = dragging ? 2.4 : 1.6; g.stroke();
        text(g, r.t, x, y + 1, "#2a1b05", String(r.t).length > 3 ? 17 : 21);
      } else if (isOp(r.t)) {
        const bad = badAt === r.i && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0, ok = glow && !whyNot(tok, r.i), beat = 16 + (ok ? Math.sin(t * 6) * 1.5 : 0);
        disc(g, r.x, CY, beat, bad ? "#ff5a5a" : "#f2c24a", ok ? "#ffffff" : "#5a3a10", ok ? 2.4 : 1.6);
        text(g, r.t, r.x, CY + 0.5, "#2a1b05", 19);
      } else text(g, r.t, r.x, CY, "#fff0a8", 34, false);
    }
    if (tok.length === 1 && doneT < 0) text(g, "算完了！", Wu / 2, CY + 42, "#fff0a8", 11);
    for (let i = 0; i < def.list.length; i++) rect(g, Wu / 2 - def.list.length * 9 + i * 18 + 2, 12, 14, 5, i < qi ? "#58d0b8" : i === qi ? "#f2c24a" : "rgba(255,255,255,.25)");
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.layout = layout; result.state = () => ({ tok, qi }); result.whyNot = whyNot; result.CY = CY;
  return result;
}
