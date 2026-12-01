// 量角盤（課綱 N-4-10／S-4-1 角度「度」、S-4-2 旋轉角；四年級素養任務企劃書 第 7.2 節 ②，第 2 批）
//   三種玩法（三個難度）：
//     1 做角：量角器已經放好，把指針轉到指定的度數
//     2 量角：把量角器拖到角上、中心對準頂點，再選這個角是幾度（角的開口有時朝左，要從另一邊量）
//     3 旋轉角：鐘面上的指針，從亮線開始順時針或逆時針轉指定的度數
//   課程手冊寫的範圍：量角器要從左右兩邊都量過；多經驗 30、45、60、90、120、135、150、180、360；
//     旋轉角不超過 360°、題目一定要寫明順時針或逆時針。
//   故意放的陷阱（手冊列的常見錯誤）：量角器內外兩圈讀錯圈；順時針、逆時針弄反。
// 題目是程式自己出的。

import { openBoard, paintLine, paintDisc, paintArc, paintText, col, BH } from "./board.js";

const RAD = Math.PI / 180;
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

/** 出一題。level：1 做角、2 量角、3 旋轉角 */
export function makeAngle(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)];
  if (level >= 3) return { type: "angle", code: "S-4-2", level: 3, seed, mode: "turn", target: pick([90, 180, 270, 60, 120, 150, 210, 240, 300]), cw: R() < 0.5 };
  const target = pick([30, 45, 60, 120, 135, 150, 40, 50, 70, 110, 130, 140]);
  if (level === 2) return { type: "angle", code: "N-4-10", level: 2, seed, mode: "measure", target, left: R() < 0.6 };      // 開口朝左的多一點：這才要從另一邊量
  return { type: "angle", code: "N-4-10", level: 1, seed, mode: "make", target };
}

const C = {
  body: col("#35507a", 150), rim: col("#bfe0ff"), tick: col("#e8f4ff"), outer: col("#ffe08a"), inner: col("#8ff0e0"),
  base: col("#f2c24a"), ray: col("#ffffff"), raydk: col("#2a2050"), ok: col("#ffffff"), hint: col("#ff8ab0"), cw: col("#ffb060"), ccw: col("#8fd0ff"), dim: col("#6a5ca8"),
};
const PR = 62;        // 量角器的半徑（格）

/** 畫一個量角器（半圓），中心在 (px, py)。外圈：0 在左邊；內圈：0 在右邊 */
function drawProtractor(D, W, px, py, glow = null) {
  for (let y = -PR; y <= 0; y++) for (let x = -PR; x <= PR; x++) {
    const d2 = x * x + y * y; if (d2 > PR * PR) continue;
    const X = px + x, Y = py + y; if (X < 0 || Y < 0 || X >= W || Y >= BH) continue;
    D[Y * W + X] = d2 > (PR - 1.2) * (PR - 1.2) || y === 0 ? C.rim : C.body;
  }
  for (let a = 0; a <= 180; a += 5) {
    const len = a % 30 === 0 ? 7 : a % 10 === 0 ? 5 : 2, c = Math.cos(a * RAD), s = Math.sin(a * RAD);
    paintLine(D, W, BH, px + c * (PR - 2), py - s * (PR - 2), px + c * (PR - 2 - len), py - s * (PR - 2 - len), C.tick);
  }
  for (let a = 0; a <= 180; a += 30) {
    const c = Math.cos(a * RAD), s = Math.sin(a * RAD);
    paintText(D, W, BH, 180 - a, px + c * (PR - 15), py - s * (PR - 15) - (a === 0 || a === 180 ? 4 : 0), C.outer);
    paintText(D, W, BH, a, px + c * (PR - 29), py - s * (PR - 29) - (a === 0 || a === 180 ? 4 : 0), C.inner);
  }
  // 提示：把要讀的那一圈從 0 描到那條邊
  if (glow) paintArc(D, W, BH, px, py, glow.outer ? PR - 9 : PR - 23, glow.from, glow.to, C.hint);
  paintDisc(D, W, BH, px, py, 1, C.ok);
}
const ray = (D, W, x, y, a, len, c, thick = 2) => paintLine(D, W, BH, x, y, x + Math.cos(a * RAD) * len, y - Math.sin(a * RAD) * len, c, 0, 0, thick);

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runAngle(host, def, { W, onHint, onCharge } = {}) {
  const T = def.target, t0 = performance.now(), traps = new Set();
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, glow = null;
  const result = new Promise((res) => (done = res));
  const Wu = W * 0.79;
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par: 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const flashRing = (x, y) => { if (doneT >= 0 && doneT < 0.6) paintArc(board.D, W, BH, x, y, 8 + doneT * 90, 0, 360, doneT < 0.2 ? C.ok : C.base, 2); };

  if (def.mode === "make") {
    // ── 做角：量角器放好了，底邊朝右；拖指針 ──
    const vx = Math.round(Wu * 0.5), vy = 88;
    let ang = 0, wrongT = -1;
    const check = () => {
      steps++;
      if (ang === T) return finish();
      tries++; wrongT = board.time;
      if (ang === 180 - T) traps.add("wrong-scale");
      if (tries >= 6 && hints < 3) { hints = 3; say(3, `我們一起轉：從右邊的 0 開始，順著內圈數到 ${T}。`); board.locked = true; const go = () => { ang += Math.sign(T - ang) * 5; if (ang === T) finish(); else setTimeout(go, 60); }; setTimeout(go, 700); }
      else if (tries >= 4 && hints < 2) { hints = 2; glow = { outer: false, from: 0, to: T }; say(2, "粉紅色的弧線就是要轉到的地方。底下的金線指著右邊的 0，所以讀內圈。"); }
      else if (tries >= 2 && hints < 1) { hints = 1; say(1, "量角器有兩圈數字。金色的底線指著哪一圈的 0，就順著那一圈數。"); }
      else board.say(ang === 180 - T ? "頁頁：咦，這是另一圈的數字喔。看看 0 是從哪一邊開始的。" : "頁頁：還差一點，再對一次刻度。");
    };
    board = openBoard(host, { W, title: `把白色的指針轉到 ${T}°，轉好按「好了」。`, buttons: [{ id: "ok", label: "好了", gold: true, on: check }] });
    const set = (x, y) => { const a = Math.atan2(vy - y, x - vx) / RAD; ang = Math.max(0, Math.min(180, Math.round((a < -90 ? 180 : Math.max(0, a)) / 5) * 5)); };
    board.onDown = (x, y) => { if (Math.hypot(x - vx, y - vy) > PR + 26) return false; set(x, y); return true; };
    board.onMove = set;
    board.onDraw = (t, dt) => {
      const D = board.D; if (doneT >= 0) doneT += dt;
      drawProtractor(D, W, vx, vy, glow);
      ray(D, W, vx, vy, 0, PR + 14, C.base);
      const bad = wrongT >= 0 && t - wrongT < 0.5 && Math.floor(t * 12) % 2 === 0;
      ray(D, W, vx, vy, ang, PR + 14, bad ? C.hint : C.ray);
      const hx = vx + Math.cos(ang * RAD) * (PR + 14), hy = vy - Math.sin(ang * RAD) * (PR + 14);
      paintDisc(D, W, BH, hx, hy, 4, C.raydk); paintDisc(D, W, BH, hx, hy, 3, doneT >= 0 ? C.ok : C.base);      // 指針頭上的握把
      paintDisc(D, W, BH, vx, vy, 2, C.ok);
      flashRing(vx, vy);
    };
  } else if (def.mode === "measure") {
    // ── 量角：拖量角器去對準頂點，再選幾度 ──
    const vx = Math.round(Wu * (def.left ? 0.6 : 0.36)), vy = 88, baseA = def.left ? 180 : 0, otherA = def.left ? 180 - T : T;
    let px = Math.round(Wu * (def.left ? 0.2 : 0.74)), py = 78, aligned = false, grab = null;
    const near = [T + 10, T - 10].filter((v) => v > 0 && v < 180 && v !== 180 - T && v !== 90);
    const opts = [T, 180 - T, near[def.seed % near.length]].sort((a, b) => a - b);
    const pick = (v) => {
      if (!aligned) { board.say("頁頁：先把量角器的中心對準角的頂點（尖尖的地方）。"); return; }
      steps++;
      if (v === T) return finish();
      tries++; board.buttons[`c${v}`].disabled = true;
      if (v === 180 - T) traps.add("wrong-scale");
      glow = { outer: def.left, from: baseA, to: otherA };
      if (tries >= 2) { hints = 3; say(3, `從金線指著的 0 開始，順著粉紅色的弧線數過去，是 ${T}°。`); board.locked = true; setTimeout(finish, 1800); }
      else { hints = 1; say(1, `金色的底線指著${def.left ? "左" : "右"}邊的 0，所以要讀${def.left ? "外" : "內"}圈。順著粉紅色的弧線數數看。`); }
    };
    board = openBoard(host, { W, title: "把量角器拖到角上，中心對準頂點。這個角是幾度？", buttons: opts.map((v) => ({ id: `c${v}`, label: `${v}°`, gold: true, on: () => pick(v) })) });
    board.btns.classList.add("col");
    board.onDown = (x, y) => { if (Math.hypot(x - px, y - py) > PR + 6 || y > py + 10) return false; grab = [px - x, py - y]; aligned = false; return true; };
    board.onMove = (x, y) => { px = Math.round(Math.max(10, Math.min(W - 10, x + grab[0]))); py = Math.round(Math.max(30, Math.min(BH - 2, y + grab[1]))); if (Math.hypot(px - vx, py - vy) < 7) { px = vx; py = vy; } };
    board.onUp = () => { if (Math.hypot(px - vx, py - vy) < 14) { px = vx; py = vy; aligned = true; onCharge?.(0.5); } };
    board.onDraw = (t, dt) => {
      const D = board.D; if (doneT >= 0) doneT += dt;
      drawProtractor(D, W, px, py, aligned ? glow : null);
      ray(D, W, vx, vy, baseA, PR + 14, C.base); ray(D, W, vx, vy, otherA, PR + 14, C.ray);
      paintArc(D, W, BH, vx, vy, 9, baseA, otherA, C.ray);
      paintDisc(D, W, BH, vx, vy, 2, !aligned && Math.floor(t * 3) % 2 ? C.hint : C.ok);
      flashRing(vx, vy);
    };
  } else {
    // ── 旋轉角：鐘面，從亮線（12 點的方向）開始轉。swept＝順時針轉了幾度（逆時針是負的） ──
    const cx = Math.round(Wu * 0.5), cy = 49, R = 40, want = def.cw ? T : -T, word = def.cw ? "順時針" : "逆時針";
    let swept = 0, lastA = null, wrongT = -1, ghost = false;
    const check = () => {
      steps++;
      if (swept === want) return finish();
      tries++; wrongT = board.time;
      const sameEnd = ((swept - want) % 360 + 360) % 360 === 0;
      if (swept === -want) traps.add("wrong-direction"); else if (sameEnd) traps.add("same-end-wrong-way");
      if (tries >= 6 && hints < 3) { hints = 3; say(3, `我們一起轉：${word}，一大格 30°，轉到 ${T}°。`); board.locked = true; swept = 0; const go = () => { swept += Math.sign(want) * 15; if (swept === want) finish(); else setTimeout(go, 70); }; setTimeout(go, 700); }
      else if (tries >= 4 && hints < 2) { hints = 2; ghost = true; say(2, `粉紅色的線是要停的地方。要「${word}」轉過去喔。`); }
      else if (tries >= 2 && hints < 1) { hints = 1; say(1, `鐘面一大格是 30°，轉四分之一圈是 90°。${word}就是${def.cw ? "跟時鐘的針同一個方向" : "跟時鐘的針相反的方向"}。`); }
      else board.say(swept === -want || sameEnd ? `頁頁：方向反了喔，題目要的是「${word}」。` : "頁頁：還差一點。數數看轉了幾大格，一大格是 30°。");
    };
    board = openBoard(host, { W, title: `從金色的線開始，把指針「${word}」轉 ${T}°，轉好按「好了」。`, buttons: [{ id: "ok", label: "好了", gold: true, on: check }, { id: "re", label: "重來", on: () => { swept = 0; } }] });
    const angAt = (x, y) => Math.atan2(cy - y, x - cx) / RAD;
    board.onDown = (x, y) => { if (Math.hypot(x - cx, y - cy) > R + 16) return false; lastA = angAt(x, y); return true; };
    let raw = 0;
    board.onMove = (x, y) => {
      const a = angAt(x, y); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = a;
      raw = Math.max(-360, Math.min(360, raw - d)); swept = Math.round(raw / 15) * 15;
    };
    board.onUp = () => { raw = swept; onCharge?.(0.5); };
    board.buttons.re.addEventListener("click", () => { raw = 0; });
    board.onDraw = (t, dt) => {
      const D = board.D; if (doneT >= 0) doneT += dt;
      paintArc(D, W, BH, cx, cy, R, 0, 360, C.rim); paintArc(D, W, BH, cx, cy, R + 1, 0, 360, C.dim);
      for (let a = 0; a < 360; a += 30) { const len = a % 90 === 0 ? 7 : 4, c = Math.cos(a * RAD), s = Math.sin(a * RAD); paintLine(D, W, BH, cx + c * (R - 1), cy - s * (R - 1), cx + c * (R - 1 - len), cy - s * (R - 1 - len), C.tick, 0, 0, a % 90 === 0 ? 2 : 1); }
      // 轉過的地方：一圈弧線（順時針橘色、逆時針藍色），越轉越長
      if (swept) { const c = swept > 0 ? C.cw : C.ccw; for (const r of [13, 14, 15]) paintArc(D, W, BH, cx, cy, r, 90, 90 - swept, c); }
      if (ghost) ray(D, W, cx, cy, 90 - want, R - 3, C.hint, 1);
      ray(D, W, cx, cy, 90, R - 3, C.base);
      const bad = wrongT >= 0 && t - wrongT < 0.5 && Math.floor(t * 12) % 2 === 0, a = 90 - swept;
      ray(D, W, cx, cy, a, R + 8, bad ? C.hint : C.ray);
      const hx = cx + Math.cos(a * RAD) * (R + 8), hy = cy - Math.sin(a * RAD) * (R + 8);
      paintDisc(D, W, BH, hx, hy, 4, C.raydk); paintDisc(D, W, BH, hx, hy, 3, doneT >= 0 ? C.ok : C.base);
      paintDisc(D, W, BH, cx, cy, 2, C.ok);
      flashRing(cx, cy);
    };
  }
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board;
  return result;
}
