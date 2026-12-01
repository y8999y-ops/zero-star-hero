// 數字表（課綱 R-4-4 數量模式與推理 II；四年級素養任務企劃書 第 7.2 節 ⑰，第 7 批）
//   1 百數表：一個 2×2 的金色框，手指碰到哪一格，框就移到那裡。上面即時寫出兩條對角線各自相加是多少——
//     把框移到「對角相加＝指定的數」的地方（會發現兩條對角線加起來永遠一樣）
//   2 月曆：一個直的 1×3 的框。把框移到「三個數加起來＝指定的數」的地方（會發現直的相鄰差 7、三個數的和是中間那個數的 3 倍）
//   3 奇數偶數：六張算式卡（奇＋奇、奇＋偶、偶＋偶、奇×奇、奇×偶、偶×偶），拖進「答案是奇數」「答案是偶數」的框
//   課程手冊寫的範圍：以操作活動為主；百數表、月曆看橫向、縱向、斜向的關係；奇偶要說得出「為什麼一般都對」（兩個兩個一組）；
//     **不可以出現公式**——所以畫面只有數字和「你看到什麼」，提示用「往右一格多 1、往下一格多 10」這種說法。手冊這一條沒有列錯誤類型。
// 題目是程式自己出的。

import { openBoard, rect, line, text, poly } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

export function makePattern(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level >= 3) {
    const odd = () => int(5, 24) * 2 + 1, even = () => int(5, 24) * 2, o1 = () => int(1, 4) * 2 + 1, e1 = () => int(1, 4) * 2;
    const cards = [["oo+", `${odd()} ＋ ${odd()}`, false], ["oe+", `${odd()} ＋ ${even()}`, true], ["ee+", `${even()} ＋ ${even()}`, false], ["oo×", `${odd()} × ${o1()}`, true], ["oe×", `${odd()} × ${e1()}`, false], ["ee×", `${even()} × ${e1()}`, false]];
    return { type: "pattern", code: "R-4-4", level: 3, seed, mode: "parity", cards: cards.map(([kind, label, odd_]) => [R(), { kind, label, odd: odd_ }]).sort((a, b) => a[0] - b[0]).map((p) => p[1]) };
  }
  if (level === 2) {
    const off = int(0, 6), days = 30 + int(0, 1);          // 這個月 1 號是星期幾（0＝日）、有幾天
    const mids = []; for (let d = 8; d + 7 <= days; d++) if (d + 7 - 1 + off < 35) mids.push(d);          // 月曆只畫 5 排：三個數都要在畫面上
    const mid = mids[int(0, mids.length - 1)];
    return { type: "pattern", code: "R-4-4", level: 2, seed, mode: "calendar", off, days, target: mid * 3, mid };
  }
  const col = int(0, 8), row = int(0, 3), a = row * 10 + col + 1;
  return { type: "pattern", code: "R-4-4", level: 1, seed, mode: "hundred", target: a + a + 11, a };
}

export function runPattern(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, badT = -1, showSum = false, grab = false;
  const result = new Promise((res) => (done = res));
  let board;
  const sayP = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = (par) => { if (doneT >= 0) return; doneT = 0; board.locked = true; board.selected = null; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };

  if (def.mode === "parity") {
    // ── 奇數偶數：把算式卡拖進框 ──
    const top = 66, bot = 126, bw = Math.floor((Wu - 20) / 2), bins = [{ odd: true, x0: 6, label: "答案是奇數", sub: "兩個兩個一組，會剩 1 個" }, { odd: false, x0: 14 + bw, label: "答案是偶數", sub: "兩個兩個一組，剛好分完" }].map((b) => ({ ...b, x1: b.x0 + bw, items: [], bad: -1 }));
    board = openBoard(host, { W, title: "不用算出答案：想想看它是奇數還是偶數，把每一張卡拖進對的框。", buttons: [] });
    board.handle = false;
    for (const b of bins) { board.label(b.label, (b.x0 + b.x1) / 2, top - 6, b.odd ? ".a" : ".b"); board.label(b.sub, (b.x0 + b.x1) / 2, bot - 5, ".sub"); }
    const CWd = 32, CHd = 11, n = def.cards.length, RAMP = [["#5a3a10", "", "#f1ecff"]];
    const cards = def.cards.map((c, i) => board.add({ id: i, card: c, pts: [[-CWd, -CHd], [CWd, -CHd], [CWd, CHd], [-CWd, CHd]], u: 1, x: Math.round(((i % 3) + 0.5) * ((Wu - 8) / 3) + 4), y: 16 + Math.floor(i / 3) * 26, ramp: RAMP[0], canRot: false }));
    const layout = (b) => b.items.forEach((p, k) => { p.tx = k % 2 ? b.x1 - 5 - CWd : b.x0 + 5 + CWd; p.ty = top + 14 + Math.floor(k / 2) * 24; });
    const place = (p, b) => { p.bin = b; p.fixed = true; b.items.push(p); layout(b); onCharge?.(cards.filter((c) => c.bin).length / n); if (cards.every((c) => c.bin)) finish(n); };
    const giveHint = () => {
      if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起放：奇數有一個落單的。兩個落單的可以湊成一組。"); board.locked = true; const rest = cards.filter((c) => !c.bin); let k = 0; const go = () => { const p = rest[k++]; if (!p) return; place(p, bins[p.card.odd ? 0 : 1]); setTimeout(go, 500); }; setTimeout(go, 800); }
      else if (tries >= 4 && hints < 2) { hints = 2; showSum = true; sayP(2, "乘法是「同樣的數加好幾次」。奇數加偶數次：落單的可以兩兩湊對，就沒有落單了。"); }
      else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, "把數想成兩個兩個一組：偶數剛好分完，奇數會剩 1 個落單。兩個數合起來，落單的有幾個？"); }
    };
    board.onDrop = (p) => {
      const b = bins.find((q) => p.x >= q.x0 - 2 && p.x <= q.x1 + 2 && p.y >= top - 14);
      if (!b) { p.tx = p.home[0]; p.ty = p.home[1]; return; }
      steps++;
      if (b.odd === p.card.odd) return place(p, b);
      tries++; b.bad = board.time; p.tx = p.home[0]; p.ty = p.home[1]; traps.add(`parity-${p.card.kind}`); giveHint();
    };
    board.demo([[cards[0].x, cards[0].y], [cards[0].x + 6, 56]]);
    board.onDraw = (t, dt) => {
      if (doneT >= 0) doneT += dt;
      const g = board.g, drag = board.dragging();
      for (const b of bins) { const bad = b.bad >= 0 && t - b.bad < 0.5 && Math.floor(t * 12) % 2 === 0, over = drag && drag.x >= b.x0 && drag.x <= b.x1 && drag.y >= top - 14; rect(g, b.x0, top, b.x1 - b.x0, bot - top, bad ? "rgba(255,90,90,.35)" : over ? "rgba(255,255,255,.16)" : "rgba(44,38,88,.75)", bad ? "#ff5a5a" : b.odd ? "#f2c24a" : "#58d0b8", 1.6, doneT >= 0 ? null : [4, 3]); }
      for (const p of cards) { const y = p.y - (p.pop > 0 ? 1.5 : 0); poly(g, p.P, p.x, y, p.bin ? (p.card.odd ? "#fff0a8" : "#c8fff0") : "#f1ecff", p === board.selected ? "#f2c24a" : "#5b4a8a", p === board.selected ? 2.2 : 1.4); text(g, p.card.label, p.x, y + 0.5, "#2a1b05", 9.5); }
    };
    result.then(() => setTimeout(() => board.close(), 100));
    result.board = board; result.cards = cards; result.bins = bins.map((b) => ({ ...b, cy: (top + bot) / 2 }));
    return result;
  }

  // ── 百數表、月曆：移動框 ──
  const cal = def.mode === "calendar", COLS = cal ? 7 : 10, ROWS = 5, X0 = 8, CWd = Math.floor((Wu - 16) / COLS), TOP = cal ? 36 : 28, CHd = cal ? 17.5 : 19.5;
  const FW = cal ? 1 : 2, FH = cal ? 3 : 2;                   // 框：寬幾格、高幾格
  const valAt = (c, r) => (cal ? r * 7 + c - def.off + 1 : r * 10 + c + 1), valid = (c, r) => { const v = valAt(c, r); return cal ? v >= 1 && v <= def.days : v >= 1 && v <= 50; };
  let fc = cal ? 3 : 4, fr = cal ? 1 : 1;                    // 框的左上角在哪一格
  const okAt = (c, r) => { for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (c + x >= COLS || r + y >= ROWS || !valid(c + x, r + y)) return false; return true; };
  if (!okAt(fc, fr)) fr = 0;
  const nums = () => { const o = []; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) o.push(valAt(fc + x, fr + y)); return o; };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起移過去。"); board.locked = true; const [tc, tr] = cal ? [((def.mid - 7 - 1 + def.off) % 7 + 7) % 7, Math.floor((def.mid - 7 - 1 + def.off) / 7)] : [(def.a - 1) % 10, Math.floor((def.a - 1) / 10)]; const go = () => { if (fc === tc && fr === tr) { board.locked = false; return check(true); } if (fr !== tr) fr += Math.sign(tr - fr); else fc += Math.sign(tc - fc); setTimeout(go, 260); }; setTimeout(go, 700); }
    else if (tries >= 4 && hints < 2) { hints = 2; showSum = true; sayP(2, cal ? "我把三個數加起來是多少寫在上面。往下移一排，每個數都多 7。" : "看上面的和：框往右移一格，和多 2；往下移一格，和多 20。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, cal ? "月曆上，正下面的數比正上面的多 7（過了一個星期）。三個直的數：上面的少 7、下面的多 7。" : "百數表上，往右一格多 1、往下一格多 10。框裡的四個數是怎麼排的？"); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    const v = nums(), sum = cal ? v[0] + v[1] + v[2] : v[0] + v[3];
    if (sum === def.target) return finish(2);
    tries++; badT = board.time;
    board.say(`頁頁：${cal ? "這三個數加起來" : "對角相加"}是 ${sum}，${sum > def.target ? "太大了" : "太小了"}。${cal ? "" : sum > def.target ? "往左或往上移。" : "往右或往下移。"}`);
    giveHint();
  }
  const title = cal ? `把金色的框移到「三個數加起來是 ${def.target}」的地方。手指碰到哪一格，框就移到那裡。` : `把金色的框移到「對角相加是 ${def.target}」的地方。手指碰到哪一格，框就移到那裡。`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }] });
  board.handle = false;
  const set = (x, y) => { let c = Math.floor((x - X0) / CWd) - (FW > 1 ? 0 : 0), r = Math.floor((y - TOP) / CHd) - (FH === 3 ? 1 : 0); c = Math.max(0, Math.min(COLS - FW, c)); r = Math.max(0, Math.min(ROWS - FH, r)); if (okAt(c, r)) { fc = c; fr = r; } };
  board.onDown = (x, y) => { if (x < X0 - 4 || x > X0 + CWd * COLS + 4 || y < TOP - 6 || y > TOP + CHd * ROWS + 6) return false; grab = true; set(x, y); onCharge?.(0.4); return true; };
  board.onMove = (x, y) => { if (grab) set(x, y); };
  board.onUp = () => { grab = false; };
  board.demo([[X0 + (fc + 0.5) * CWd, TOP + (fr + 1) * CHd], [X0 + (fc + 2.5) * CWd, TOP + (fr + 1.6) * CHd]]);
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0, v = nums();
    // 上面一行：框裡的數怎麼加
    if (cal) { text(g, `${v[0]} ＋ ${v[1]} ＋ ${v[2]} ＝ ${showSum || doneT >= 0 ? v[0] + v[1] + v[2] : "？"}`, X0 + (CWd * COLS) / 2, 12, "#fff0a8", 11); WEEK.forEach((w, i) => text(g, w, X0 + (i + 0.5) * CWd, TOP - 7, i === 0 || i === 6 ? "#f08ab0" : "#d8d0ff", 8)); }
    else { text(g, `↘ ${v[0]} ＋ ${v[3]} ＝ ${v[0] + v[3]}`, X0 + CWd * 2.6, 13, "#fff0a8", 11); text(g, `↙ ${v[1]} ＋ ${v[2]} ＝ ${v[1] + v[2]}`, X0 + CWd * 7.4, 13, "#8ff0e0", 11); }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!valid(c, r)) continue;
      const x = X0 + c * CWd, y = TOP + r * CHd, inF = c >= fc && c < fc + FW && r >= fr && r < fr + FH;
      rect(g, x, y, CWd, CHd, inF ? (flash ? "#ff7a7a" : "#fff0a8") : "rgba(44,38,88,.75)", "rgba(154,140,224,.6)", 0.7);
      text(g, valAt(c, r), x + CWd / 2, y + CHd / 2 + 0.5, inF ? "#2a1b05" : "#ffffff", 11);
    }
    rect(g, X0 + fc * CWd, TOP + fr * CHd, FW * CWd, FH * CHd, null, doneT >= 0 ? "#8ff0e0" : "#f2c24a", 3);
    if (!cal) { const x = X0 + fc * CWd, y = TOP + fr * CHd; line(g, x + 5, y + 4, x + CWd * 2 - 5, y + CHd * 2 - 4, "rgba(90,58,16,.45)", 1.2, [2, 2]); line(g, x + CWd * 2 - 5, y + 4, x + 5, y + CHd * 2 - 4, "rgba(14,74,74,.45)", 1.2, [2, 2]); }
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { X0, CWd, TOP, CHd, COLS, FH }; result.state = () => ({ fc, fr, nums: nums() }); result.okAt = okAt;
  return result;
}
