// 格子圖（課綱 S-4-3 長方形與正方形的周長與面積、N-4-11 平方公尺、R-4-3 用文字表示公式；四年級素養任務企劃書 第 7.2 節 ③，第 3 批）
//   溫室的地板，一格是 1 平方公尺。用手指在格子上拉出長方形（起點、終點都吸在格線上，旁邊即時顯示長和寬）。
//     1 面積：拉出面積是指定格數的長方形，找出 2 種
//     2 周長：拉出周長是指定長度的長方形，找出「所有」可能，自己決定什麼時候找完了
//     3 複合圖形：把一個 L 形的地板分成兩塊長方形（拉兩個長方形把它剛好蓋滿），再算總面積
//   旁邊只顯示長和寬，不顯示面積、周長——那是學生要自己算的（提示第二層才會顯示）。
//   故意放的陷阱：把周長和面積搞混（要周長 16 卻拉了面積 16 格的）；橫著擺、直著擺當成兩種；L 形直接用外框的長 × 寬。
// 題目是程式自己出的。

import { openBoard, rect, line, disc, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const CELL = 14, ROWS = 8, COLS = 16, GX = 10, GY = 13;          // 一格 13 格寬：手機上大約 2.5 公分，手指對得準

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
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, draft = null, grab = null, cutPrev = null, cutBad = null, badT = -1, showCalc = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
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
    const { w, h } = draft; steps++;
    const bad = (trap, text) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + text); giveHint(); };
    const L = Math.max(w, h), S = Math.min(w, h), val = def.mode === "perim" ? (w + h) * 2 : w * h;
    if (val !== def.target) {
      const other = def.mode === "perim" ? w * h : (w + h) * 2;
      if (other === def.target) return bad(def.mode === "perim" ? "area-for-perimeter" : "perimeter-for-area", def.mode === "perim" ? `這個是「面積」${def.target} 格。周長是繞外面一圈的長度喔。` : `這個是「周長」${def.target}。面積是裡面有幾格喔。`);
      return bad(null, `這個的${word}不是 ${def.target}。算算看：${def.mode === "perim" ? "長、寬、長、寬加起來" : "一排幾格、有幾排"}。`);
    }
    if (found.some(([a, b]) => a === L && b === S)) { traps.add("same-rotated"); board.say("頁頁：這個找過了。橫著擺、直著擺是同一種長方形。"); return; }
    found.push([L, S]); onCharge?.(found.length / def.need);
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
    board.setTitle("切好了！這塊地板的面積一共是幾平方公尺？（一格是 1 平方公尺）");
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
    if (++wrongPicks >= 2) { hints = 3; say(3, `把兩塊各自的面積加起來：${found.map((f) => `${f.w}×${f.h}＝${f.w * f.h}`).join("，")}，一共 ${def.target}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2400); }
    else { hints = Math.max(hints, 1); say(1, v === def.a * def.b ? "那是把缺的那一角也算進去了。分開算兩塊長方形，再加起來。" : "分開算：每一塊「一排幾格 × 幾排」，再把兩塊加起來。"); }
  }
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) {
      hints = 3; board.locked = true;
      if (compound) {
        say(3, "我們一起切：橫著切一刀，上面一塊、下面一塊。");
        found.length = 0;
        const top = def.corner >= 2, x0 = def.corner % 2 ? ox : ox + def.c;      // 缺角那幾排比較窄
        const narrow = { c: x0, r: top ? oy + def.b - def.d : oy, w: def.a - def.c, h: def.d }, wide = { c: ox, r: top ? oy : oy + def.d, w: def.a, h: def.b - def.d };
        setTimeout(() => { found.push(wide); setTimeout(() => { found.push(narrow); board.locked = false; ask(); }, 600); }, 700);
      } else {
        say(3, `我們一起找：${word}是 ${def.target} 的長方形有這些。`);
        const rest = def.kinds.filter(([a, b]) => !found.some(([p, q]) => p === a && q === b)); let k = 0;
        const go = () => { const n = rest[k++]; if (!n || (def.mode === "area" && found.length >= def.need)) { board.locked = false; return finish(); } draft = { c: 1, r: 1, w: n[0], h: n[1] }; setTimeout(() => { found.push(n); setTimeout(go, 350); }, 650); };
        setTimeout(go, 700);
      }
    } else if (tries >= 4 && hints < 2) { hints = 2; showCalc = true; say(2, compound ? "粉紅色的虛線是可以切的地方，照著劃一刀。" : `拉的時候，我把${word}寫在旁邊給你看。`); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, compound ? "從 L 形「轉彎」的那個角，直直地切過去，兩邊就都是長方形。" : def.mode === "perim" ? "周長是繞外面一圈：長＋寬＋長＋寬。" : "面積是裡面一共有幾格：一排幾格 × 有幾排。"); }
  };

  const title = compound ? "用手指在 L 形的地板上劃一刀，把它切成兩塊長方形。" : def.mode === "perim" ? `拉長方形右下角的金色圓鈕，做出「周長」是 ${def.target} 的長方形，找出所有不一樣的。` : `拉長方形右下角的金色圓鈕，做出「面積」是 ${def.target} 格的長方形，找出 ${def.need} 種。`;
  board = openBoard(host, { W, title, buttons: compound ? ["undo"] : [{ id: "keep", label: "就是它", gold: true, on: keep }, ...(def.mode === "perim" ? [{ id: "all", label: "找完了", on: allDone }] : []), "undo"] });
  board.handle = false;
  board.onUndo = () => { if (asking) return true; if (compound) { found.length = 0; board.setTitle(title); return true; } found.pop(); return true; };

  const cell = (x, y) => [Math.max(0, Math.min(COLS, Math.round((x - GX) / CELL))), Math.max(0, Math.min(ROWS, Math.round((y - GY) / CELL)))];      // 最近的格線交點
  const inGrid = (x, y) => x >= GX - 10 && x <= GX + COLS * CELL + 10 && y >= GY - 10 && y <= GY + ROWS * CELL + 10;
  if (!compound) {
    // 面積、周長：格子上一開始就有一個長方形。拉右下角的圓鈕＝調大小；按住長方形本身＝搬位置；按空的地方＝從那裡重新拉一個
    draft = { c: 2, r: 1, w: 2, h: 2 };
    const knob = () => [GX + (draft.c + draft.w) * CELL, GY + (draft.r + draft.h) * CELL];
    board.onDown = (x, y) => {
      if (!inGrid(x, y)) return false;
      const [kx, ky] = knob(), [c, r] = cell(x, y);
      if (Math.hypot(x - kx, y - ky) < 18) grab = { kind: "size" };
      else if (x > GX + draft.c * CELL && x < kx && y > GY + draft.r * CELL && y < ky) grab = { kind: "move", dc: (x - GX) / CELL - draft.c, dr: (y - GY) / CELL - draft.r };
      else { draft = { c: Math.min(c, COLS - 1), r: Math.min(r, ROWS - 1), w: 1, h: 1 }; grab = { kind: "size" }; }
      return true;
    };
    board.onMove = (x, y) => {
      if (!grab) return;
      if (grab.kind === "size") { const [c, r] = cell(x, y); draft.w = Math.max(1, Math.min(COLS - draft.c, c - draft.c)); draft.h = Math.max(1, Math.min(ROWS - draft.r, r - draft.r)); }
      else { draft.c = Math.max(0, Math.min(COLS - draft.w, Math.round((x - GX) / CELL - grab.dc))); draft.r = Math.max(0, Math.min(ROWS - draft.h, Math.round((y - GY) / CELL - grab.dr))); }
    };
    board.onUp = () => { grab = null; onCharge?.(0.4); };
    board.demo(() => { const [kx, ky] = knob(); return [[kx, ky], [kx + CELL * 3, ky + CELL * 2], [kx + CELL, ky + CELL * 3]]; });
  } else {
    // L 形：劃一刀。劃橫的＝橫切、劃直的＝直切，吸到最近的格線；只點一下也可以（挑最近的那條格線）
    const cutAt = (x0, y0, x1, y1) => {
      const moved = Math.hypot(x1 - x0, y1 - y0) > 6, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, fx = (mx - GX) / CELL, fy = (my - GY) / CELL;
      const horiz = moved ? Math.abs(x1 - x0) >= Math.abs(y1 - y0) : Math.abs(fy - Math.round(fy)) < Math.abs(fx - Math.round(fx));
      return horiz ? { dir: "h", at: Math.round(fy) } : { dir: "v", at: Math.round(fx) };
    };
    // 可以切的兩條線：都通過缺角的那個轉彎
    const good = { h: def.corner >= 2 ? oy + def.b - def.d : oy + def.d, v: def.corner % 2 ? ox + def.a - def.c : ox + def.c };
    const doCut = (cut) => {
      if (found.length) return;
      const inside = cut.dir === "h" ? cut.at > oy && cut.at < oy + def.b : cut.at > ox && cut.at < ox + def.a;
      if (!inside) return;                    // 劃在地板外面：不算
      steps++;
      if (cut.at !== good[cut.dir]) { tries++; cutBad = { ...cut, t: board.time }; traps.add("cut-not-at-corner"); board.say("頁頁：這樣切，有一塊不是長方形。找找 L 形轉彎的那個角，從那裡切。"); return giveHint(); }
      const low = def.corner >= 2, right = def.corner % 2 === 1;      // 缺的角在下面？在右邊？
      if (cut.dir === "h") found.push({ c: ox, r: low ? oy : oy + def.d, w: def.a, h: def.b - def.d }, { c: right ? ox : ox + def.c, r: low ? oy + def.b - def.d : oy, w: def.a - def.c, h: def.d });
      else found.push({ c: right ? ox : ox + def.c, r: oy, w: def.a - def.c, h: def.b }, { c: right ? ox + def.a - def.c : ox, r: low ? oy : oy + def.d, w: def.c, h: def.b - def.d });
      onCharge?.(0.7); ask();
    };
    board.onDown = (x, y) => { if (asking || found.length || !inGrid(x, y)) return false; grab = { x0: x, y0: y, x, y }; cutPrev = cutAt(x, y, x, y); return true; };
    board.onMove = (x, y) => { if (!grab) return; grab.x = x; grab.y = y; cutPrev = cutAt(grab.x0, grab.y0, x, y); };
    board.onUp = () => { if (!grab) return; const c = cutAt(grab.x0, grab.y0, grab.x, grab.y); grab = null; cutPrev = null; doCut(c); };
    board.demo([[GX + CELL * 0.5, GY + CELL * 1.5], [GX + Math.max(2, ox - 1) * CELL, GY + CELL * 1.5]]);      // 示範在地板外面的空格子上劃（只示範手勢，不洩漏答案）
    Object.assign(result, { good });
  }
  const OKC = ["rgba(88,208,184,.75)", "rgba(240,138,176,.75)"];
  // 一個長方形（格子座標）：底色＋裡面的格線＋外框
  const box = (g, c, r, w, h, fill, edge, lw = 2) => {
    const x0 = GX + c * CELL, y0 = GY + r * CELL;
    rect(g, x0, y0, w * CELL, h * CELL, fill);
    for (let i = 1; i < w; i++) line(g, x0 + i * CELL, y0, x0 + i * CELL, y0 + h * CELL, "rgba(255,255,255,.45)", 0.6);
    for (let i = 1; i < h; i++) line(g, x0, y0 + i * CELL, x0 + w * CELL, y0 + i * CELL, "rgba(255,255,255,.45)", 0.6);
    rect(g, x0, y0, w * CELL, h * CELL, null, edge, lw);
  };
  // 右邊：找到的幾種。LK＝一格畫多寬；有 16 格長的那一題畫小一點，後面的字才不會被按鈕蓋住
  const LX = GX + COLS * CELL + 10, LK = Math.min(2.2, 29 / Math.max(1, ...(def.kinds ?? []).map((k) => k[0])));
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g;
    // 格子：淡淡的格線＋交點的圓點（看得出可以在哪裡拉）
    rect(g, GX, GY, COLS * CELL, ROWS * CELL, "rgba(36,28,70,.6)");
    for (let c = 0; c <= COLS; c++) line(g, GX + c * CELL, GY, GX + c * CELL, GY + ROWS * CELL, "rgba(122,108,192,.45)", 0.6);
    for (let r = 0; r <= ROWS; r++) line(g, GX, GY + r * CELL, GX + COLS * CELL, GY + r * CELL, "rgba(122,108,192,.45)", 0.6);
    if (compound) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (inShape(c, r)) rect(g, GX + c * CELL, GY + r * CELL, CELL, CELL, "#3d5a78", "#6a90b0", 0.6);
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) disc(g, GX + c * CELL, GY + r * CELL, 0.9, "#9a8ce0");
    if (compound) {
      found.forEach((f, i) => { box(g, f.c, f.r, f.w, f.h, OKC[i % 2], "#ffffff"); text(g, `${f.w} × ${f.h}`, GX + (f.c + f.w / 2) * CELL, GY + (f.r + f.h / 2) * CELL, "#ffffff", 9); });
    } else {
      // 找到的：小小的畫在右邊，一排一個，旁邊寫 長 × 寬
      found.forEach(([a, b], i) => {
        const x0 = LX, y0 = GY + 2 + i * 26, k = LK;
        rect(g, x0, y0, a * k, b * k, OKC[i % 2], "#ffffff", 1);
        text(g, `${a} × ${b}`, x0 + a * k + 5, y0 + (b * k) / 2, "#ffffff", 8, true, "left");
      });
    }
    if (draft) {
      const bad = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0, { c, r, w, h } = draft;
      box(g, c, r, w, h, bad ? "rgba(255,90,90,.7)" : "rgba(242,194,74,.7)", bad ? "#ff5a5a" : "#fff0a8");
      // 長和寬寫在邊上（上面寫長、左邊寫寬）
      text(g, `長 ${w}`, GX + (c + w / 2) * CELL, r > 0 ? GY + r * CELL - 6 : GY + r * CELL + 7, "#fff0a8", 9);
      text(g, `寬 ${h}`, GX + c * CELL + (c > 1 ? -4 : 4), GY + (r + h / 2) * CELL, "#fff0a8", 9, true, c > 1 ? "right" : "left");
      if (showCalc && !compound) text(g, `${word} ${def.mode === "perim" ? (w + h) * 2 : w * h}`, GX + (c + w / 2) * CELL, GY + (r + h / 2) * CELL, "#2a1b05", 8);
    }
    if (draft && !compound && doneT < 0) {      // 右下角的金色圓鈕（拉它調大小）
      const kx = GX + (draft.c + draft.w) * CELL, ky = GY + (draft.r + draft.h) * CELL;
      disc(g, kx, ky, 10, grab?.kind === "size" ? "#fff0a8" : "#f2c24a", "#5a3a10", 1.6);
      line(g, kx - 3, ky - 3, kx + 3, ky + 3, "#5a3a10", 1.6); line(g, kx + 3, ky + 3, kx + 0.2, ky + 3, "#5a3a10", 1.6); line(g, kx + 3, ky + 3, kx + 3, ky + 0.2, "#5a3a10", 1.6); line(g, kx - 3, ky - 3, kx - 0.2, ky - 3, "#5a3a10", 1.6); line(g, kx - 3, ky - 3, kx - 3, ky - 0.2, "#5a3a10", 1.6);
    }
    if (compound) {
      const cutLine = (c, color, lw, dash) => (c.dir === "h" ? line(g, GX + (ox - 0.6) * CELL, GY + c.at * CELL, GX + (ox + def.a + 0.6) * CELL, GY + c.at * CELL, color, lw, dash) : line(g, GX + c.at * CELL, GY + (oy - 0.6) * CELL, GX + c.at * CELL, GY + (oy + def.b + 0.6) * CELL, color, lw, dash));
      if (hints >= 2 && !found.length) for (const dir of ["h", "v"]) cutLine({ dir, at: result.good[dir] }, "#ff8ab0", 1.6, [4, 3]);
      if (cutPrev && !found.length) cutLine(cutPrev, "#ffffff", 2.4, [5, 3]);
      if (cutBad && t - cutBad.t < 0.7) { if (Math.floor(t * 12) % 2 === 0) cutLine(cutBad, "#ff5a5a", 2.6); } else cutBad = null;
    }
    if (doneT >= 0 && doneT < 0.5 && Math.floor(t * 10) % 2 === 0) rect(g, GX, GY, COLS * CELL, ROWS * CELL, null, "#ffffff", 2);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { CELL, GX, GY, ox, oy }; result.state = () => ({ draft, found, asking });
  return result;
}
