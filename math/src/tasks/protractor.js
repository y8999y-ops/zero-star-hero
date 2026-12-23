// 量角盤（課綱 N-4-10／S-4-1 角度「度」、S-4-2 旋轉角；四年級素養任務企劃書 第 7.2 節 ②，第 2 批）
//   三種玩法（三個難度）：
//     1 做角：量角器已經放好，把指針轉到指定的度數
//     2 量角：把量角器拖到角上、中心對準頂點，再選這個角是幾度（角的開口有時朝左，要從另一邊量）
//     3 旋轉角：鐘面上的指針，從亮線開始順時針或逆時針轉指定的度數
//   課程手冊寫的範圍：量角器要從左右兩邊都量過；多經驗 30、45、60、90、120、135、150、180、360；
//     旋轉角不超過 360°、題目一定要寫明順時針或逆時針。
//   故意放的陷阱（手冊列的常見錯誤）：量角器內外兩圈讀錯圈；順時針、逆時針弄反。
// 題目是程式自己出的。

import { openBoard, line, disc, arc, text } from "./board.js";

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

const C = { body: "rgba(70,110,170,.42)", rim: "#bfe0ff", tick: "#e8f4ff", outer: "#ffe08a", inner: "#8ff0e0", base: "#f2c24a", ray: "#ffffff", raydk: "#2a2050", ok: "#ffffff", hint: "#ff8ab0", cw: "#ffb060", ccw: "#8fd0ff", dim: "#6a5ca8" };
const PR = 82;        // 量角器的半徑（格）
// 做角的指針長度：握把（半徑 9）整顆放在外圈刻度字（PR+8，字高約 8）外面，不會蓋到字（2026-12-02 盤點三）；
//   頂點在 y=118，指針轉到 90° 時握把上緣還在板子裡（118−107−9＝2）
const ARM = PR + 25;

/** 畫一個量角器（半圓），中心在 (px, py)。外圈（黃）：0 在左邊；內圈（青）：0 在右邊 */
function drawProtractor(g, px, py, glow = null) {
  g.beginPath(); g.arc(px, py, PR, Math.PI, 0); g.closePath(); g.fillStyle = C.body; g.fill(); g.strokeStyle = C.rim; g.lineWidth = 1.4; g.stroke();
  for (let a = 0; a <= 180; a += 5) {
    const len = a % 30 === 0 ? 9 : a % 10 === 0 ? 6 : 3, c = Math.cos(a * RAD), s = Math.sin(a * RAD);
    line(g, px + c * PR, py - s * PR, px + c * (PR - len), py - s * (PR - len), C.tick, a % 10 === 0 ? 1 : 0.6);
  }
  for (let a = 0; a <= 180; a += 10) {
    const c = Math.cos(a * RAD), s = Math.sin(a * RAD), big = a % 30 === 0, lift = a === 0 || a === 180 ? 5 : 0;
    text(g, 180 - a, px + c * (PR + 8), py - s * (PR + 8) - lift, C.outer, big ? 8 : 6, big);
    text(g, a, px + c * (PR - 17), py - s * (PR - 17) - lift, C.inner, big ? 7.5 : 5, big);
  }
  // 提示：把要讀的那一圈從 0 描到那條邊
  if (glow) arc(g, px, py, glow.outer ? PR + 8 : PR - 17, Math.min(glow.from, glow.to), Math.max(glow.from, glow.to), "rgba(255,138,176,.6)", 10);
  disc(g, px, py, 2, C.ok);
}
const ray = (g, x, y, a, len, c, lw = 2.4) => line(g, x, y, x + Math.cos(a * RAD) * len, y - Math.sin(a * RAD) * len, c, lw);
const grip = (g, x, y, on) => disc(g, x, y, 9, on ? C.ok : C.base, C.raydk, 1.6);      // 指針頭上的握把（夠大，手指抓得到）

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runAngle(host, def, { W, onHint, onCharge } = {}) {
  const T = def.target, t0 = performance.now(), traps = new Set();
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, glow = null;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  const Wu = W * 0.79;
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par: 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const flashRing = (x, y) => { if (doneT >= 0 && doneT < 0.6) arc(board.g, x, y, 10 + doneT * 120, 0, 359.9, doneT < 0.2 ? C.ok : C.base, 2); };

  if (def.mode === "make") {
    // ── 做角：量角器放好了，底邊朝右；拖指針 ──
    const vx = Math.round(Wu * 0.5), vy = 118;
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
    board.onDown = (x, y) => { if (Math.hypot(x - vx, y - vy) > ARM + 12) return false; set(x, y); return true; };
    board.onMove = set;
    board.demo([0, 12, 26].map((a) => [vx + Math.cos(a * RAD) * ARM, vy - Math.sin(a * RAD) * ARM]));
    board.onDraw = (t, dt) => {
      const g = board.g; if (doneT >= 0) doneT += dt;
      drawProtractor(g, vx, vy, glow);
      ray(g, vx, vy, 0, ARM, C.base, 3);
      const bad = wrongT >= 0 && t - wrongT < 0.5 && Math.floor(t * 12) % 2 === 0;
      ray(g, vx, vy, ang, ARM, bad ? C.hint : C.ray);
      grip(g, vx + Math.cos(ang * RAD) * ARM, vy - Math.sin(ang * RAD) * ARM, doneT >= 0);
      disc(g, vx, vy, 2.5, C.ok);
      flashRing(vx, vy);
    };
  } else if (def.mode === "measure") {
    // ── 量角：拖量角器去對準頂點，再選幾度 ──
    const vx = Math.round(Wu * (def.left ? 0.6 : 0.36)), vy = 118, baseA = def.left ? 180 : 0, otherA = def.left ? 180 - T : T;
    const maxX = Math.floor(Wu - PR - 16);          // 量角器（連外圈的數字）最右邊只到按鈕前面，不會拖到按鈕底下找不到
    let px = Math.min(maxX, Math.round(Wu * (def.left ? 0.3 : 0.7))), py = 100, aligned = false, grab = null;
    const near = [T + 10, T - 10].filter((v) => v > 0 && v < 180 && v !== 180 - T && v !== 90);
    const opts = [T, 180 - T, near[def.seed % near.length]].sort((a, b) => a - b);
    const pick = (v) => {
      if (!aligned) { board.say("頁頁：先把量角器的中心對準角的頂點（尖尖的地方）。"); return; }
      steps++;
      if (v === T) return finish();
      tries++; board.buttons[`c${v}`].disabled = true;
      if (v === 180 - T) traps.add("wrong-scale");
      glow = { outer: def.left, from: baseA, to: otherA };
      if (++wrongPicks >= 2) { hints = 3; say(3, `從金線指著的 0 開始，順著粉紅色的弧線數過去，是 ${T}°。`); board.locked = true; setTimeout(finish, 1800); }
      else { hints = 1; say(1, `金色的底線指著${def.left ? "左" : "右"}邊的 0，所以要讀${def.left ? "外" : "內"}圈。順著粉紅色的弧線數數看。`); }
    };
    board = openBoard(host, { W, title: "把量角器拖到角上，中心對準頂點。這個角是幾度？", buttons: opts.map((v) => ({ id: `c${v}`, label: `${v}°`, gold: true, on: () => pick(v) })) });
    board.btns.classList.add("col");
    board.onDown = (x, y) => { if (Math.hypot(x - px, y - py) > PR + 6 || y > py + 10) return false; grab = [px - x, py - y]; aligned = false; return true; };
    board.onMove = (x, y) => { px = Math.round(Math.max(10, Math.min(maxX, x + grab[0]))); py = Math.round(Math.max(96, Math.min(128, y + grab[1]))); if (Math.hypot(px - vx, py - vy) < 9) { px = vx; py = vy; } };
    board.demo(() => (aligned ? null : [[px, py - 30], [(px + vx) / 2, (py + vy) / 2 - 30]]));
    board.onUp = () => { if (Math.hypot(px - vx, py - vy) < 18) { px = vx; py = vy; aligned = true; onCharge?.(0.5); } };
    board.onDraw = (t, dt) => {
      const g = board.g; if (doneT >= 0) doneT += dt;
      drawProtractor(g, px, py, aligned ? glow : null);
      ray(g, vx, vy, baseA, PR + 20, C.base, 3); ray(g, vx, vy, otherA, PR + 20, C.ray);
      arc(g, vx, vy, 12, Math.min(baseA, otherA), Math.max(baseA, otherA), C.ray, 1.2);
      disc(g, vx, vy, 3, !aligned && Math.floor(t * 3) % 2 ? C.hint : C.ok);
      flashRing(vx, vy);
    };
  } else {
    // ── 旋轉角：鐘面，從亮線（12 點的方向）開始轉。swept＝順時針轉了幾度（逆時針是負的） ──
    const cx = Math.round(Wu * 0.5), cy = 66, R = 54, want = def.cw ? T : -T, word = def.cw ? "順時針" : "逆時針";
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
    board.onDown = (x, y) => { if (Math.hypot(x - cx, y - cy) > R + 22) return false; lastA = angAt(x, y); return true; };
    let raw = 0;
    board.onMove = (x, y) => {
      const a = angAt(x, y); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = a;
      raw = Math.max(-360, Math.min(360, raw - d)); swept = Math.round(raw / 15) * 15;
    };
    board.onUp = () => { raw = swept; onCharge?.(0.5); };
    board.demo([[cx, cy - R - 8]]);          // 只示範「按住指針頭」，不示範往哪邊轉（那是題目要他想的）
    board.buttons.re.addEventListener("click", () => { raw = 0; });
    board.onDraw = (t, dt) => {
      const g = board.g; if (doneT >= 0) doneT += dt;
      disc(g, cx, cy, R, "rgba(70,110,170,.25)", C.rim, 1.6);
      for (let a = 0; a < 360; a += 30) { const len = a % 90 === 0 ? 9 : 5, c = Math.cos(a * RAD), s = Math.sin(a * RAD); line(g, cx + c * R, cy - s * R, cx + c * (R - len), cy - s * (R - len), C.tick, a % 90 === 0 ? 2 : 1); }
      // 轉過的地方：一圈粗粗的弧線（順時針橘色、逆時針藍色），越轉越長
      if (swept) arc(g, cx, cy, 20, swept > 0 ? 90 - swept : 90, swept > 0 ? 90 : 90 - swept, swept > 0 ? C.cw : C.ccw, 6);
      if (ghost) ray(g, cx, cy, 90 - want, R - 3, C.hint, 1.6);
      ray(g, cx, cy, 90, R - 3, C.base, 3);
      const bad = wrongT >= 0 && t - wrongT < 0.5 && Math.floor(t * 12) % 2 === 0, a = 90 - swept;
      ray(g, cx, cy, a, R + 8, bad ? C.hint : C.ray);
      grip(g, cx + Math.cos(a * RAD) * (R + 8), cy - Math.sin(a * RAD) * (R + 8), doneT >= 0);
      disc(g, cx, cy, 2.5, C.ok);
      flashRing(cx, cy);
    };
  }
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board;
  return result;
}
