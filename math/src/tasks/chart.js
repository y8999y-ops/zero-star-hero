// 長條圖（課綱 D-4-1 長條圖與折線圖；四年級素養任務企劃書 第 7.2 節 ⑰，第 7 批）
//   左邊是「墨水怪出沒紀錄」（每一種幾隻），右邊是空的圖。手指在某一種怪的那一欄碰到哪一格，長條就長到那一格。
//     1 一格代表 1 隻：照紀錄把長條畫出來，再回答「最多的比最少的多幾隻」
//     2 一格代表 2 隻（刻度是 0、2、4…）
//     3 讀折線圖（課程手冊：四年級的折線圖只要報讀，自己畫是五年級）：圖已經畫好，直接在圖上點出「最多的那一天」和「變化最大的那一段」
//   故意放的陷阱：一格代表 2 的時候，還是把一格當 1（8 隻畫了 8 格）；讀圖時只數格子、不看刻度。
// 題目是程式自己出的（改寫成世界觀的「墨水怪出沒紀錄」，數字隨機）。

import { openBoard, rect, line, disc, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const MON = ["墨水滴", "塗鴉蝠", "亂針鐘", "碎晶蟲", "歪瓣花"], DAYS = ["一", "二", "三", "四", "五"];
const COLORS = ["#7a9cf0", "#b88af0", "#f2c24a", "#58d0b8", "#f08ab0"];

export function makeChart(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const sh = (a) => a.map((v) => [R(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  if (level >= 3) {
    // 折線圖：一格 1 隻，每天 1～8 隻；相鄰兩天的變化量都不一樣大（「變化最大」才有唯一的答案）
    for (let k = 0; k < 100; k++) {
      const v = DAYS.map(() => int(1, 8)), d = v.slice(1).map((x, i) => Math.abs(x - v[i]));
      if (new Set(d).size === d.length && Math.min(...d) > 0 && v.filter((x) => x === Math.max(...v)).length === 1) return { type: "chart", code: "D-4-1", level: 3, seed, mode: "line", unit: 1, labels: DAYS.map((x) => `星期${x}`), values: v };
    }
  }
  const unit = level === 2 ? 2 : 1, n = 4, vals = sh([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n).map((v) => v * unit);
  return { type: "chart", code: "D-4-1", level: Math.min(3, level), seed, mode: "bar", unit, labels: sh(MON).slice(0, n), values: vals };
}

export function runChart(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), n = def.values.length, isLine = def.mode === "line";
  const CX0 = 116, CW = Math.floor((Wu - CX0 - 6) / n), ROWS = 8, CELL = 11.5, BOT = 108, TOP = BOT - ROWS * CELL;      // 圖：左邊界、每一欄寬、幾格、一格高
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, asking = false, col = -1, badT = -1, ghost = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  const want = def.values.map((v) => v / def.unit);
  const mine = isLine ? [...want] : new Array(n).fill(0);            // 每一欄現在畫到第幾「格」（折線圖是畫好的）
  let stage = 0, picked = -1, seg = -1;          // 折線圖：0＝點最多的那一天、1＝點變化最大的那一段
  let board;
  const sayP = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: 2, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起畫：一欄一欄照紀錄畫。"); board.locked = true; let k = 0; const go = () => { if (k >= n) { board.locked = false; return check(true); } mine[k] = want[k]; k++; setTimeout(go, 350); }; setTimeout(go, 700); }
    else if (tries >= 4 && hints < 2) { hints = 2; ghost = true; sayP(2, "粉紅色的虛線是每一欄該畫到的地方。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, def.unit > 1 ? `看左邊的刻度：一格代表 ${def.unit} 隻。${def.unit * 3} 隻只要畫 3 格。` : "看左邊的刻度，把每一欄畫到跟紀錄上的數字一樣高。"); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    const wrong = mine.map((v, i) => v !== want[i]);
    if (!wrong.some(Boolean)) return ask();
    tries++; badT = board.time;
    if (def.unit > 1 && mine.some((v, i) => wrong[i] && v === Math.min(ROWS, def.values[i]))) { traps.add("cell-as-one"); board.say(`頁頁：一格是 ${def.unit} 隻，不是 1 隻。看左邊的刻度再畫一次。`); }
    else board.say(`頁頁：有 ${wrong.filter(Boolean).length} 欄跟紀錄不一樣（紅色的）。對照左邊的數字。`);
    giveHint();
  }
  function ask() {
    asking = true;
    if (isLine) {
      const d = def.values.slice(1).map((x, i) => Math.abs(x - def.values[i])), bi = d.indexOf(Math.max(...d)), lab = (i) => `${def.labels[i].slice(2)}→${def.labels[i + 1].slice(2)}`;
      // 錯的：線的位置最高的那一段（把「高」當成「變化大」）、變化最小的那一段
      const hi = def.values.slice(1).map((x, i) => x + def.values[i]), ti = hi.indexOf(Math.max(...hi)), si = d.indexOf(Math.min(...d));
      const opts = [...new Set([bi, ti, si, (bi + 1) % d.length])].slice(0, 3);
      board.setTitle("畫好了！哪兩天之間，數量變化最大（線最陡）？");
      board.choices(opts.sort().map((i) => ({ label: `星期${lab(i)}`, value: i })), (v, btn) => {
        steps++;
        if (v === bi) return finish();
        tries++; btn.disabled = true; traps.add(v === ti ? "high-not-steep" : "wrong-segment");
        if (++wrongPicks >= 2) { hints = 3; sayP(3, `看每一段線斜得多厲害：星期${lab(bi)}差了 ${d[bi]} 隻，最多。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2600); }
        else { hints = Math.max(hints, 1); sayP(1, "不是看線在哪裡最高，是看哪一段「斜得最厲害」——前後兩天差最多。"); }
      });
      board.btns.classList.add("wide");
      return;
    }
    const max = Math.max(...def.values), min = Math.min(...def.values), T = max - min;
    board.setTitle(`畫好了！最多的那一種，比最少的那一種多幾隻？`);
    const opts = [...new Set([T, def.unit > 1 ? T / def.unit : T + 1, max])].sort((a, b) => a - b);
    board.choices(opts.map((v) => ({ label: `${v} 隻`, value: v })), (v, btn) => {
      steps++;
      if (v === T) return finish();
      tries++; btn.disabled = true; traps.add(def.unit > 1 && v === T / def.unit ? "counted-cells" : v === max ? "max-not-difference" : "miscount");
      if (++wrongPicks >= 2) { hints = 3; sayP(3, `最多的是 ${max} 隻，最少的是 ${min} 隻，${max} − ${min} ＝ ${T}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2600); }
      else { hints = Math.max(hints, 1); sayP(1, def.unit > 1 && v === T / def.unit ? `那是差了幾「格」。一格是 ${def.unit} 隻。` : "「多幾隻」是兩個長條的差：用最多的減掉最少的。"); }
    });
  }
  const D = isLine ? def.values.slice(1).map((x, i) => Math.abs(x - def.values[i])) : [], bestSeg = D.indexOf(Math.max(...D)), bestDay = def.values.indexOf(Math.max(...def.values));
  const title = isLine ? "這是一個星期的紀錄。在圖上點一下「出現最多」的那一天。" : `照左邊的紀錄把長條畫出來：手指碰到哪一格，長條就長到那一格。${def.unit > 1 ? `（一格 ${def.unit} 隻）` : ""}`;
  board = openBoard(host, { W, title, buttons: isLine ? [] : [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "clear", label: "重來", on: () => mine.fill(0) }] });
  board.handle = false;
  if (isLine) {
    const lineHint = () => {
      if (tries >= 6 && hints < 3) { hints = 3; sayP(3, stage === 0 ? "最高的那一點就是最多的那一天。" : "線斜得最厲害的那一段，就是變化最大的。"); board.locked = true; setTimeout(() => { board.locked = false; if (stage === 0) { picked = bestDay; stage = 1; board.setTitle("再點一下：哪兩天之間，數量變化最大？（點那一段線）"); } else { seg = bestSeg; finish(); } }, 1600); }
      else if (tries >= 4 && hints < 2) { hints = 2; ghost = true; sayP(2, "我把每一天的數字寫在點的上面。"); }
      else if (tries >= 2 && hints < 1) { hints = 1; sayP(1, stage === 0 ? "點越高，代表那一天越多。對一下左邊的刻度。" : "不是看哪裡最高，是看哪一段線「斜得最厲害」——前後兩天差最多。"); }
    };
    board.onDown = (x, y) => {
      if (x < CX0 - 4 || x > CX0 + CW * n + 4 || y < TOP - 12 || y > BOT + 16) return false;
      steps++;
      if (stage === 0) {
        const c = Math.max(0, Math.min(n - 1, Math.floor((x - CX0) / CW)));
        if (c === bestDay) { picked = c; stage = 1; onCharge?.(0.5); board.setTitle("答對了！再點一下：哪兩天之間，數量變化最大？（點那一段線）"); }
        else { tries++; badT = board.time; picked = c; traps.add("wrong-max"); board.say("頁頁：這一天不是最多的。找最高的那一點。"); lineHint(); }
      } else {
        const k = Math.max(0, Math.min(n - 2, Math.round((x - CX0) / CW - 1)));
        if (k === bestSeg) { seg = k; return finish(), true; }
        tries++; badT = board.time; seg = k;
        const hi = def.values.slice(1).map((v, i) => v + def.values[i]);
        traps.add(k === hi.indexOf(Math.max(...hi)) ? "high-not-steep" : "wrong-segment");
        board.say(`頁頁：這一段差了 ${D[k]} 隻，還有差更多的。看哪一段線最陡。`); lineHint();
      }
      return true;
    };
  } else {
    const set = (x, y) => { const c = col >= 0 ? col : Math.floor((x - CX0) / CW); if (c < 0 || c >= n) return; col = c; mine[c] = Math.max(0, Math.min(ROWS, Math.round((BOT - y) / CELL))); };
    board.onDown = (x, y) => { if (asking || x < CX0 - 4 || x > CX0 + CW * n + 4 || y < TOP - 10) return false; col = -1; set(x, y); onCharge?.(0.4); return true; };
    board.onMove = (x, y) => { if (col >= 0) set(x, y); };
    board.onUp = () => { col = -1; };
    board.demo([[CX0 + CW * 0.5, BOT - 2], [CX0 + CW * 0.5, BOT - CELL * 3.5]]);
  }
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.6 && Math.floor(t * 12) % 2 === 0;
    // 左邊：紀錄表
    if (isLine) { text(g, "墨水怪", 54, 40, "#f1ecff", 10); text(g, "每天出現幾隻", 54, 54, "#f1ecff", 9); text(g, stage === 0 ? "① 點最多的那一天" : "② 點變化最大的那一段", 54, 80, "#fff0a8", 8); }
    else {
      g.beginPath(); g.roundRect(6, 16, 96, 16 + n * 17, 5); g.fillStyle = "#f1ecff"; g.fill(); g.strokeStyle = "#5b4a8a"; g.lineWidth = 1.4; g.stroke();
      text(g, "墨水怪出沒紀錄", 54, 24.5, "#2a1b05", 7.5);
      def.labels.forEach((lab, i) => { const y = 39 + i * 17; text(g, lab, 12, y, "#2a1b05", 9, true, "left"); text(g, `${def.values[i]} 隻`, 97, y, "#5a1a3a", 10, true, "right"); line(g, 10, y - 8.5, 98, y - 8.5, "rgba(91,74,138,.35)", 0.6); });
    }
    // 右邊：圖
    rect(g, CX0, TOP, CW * n, ROWS * CELL, "rgba(36,28,70,.7)");
    for (let r = 0; r <= ROWS; r++) { const y = BOT - r * CELL; line(g, CX0, y, CX0 + CW * n, y, r ? "rgba(154,140,224,.5)" : "#ffffff", r ? 0.7 : 2); text(g, r * def.unit, CX0 - 4, y, "#fff0a8", 8, true, "right"); }
    line(g, CX0, TOP - 4, CX0, BOT, "#ffffff", 2);
    text(g, "（隻）", CX0 - 6, TOP - 9, "#b9aee6", 6.5, false, "right");
    for (let i = 0; i < n; i++) {
      const x = CX0 + i * CW, cx = x + CW / 2, h = mine[i] * CELL, bad = flash && mine[i] !== want[i];
      if (i) line(g, x, TOP, x, BOT, "rgba(154,140,224,.25)", 0.6);
      if (!isLine) { if (h) rect(g, x + CW * 0.18, BOT - h, CW * 0.64, h, bad ? "#ff7a7a" : COLORS[i % 5], "#ffffff", 1.2); }
      if (ghost && !asking && !isLine) line(g, x + 3, BOT - want[i] * CELL, x + CW - 3, BOT - want[i] * CELL, "#ff8ab0", 1.6, [3, 2]);
      text(g, isLine ? def.labels[i].slice(2) : def.labels[i], cx, BOT + 9, "#ffffff", isLine ? 9 : 7.5);
    }
    if (isLine) {
      for (let i = 1; i < n; i++) { const on = seg === i - 1, c = on ? (seg === bestSeg && doneT >= 0 ? "#8ff0e0" : flash ? "#ff7a7a" : "#f2c24a") : "#f2c24a"; line(g, CX0 + (i - 0.5) * CW, BOT - mine[i - 1] * CELL, CX0 + (i + 0.5) * CW, BOT - mine[i] * CELL, c, on ? 4.5 : 2.4); }
      for (let i = 0; i < n; i++) {
        const x = CX0 + (i + 0.5) * CW, y = BOT - mine[i] * CELL, on = picked === i, good = on && i === bestDay && stage >= 1;
        disc(g, x, y, on ? 7.5 : 5.5, good ? "#8ff0e0" : on && flash ? "#ff7a7a" : "#f2c24a", "#5a3a10", 1.4);
        if (ghost) text(g, def.values[i], x, y - 11, "#ffffff", 8);
      }
    }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) rect(g, CX0, TOP, CW * n, ROWS * CELL, null, "#fff3b0", 2.5);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.mine = mine; result.geom = { CX0, CW, CELL, BOT }; result.want = want;
  return result;
}
