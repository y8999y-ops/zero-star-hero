// 概數滑桿（課綱 N-4-4 對大數取概數；四年級素養任務企劃書 第 7.2 節 ⑭，第 6 批）
//   一段數線，兩頭是整千（或整萬），中間的小旗子是題目的數。把金色圓鈕拖到「取概數之後」的那一頭，按「好了」。一題三個數。
//     1 四捨五入（取到千位、萬位）
//     2 三種取法輪流出：四捨五入、無條件進入、無條件捨去
//     3 生活情境：看情況決定要往哪一頭（要全部裝得下 → 往上；只算裝滿的 → 往下）
//   課程手冊寫的範圍：配合一億以內的數；題目要指定取到哪一位；三種取法都要。手冊只說「四捨五入有時會出錯」，沒有細分錯誤類型。
//   故意放的陷阱：剛好是 5 的（3500）要進位；進入、捨去跟四捨五入搞混。
// 題目是程式自己出的。

import { openBoard, line, disc, text, poly, rect } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const METHOD = { round: "四捨五入", up: "無條件進入", down: "無條件捨去" };
const PLACE = { 1000: "千位", 10000: "萬位" };

export function makeRound(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];
  // 一個數：unit＝取到哪一位（1000、10000）；frac＝落在那一段的幾成（故意有靠近中間的）
  const num = (unit, f) => { const base = unit === 1000 ? int(2, 9) * 1000 + (R() < 0.4 ? int(1, 4) * 10000 : 0) : int(2, 9) * 10000; return { unit, lo: base, n: base + Math.round(f * 100) * (unit / 100) }; };
  const fr = () => pick([0.12, 0.28, 0.37, 0.46, 0.5, 0.54, 0.63, 0.81, 0.94]);
  let qs;
  if (level >= 3) {
    const a = num(1000, pick([0.12, 0.28, 0.37])), b = num(1000, pick([0.63, 0.81, 0.94])), c = num(10000, pick([0.28, 0.46]));
    qs = [
      { ...a, m: "up", story: `${a.n} 顆水晶果，每 1000 顆裝一箱，要全部裝得下。要準備幾顆的位子？` },
      { ...b, m: "down", story: `${b.n} 枚晶幣，每 1000 枚換一張券。能拿去換的是幾枚？` },
      { ...c, m: "round", story: `${c.n} 人來參觀。用四捨五入說「大約幾萬人」。` },
    ];
  } else if (level === 2) qs = [{ ...num(1000, fr()), m: "up" }, { ...num(1000, fr()), m: "down" }, { ...num(10000, pick([0.5, 0.46, 0.54, 0.63])), m: "round" }];
  else qs = [{ ...num(1000, pick([0.28, 0.37, 0.81])), m: "round" }, { ...num(1000, pick([0.5, 0.54, 0.46])), m: "round" }, { ...num(10000, fr()), m: "round" }];
  return { type: "round", code: "N-4-4", level: Math.min(3, level), seed, qs };
}
const answer = (q) => (q.m === "up" ? (q.n === q.lo ? q.lo : q.lo + q.unit) : q.m === "down" ? q.lo : q.n - q.lo >= q.unit / 2 ? q.lo + q.unit : q.lo);

export function runRound(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), X0 = 34, X1 = Wu - 26, LY = 92;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, qi = 0, pos = 0, grab = false, badT = -1, okT = -1, showDist = false, wait = false;
  const result = new Promise((res) => (done = res));
  const q = () => def.qs[Math.min(qi, def.qs.length - 1)], xOf = (v) => X0 + ((v - q().lo) / q().unit) * (X1 - X0);
  let board;
  const sayP = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: def.qs.length, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const title = () => { const c = q(); return c.story ? c.story : `第 ${qi + 1}／${def.qs.length} 個：${c.n} 用「${METHOD[c.m]}」取到${PLACE[c.unit]}。把金色圓鈕拖到答案那一頭。`; };
  const reset = () => { pos = q().n; };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起看：亮起來的那一頭就是答案。"); pos = answer(q()); wait = true; setTimeout(() => { wait = false; check(true); }, 1500); }
    else if (tries >= 4 && hints < 2) { hints = 2; showDist = true; sayP(2, "我把它離兩頭各多遠寫出來。四捨五入就是去比較近的那一頭；剛好在正中間算進位。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, "四捨五入：看下一位，0～4 捨去（往左）、5～9 進位（往右）。無條件進入：只要有多，就往右。無條件捨去：多的全部不要，往左。"); }
  };
  function check(auto = false) {
    if (wait && !auto) return;
    const c = q();
    if (pos !== c.lo && pos !== c.lo + c.unit) { board.say("頁頁：把圓鈕拖到左邊或右邊那一頭再按。"); return; }
    if (!auto) steps++;
    if (pos === answer(c)) {
      okT = board.time; wait = true; onCharge?.((qi + 1) / def.qs.length * 0.9);
      setTimeout(() => { wait = false; qi++; if (qi >= def.qs.length) return finish(); reset(); board.setTitle(title()); }, 1000);
      return;
    }
    tries++; badT = board.time;
    const r = c.n - c.lo >= c.unit / 2 ? c.lo + c.unit : c.lo;
    if (c.m === "round") { traps.add(c.n - c.lo === c.unit / 2 ? "half-rounds-up" : "round-wrong-side"); board.say(c.n - c.lo === c.unit / 2 ? "頁頁：剛好在正中間（下一位是 5），四捨五入要進位、往右。" : "頁頁：看看它離哪一頭比較近？"); }
    else if (pos === r) { traps.add(c.m === "up" ? "ceil-as-round" : "floor-as-round"); board.say(c.m === "up" ? `頁頁：這是四捨五入的答案。${c.story ? "想想看：少準備的話，會有裝不下的。" : "無條件進入是只要有多，就往右。"}` : `頁頁：這是四捨五入的答案。${c.story ? "想想看：還沒滿的那些不能換。" : "無條件捨去是多的全部不要，往左。"}`); }
    else { traps.add("wrong-direction"); board.say(c.m === "up" ? "頁頁：無條件進入是往大的那一頭。" : "頁頁：無條件捨去是往小的那一頭。"); }
    pos = c.n; giveHint();
  }
  board = openBoard(host, { W, title: "", buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }] });
  board.handle = false; reset(); board.setTitle(title());
  const set = (x) => { const c = q(), v = c.lo + ((x - X0) / (X1 - X0)) * c.unit; pos = Math.max(c.lo, Math.min(c.lo + c.unit, v)); };
  board.onDown = (x, y) => { if (wait || y < LY - 30 || y > LY + 34) return false; grab = true; set(x); return true; };
  board.onMove = (x) => { if (grab) set(x); };
  board.onUp = () => { if (!grab) return; grab = false; const c = q(); pos = pos - c.lo < c.unit / 2 ? c.lo : c.lo + c.unit; onCharge?.(0.3); };      // 放開：吸到比較近的那一頭（看圓鈕在哪，不是看題目的數）
  board.demo(() => (qi === 0 && !grab ? [[xOf(q().n), LY], [xOf(q().n) + 26, LY], [xOf(q().n) - 26, LY]] : null));
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, c = q(), flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0, good = okT >= 0 && t - okT < 1;
    line(g, X0, LY, X1, LY, "#ffffff", 2.4);
    for (let k = 0; k <= 10; k++) { const x = X0 + ((X1 - X0) * k) / 10, end = k === 0 || k === 10, mid = k === 5; line(g, x, LY - (end ? 12 : mid ? 9 : 5), x, LY + (end ? 12 : mid ? 9 : 5), mid ? "#ffd27a" : "#ffffff", end ? 2.4 : mid ? 1.8 : 1); }
    text(g, c.lo, X0, LY + 24, "#ffffff", 13); text(g, c.lo + c.unit, X1, LY + 24, "#ffffff", 13);
    text(g, c.lo + c.unit / 2, (X0 + X1) / 2, LY + 20, "#ffd27a", 8, false);
    // 題目的數：一面小旗子插在它的位置
    const xn = xOf(c.n);
    line(g, xn, LY, xn, LY - 36, "#58d0b8", 2);
    g.beginPath(); g.roundRect(xn - 22, LY - 54, 44, 18, 4); g.fillStyle = "#58d0b8"; g.fill(); g.strokeStyle = "#0e4a4a"; g.lineWidth = 1.2; g.stroke();
    text(g, c.n, xn, LY - 44.5, "#0e2a2a", 11);
    if (showDist) { text(g, `差 ${c.n - c.lo}`, (X0 + xn) / 2, LY - 12, "#fff0a8", 7); text(g, `差 ${c.lo + c.unit - c.n}`, (xn + X1) / 2, LY - 12, "#fff0a8", 7); }
    // 金色圓鈕
    const xk = xOf(pos), atEnd = pos === c.lo || pos === c.lo + c.unit;
    if (atEnd) { rect(g, xk - 24, LY + 14, 48, 20, null, good ? "#8ff0e0" : flash ? "#ff5a5a" : "#f2c24a", 2.2); }
    disc(g, xk, LY, 10.5, good ? "#8ff0e0" : flash ? "#ff7a7a" : grab ? "#fff0a8" : "#f2c24a", "#5a3a10", 1.6);
    poly(g, [[4, -3.2], [8, 0], [4, 3.2]], xk, LY, "#5a3a10"); poly(g, [[-4, -3.2], [-8, 0], [-4, 3.2]], xk, LY, "#5a3a10"); line(g, xk - 4, LY, xk + 4, LY, "#5a3a10", 1.6);
    for (let i = 0; i < def.qs.length; i++) rect(g, Wu / 2 - def.qs.length * 9 + i * 18 + 2, 8, 14, 5, i < qi ? "#58d0b8" : i === qi ? "#f2c24a" : "rgba(255,255,255,.25)");
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { X0, X1, LY }; result.state = () => ({ qi, pos, q: q(), answer: answer(q()) });
  return result;
}
