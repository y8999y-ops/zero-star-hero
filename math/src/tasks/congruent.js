// 全等疊合（課綱 S-4-6 平面圖形的全等；四年級素養任務企劃書 第 7.2 節 ①，第 1 批樣板）
//   畫面左邊一個發光的輪廓，右邊三片顏色各不相同的圖形。把全等的那一片拖過去、轉到對、必要時翻面，蓋到完全重合。
//   課綱的範圍：以具體操作為主，只用「疊疊看」判斷；「平移、旋轉、翻轉」三個名詞不出現（畫面只寫「轉」「翻面」）。
//   故意放的陷阱（課程手冊列的常見錯誤）：
//     ・顏色不一樣（學生以為顏色不同就不是全等）→ 三片的顏色都跟輪廓不同
//     ・要轉、要翻面才疊得上（學生以為只有平移過去才算）
//     ・形狀一樣但大一號（不是全等）；長得很像的別種形狀
// 題目是程式自己出的（形狀、方向、陷阱都隨機），沒有用參考教案的題目。

import { openBoard, sameShape, shapePts, reach, usableW, poly, drawPiece, arc, snapDeg, norm, BH } from "./board.js";

// 形狀庫（頂點在格點上）。chiral＝左右翻面後跟原本不一樣（轉不回來）→ 可以出「一定要翻面」的題
const SHAPES = [
  { id: "L", name: "L 形", pts: [[0, 0], [2, 0], [2, 1], [1, 1], [1, 3], [0, 3]], chiral: true, like: "corner" },
  { id: "corner", name: "缺角方形", pts: [[0, 0], [3, 0], [3, 2], [2, 2], [2, 3], [0, 3]], chiral: false, like: "L" },
  { id: "rtri", name: "直角三角形", pts: [[0, 0], [3, 0], [0, 2]], chiral: true, like: "tri" },
  { id: "tri", name: "三角形", pts: [[0, 0], [4, 0], [1, 2]], chiral: true, like: "rtri" },
  { id: "trap", name: "直角梯形", pts: [[0, 0], [3, 0], [2, 2], [0, 2]], chiral: true, like: "para" },
  { id: "para", name: "平行四邊形", pts: [[1, 0], [4, 0], [3, 2], [0, 2]], chiral: true, like: "trap" },
  { id: "zig", name: "閃電形", pts: [[0, 0], [2, 0], [2, 1], [3, 1], [3, 2], [1, 2], [1, 1], [0, 1]], chiral: true, like: "L" },
  { id: "flag", name: "箭頭形", pts: [[0, 0], [2, 0], [3, 1], [2, 2], [0, 2]], chiral: false, like: "trap" },
];
// 片的顏色（[外框, 暗, 身體, 亮]）：金、青綠、粉紅——三片各一種，都跟輪廓（淡紫白光）不同
const RAMPS = [["#5a3a10", "#c8922a", "#f2c24a", "#fff0a8"], ["#0e4a4a", "#2a9a8c", "#58d0b8", "#c8fff0"], ["#5a1a3a", "#c8508a", "#f08ab0", "#ffd8e8"]];
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

/** 出一題。level：1＝不用轉（只有顏色的陷阱）、2＝要轉、3＝要翻面。seed 一樣題目就一樣 */
export function makeCongruent(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)];
  const shape = pick(level >= 3 ? SHAPES.filter((s) => s.chiral) : SHAPES);
  const other = SHAPES.find((s) => s.id === shape.like) ?? pick(SHAPES.filter((s) => s !== shape));
  // 斜著擺（45° 的倍數）。第 2 級：挑一個「轉過之後看起來真的不一樣」的角度（有些形狀轉半圈跟原本一樣）
  const turns = [45, 90, 135, 180, 225, 270, 315].filter((a) => !sameShape(shape.pts, a, false, shape.pts));
  const ang = level === 2 ? pick(turns) : level >= 3 ? pick([0, 45, 90, 135, 180, 225, 270, 315]) : 0;
  const any = () => (level === 1 ? Math.floor(R() * 4) * 90 : Math.floor(R() * 8) * 45);
  const order = [0, 1, 2].sort(() => R() - 0.5), colors = [0, 1, 2].sort(() => R() - 0.5);
  const cand = [
    { kind: "same", pts: shape.pts, ang, flip: level >= 3, scale: 1 },
    { kind: "big", pts: shape.pts, ang: level === 1 ? 0 : any(), flip: false, scale: 1.34 },      // 形狀一樣、大一號
    { kind: "other", pts: other.pts, ang: any(), flip: false, scale: 1 },                         // 長得像的別種形狀
  ];
  return { type: "congruent", code: "S-4-6", level, seed, shape, cand: order.map((i, k) => ({ ...cand[i], color: colors[k] })) };
}

const CY = 68, GAP = 5;          // 輪廓和三片的中心高度；片和片之間至少空幾格
/**
 * 排位置：輪廓在左邊、三片在右邊。W＝板子寬幾格；回傳 { u（形狀的 1 畫成幾格寬）, x（輪廓的中心）, xs（三片的中心） }
 *   每一片都照「不管轉到哪個角度，最遠會伸到哪裡」留位置（2026-12-23：以前三片放固定的位置，大的那片排到最右邊會被按鈕蓋住）
 *   → 在原地轉來轉去也不會碰到隔壁、不會躲到按鈕底下。輪廓那邊留的是最大那一片的位置：大一號的也會被拿去疊疊看。
 *   圖形盡量大：剛好排滿為止（手機、平板的板子都是 384 格寬，u 大約 14～17）。
 */
export function layoutCongruent(def, W) {
  const rs = def.cand.map((c) => reach(shapePts(c.pts)) * c.scale), big = Math.max(...rs);
  const left = 2, right = usableW(W) - 4, sum = 2 * (big + rs.reduce((n, r) => n + r, 0));
  const u = Math.min((right - left - GAP * 3) / sum, (BH - CY - 2) / big), gap = (right - left - sum * u) / 3;
  let x = left + big * 2 * u;
  const xs = rs.map((r) => { x += gap + r * 2 * u; return x - r * u; });
  return { u, x: left + big * u, xs };
}

const ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);
/** 怎麼擺才疊得上：回傳 [角度, 翻面]（先找不用翻面的） */
function solution(pts, flip) {
  for (const f of [flip, !flip]) for (const a of ANGLES) if (sameShape(pts, a, f, pts)) return [a, f];
  return [0, false];
}
/** 從現在的樣子，最少要幾個動作才疊得上（轉一次算一個動作，不管轉多少；翻面算一個） */
function parSteps(pts, ang, flip) {
  if (sameShape(pts, ang, flip, pts)) return 0;
  if (ANGLES.some((a) => sameShape(pts, a, flip, pts)) || sameShape(pts, norm(-ang), !flip, pts)) return 1;
  return 2;
}

/**
 * 開始這個任務。host＝.battle；W＝畫面寬幾格；hooks＝{ onHint(層, 文字), onCharge(0～1) }
 * 回傳 Promise<{ ok, steps, par, tries, hints, ms, traps: [...] }>
 */
export function runCongruent(host, def, { W, onHint, onCharge } = {}) {
  const { u, x, xs } = layoutCongruent(def, W);
  const board = openBoard(host, { W, title: "把跟發光輪廓一模一樣的那一片拖過去蓋住。要轉：兩指扭一下，或拖旁邊的圓鈕。" });
  const tgt = { x, y: CY, P: shapePts(def.shape.pts, u) };
  const pieces = def.cand.map((c, i) => board.add({ id: i, kind: c.kind, pts: c.pts, ang: c.ang, flip: c.flip, u: u * c.scale, x: xs[i], y: CY, ramp: RAMPS[c.color] }));
  const right = pieces.find((p) => p.kind === "same");
  const par = parSteps(right.pts, right.ang, right.flip) + 1;      // ＋1：拖過去那一下
  const t0 = performance.now(), traps = new Set();
  let steps = 0, tries = 0, hints = 0, turnsOnTarget = 0, flipped = false, done = null, doneT = -1, hintPulse = false, lastRot = null;
  const result = new Promise((res) => (done = res));
  const say = (lv, text) => { board.say(text); onHint?.(lv, text); };

  const fits = (p) => p.on && p.kind === "same" && sameShape(p.pts, snapDeg(p.ang), p.flip, def.shape.pts);
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; board.selected = null;
    right.P = tgt.P; right.x = right.tx = tgt.x; right.y = right.ty = tgt.y;
    onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const giveHint = () => {
    // 提示三層（企劃書第 9 節）：指出要看哪裡 → 示範一步（哪一片在發光）→ 帶著做完
    if (tries >= 2 && hints < 1) { hints = 1; say(1, "頁頁：看形狀和大小就好，顏色不一樣沒關係。把每一片都疊上去比比看！"); }
    else if (tries >= 4 && hints < 2) { hints = 2; hintPulse = true; say(2, "頁頁：發光的那一片才是一樣大的。疊不上的話，轉一轉、翻個面試試。"); }
    else if (tries >= 6 && hints < 3) { hints = 3; say(3, "頁頁：我們一起做一次——轉到對的方向、翻個面，就蓋上了！"); solve(); }
  };
  // 第三層提示：帶著做完（先翻面、再一點一點轉給他看）
  function solve() {
    board.locked = true;
    for (const p of pieces) if (p !== right) { p.on = false; p.tx = p.home[0]; p.ty = p.home[1]; }
    right.on = true; right.tx = tgt.x; right.ty = tgt.y; board.selected = right;
    right.ang = snapDeg(right.ang); board.remask(right);
    const [a, f] = solution(right.pts, right.flip);
    let k = 0;
    const tick = () => {
      if (right.flip !== f) { right.flip = f; right.ang = norm(-right.ang); right.pop = 1; board.remask(right); setTimeout(tick, 500); return; }
      if (right.ang === a) { finish(); return; }
      right.ang = norm(right.ang + 15); board.remask(right);
      if (++k < 40) setTimeout(tick, 70);
    };
    setTimeout(tick, 600);
  }

  board.onDrop = (p) => {
    const near = Math.hypot(p.x - tgt.x, p.y - tgt.y) < 38;
    lastRot = null;
    if (near) {
      for (const q of pieces) if (q !== p && q.on) { q.on = false; q.tx = q.home[0]; q.ty = q.home[1]; }      // 輪廓上一次只放一片
      p.on = true; p.tx = tgt.x; p.ty = tgt.y; steps++; turnsOnTarget = 0;
      if (p.kind === "big") { traps.add("picked-bigger"); tries++; }
      if (p.kind === "other") { traps.add("picked-other-shape"); tries++; }
      if (fits(p)) finish(); else giveHint();
    } else { p.on = false; p.tx = p.home[0]; p.ty = p.home[1]; }
    onCharge?.(right.on ? 0.5 : 0.15);
  };
  board.onChange = (kind, p) => {
    if (kind === "rot" || kind === "flip") {
      // 連著轉同一片只算一步（按好幾下「轉」跟用手指一次轉到位，算一樣）
      if (!(kind === "rot" && lastRot === p)) steps++;
      lastRot = kind === "rot" ? p : null;
      if (kind === "flip") flipped = true;
      if (p.on) {
        if (fits(p)) return finish();
        if (++turnsOnTarget % 4 === 0) { tries++; if (def.level >= 3 && !flipped && p.kind === "same") traps.add("never-flipped"); giveHint(); }
      }
    } else lastRot = null;
  };

  board.onDraw = (t, dt) => {
    const g = board.g, onT = pieces.find((p) => p.on), ok = doneT >= 0;
    if (ok) doneT += dt;
    // 輪廓：淡淡的底＋一圈會跑的虛線；做對之後變成實線、亮起來
    poly(g, tgt.P, tgt.x, tgt.y, "rgba(138,124,255,.22)", ok ? "#ffffff" : "#e8e2ff", ok ? 2 : 1.4, ok ? null : [4, 3]);
    for (const p of pieces) {
      const lift = p.pop > 0 ? -1.5 : 0, pulse = hintPulse && p === right && !ok && Math.floor(t * 4) % 2 === 0;
      const flash = ok && p === right && doneT < 0.18;
      // 放在輪廓上的那一片畫成半透明，才看得到底下的輪廓有沒有對齊
      drawPiece(g, p, p.ramp, { y: p.y + lift, alpha: p.on && !ok ? 0.82 : 1, fill: flash ? "#ffffff" : p.ramp[2], stroke: p === board.selected ? "#fff3b0" : pulse ? "#ffffff" : p.ramp[0], lw: p === board.selected || pulse ? 2.2 : 1.4 });
      // 放上去但沒有完全重合：輪廓變成紅色的虛線蓋在上面閃，看得出哪裡多出來、哪裡沒蓋到。正在轉的時候不閃
      if (p.on && !ok && p === onT && board.turning() !== p && Math.abs(p.x - tgt.x) < 1.5 && Math.floor(t * 3) % 2 === 0) poly(g, tgt.P, tgt.x, tgt.y, null, "#ff5a5a", 1.8, [3, 2]);
    }
    // 做對：一圈光往外擴
    if (ok && doneT < 0.6) arc(g, tgt.x, tgt.y, 10 + doneT * 120, 0, 359.9, doneT < 0.2 ? "#ffffff" : "#fff3b0", 2);
  };
  board.demo([[pieces[0].x, CY], [(pieces[0].x + tgt.x) / 2, CY + 6]]);
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.pieces = pieces; result.target = tgt;          // 測試、開發頁用
  return result;
}
