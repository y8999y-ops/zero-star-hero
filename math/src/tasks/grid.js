// 格子圖（課綱 S-4-3 長方形與正方形的周長與面積、N-4-11 平方公尺、R-4-3 用文字表示公式；四年級素養任務企劃書 第 7.2 節 ③，第 3 批）
//   溫室的地板，一格是 1 平方公尺。用手指在格子上拉出長方形（起點、終點都吸在格線上，旁邊即時顯示長和寬）。
//     1 面積：拉出面積是指定格數的長方形，找出 2 種
//     2 周長：拉出周長是指定長度的長方形，找出「所有」可能，自己決定什麼時候找完了
//     3 複合圖形：把一個 L 形的地板分成兩塊長方形（拉兩個長方形把它剛好蓋滿），再算總面積
//   旁邊只顯示長和寬，不顯示面積、周長——那是學生要自己算的（提示第二層才會顯示）。
//   故意放的陷阱：把周長和面積搞混（要周長 16 卻拉了面積 16 格的）；橫著擺、直著擺當成兩種；L 形直接用外框的長 × 寬。
// 題目是程式自己出的。

import { openBoard, paintLine, paintText, col, BH } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const CELL = 10, ROWS = 8, COLS = 18, GX = 10, GY = 8;          // 一格 10 點：手機上大約 2 公分寬的手指也對得準

/** 出一題。level 1 面積、2 周長、3 複合圖形 */
export function makeGrid(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level >= 3) {
    const a = int(6, 9), b = int(5, 7), c = int(2, a - 3), d = int(2, b - 2), corner = int(0, 3);      // a×b 的大長方形，缺一個 c×d 的角
    return { type: "grid", code: "S-4-3", level: 3, seed, mode: "compound", a, b, c, d, corner, target: a * b - c * d };
  }
  if (level === 2) {
    const P = pick([12, 14, 16, 18]), kinds = [];
    for (let w = 1; w <= P / 4; w++) kinds.push([P / 2 - w, w]);
    return { type: "grid", code: "S-4-3", level: 2, seed, mode: "perim", target: P, kinds, need: kinds.length };
  }
  const A = pick([12, 16, 18, 20, 24]), kinds = [];
  for (let w = 1; w * w <= A; w++) if (A % w === 0 && A / w <= COLS && w <= ROWS) kinds.push([A / w, w]);
  return { type: "grid", code: "S-4-3", level: 1, seed, mode: "area", target: A, kinds, need: 2 };
}

/**
 * 開始這個任務。回傳 Promise<{ ok, steps, par, tries, hints, ms, traps, found, total }>
 */
export function runGrid(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79);
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, draft = null, anchor = null, badT = -1, showCalc = false;
  const result = new Promise((res) => (done = res));
  const found = [];                 // 面積、周長：找到的 [長, 寬]；複合圖形：放好的長方形 { c, r, w, h }
  let board;
  const say = (lv, text) => { board.say("頁頁：" + text); onHint?.(lv, text); };
  const compound = def.mode === "compound", word = def.mode === "perim" ? "周長" : "面積";
  const par = compound ? 3 : def.need + (def.mode === "perim" ? 1 : 0);
  const finish = (extra = {}) => {
    if (doneT >= 0) return;
    doneT = 0; board.locked = true; onCharge?.(1);
    setTimeout(() => done({ ok: true, steps, par, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps], found: found.length, total: def.kinds?.length ?? 2, ...extra }), 900);
  };

  // 複合圖形：哪些格子是地板
  const ox = compound ? Math.floor((COLS - def.a) / 2) : 0, oy = compound ? Math.floor((ROWS - def.b) / 2) : 0;
  const inShape = (c, r) => {
    if (!compound) return true;
    const x = c - ox, y = r - oy; if (x < 0 || y < 0 || x >= def.a || y >= def.b) return false;
    const cx = def.corner % 2 ? x >= def.a - def.c : x < def.c, cy = def.corner >= 2 ? y >= def.b - def.d : y < def.d;
    return !(cx && cy);
  };
  const covered = (c, r) => found.some((f) => c >= f.c && c < f.c + f.w && r >= f.r && r < f.r + f.h);

  // ── 收下現在拉的這個長方形 ──
  const keep = () => {
    if (!draft) { board.say("頁頁：先在格子上按住、拉出一個長方形。"); return; }
    const { c, r, w, h } = draft; steps++;
    const bad = (trap, text) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + text); giveHint(); };
    if (compound) {
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) {
        if (!inShape(x, y)) return bad("outside-shape", "有一部分跑到地板外面了。只蓋亮亮的地方。");
        if (covered(x, y)) return bad(null, "跟剛剛那一塊疊在一起了，兩塊不可以重疊。");
      }
      found.push({ c, r, w, h }); draft = null;
      let left = 0; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (inShape(x, y) && !covered(x, y)) left++;
      onCharge?.(left ? 0.4 : 0.7);
      if (!left) return ask();
      if (found.length >= 2) { found.pop(); return bad("not-two-rects", "要剛好用兩塊長方形蓋滿。想想看從哪裡切一刀，兩邊都是長方形？"); }
      board.setTitle("很好！再拉一塊，把剩下的地方蓋滿。");
      return;
    }
    const L = Math.max(w, h), S = Math.min(w, h), val = def.mode === "perim" ? (w + h) * 2 : w * h;
    if (val !== def.target) {
      const other = def.mode === "perim" ? w * h : (w + h) * 2;
      if (other === def.target) return bad(def.mode === "perim" ? "area-for-perimeter" : "perimeter-for-area", def.mode === "perim" ? `這個是「面積」${def.target} 格。周長是繞外面一圈的長度喔。` : `這個是「周長」${def.target}。面積是裡面有幾格喔。`);
      return bad(null, `這個的${word}不是 ${def.target}。算算看：${def.mode === "perim" ? "長、寬、長、寬加起來" : "一排幾格、有幾排"}。`);
    }
    if (found.some(([a, b]) => a === L && b === S)) { traps.add("same-rotated"); board.say("頁頁：這個找過了。橫著擺、直著擺是同一種長方形。"); return; }
    found.push([L, S]); draft = null; onCharge?.(found.length / def.need);
    if (def.mode === "area" && found.length >= def.need) return finish();
    board.setTitle(def.mode === "perim" ? `找到 ${found.length} 種了。還有嗎？覺得都找到了就按「找完了」。` : `找到 ${found.length} 種了，再找一種不一樣的。`);
  };
  // 周長那一題：自己決定找完了沒
  const allDone = () => {
    steps++;
    if (found.length >= def.kinds.length) return finish();
    tries++; traps.add("stopped-early");
    board.say(`頁頁：還有喔！現在找到 ${found.length} 種。寬從 1 開始，一個一個試試看。`);
    giveHint();
  };
  // 複合圖形：蓋滿之後，選總面積
  let asking = false;
  function ask() {
    asking = true;
    board.setTitle("蓋滿了！這塊地板的面積一共是幾平方公尺？（一格是 1 平方公尺）");
    const A = def.target, wrong1 = def.a * def.b, wrong2 = A - def.c * def.d > 0 && A - def.c * def.d !== A ? A - def.c * def.d : A + def.a;
    const opts = [...new Set([A, wrong1, wrong2])].sort((p, q) => p - q);
    board.btns.replaceChildren(...opts.map((v) => { const b = document.createElement("button"); b.className = "btn small sbbtn gold"; b.textContent = String(v); b.onclick = () => choose(v, b); return b; }));
    board.btns.classList.add("col");
  }
  function choose(v, btn) {
    if (board.locked) return;
    steps++;
    if (v === def.target) return finish();
    tries++; btn.disabled = true; showCalc = true;
    if (v === def.a * def.b) traps.add("bounding-box");
    if (tries >= 2) { hints = 3; say(3, `把兩塊各自的面積加起來：${found.map((f) => `${f.w}×${f.h}＝${f.w * f.h}`).join("，")}，一共 ${def.target}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2400); }
    else { hints = Math.max(hints, 1); say(1, v === def.a * def.b ? "那是把缺的那一角也算進去了。分開算兩塊長方形，再加起來。" : "分開算：每一塊「一排幾格 × 幾排」，再把兩塊加起來。"); }
  }
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) {
      hints = 3; board.locked = true;
      if (compound) {
        say(3, "我們一起切：橫著切一刀，上面一塊、下面一塊。");
        found.length = 0; draft = null;
        const top = def.corner >= 2, x0 = def.corner % 2 ? ox : ox + def.c;      // 缺角那幾排比較窄
        const narrow = { c: x0, r: top ? oy + def.b - def.d : oy, w: def.a - def.c, h: def.d }, wide = { c: ox, r: top ? oy : oy + def.d, w: def.a, h: def.b - def.d };
        setTimeout(() => { found.push(wide); setTimeout(() => { found.push(narrow); board.locked = false; ask(); }, 600); }, 700);
      } else {
        say(3, `我們一起找：${word}是 ${def.target} 的長方形有這些。`);
        const rest = def.kinds.filter(([a, b]) => !found.some(([p, q]) => p === a && q === b)); let k = 0;
        const go = () => { const n = rest[k++]; if (!n || (def.mode === "area" && found.length >= def.need)) { board.locked = false; return finish(); } draft = { c: 1, r: 1, w: n[0], h: n[1] }; setTimeout(() => { found.push(n); draft = null; setTimeout(go, 350); }, 650); };
        setTimeout(go, 700);
      }
    } else if (tries >= 4 && hints < 2) { hints = 2; showCalc = true; say(2, compound ? "找一條切下去兩邊都是長方形的線：從缺角的那個轉彎往對面切。" : `拉的時候，我把${word}寫在旁邊給你看。`); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, compound ? "L 形可以切成兩塊長方形。先拉一塊蓋住一部分，再拉一塊蓋住剩下的。" : def.mode === "perim" ? "周長是繞外面一圈：長＋寬＋長＋寬。" : "面積是裡面一共有幾格：一排幾格 × 有幾排。"); }
  };

  const title = compound ? "把這塊 L 形的地板分成兩塊長方形：拉兩個長方形，剛好把它蓋滿。" : def.mode === "perim" ? `在格子上拉出「周長」是 ${def.target} 的長方形，找出所有不一樣的。` : `在格子上拉出「面積」是 ${def.target} 格的長方形，找出 ${def.need} 種不一樣的。`;
  board = openBoard(host, { W, title, buttons: [{ id: "keep", label: "收下", gold: true, on: keep }, ...(def.mode === "perim" ? [{ id: "all", label: "找完了", on: allDone }] : []), "undo"] });
  board.handle = false;
  board.onUndo = () => { if (asking || !found.length) { draft = null; return true; } found.pop(); if (compound) board.setTitle(title); return true; };
  const D = board.D;

  const cell = (x, y) => [Math.max(0, Math.min(COLS, Math.round((x - GX) / CELL))), Math.max(0, Math.min(ROWS, Math.round((y - GY) / CELL)))];      // 最近的格線交點
  board.onDown = (x, y) => { if (asking || x < GX - 5 || x > GX + COLS * CELL + 5 || y < GY - 5 || y > GY + ROWS * CELL + 5) return false; anchor = cell(x, y); draft = null; return true; };
  board.onMove = (x, y) => { const [c, r] = cell(x, y), w = Math.abs(c - anchor[0]), h = Math.abs(r - anchor[1]); draft = w && h ? { c: Math.min(c, anchor[0]), r: Math.min(r, anchor[1]), w, h } : null; };

  const K = { dot: col("#7a6cc0"), line: col("#40366e"), floor: col("#3d5a78"), floorDot: col("#6a90b0"), fill: col("#f2c24a", 170), edge: col("#fff0a8"), bad: col("#ff5a5a"), ok: [col("#58d0b8", 190), col("#f08ab0", 190)], okEdge: col("#ffffff"), num: col("#ffffff"), dim: col("#b9aee6") };
  const rect = (c, r, w, h, fill, edge) => {
    const x0 = GX + c * CELL, y0 = GY + r * CELL, x1 = x0 + w * CELL, y1 = y0 + h * CELL;
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) D[y * W + x] = (x - GX) % CELL === 0 || (y - GY) % CELL === 0 ? edge : fill;
    paintLine(D, W, BH, x0, y0, x1, y0, edge); paintLine(D, W, BH, x0, y1, x1, y1, edge); paintLine(D, W, BH, x0, y0, x0, y1, edge); paintLine(D, W, BH, x1, y0, x1, y1, edge);
  };
  const LX = GX + COLS * CELL + 12;            // 右邊：找到的幾種
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
      const x = GX + c * CELL, y = GY + r * CELL;
      if (compound && c < COLS && r < ROWS && inShape(c, r)) for (let yy = 0; yy < CELL; yy++) for (let xx = 0; xx < CELL; xx++) D[(y + yy) * W + x + xx] = xx === 0 || yy === 0 ? K.floorDot : K.floor;
      else {
        // 空的格子：淡淡的格線＋交點亮一點（看得出可以在哪裡拉）
        if (c < COLS) for (let xx = 1; xx < CELL; xx++) D[y * W + x + xx] = K.line;
        if (r < ROWS) for (let yy = 1; yy < CELL; yy++) D[(y + yy) * W + x] = K.line;
        D[y * W + x] = K.dot;
      }
    }
    if (compound) {
      found.forEach((f, i) => { rect(f.c, f.r, f.w, f.h, K.ok[i % 2], K.okEdge); paintText(D, W, BH, `${f.w}x${f.h}`, GX + (f.c + f.w / 2) * CELL, GY + (f.r + f.h / 2) * CELL, K.num); });
    } else {
      // 找到的：小小的畫在右邊（一格 3 點），一排一個，旁邊寫 長x寬
      found.forEach(([a, b], i) => {
        const x0 = LX, y0 = 10 + i * 21, c = K.ok[i % 2];
        for (let y = 0; y <= b * 3; y++) for (let x = 0; x <= a * 3; x++) D[(y0 + y) * W + x0 + x] = x % 3 === 0 || y % 3 === 0 ? K.okEdge : c;
        paintText(D, W, BH, `${a}x${b}`, x0 + a * 3 + 12, y0 + (b * 3) / 2 + 0.5, K.num);
      });
    }
    if (draft) {
      const bad = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0, { c, r, w, h } = draft;
      rect(c, r, w, h, bad ? col("#ff5a5a", 170) : K.fill, bad ? K.bad : K.edge);
      // 長和寬寫在邊上（上面寫長、左邊寫寬；太靠邊就寫到裡面）
      paintText(D, W, BH, w, GX + (c + w / 2) * CELL, r > 0 ? GY + r * CELL - 4 : GY + r * CELL + 5, K.num);
      paintText(D, W, BH, h, c > 0 || GX >= 8 ? GX + c * CELL - (h > 9 ? 6 : 4) : GX + c * CELL + 5, GY + (r + h / 2) * CELL, K.num);
      if (showCalc && !compound) paintText(D, W, BH, def.mode === "perim" ? (w + h) * 2 : w * h, GX + (c + w / 2) * CELL, GY + (r + h / 2) * CELL, K.dim);
    }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) for (let x = GX; x <= GX + COLS * CELL; x += 2) { D[GY * W + x] = K.okEdge; D[(GY + ROWS * CELL) * W + x] = K.okEdge; }
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { CELL, GX, GY, ox, oy }; result.state = () => ({ draft, found, asking });
  return result;
}
