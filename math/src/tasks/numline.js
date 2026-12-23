// 數線（課綱 N-4-8 數線與分數、小數；四年級素養任務企劃書 第 7.2 節 ⑬，第 4 批）
//   一條已經等分好的數線，幾張數字卡。把每一張卡拖到數線上它的位置（靠近刻度會吸過去），全部放好按「好了」。
//     1 小數（一位）放到每格 0.1 的數線上
//     2 分數（分母 2、4，有帶分數）放到每格 4 分之 1 的數線上
//     3 分數（分母 2、5）和小數一起放到每格 0.1 的數線上——有的卡會落在同一點
//   課程手冊寫的範圍：小數只標到一位；分數的分母不大於 5，不同分母只用 2 和 4；數線都要事先等分好；
//     不要出兩個數太接近的題目（學生會混淆）；帶分數的整數部分對應數線上的整數。
//   故意放的陷阱：把分數當成兩個整數看（5 分之 3 放到 3.5 或 0.35 的地方）；帶分數只看分數部分、忘了整數。
// 題目是程式自己出的。

import { openBoard, poly, line, disc, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const F = (n, d, q = 0) => ({ label: q ? `${q} 又 ${d} 分之 ${n}` : `${d} 分之 ${n}`, v: q + n / d, n, d, q });
const Dc = (v) => ({ label: String(v), v });

export function makeNumline(level = 1, seed = Date.now()) {
  const R = rnd(seed), sh = (a) => a.map((v) => [R(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  if (level >= 3) {
    // 兩組「分數＝小數」的雙胞胎，兩組之間隔遠一點
    const pairs = [[F(1, 2), Dc(0.5)], [F(2, 5), Dc(0.4)], [F(4, 5), Dc(0.8)], [F(1, 2, 1), Dc(1.5)], [F(1, 5, 1), Dc(1.2)], [F(3, 5, 1), Dc(1.6)]];
    let a, b; do { [a, b] = sh(pairs); } while (Math.abs(a[0].v - b[0].v) < 0.35);
    return { type: "numline", code: "N-4-8", level: 3, seed, max: 2, parts: 10, cards: sh([...a, ...b]) };
  }
  if (level === 2) {
    const pool = sh([F(1, 2), F(3, 4), F(1, 4, 1), F(1, 2, 1), F(3, 4, 1), F(1, 4, 2), F(1, 2, 2), F(5, 4), F(1, 4)]), cards = [];
    for (const c of pool) if (cards.length < 4 && !cards.some((k) => Math.abs(k.v - c.v) < 0.49)) cards.push(c);
    return { type: "numline", code: "N-4-8", level: 2, seed, max: 3, parts: 4, cards };
  }
  const pool = sh([0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.3, 1.4, 1.6, 1.7, 1.8]), cards = [];
  for (const v of pool) if (cards.length < 4 && !cards.some((k) => Math.abs(k.v - v) < 0.29)) cards.push(Dc(v));
  return { type: "numline", code: "N-4-8", level: 1, seed, max: 2, parts: 10, cards };
}

export function runNumline(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  const X0 = 22, X1 = Wu - 16, LY = 104, N = def.max * def.parts, step = (X1 - X0) / N;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, showTicks = false;
  const result = new Promise((res) => (done = res));
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; board.selected = null; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: def.cards.length + 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const unit = def.parts === 10 ? "0.1" : `${def.parts} 分之 1`;
  board = openBoard(host, { W, title: `把每一張卡拖到數線上它的位置。數線上每一小格是 ${unit}。`, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, "reset"] });
  board.handle = false;
  const CW = 32, CHh = 13;
  const RAMPS = [["#5a3a10", "", "#f2c24a"], ["#0e4a4a", "", "#58d0b8"], ["#5a1a3a", "", "#f08ab0"], ["#1e2a6a", "", "#7a9cf0"]];
  const n = def.cards.length;
  const cards = def.cards.map((c, i) => board.add({ id: i, card: c, pts: [[-CW, -CHh], [CW, -CHh], [CW, CHh], [-CW, CHh]], u: 1, x: Math.round(((i + 0.5) / n) * (Wu - 20) + 10), y: 18, ramp: RAMPS[i % 4], canRot: false, tick: null, pad: 6 }));      // pad：卡片中心要拖得到最右邊的刻度
  // 同一個刻度上的卡往上疊。最左、最右的刻度：卡片往裡面收，整張都看得到（不會被右邊的按鈕蓋住、不會切到板子外面）
  const restack = () => { const by = new Map(); for (const p of cards) if (p.tick != null) { const k = by.get(p.tick) ?? 0; by.set(p.tick, k + 1); p.tx = Math.max(CW + 2, Math.min(Wu - CW - 2, X0 + p.tick * step)); p.ty = LY - 26 - k * 24; } };
  board.onDrop = (p) => {
    steps++;
    if (p.y > 40 && p.x > X0 - 12 && p.x < X1 + 12) { p.tick = Math.max(0, Math.min(N, Math.round((p.x - X0) / step))); p.on = true; }
    else { p.tick = null; p.on = false; p.tx = p.home[0]; p.ty = p.home[1]; }
    restack(); onCharge?.(cards.filter((c) => c.tick != null).length / n * 0.8);
  };
  board.onChange = (kind) => { if (kind === "reset" || kind === "undo") { for (const p of cards) p.tick = p.on ? p.tick : null; if (kind === "reset") for (const p of cards) p.tick = null; restack(); } };
  board.demo([[cards[0].x, 18], [cards[0].x, LY - 34]]);
  const giveHint = () => {
    if (tries >= 6 && hints < 3) { hints = 3; say(3, "我們一起放：從 0 開始，一格一格數過去。"); board.locked = true; let k = 0; const go = () => { const p = cards[k++]; if (!p) { board.locked = false; return finish(); } p.tick = Math.round(p.card.v * def.parts); p.on = true; restack(); setTimeout(go, 500); }; setTimeout(go, 800); }
    else if (tries >= 4 && hints < 2) { hints = 2; showTicks = true; say(2, "我把每一個刻度是多少寫在下面。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, def.parts === 10 ? (def.level >= 3 ? "1 切成 10 格，一格是 0.1，也是 10 分之 1。5 分之 1 是其中的 2 格。" : "0 到 1 切成 10 格，一格是 0.1。0.3 就是從 0 數 3 格。") : "0 到 1 切成 4 格，一格是 4 分之 1。帶分數先找到整數，再往右數。"); }
  };
  function check() {
    steps++;
    if (cards.some((p) => p.tick == null)) { board.say("頁頁：還有卡沒放到數線上。"); steps--; return; }
    const wrong = cards.filter((p) => Math.abs(p.tick / def.parts - p.card.v) > 0.001);
    if (!wrong.length) return finish();
    tries++;
    for (const p of wrong) {
      const at = p.tick / def.parts, c = p.card;
      // 把分數當成兩個整數（5 分之 3 → 3.5、0.35、5.3…）；帶分數忘了整數
      if (c.d && [c.n + c.d / 10, c.d + c.n / 10, c.n / 10, c.d / 10, c.n].some((v) => Math.abs(v - at) < 0.001)) traps.add("fraction-as-two-numbers");
      else if (c.q && Math.abs(at - c.n / c.d) < 0.001) traps.add("forgot-whole");
      else traps.add(`${c.label}@${at}`);
      p.tick = null; p.on = false; p.tx = p.home[0]; p.ty = p.home[1]; p.pop = 1;
    }
    restack();
    board.say(`頁頁：有 ${wrong.length} 張的位置不對，我放回上面了。${cards.length - wrong.length ? "其他的都對！" : ""}`);
    giveHint();
  }
  const tickLabel = (i) => { const w = Math.floor(i / def.parts), r = i % def.parts; return def.parts === 10 ? String(i / 10) : r ? (w ? `${w} 又 ${r}/${def.parts}` : `${r}/${def.parts}`) : String(w); };
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, drag = board.dragging();
    line(g, X0 - 8, LY, X1 + 8, LY, "#ffffff", 2);
    poly(g, [[0, -4], [7, 0], [0, 4]], X1 + 8, LY, "#ffffff");
    for (let i = 0; i <= N; i++) {
      const x = X0 + i * step, whole = i % def.parts === 0, half = def.parts === 10 && i % 5 === 0;
      line(g, x, LY - (whole ? 9 : half ? 6 : 4), x, LY + (whole ? 9 : half ? 6 : 4), "#ffffff", whole ? 2 : 1);
      if (whole) text(g, i / def.parts, x, LY + 17, "#ffffff", 10);
      else if (showTicks && (def.parts === 4 || i % 2 === 0 || true)) text(g, tickLabel(i), x, LY + (i % 2 ? 13 : 20), "#fff0a8", def.parts === 10 ? 5 : 5.5, false);
    }
    // 拖著卡的時候，最近的刻度亮起來
    if (drag && drag.y > 40) { const k = Math.max(0, Math.min(N, Math.round((drag.x - X0) / step))); disc(g, X0 + k * step, LY, 4, "#fff3b0"); }
    for (const p of cards) {
      const y = p.y - (p.pop > 0 ? 1.5 : 0);
      if (p.tick != null && drag !== p) { const tx = X0 + p.tick * step; line(g, Math.max(p.x - CW + 3, Math.min(p.x + CW - 3, tx)), y + CHh, tx, LY, p.ramp[2], 1.4); disc(g, tx, LY, 2.6, p.ramp[2], "#ffffff", 0.8); }
      poly(g, p.P, p.x, y, p.ramp[2], p === board.selected ? "#ffffff" : p.ramp[0], p === board.selected ? 2 : 1.4);
      text(g, p.card.label, p.x, y + 0.5, "#2a1b05", p.card.label.length > 6 ? 8 : p.card.label.length > 4 ? 9.5 : 12);
    }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) line(g, X0 - 8, LY, X1 + 8, LY, "#fff3b0", 4);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.cards = cards; result.geom = { X0, X1, LY, step };
  return result;
}
