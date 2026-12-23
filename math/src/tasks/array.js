// 拆乘陣列（課綱 N-4-2 較大位數的乘除；四年級素養任務企劃書 第 7.2 節 ⑧，第 5 批）
//   一個長 × 寬的大長方形（23 × 14）。用手指劃一刀，把它切成好算的幾塊（切在整十的地方）；每一塊各自算，再合起來。
//     1 二位數 × 一位數（切一刀）
//     2 二位數 × 二位數（橫的、直的各切一刀，變成四塊）
//     3 數字比較大的二位數 × 二位數
//   劃橫的＝橫切、劃直的＝直切，靠近整十會吸過去；在切過的線上再劃一次＝把那一刀拿掉。
//   課程手冊寫的範圍：乘法從二位 × 二位開始，用位值說明直式的每一行為什麼合理。
//   故意放的陷阱：只算「十位 × 十位」和「個位 × 個位」，漏掉另外兩塊；十位乘出來忘了是幾十（把 8 和 12 直接寫在一起變成 812）。
// 題目是程式自己出的。

import { openBoard, rect, line, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

export function makeArray(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level === 1) { const a = int(1, 4) * 10 + int(2, 6), b = int(3, 6); return { type: "array", code: "N-4-2", level: 1, seed, a, b, target: a * b }; }
  const a = level >= 3 ? int(3, 5) * 10 + int(4, 8) : int(2, 3) * 10 + int(2, 5), b = level >= 3 ? int(2, 3) * 10 + int(4, 7) : 10 + int(2, 5);
  return { type: "array", code: "N-4-2", level: Math.min(3, level), seed, a, b, target: a * b };
}
// 好算的長度：只有一個不是 0 的數字（20、3、100）
const nice = (n) => /^[1-9]0*$/.test(String(n));

export function runArray(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), { a, b } = def;
  const S = Math.min((Wu - 46) / a, 98 / b), X0 = Math.round((Wu - a * S) / 2 + 8), Y0 = Math.round(20 + (98 - b * S) / 2);
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, asking = false, grab = null, prev = null, badT = -1, guide = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  const cuts = { v: [], h: [] };          // 直切（把長切開）、橫切（把寬切開）的位置
  const segs = (len, list) => { const p = [0, ...[...list].sort((x, y) => x - y), len]; return p.slice(1).map((v, i) => [p[i], v - p[i]]); };      // [開始, 長度]
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: (b >= 10 ? 2 : 1) + 2, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const tens = (n) => Math.floor(n / 10) * 10;
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) { hints = 3; say(3, "我們一起切：在整十的地方切。"); board.locked = true; setTimeout(() => { cuts.v = [tens(a)]; cuts.h = b >= 10 ? [tens(b)] : []; board.locked = false; check(true); }, 900); }
    else if (tries >= 4 && hints < 2) { hints = 2; guide = true; say(2, "粉紅色的虛線是好切的地方。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, `${a} 可以看成 ${tens(a)} 和 ${a % 10}。在 ${tens(a)} 的地方切一刀，兩塊就都好算。`); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    const all = [...segs(a, cuts.v), ...segs(b, cuts.h)].map((s) => s[1]);
    if (all.every(nice)) return ask();
    tries++; badT = board.time;
    board.say(`頁頁：還有一塊不好算（邊長是 ${all.find((n) => !nice(n))}）。切在整十的地方，每一塊就只要用九九乘法。`);
    giveHint();
  }
  function ask() {
    asking = true;
    const T = def.target, at = tens(a), ao = a % 10, bt = tens(b), bo = b % 10;
    board.setTitle(`每一塊都算出來了。${a} × ${b} 一共是多少？`);
    const wrongs = b < 10 ? [Number(`${(at / 10) * b}${ao * b}`), (at / 10) * b + ao * b] : [at * bt + ao * bo, a * bo + a * (bt / 10)];
    const opts = [...new Set([T, ...wrongs])].sort((x, y) => x - y);
    board.choices(opts.map((v) => ({ label: String(v), value: v })), (v, btn) => {
      steps++;
      if (v === T) return finish();
      tries++; btn.disabled = true;
      if (b >= 10 && v === at * bt + ao * bo) traps.add("missed-cross-parts");
      if (b < 10) traps.add(v === wrongs[0] ? "digits-side-by-side" : "forgot-tens");
      if (++wrongPicks >= 2) { hints = 3; say(3, `把每一塊加起來：${parts().map((p) => p.w * p.h).join(" ＋ ")} ＝ ${T}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2600); }
      else { hints = Math.max(hints, 1); say(1, b >= 10 && v === at * bt + ao * bo ? "只加了兩塊。一共有四塊，每一塊都要加進去。" : "把每一塊裡面寫的數全部加起來。"); }
    });
  }
  const parts = () => { const out = []; for (const [y, h] of segs(b, cuts.h)) for (const [x, w] of segs(a, cuts.v)) out.push({ x, y, w, h }); return out; };

  board = openBoard(host, { W, title: `${a} × ${b}：用手指劃一刀，把它切成好算的幾塊。切好按「好了」。`, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "clear", label: "重來", on: () => { cuts.v = []; cuts.h = []; } }] });
  board.handle = false;
  // 手指的位置 → 要切在哪裡（靠近整十會吸過去）
  const snap = (v, len) => { let n = Math.round(v); const t10 = Math.round(n / 10) * 10; if (Math.abs(n - t10) <= 2 && t10 > 0 && t10 < len) n = t10; return n; };
  const cutAt = (x0, y0, x1, y1) => {
    const moved = Math.hypot(x1 - x0, y1 - y0) > 6, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const horiz = moved ? Math.abs(x1 - x0) >= Math.abs(y1 - y0) : false;      // 只點一下＝直切
    return horiz ? { dir: "h", at: snap((my - Y0) / S, b) } : { dir: "v", at: snap((mx - X0) / S, a) };
  };
  const inside = (x, y) => x > X0 - 8 && x < X0 + a * S + 8 && y > Y0 - 8 && y < Y0 + b * S + 8;
  board.onDown = (x, y) => { if (asking || !inside(x, y)) return false; grab = { x0: x, y0: y, x, y }; prev = cutAt(x, y, x, y); return true; };
  board.onMove = (x, y) => { if (!grab) return; grab.x = x; grab.y = y; prev = cutAt(grab.x0, grab.y0, x, y); };
  board.onUp = () => {
    if (!grab) return; const c = cutAt(grab.x0, grab.y0, grab.x, grab.y), len = c.dir === "v" ? a : b; grab = null; prev = null;
    if (c.at <= 0 || c.at >= len) return;
    const list = cuts[c.dir], i = list.indexOf(c.at);
    if (i >= 0) list.splice(i, 1); else if (list.length < 3) list.push(c.at);          // 同一條線再劃一次＝拿掉
    steps++; onCharge?.(0.5);
  };
  const dx = Math.min(X0 + a * S + 14, Wu - 11);          // 長方形很寬的時候往左靠一點，手指才不會被按鈕蓋住
  board.demo([[dx, Y0 + 6], [dx, Y0 + Math.max(40, b * S - 6)]]);      // 示範在長方形外面劃（只示範手勢，不洩漏切在哪）
  const FILL = ["rgba(88,208,184,.8)", "rgba(240,138,176,.8)", "rgba(122,156,240,.8)", "rgba(242,194,74,.8)"];
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    const P = parts(), cols = segs(a, cuts.v).length;
    P.forEach((p, i) => {
      const x = X0 + p.x * S, y = Y0 + p.y * S, w = p.w * S, h = p.h * S, bad = !nice(p.w) || !nice(p.h);
      rect(g, x, y, w, h, flash && bad ? "rgba(255,90,90,.8)" : FILL[((i % cols) + Math.floor(i / cols) * 2) % 4], "#ffffff", 1.4);
      const big = Math.min(w, h) > 16;
      // 每一塊裡面寫「長 × 寬」；選答案的時候換成算出來的數
      text(g, asking || doneT >= 0 ? p.w * p.h : `${p.w}×${p.h}`, x + w / 2, y + h / 2, "#ffffff", big ? 10 : Math.max(5.5, Math.min(w, h) * 0.6));
    });
    rect(g, X0, Y0, a * S, b * S, null, "#ffffff", 2.2);
    // 邊上的長度
    for (const [x, w] of segs(a, cuts.v)) text(g, w, X0 + (x + w / 2) * S, Y0 - 7, "#fff0a8", 9);
    for (const [y, h] of segs(b, cuts.h)) text(g, h, X0 - 5, Y0 + (y + h / 2) * S, "#fff0a8", 9, true, "right");
    if (guide && !asking) { line(g, X0 + tens(a) * S, Y0 - 4, X0 + tens(a) * S, Y0 + b * S + 4, "#ff8ab0", 1.6, [4, 3]); if (b >= 10) line(g, X0 - 4, Y0 + tens(b) * S, X0 + a * S + 4, Y0 + tens(b) * S, "#ff8ab0", 1.6, [4, 3]); }
    if (prev) { if (prev.dir === "v") line(g, X0 + prev.at * S, Y0 - 6, X0 + prev.at * S, Y0 + b * S + 6, "#ffffff", 2.4, [5, 3]); else line(g, X0 - 6, Y0 + prev.at * S, X0 + a * S + 6, Y0 + prev.at * S, "#ffffff", 2.4, [5, 3]); }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) rect(g, X0 - 2, Y0 - 2, a * S + 4, b * S + 4, null, "#fff3b0", 2.5);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.cuts = cuts; result.geom = { X0, Y0, S };
  return result;
}
