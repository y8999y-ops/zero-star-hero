// 分裝臺（課綱 N-4-3 兩步驟應用問題：乘除、連除；四年級素養任務企劃書 第 7.2 節 ⑨，第 5 批）
//   左邊一堆水晶果、中間是箱子、右邊是推車。
//     1、2 連除：「每箱裝 p 個、每車放 q 箱，N 個要幾車？」點那一堆果子＝裝一箱；點箱子＝推上一車。全部裝完再選算式。
//     3 連乘（反過來）：「k 車、每車 q 箱、每箱 p 個，一共幾個？」點推車＝把箱子卸下來；點箱子＝把果子倒出來。再選算式。
//   課程手冊寫的範圍：只處理整除；重概念、數字要小；題型有乘除、除乘、連除。
//   故意放的陷阱（選算式的時候）：該除的寫成乘；兩個數先加起來再除。
// 題目是程式自己出的。

import { openBoard, rect, disc, text, line } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

export function makePack(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const p = int(4, 6), q = level === 1 ? 2 : int(2, 3), k = level === 1 ? 2 : int(2, 3);
  return { type: "pack", code: "N-4-3", level: Math.min(3, level), seed, mode: level >= 3 ? "unpack" : "pack", p, q, k, n: p * q * k };
}

export function runPack(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), { p, q, k, n } = def, un = def.mode === "unpack";
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, asking = false, pulse = -1, pulseAt = "";
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  // 現在有幾個散的果子、幾個箱子（還沒上車的）、幾台裝好的車
  let items = un ? 0 : n, boxes = 0, carts = un ? k : 0;
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: (un ? k + q * k : (n / p) + k) + 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  // 三個區：果子、箱子、推車
  const ZX = [10, Math.round(Wu * 0.4), Math.round(Wu * 0.68)], ZW = [Math.round(Wu * 0.4) - 16, Math.round(Wu * 0.28) - 6, Wu - Math.round(Wu * 0.68) - 4], ZY = 18, ZH = 106;
  const zoneAt = (x, y) => (y < ZY - 4 || y > ZY + ZH + 4 ? -1 : ZX.findIndex((zx, i) => x >= zx - 2 && x <= zx + ZW[i] + 2));
  const flashZone = (i, msg) => { pulse = board.time; pulseAt = `bad${i}`; board.say("頁頁：" + msg); };
  const act = (z) => {
    if (asking) return;
    if (!un) {
      if (z === 0) { if (items < p) return flashZone(0, "果子都裝完了。"); items -= p; boxes++; steps++; pulse = board.time; pulseAt = "box"; }
      else if (z === 1 || z === 2) { if (boxes < q) return flashZone(1, items ? `一車要放 ${q} 箱，現在只有 ${boxes} 箱。先點左邊的果子繼續裝箱。` : `還不夠 ${q} 箱。`); boxes -= q; carts++; steps++; pulse = board.time; pulseAt = "cart"; }
      onCharge?.(0.3 + 0.5 * (carts / k));
      if (!items && !boxes) ask();
      else board.setTitle(items ? `每箱裝 ${p} 個、每車放 ${q} 箱。${n} 個要幾車？ 點果子＝裝一箱，點箱子＝推上車。` : `果子都裝箱了。點箱子，${q} 箱推上一車。`);
    } else {
      if (z === 2) { if (!carts) return flashZone(2, "車上的箱子都卸下來了。點箱子，把果子倒出來。"); carts--; boxes += q; steps++; pulse = board.time; pulseAt = "box"; }
      else if (z === 1 || z === 0) { if (!boxes) return flashZone(1, carts ? "先點右邊的推車，把箱子卸下來。" : "都倒出來了。"); boxes--; items += p; steps++; pulse = board.time; pulseAt = "item"; }
      onCharge?.(0.3 + 0.5 * (items / n));
      if (!carts && !boxes) ask();
    }
  };
  function ask() {
    asking = true;
    const right = un ? `${p} × ${q} × ${k}` : `${n} ÷ ${p} ÷ ${q}`;
    const wrongs = un ? [`${p} ＋ ${q} ＋ ${k}`, `${p} × ${q} ＋ ${k}`] : [`${n} ÷ ${p} × ${q}`, `${n} ÷ (${p} ＋ ${q})`];
    board.setTitle(un ? `都倒出來了，一共 ${n} 個。哪一個算式算得出來？` : `裝完了，一共 ${k} 車。哪一個算式算得出來？`);
    board.choices([right, ...wrongs].sort().map((v) => ({ label: v, value: v })), (v, btn) => {
      steps++;
      if (v === right) return finish();
      tries++; btn.disabled = true; traps.add(v.includes("＋") ? "added-instead" : "multiplied-instead-of-divided");
      if (++wrongPicks >= 2) { hints = 3; say(3, un ? `一箱 ${p} 個、一車 ${q} 箱是 ${p} × ${q} 個，${k} 車再乘 ${k}。` : `${n} 個每 ${p} 個一箱是 ${n} ÷ ${p}＝${n / p} 箱；${n / p} 箱每 ${q} 箱一車，再 ÷ ${q}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2800); }
      else { hints = Math.max(hints, 1); say(1, un ? "想想剛剛做的：一車有幾箱？一箱有幾個？一樣多的東西有好幾份，用乘的。" : "想想剛剛做的兩步：先把果子分成一箱一箱，再把箱子分成一車一車——兩次都是「分」。"); }
    });
    board.btns.classList.add("wide");
  }
  const title = un ? `有 ${k} 車，每車 ${q} 箱，每箱 ${p} 個。一共幾個？ 點推車＝卸下箱子，點箱子＝倒出果子。` : `每箱裝 ${p} 個、每車放 ${q} 箱。${n} 個要幾車？ 點果子＝裝一箱，點箱子＝推上車。`;
  board = openBoard(host, { W, title, buttons: [{ id: "all", label: un ? "全部倒出來" : "全部裝完", on: () => { for (let i = 0; i < 60 && !asking; i++) { if (!un) act(items >= p ? 0 : 1); else act(carts ? 2 : 1); } } }] });
  board.handle = false;
  board.onDown = (x, y) => { const z = zoneAt(x, y); if (z < 0) return false; act(z); return true; };
  board.demo([[un ? ZX[2] + ZW[2] / 2 : ZX[0] + ZW[0] / 2, ZY + ZH / 2]]);
  const NAMES = ["水晶果", "箱子", "推車"];
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, pop = pulse >= 0 && t - pulse < 0.35;
    ZX.forEach((zx, i) => {
      const bad = pop && pulseAt === `bad${i}`;
      rect(g, zx, ZY, ZW[i], ZH, bad ? "rgba(255,90,90,.3)" : "rgba(44,38,88,.7)", bad ? "#ff5a5a" : "#8a7cff", 1.4, [4, 3]);
      text(g, NAMES[i], zx + ZW[i] / 2, ZY - 8, "#d8d0ff", 8);
      if (i < 2) text(g, "→", zx + ZW[i] + 7, ZY + ZH / 2, "#fff0a8", 12);
    });
    // 果子：一排 p 個（一排剛好是一箱的量）
    { const per = p, gap = Math.min(11, (ZW[0] - 10) / per), rows = Math.ceil(items / per), gy = Math.min(11, (ZH - 12) / Math.max(1, Math.ceil(n / per)));
      for (let i = 0; i < items; i++) disc(g, ZX[0] + 8 + (i % per) * gap + gap / 2 - 2, ZY + 9 + Math.floor(i / per) * gy, Math.min(4.2, gap * 0.4), "#7ae0f0", "#1e5a7a", 0.8);
      text(g, `${items} 個`, ZX[0] + ZW[0] / 2, ZY + ZH - 7, "#ffffff", 9); void rows; }
    // 箱子：寫著裡面幾個
    { const per = Math.max(2, Math.floor((ZW[1] - 6) / 24));
      for (let i = 0; i < boxes; i++) { const x = ZX[1] + 5 + (i % per) * 24, y = ZY + 6 + Math.floor(i / per) * 22, big = pop && pulseAt === "box" && i === boxes - 1 ? 1.5 : 0; rect(g, x - big, y - big, 20 + big * 2, 18 + big * 2, "#c8922a", "#5a3a10", 1.2); line(g, x, y + 5, x + 20, y + 5, "#5a3a10", 1); text(g, p, x + 10, y + 12, "#2a1b05", 8); }
      text(g, `${boxes} 箱`, ZX[1] + ZW[1] / 2, ZY + ZH - 7, "#ffffff", 9); }
    // 推車：寫著幾箱
    { for (let i = 0; i < carts; i++) { const x = ZX[2] + 6, y = ZY + 6 + i * 27, w = ZW[2] - 12, big = pop && pulseAt === "cart" && i === carts - 1 ? 1.5 : 0; g.beginPath(); g.roundRect(x - big, y - big, w + big * 2, 17 + big * 2, 3); g.fillStyle = "#58d0b8"; g.fill(); g.strokeStyle = "#0e4a4a"; g.lineWidth = 1.2; g.stroke(); disc(g, x + 8, y + 19, 3.2, "#2a2050", "#ffffff", 0.8); disc(g, x + w - 8, y + 19, 3.2, "#2a2050", "#ffffff", 0.8); text(g, `${q} 箱`, x + w / 2, y + 9, "#0e2a2a", 8.5); }
      text(g, `${carts} 車`, ZX[2] + ZW[2] / 2, ZY + ZH - 7, "#ffffff", 9); }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) rect(g, ZX[0], ZY, ZX[2] + ZW[2] - ZX[0], ZH, null, "#fff3b0", 2.5);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { ZX, ZW, ZY, ZH }; result.state = () => ({ items, boxes, carts, asking });
  return result;
}
