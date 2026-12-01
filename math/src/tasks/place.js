// 位值盤（課綱 N-4-1 一億以內的數；四年級素養任務企劃書 第 7.2 節 ⑦，第 5 批）
//   八根柱子：千萬、百萬、十萬、萬｜千、百、十、個。每根柱子上有 9 顆珠子的位置——手指碰到第幾顆，那一位就是幾（碰到最下面＝0）。
//   下面一排即時顯示現在排出來的數字。
//     1 照國字（三千零五萬四千）排出這個數
//     2 「以萬為單位」的說法（405 萬 3020）排出這個數
//     3 兩個大數相加（30 萬 1200 ＋ 21 萬 300）：一樣的位值合在一起，排出答案
//   故意放的陷阱：中間有 0 的位數被漏掉（三千零五萬 排成 305 萬）；萬的右邊不足四位沒有補 0。
// 題目是程式自己出的。

import { openBoard, rect, line, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const DG = "零一二三四五六七八九", NAMES = ["千萬", "百萬", "十萬", "萬", "千", "百", "十", "個"];
// 四位以內的國字（3005 → 三千零五）
function four(n) {
  const ds = String(n).padStart(4, "0"), u = ["千", "百", "十", ""]; let s = "", z = false;
  for (let i = 0; i < 4; i++) { const d = +ds[i]; if (d) { if (z && s) s += "零"; s += DG[d] + u[i]; z = false; } else z = true; }
  return s.replace(/^一十/, "十");
}
/** 一億以內的數 → 國字（30054000 → 三千零五萬四千） */
export function zh(n) {
  const hi = Math.floor(n / 1e4), lo = n % 1e4; let s = hi ? four(hi) + "萬" : "";
  if (lo) s += (hi && lo < 1000 ? "零" : "") + four(lo);
  return s || "零";
}
/** 以萬為單位的說法（4053020 → 405 萬 3020） */
export const wan = (n) => { const hi = Math.floor(n / 1e4), lo = n % 1e4; return (hi ? `${hi} 萬` : "") + (lo ? `${hi ? " " : ""}${lo}` : "") || "0"; };

export function makePlace(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];
  // 一定有「中間的 0」：萬以上、萬以下各挑一種有 0 的樣子
  const hiZ = () => pick([int(1, 9) * 1000 + int(1, 9), int(1, 9) * 100 + int(1, 9), int(1, 9) * 1000 + int(1, 9) * 10, int(1, 9) * 100]);
  const loZ = () => pick([int(1, 9) * 1000, int(1, 9) * 1000 + int(1, 9) * 10, int(1, 9) * 100, int(1, 9) * 100 + int(1, 9), int(1, 9) * 10]);
  if (level >= 3) {
    // 不進位的加法：每一位加起來不超過 9
    const a = int(1, 5) * 100000 + int(0, 4) * 10000 + int(1, 4) * 1000 + int(1, 4) * 100, b = int(1, 4) * 100000 + int(1, 5) * 10000 + int(1, 5) * 100;
    return { type: "place", code: "N-4-1", level: 3, seed, mode: "add", a, b, target: a + b };
  }
  const target = hiZ() * 10000 + loZ();
  return { type: "place", code: "N-4-1", level, seed, mode: level === 2 ? "wan" : "read", target };
}

export function runPlace(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  const CW = Math.floor((Wu - 20) / 8), X0 = Math.round((Wu - CW * 8) / 2), TOP = 22, BEAD = 9.5, BOT = TOP + BEAD * 9;      // 柱子：上面 TOP、下面 BOT
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, badT = -1, col = -1, showNames = false;
  const result = new Promise((res) => (done = res));
  const digits = new Array(8).fill(0), value = () => Number(digits.join(""));
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) { hints = 3; say(3, "我們一起排：從最左邊的位數開始，一位一位對。"); board.locked = true; const want = String(def.target).padStart(8, "0"); let k = 0; const go = () => { if (k >= 8) { board.locked = false; return check(true); } digits[k] = +want[k]; k++; setTimeout(go, 220); }; setTimeout(go, 700); }
    else if (tries >= 4 && hints < 2) { hints = 2; showNames = true; say(2, "看每根柱子上面的名字：萬的左邊是十萬、百萬、千萬；萬的右邊要有千、百、十、個四位。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, def.mode === "add" ? "萬跟萬加、後面的跟後面的加：一樣的位值才可以合在一起。" : "沒有說到的位數要放 0（珠子拉到最下面）。先找到「萬」那一根柱子。"); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    const v = value();
    if (v === def.target) return finish();
    tries++; badT = board.time;
    const strip = (n) => String(n).replace(/0/g, "");
    if (strip(v) === strip(def.target)) { traps.add("missing-zero"); board.say("頁頁：數字都對了，可是位置不對。沒有說到的位數要留 0，不能跳過。"); }
    else if (def.mode === "add" && (v === def.a || v === def.b)) board.say("頁頁：這只是其中一個數。兩個數要合起來。");
    else board.say(`頁頁：你排的是「${zh(v)}」，跟題目不一樣喔。`);
    giveHint();
  }
  const title = def.mode === "add" ? `${wan(def.a)} ＋ ${wan(def.b)}：把答案排出來。` : def.mode === "wan" ? `排出「${wan(def.target)}」。手指碰到第幾顆珠子，那一位就是幾。` : `排出「${zh(def.target)}」。手指碰到第幾顆珠子，那一位就是幾。`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "clear", label: "重來", on: () => digits.fill(0) }] });
  board.handle = false;
  const set = (x, y) => { const c = Math.floor((x - X0) / CW); if (c < 0 || c > 7) return; col = c; digits[c] = Math.max(0, Math.min(9, Math.ceil((BOT - y) / BEAD))); };
  board.onDown = (x, y) => { if (x < X0 - 4 || x > X0 + CW * 8 + 4 || y < TOP - 10) return false; set(x, y); onCharge?.(0.4); return true; };
  board.onMove = (x, y) => { if (col >= 0) { const c = col; set(X0 + c * CW + 1, y); } };      // 拖的時候留在同一根柱子上
  board.onUp = () => { col = -1; };
  board.demo([[X0 + CW * 3.5, BOT + 2], [X0 + CW * 3.5, BOT - BEAD * 4.5]]);
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    for (let c = 0; c < 8; c++) {
      const x = X0 + c * CW, cx = x + CW / 2, wanSide = c < 4;
      rect(g, x + 1, TOP - 4, CW - 2, BOT - TOP + 8, wanSide ? "rgba(70,54,120,.55)" : "rgba(44,60,110,.55)");
      text(g, NAMES[c], cx, 10, showNames || c === 3 || c === 7 ? "#fff0a8" : "#d8d0ff", NAMES[c].length > 1 ? 8 : 9);
      line(g, cx, TOP, cx, BOT, "rgba(255,255,255,.35)", 1.4);
      for (let k = 1; k <= 9; k++) {
        const y = BOT - (k - 0.5) * BEAD, on = k <= digits[c];
        if (on) { g.beginPath(); g.roundRect(cx - CW * 0.36, y - BEAD * 0.42, CW * 0.72, BEAD * 0.84, 3.5); g.fillStyle = flash ? "#ff7a7a" : wanSide ? "#f2c24a" : "#58d0b8"; g.fill(); g.strokeStyle = "#2a1b05"; g.lineWidth = 0.8; g.stroke(); }
        else { g.beginPath(); g.roundRect(cx - CW * 0.36, y - BEAD * 0.42, CW * 0.72, BEAD * 0.84, 3.5); g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 0.8; g.stroke(); }          // 空的位置也畫出框：看得出可以碰哪裡
      }
      text(g, digits[c], cx, BOT + 13, digits[c] || digits.slice(0, c).some(Boolean) ? "#ffffff" : "#6a5ca8", 14);
    }
    // 萬和千中間一條粗線（四位一節）
    line(g, X0 + CW * 4, TOP - 6, X0 + CW * 4, BOT + 22, "#fff0a8", 1.6, [3, 2]);
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) rect(g, X0, TOP - 4, CW * 8, BOT - TOP + 8, null, "#fff3b0", 2.5);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.digits = digits; result.geom = { X0, CW, TOP, BEAD, BOT };
  return result;
}
