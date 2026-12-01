// 圖形分類（課綱 S-4-7 三角形、S-4-8 四邊形；四年級素養任務企劃書 第 7.2 節 ⑥，第 2 批）
//   上面一排圖形，下面幾個框。把每個圖形拖進對的框；可以按「量一量」看選到的那個圖形每一邊多長、每個角多大。
//   三角形：1 看角（銳角、直角、鈍角）　2 看邊（正三角形、等腰三角形）　3 兩個條件一起看（等腰 × 直角，中間是兩個都符合的）
//   四邊形：1 看平行（兩雙、只有一雙、沒有）　2、3 兩個條件一起看（四個角都是直角 × 四邊一樣長，中間就是正方形）
//   課程手冊的提醒：四年級不評量「包含關係」（正三角形算不算等腰、正方形算不算長方形），但也不可以教成互斥。
//     → 正三角形放進「等腰三角形」的框也算對；兩個條件的框做成中間重疊（正方形同時在兩邊），不出「正方形不是長方形」這種題。
//   故意放的陷阱：斜著擺的正方形（學生說它是菱形不是正方形）、倒過來或斜著擺的三角形。
// 題目是程式自己出的。

import { openBoard, shapePts, paintMask, paintOutline, paintLine, col, BH } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

// 三角形：side＝equi（三邊一樣長）、iso（剛好兩邊一樣長）、sca（都不一樣）；angle＝acute、right、obtuse
const TRI = [
  { id: "equi", pts: [[0, 0], [4, 0], [2, 3.464]], side: "equi", angle: "acute" },
  { id: "isoA", pts: [[0, 0], [3, 0], [1.5, 4]], side: "iso", angle: "acute" },
  { id: "isoR", pts: [[0, 0], [3.4, 0], [0, 3.4]], side: "iso", angle: "right" },
  { id: "isoO", pts: [[0, 0], [5, 0], [2.5, 1.5]], side: "iso", angle: "obtuse" },
  { id: "scaR", pts: [[0, 0], [4, 0], [0, 2.6]], side: "sca", angle: "right" },
  { id: "scaR2", pts: [[0, 0], [2.4, 0], [2.4, 4]], side: "sca", angle: "right" },
  { id: "scaA", pts: [[0, 0], [4, 0], [1.3, 3.2]], side: "sca", angle: "acute" },
  { id: "scaO", pts: [[0, 0], [3, 0], [4.6, 2.4]], side: "sca", angle: "obtuse" },
];
// 四邊形：par＝幾雙對邊平行；right＝四個角都是直角；equal＝四邊一樣長
const QUAD = [
  { id: "square", pts: [[0, 0], [3, 0], [3, 3], [0, 3]], par: 2, right: true, equal: true },
  { id: "rect", pts: [[0, 0], [4.4, 0], [4.4, 2.4], [0, 2.4]], par: 2, right: true, equal: false },
  { id: "rect2", pts: [[0, 0], [2, 0], [2, 4], [0, 4]], par: 2, right: true, equal: false },
  { id: "para", pts: [[1.2, 0], [5, 0], [3.8, 2.6], [0, 2.6]], par: 2, right: false, equal: false },
  { id: "rhombus", pts: [[1.5, 0], [3, 2.4], [1.5, 4.8], [0, 2.4]], par: 2, right: false, equal: true },
  { id: "trap", pts: [[1, 0], [3.4, 0], [4.6, 2.6], [0, 2.6]], par: 1, right: false, equal: false },
  { id: "rtrap", pts: [[0, 0], [2.6, 0], [4.2, 2.6], [0, 2.6]], par: 1, right: false, equal: false },
  { id: "kite", pts: [[1.6, 0], [3.2, 1.4], [1.6, 4.4], [0, 1.4]], par: 0, right: false, equal: false },
  { id: "odd", pts: [[0, 0], [3.8, 0.4], [3, 3], [0.6, 2]], par: 0, right: false, equal: false },
];

// 每一種分法：bins＝框（label 第一行大字、sub 第二行小字；ok(shape) 這個圖形可不可以放這裡）；venn＝前三個框是「左、中間重疊、右」
const MODES = {
  triAngle: { title: "看每個三角形最大的那個角，把它拖進對的框。", bins: [
    { id: "acute", label: "銳角三角形", sub: "三個角都比直角小", ok: (s) => s.angle === "acute" },
    { id: "right", label: "直角三角形", sub: "有一個角是直角", ok: (s) => s.angle === "right" },
    { id: "obtuse", label: "鈍角三角形", sub: "有一個角比直角大", ok: (s) => s.angle === "obtuse" }] },
  triSide: { title: "看每個三角形的邊，把它拖進對的框。", bins: [
    { id: "equi", label: "正三角形", sub: "三邊一樣長", ok: (s) => s.side === "equi" },
    { id: "iso", label: "等腰三角形", sub: "有兩邊一樣長", ok: (s) => s.side !== "sca" },          // 正三角形放這裡也對（不教成互斥）
    { id: "none", label: "都不是", sub: "三邊都不一樣長", ok: (s) => s.side === "sca" }] },
  triBoth: { title: "邊和角一起看：兩個條件都符合的，放中間。", venn: ["等腰三角形", "直角三角形"], bins: [
    { id: "A", ok: (s) => s.side !== "sca" && s.angle !== "right" },
    { id: "AB", ok: (s) => s.side !== "sca" && s.angle === "right" },
    { id: "B", ok: (s) => s.side === "sca" && s.angle === "right" },
    { id: "none", label: "都不是", ok: (s) => s.side === "sca" && s.angle !== "right" }] },
  quadPar: { title: "看每個四邊形有幾雙對邊互相平行，把它拖進對的框。", bins: [
    { id: "p2", label: "平行四邊形", sub: "兩雙對邊都平行", ok: (s) => s.par === 2 },
    { id: "p1", label: "梯形", sub: "只有一雙對邊平行", ok: (s) => s.par === 1 },
    { id: "p0", label: "都不是", sub: "沒有平行的邊", ok: (s) => s.par === 0 }] },
  quadBoth: { title: "邊和角一起看：兩個條件都符合的，放中間。", venn: ["四個角都是直角", "四邊一樣長"], bins: [
    { id: "A", ok: (s) => s.right && !s.equal },
    { id: "AB", ok: (s) => s.right && s.equal },
    { id: "B", ok: (s) => !s.right && s.equal },
    { id: "none", label: "都不是", ok: (s) => !s.right && !s.equal }] },
};
const RAMPS = [["#5a3a10", "#c8922a", "#f2c24a", "#fff0a8"], ["#0e4a4a", "#2a9a8c", "#58d0b8", "#c8fff0"], ["#5a1a3a", "#c8508a", "#f08ab0", "#ffd8e8"], ["#1e2a6a", "#4a6ad0", "#7a9cf0", "#d8e4ff"], ["#3a1a5a", "#8a50c8", "#b88af0", "#ecd8ff"]];

/** 出一題。kind："tri"｜"quad"；level 1～3 */
export function makeSort(kind = "tri", level = 1, seed = Date.now()) {
  const R = rnd(seed), shuffle = (a) => a.map((v) => [R(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const mode = kind === "tri" ? ["triAngle", "triSide", "triBoth"][Math.min(3, level) - 1] : level === 1 ? "quadPar" : "quadBoth";
  const M = MODES[mode], lib = kind === "tri" ? TRI : QUAD, cap = M.bins.length === 4 ? 2 : 3, n = M.bins.length === 4 ? 6 : 5;
  // 每個框至少一個、最多放得下的數量；正三角形在「看邊」那一題算正三角形那一框
  const home = (s) => M.bins.findIndex((b) => b.ok(s));
  const count = M.bins.map(() => 0), chosen = [];
  for (const pass of [1, cap]) for (const s of shuffle(lib)) {
    const b = home(s);
    if (chosen.length < n && !chosen.includes(s) && count[b] < pass) { chosen.push(s); count[b]++; }
  }
  // 擺的方向：第 1 級正著擺或倒過來；之後斜著擺。正方形在「兩個條件」那一題一定斜 45°（陷阱）
  const items = shuffle(chosen).map((s, i) => ({
    shape: s, color: i % RAMPS.length, flip: level > 1 && R() < 0.4,
    ang: s.id === "square" && mode === "quadBoth" ? 45 : level === 1 ? (R() < 0.5 ? 0 : 180) : Math.floor(R() * 24) * 15,
  }));
  return { type: "sort", code: kind === "tri" ? "S-4-7" : "S-4-8", kind, level, seed, mode, items };
}

/** 這個圖形量出來的結果（給「量一量」用）：邊長取到一位小數、角取整數 */
function measure(shape) {
  const P = shape.pts, n = P.length;
  const len = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]));
  const ang = P.map((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
    return Math.round((Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2))) * 180) / Math.PI);
  });
  ang[n - 1] = (n - 2) * 180 - ang.slice(0, n - 1).reduce((a, b) => a + b, 0);
  const L = len.map((v) => String(Math.round(v * 10) / 10)).join("、"), A = ang.map((v) => `${v}°`).join("、");
  if (n === 3) return `邊：${L}　角：${A}`;
  return `邊：${L}　角：${A}　平行的對邊：${shape.par} 雙`;
}

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps }>
 */
export function runSort(host, def, { W, onHint, onCharge } = {}) {
  const M = MODES[def.mode], t0 = performance.now(), traps = new Set();
  const Wu = Math.floor(W * 0.79), u = W >= 360 ? 6.4 : 5.4;
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, showAll = false;
  const result = new Promise((res) => (done = res));
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };
  const doMeasure = () => { const p = board.selected; if (!p) { board.say("頁頁：先點一個圖形，再按「量一量」。"); return; } p.measured = true; board.setTitle(measure(p.shape)); };
  board = openBoard(host, { W, title: M.title, buttons: [{ id: "measure", label: "量一量", gold: true, on: doMeasure }] });
  board.handle = false;
  const D = board.D;

  // 框的位置
  const nb = M.bins.length, top = 50, bot = BH - 3, gap = 4;
  const bw = M.venn ? Math.floor((Wu - 18) / 4) : Math.floor((Wu - 8 - gap * (nb - 1)) / nb);
  const bins = M.bins.map((b, i) => {
    const x0 = M.venn ? 4 + i * bw + (i === 3 ? 10 : 0) : 4 + i * (bw + gap);      // 兩個條件的框：左、中、右三格連在一起，「都不是」隔開一點
    return { ...b, x0, x1: x0 + bw, items: [], bad: -1 };
  });
  if (M.venn) {
    // 兩個條件的框：左邊的大框包住「左、中」，右邊的大框包住「中、右」，中間重疊
    board.label(M.venn[0], (bins[0].x0 + bins[1].x1) / 2 - bw * 0.25, top - 5, ".a");
    board.label(M.venn[1], (bins[1].x0 + bins[2].x1) / 2 + bw * 0.25, top - 5, ".b");
    board.label("兩個都是", (bins[1].x0 + bins[1].x1) / 2, bot - 4, ".sub");
    board.label(bins[3].label, (bins[3].x0 + bins[3].x1) / 2, top - 5);
  } else for (const b of bins) { board.label(b.label, (b.x0 + b.x1) / 2, top - 5); board.label(b.sub, (b.x0 + b.x1) / 2, bot - 4, ".sub"); }

  const n = def.items.length;
  const pieces = def.items.map((it, i) => board.add({ id: i, shape: it.shape, pts: it.shape.pts, ang: it.ang, flip: it.flip, u, x: Math.round(((i + 0.5) / n) * (Wu - 8) + 4), y: 21, ramp: RAMPS[it.color], canRot: false }));
  const layout = (b) => b.items.forEach((p, k) => { p.tx = Math.round(b.x0 + ((k + 0.5) / b.items.length) * (b.x1 - b.x0)); p.ty = Math.round((top + bot) / 2 - (M.venn ? 0 : 2)); });
  const finish = () => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; board.selected = null; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par: n, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900);
  };
  const place = (p, b) => { p.bin = b; p.fixed = true; b.items.push(p); layout(b); if (board.selected === p) board.selected = null; onCharge?.(pieces.filter((q) => q.bin).length / n); if (pieces.every((q) => q.bin)) finish(); };
  const giveHint = () => {
    if (tries >= 6 && hints < 3) {
      hints = 3; say(3, "我們一起放：看每個圖形量出來的結果，一個一個放進去。"); board.locked = true;
      const rest = pieces.filter((p) => !p.bin); let k = 0;
      const go = () => { const p = rest[k++]; if (!p) return; place(p, bins.find((b) => b.ok(p.shape))); setTimeout(go, 500); };
      setTimeout(go, 800);
    } else if (tries >= 4 && hints < 2) { hints = 2; showAll = true; say(2, "斜著擺、倒著擺都不會改變它是什麼形。點一個圖形、按「量一量」，照量出來的邊和角來分。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, "不要只用看的。點一個圖形，再按「量一量」，看看它的邊和角。"); }
  };
  board.onChange = (kind, p) => { if (kind === "select" && p && (p.measured || showAll)) board.setTitle(measure(p.shape)); };
  board.onDrop = (p) => {
    const b = bins.find((q) => p.x >= q.x0 - 2 && p.x <= q.x1 + 2 && p.y >= top - 12);
    if (!b) { p.tx = p.home[0]; p.ty = p.home[1]; return; }
    steps++;
    if (b.ok(p.shape)) return place(p, b);
    // 放錯：彈回去、那個框閃一下紅色；記下是哪一種圖形放錯到哪裡
    tries++; b.bad = board.time; p.tx = p.home[0]; p.ty = p.home[1];
    traps.add(p.shape.id === "square" && p.ang % 90 ? "tilted-square" : `${p.shape.id}>${b.id}`);
    if (p.shape.id === "square" && p.ang % 90 && hints < 1) board.say("頁頁：它斜著擺，可是量量看——四邊一樣長、四個角都是直角。");
    giveHint();
  };

  const FR = [col("#8a7cff"), col("#f2c24a"), col("#58d0b8"), col("#ff5a5a"), col("#2c2658", 170), col("#ffffff")];
  const box = (x0, y0, x1, y1, c, dash = 0, ph = 0) => { paintLine(D, W, BH, x0, y0, x1, y0, c, dash, ph); paintLine(D, W, BH, x0, y1, x1, y1, c, dash, ph); paintLine(D, W, BH, x0, y0, x0, y1, c, dash, ph); paintLine(D, W, BH, x1, y0, x1, y1, c, dash, ph); };
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const ph = Math.floor(t * 8), drag = board.dragging();
    for (const b of bins) {
      for (let y = top; y <= bot; y++) for (let x = b.x0; x <= b.x1; x++) D[y * W + x] = FR[4];
      const bad = b.bad >= 0 && t - b.bad < 0.5 && Math.floor(t * 12) % 2 === 0;
      const over = drag && drag.x >= b.x0 && drag.x <= b.x1 && drag.y >= top - 12;
      if (!M.venn || b.id === "none") box(b.x0, top, b.x1, bot, bad ? FR[3] : over ? FR[5] : FR[0], doneT >= 0 ? 0 : 2, ph);
      else if (bad || over) box(b.x0 + 2, top + 2, b.x1 - 2, bot - 2, bad ? FR[3] : FR[5]);
    }
    if (M.venn) { box(bins[0].x0, top - 1, bins[1].x1 - 3, bot - 1, FR[1]); box(bins[1].x0 + 3, top + 1, bins[2].x1, bot + 1, FR[2]); }
    for (const p of pieces) {
      const x0 = Math.round(p.x), y0 = Math.round(p.y) - (p.pop > 0 ? 1 : 0);
      paintMask(D, W, BH, p.mask, x0, y0, p.ramp);
      if (p === board.selected) paintOutline(D, W, BH, p.mask, x0, y0, "#fff3b0", ph, 2);
      // 量過的圖形：直角的地方畫一個小方框記號
      if ((p.measured || showAll) && !drag) {
        const P = shapePts(p.pts, p.u, p.ang, p.flip), m = P.length;
        P.forEach((v, i) => {
          const a = P[(i + m - 1) % m], b = P[(i + 1) % m], d1 = [a[0] - v[0], a[1] - v[1]], d2 = [b[0] - v[0], b[1] - v[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
          if (Math.abs(d1[0] * d2[0] + d1[1] * d2[1]) / (l1 * l2) > 0.02) return;
          const e1 = [(d1[0] / l1) * 4, (d1[1] / l1) * 4], e2 = [(d2[0] / l2) * 4, (d2[1] / l2) * 4];
          paintLine(D, W, BH, x0 + v[0] + e1[0], y0 + v[1] + e1[1], x0 + v[0] + e1[0] + e2[0], y0 + v[1] + e1[1] + e2[1], FR[5]);
          paintLine(D, W, BH, x0 + v[0] + e2[0], y0 + v[1] + e2[1], x0 + v[0] + e1[0] + e2[0], y0 + v[1] + e1[1] + e2[1], FR[5]);
        });
      }
    }
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.pieces = pieces; result.bins = bins;
  return result;
}
