// 全等疊合（課綱 S-4-6 平面圖形的全等；四年級素養任務企劃書 第 7.2 節 ①，第 1 批樣板）
//   畫面左邊一個發光的輪廓，右邊三片顏色各不相同的圖形。把全等的那一片拖過去、轉到對、必要時翻面，蓋到完全重合。
//   課綱的範圍：以具體操作為主，只用「疊疊看」判斷；「平移、旋轉、翻轉」三個名詞不出現（畫面只寫「轉」「翻面」）。
//   故意放的陷阱（課程手冊列的常見錯誤）：
//     ・顏色不一樣（學生以為顏色不同就不是全等）→ 三片的顏色都跟輪廓不同
//     ・要轉、要翻面才疊得上（學生以為只有平移過去才算）
//     ・形狀一樣但大一號（不是全等）；長得很像的別種形狀
// 題目是程式自己出的（形狀、方向、陷阱都隨機），沒有用參考教案的題目。

import { openBoard, transform, maskOf, maskDiff, paintMask, paintOutline, BH } from "./board.js";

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
  const rot = level === 2 ? 1 + Math.floor(R() * 3) : level >= 3 ? Math.floor(R() * 4) : 0;
  const order = [0, 1, 2].sort(() => R() - 0.5), colors = [0, 1, 2].sort(() => R() - 0.5);
  const cand = [
    { kind: "same", pts: shape.pts, rot, flip: level >= 3, scale: 1 },
    { kind: "big", pts: shape.pts, rot: level === 1 ? 0 : Math.floor(R() * 4), flip: false, scale: 1.34 },      // 形狀一樣、大一號
    { kind: "other", pts: other.pts, rot: Math.floor(R() * 4), flip: false, scale: 1 },                         // 長得像的別種形狀
  ];
  return { type: "congruent", code: "S-4-6", level, seed, shape, cand: order.map((i, k) => ({ ...cand[i], color: colors[k] })) };
}

/** 從現在的方向，最少要按幾下（轉、翻面）才疊得上：找遍 8 種方向 */
function parSteps(pts, rot, flip, target, u) {
  // 一層一層往外找：每一步可以「轉一下」或「翻面」，哪一步先疊得上
  const ok = (r, f) => maskDiff(maskOf(transform(pts, r, f), u), target) === 0;
  let frontier = [[rot, flip]];
  const seen = new Set([`${rot}${flip}`]);
  for (let d = 0; d < 6; d++) {
    if (frontier.some(([r, f]) => ok(r, f))) return d;
    const next = [];
    for (const [r, f] of frontier) for (const s of [[(r + 1) % 4, f], [r, !f]]) { const k = `${s[0]}${s[1]}`; if (!seen.has(k)) { seen.add(k); next.push(s); } }
    frontier = next;
  }
  return 6;
}

/**
 * 開始這個任務。host＝.battle；W＝畫面寬幾格；hooks＝{ onHint(層, 文字), onCharge(0～1), onDone() }
 * 回傳 Promise<{ ok, steps, par, tries, hints, ms, traps: [...] }>
 */
export function runCongruent(host, def, { W, onHint, onCharge } = {}) {
  const u = W >= 360 ? 11 : 9;
  const board = openBoard(host, { W, title: "把跟發光輪廓一模一樣的那一片拖過去蓋住。可以按「轉」和「翻面」。" });
  const D = board.D;
  const tgt = { x: Math.round(W * 0.17), y: BH / 2 + 2, mask: maskOf(transform(def.shape.pts, 0, false), u) };
  const xs = [0.38, 0.55, 0.72].map((k) => Math.round(W * k));
  const pieces = def.cand.map((c, i) => board.add({ id: i, kind: c.kind, pts: c.pts, rot: c.rot, flip: c.flip, u: u * c.scale, x: xs[i], y: BH / 2 + 2, ramp: RAMPS[c.color] }));
  const right = pieces.find((p) => p.kind === "same");
  const par = parSteps(right.pts, right.rot, right.flip, tgt.mask, u) + 1;      // ＋1：拖過去那一下
  const t0 = performance.now(), traps = new Set();
  let steps = 0, tries = 0, hints = 0, turnsOnTarget = 0, flipped = false, done = null, doneT = -1, hintPulse = false;
  const result = new Promise((res) => (done = res));

  const fits = (p) => p.on && p.kind === "same" && maskDiff(p.mask, tgt.mask) === 0;
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; board.selected = null;
    onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const giveHint = () => {
    // 提示三層（企劃書第 9 節）：指出要看哪裡 → 示範一步（哪一片在發光）→ 帶著做完
    if (tries === 2 && hints < 1) { hints = 1; onHint?.(1, "看形狀和大小就好，顏色不一樣沒關係。把每一片都疊上去比比看！"); }
    else if (tries === 4 && hints < 2) { hints = 2; hintPulse = true; onHint?.(2, "發光的那一片才是一樣大的。疊不上的話，試試「轉」和「翻面」。"); }
    else if (tries >= 6 && hints < 3) { hints = 3; onHint?.(3, "我們一起做一次：轉到對的方向、翻個面，就蓋上了！"); solve(); }
  };
  // 第三層提示：帶著做完（一步一步轉給他看）
  function solve() {
    board.locked = true;
    for (const p of pieces) if (p !== right) { p.on = false; p.tx = p.home[0]; p.ty = p.home[1]; }
    right.on = true; right.tx = tgt.x; right.ty = tgt.y; board.selected = right;
    const seq = [];
    for (let f = 0; f < 2 && !seq.length; f++) for (let r = 0; r < 4; r++) if (maskDiff(maskOf(transform(right.pts, r, !!f), u), tgt.mask) === 0) { seq.push([r, !!f]); break; }
    const [r, f] = seq[0];
    let k = 0;
    const tick = () => {
      if (right.flip !== f) { right.flip = f; } else if (right.rot !== r) { right.rot = (right.rot + 1) % 4; } else { finish(); return; }
      board.remask(right); right.pop = 1;
      if (++k < 8) setTimeout(tick, 450);
    };
    setTimeout(tick, 600);
  }

  board.onDrop = (p) => {
    const near = Math.hypot(p.x - tgt.x, p.y - tgt.y) < 30;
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
      steps++;
      if (kind === "flip") flipped = true;
      if (p.on) {
        if (fits(p)) return finish();
        if (++turnsOnTarget % 5 === 0) { tries++; if (def.level >= 3 && !flipped && p.kind === "same") traps.add("never-flipped"); giveHint(); }
      }
    }
  };

  board.onDraw = (t) => {
    const ph = Math.floor(t * 8), onT = pieces.find((p) => p.on), ok = doneT >= 0;
    if (ok) doneT += 1 / 60;
    // 輪廓：淡淡的底＋一圈會跑的虛線；做對之後變成實線、亮起來
    const tx = Math.round(tgt.x - tgt.mask.w / 2), ty = Math.round(tgt.y - tgt.mask.h / 2);
    paintMask(D, W, BH, tgt.mask, tx, ty, ["#8a7cff", "#2c2658", "#2c2658", "#3a3270"], 200);
    paintOutline(D, W, BH, tgt.mask, tx, ty, ok ? "#ffffff" : "#e8e2ff", ph, ok ? 0 : 3);
    for (const p of pieces) {
      const m = p.mask, grow = p.pop > 0 ? 1 : 0, x0 = Math.round(p.x - m.w / 2), y0 = Math.round(p.y - m.h / 2) - grow;
      const pulse = hintPulse && p === right && !ok && Math.floor(t * 4) % 2 === 0;
      paintMask(D, W, BH, m, x0, y0, ok && p === right && doneT < 0.18 ? ["#ffffff", "#ffffff", "#ffffff", "#ffffff"] : p.ramp);
      if (p === board.selected || pulse) paintOutline(D, W, BH, m, x0, y0, pulse ? "#ffffff" : "#fff3b0", ph, pulse ? 0 : 2);
      // 放在輪廓上但沒有完全重合：露出來的地方（片比輪廓多出來的、輪廓沒被蓋到的）閃紅色
      if (p.on && !ok && p === onT && Math.abs(p.x - tgt.x) < 1.5 && Math.abs(p.y - tgt.y) < 1.5 && Math.floor(t * 3) % 2 === 0) {
        const w = Math.max(m.w, tgt.mask.w), h = Math.max(m.h, tgt.mask.h), bx = Math.round(tgt.x - w / 2), by = Math.round(tgt.y - h / 2);
        const ox = Math.round((w - m.w) / 2), oy = Math.round((h - m.h) / 2), qx = Math.round((w - tgt.mask.w) / 2), qy = Math.round((h - tgt.mask.h) / 2);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const a = x - ox >= 0 && y - oy >= 0 && x - ox < m.w && y - oy < m.h ? m.a[(y - oy) * m.w + (x - ox)] : 0;
          const b = x - qx >= 0 && y - qy >= 0 && x - qx < tgt.mask.w && y - qy < tgt.mask.h ? tgt.mask.a[(y - qy) * tgt.mask.w + (x - qx)] : 0;
          if (a !== b && (x + y) % 2 === 0) { const X = bx + x, Y = by + y; if (X >= 0 && Y >= 0 && X < W && Y < BH) D[Y * W + X] = 0xff5a5aff; }
        }
      }
    }
    // 做對：一圈光往外擴
    if (ok && doneT < 0.6) { const r = 8 + doneT * 90, c = doneT < 0.2 ? 0xffffffff : 0xffb0f3ff; for (let a = 0; a < 6.283; a += 0.03) { const X = Math.round(tgt.x + Math.cos(a) * r), Y = Math.round(tgt.y + Math.sin(a) * r * 0.8); if (X >= 0 && Y >= 0 && X < W && Y < BH && (Math.floor(a * 20) % 2 === 0)) D[Y * W + X] = c; } }
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.pieces = pieces; result.target = tgt;          // 測試、開發頁用
  return result;
}
