// 時間線（課綱 N-4-13 日常生活的時間加減問題；四年級素養任務企劃書 第 7.2 節 ⑮，第 6 批）
//   一條時間線（6 小時長），每一大格 1 小時、一小格 10 分鐘。綠色的旗子是出發的時刻（固定），
//   拖金色的圓鈕往右走「經過的時間」，放在到達的時刻上。每走過 1 小時，線上面會多一個拱形，幫忙數。
//     1 同一個上午（或下午）裡的加法
//     2 跨過中午 12 點：到了之後再選「是下午幾點」（12 時制和 24 時制）
//     3 跨過半夜 12 點：到了之後再選「是哪一天的幾點」
//   故意放的陷阱：把 60 分當成 100 分進位；跨過半夜之後寫成 26 點；下午 1 點寫成 1 點（沒說上午下午）。
// 題目是程式自己出的。

import { openBoard, line, disc, text, poly, arc } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const hm = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h}:${String(mm).padStart(2, "0")}`; };
/** 幾點（12 時制的說法）：780 → 下午 1:00、1500（隔天 1:00）→ 凌晨 1:00 */
export const say12 = (m) => { const h = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, "0"); return h === 0 ? `半夜 12:${mm}` : h < 6 ? `凌晨 ${h}:${mm}` : h < 12 ? `上午 ${h}:${mm}` : h === 12 ? `中午 12:${mm}` : h < 18 ? `下午 ${h - 12}:${mm}` : `晚上 ${h - 12}:${mm}`; };
const dur = (d) => `${Math.floor(d / 60) ? `${Math.floor(d / 60)} 小時` : ""}${d % 60 ? ` ${d % 60} 分` : ""}`.trim();

export function makeTimeline(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];
  // 分鐘相加一定會超過 60（要進位），這才考得到 60 進位
  const m1 = pick([30, 40, 45, 50]), m2 = pick([20, 30, 35, 40, 45].filter((v) => v + m1 >= 60)), dh = int(1, 3);
  const h = level >= 3 ? int(20, 22) : level === 2 ? int(9, 11 - (dh > 2 ? 1 : 0)) : pick([7, 8, 13, 14, 15]);
  let start = h * 60 + m1, d = dh * 60 + m2;
  if (level === 2 && start + d < 12 * 60 + 10) d += 60;             // 第 2 級一定跨過中午
  if (level >= 3 && start + d < 24 * 60 + 10) d += 120;            // 第 3 級一定跨過半夜
  while (start + d > (Math.floor(start / 60) + 6) * 60 - 10) d -= 60;      // 時間線只畫 6 小時：到達的時刻要在線上
  return { type: "timeline", code: "N-4-13", level: Math.min(3, level), seed, start, dur: d, end: start + d };
}

export function runTimeline(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  const H0 = Math.floor(def.start / 60), SPAN = 6, X0 = 20, X1 = Wu - 13, PXM = (X1 - X0) / (SPAN * 60), LY = 88;       // 從出發那個整點開始、畫 6 小時
  const xOf = (m) => X0 + (m - H0 * 60) * PXM;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, asking = false, at = def.start, grab = false, badT = -1, showNow = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  let board;
  const sayP = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: def.level >= 2 ? 3 : 2, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起走：先走整數的小時，再走剩下的分鐘。"); board.locked = true; at = def.start; const go = () => { if (at >= def.end) { board.locked = false; return check(true); } at += at + 60 <= def.end ? 60 : 5; setTimeout(go, at % 60 === def.start % 60 ? 420 : 60); }; setTimeout(go, 700); }
    else if (tries >= 4 && hints < 2) { hints = 2; showNow = true; sayP(2, "我把你已經走了多久寫在圓鈕上面。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, `先走 ${Math.floor(def.dur / 60)} 小時（${Math.floor(def.dur / 60)} 個拱形），再走 ${def.dur % 60} 分。一小格是 10 分鐘，60 分鐘就是 1 小時。`); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    if (at === def.end) return def.level >= 2 ? ask() : finish();
    tries++; badT = board.time;
    const diff = at - def.end;
    // 把 60 分當成 100 分：分鐘直接相加沒有進位（例如 40＋35＝75 → 多走或少走了 40 分）
    if (Math.abs(diff) % 60 === 0) { traps.add("hour-miscount"); board.say("頁頁：分鐘對了，小時數不對。數數看有幾個拱形。"); }
    else if (Math.abs(diff) === 40) { traps.add("sixty-as-hundred"); board.say("頁頁：差一點。記得 60 分鐘就是 1 小時，不是 100 分鐘。"); }
    else { traps.add("minute-miscount"); board.say(`頁頁：${diff > 0 ? "走太遠了" : "還沒到"}。一小格是 10 分鐘，再數一次。`); }
    giveHint();
  }
  function ask() {
    asking = true;
    const e = def.end, right = e >= 1440 ? `隔天${say12(e)}` : say12(e);
    const wrongs = e >= 1440 ? [`當天 ${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`, `隔天${say12(e + 720)}`] : [say12(e - 720).replace("凌晨", "上午").replace("半夜", "上午"), `下午 ${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`];
    board.setTitle(e >= 1440 ? "到了！這是哪一天的幾點？" : `到了！時間線上寫 ${hm(e)}。平常我們會怎麼說？`);
    board.choices([right, ...wrongs].sort().map((v) => ({ label: v, value: v })), (v, btn) => {
      steps++;
      if (v === right) return finish();
      tries++; btn.disabled = true; traps.add(e >= 1440 ? (v.startsWith("當天") ? "past-24" : "am-pm") : "am-pm");
      if (++wrongPicks >= 2) { hints = 3; sayP(3, e >= 1440 ? `過了半夜 12 點就是隔天，重新從 0 點算：${hm(e)} 是${right}。` : `過了中午 12 點是下午：${Math.floor(e / 60)} − 12 ＝ ${Math.floor(e / 60) - 12}，所以是${right}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2800); }
      else { hints = Math.max(hints, 1); sayP(1, e >= 1440 ? "一天只有 24 小時。過了 24 點（半夜 12 點），就換成隔天、從 0 點開始。" : "13 點、14 點是 24 時制。換成平常的說法，要減 12、前面說「下午」。"); }
    });
    board.btns.classList.add("wide");
  }
  board = openBoard(host, { W, title: `${say12(def.start)}出發，經過 ${dur(def.dur)}。把金色圓鈕拖到「到達的時刻」。`, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "back", label: "回到出發", on: () => { at = def.start; } }] });
  board.handle = false;
  const set = (x) => { at = Math.max(def.start, Math.min((H0 + SPAN) * 60, Math.round((H0 * 60 + (x - X0) / PXM) / 5) * 5)); };
  board.onDown = (x, y) => { if (asking || y < LY - 40 || y > LY + 34) return false; grab = true; set(x); onCharge?.(0.4); return true; };
  board.onMove = (x) => { if (grab) set(x); };
  board.onUp = () => { grab = false; };
  board.demo([[xOf(def.start), LY], [xOf(def.start + 50), LY]]);
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    line(g, X0 - 6, LY, X1 + 4, LY, "#ffffff", 2.2);
    poly(g, [[0, -4.5], [8, 0], [0, 4.5]], X1 + 4, LY, "#ffffff");
    for (let m = H0 * 60; m <= (H0 + SPAN) * 60; m += 10) {
      const x = xOf(m), hour = m % 60 === 0, half = m % 30 === 0;
      line(g, x, LY - (hour ? 10 : half ? 6 : 3.5), x, LY + (hour ? 10 : half ? 6 : 3.5), "#ffffff", hour ? 2 : 0.9);
      if (hour) { const h = m / 60, next = h >= 24; text(g, next ? `${h - 24}` : `${h}`, x, LY + 19, next ? "#f08ab0" : h >= 12 ? "#ffd27a" : "#ffffff", 11); text(g, "點", x, LY + 30, "#b9aee6", 6, false); }
    }
    // 跨日、跨午的界線
    for (const [m, label, c] of [[720, "中午 12 點", "#ffd27a"], [1440, "半夜 12 點｜隔天", "#f08ab0"]]) if (m > H0 * 60 && m < (H0 + SPAN) * 60) { line(g, xOf(m), LY - 46, xOf(m), LY + 12, c, 1.4, [3, 2]); text(g, label, xOf(m), LY - 51, c, 7); }
    // 每走滿 1 小時一個拱形
    const whole = Math.floor((at - def.start) / 60);
    for (let k = 0; k < whole; k++) { const xa = xOf(def.start + k * 60), xb = xOf(def.start + (k + 1) * 60); arc(g, (xa + xb) / 2, LY, (xb - xa) / 2, 0, 180, "#fff0a8", 1.8); text(g, k + 1, (xa + xb) / 2, LY - (xb - xa) / 2 - 6, "#fff0a8", 8); }
    if (at > def.start + whole * 60) line(g, xOf(def.start + whole * 60), LY - 2.5, xOf(at), LY - 2.5, "#fff0a8", 3);
    // 出發的旗子
    const xs = xOf(def.start); line(g, xs, LY, xs, LY - 30, "#58d0b8", 2); poly(g, [[0, 0], [16, 5], [0, 10]], xs, LY - 31, "#58d0b8", "#0e4a4a", 1); text(g, "出發", xs + 2, LY - 39, "#c8fff0", 7);
    // 金色圓鈕
    const xk = xOf(at); disc(g, xk, LY, 10, flash ? "#ff7a7a" : grab ? "#fff0a8" : "#f2c24a", "#5a3a10", 1.6); line(g, xk - 4, LY, xk + 4, LY, "#5a3a10", 1.6); poly(g, [[4, -3], [7.5, 0], [4, 3]], xk, LY, "#5a3a10"); poly(g, [[-4, -3], [-7.5, 0], [-4, 3]], xk, LY, "#5a3a10");
    if (showNow || doneT >= 0) text(g, at > def.start ? `走了 ${dur(at - def.start)}` : "", Math.min(xk, Wu - 34), LY - 16, "#ffffff", 8);      // 圓鈕在最右邊時字往左收
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) disc(g, xk, LY, 15, "rgba(255,243,176,.5)");
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { xOf, LY }; result.state = () => ({ at, asking });
  return result;
}
