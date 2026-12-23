// 操作板的底層（四年級素養任務企劃書 第 7.1 節）：
//   一塊板子（畫布）＋右邊幾顆鈕＋上面一行說明。
//   這裡只管「手勢」和「片」：拖放、旋轉、翻面、復原、重來；
//   每一種任務（全等疊合、量角盤、圖形分類、畫線板、格子圖、積木堆…）自己決定目標、片、怎樣算完成。
// 共同規則：可以一直試、不限時；每一步都可以復原；滑鼠和手指都能用（不用長按、雙擊）。
// 2026-12-01 使用者：題目不用像素畫，以易讀、好操作為主，圖形盡量大。
//   → 板子改用螢幕本身的解析度畫（線條、文字都是清楚的），板子加高（130 格，原本 96），圖形跟著放大。
//   座標還是用「格」（板子寬 W 格、高 BH 格），畫的時候自動放大到螢幕大小。
// 旋轉：兩根手指一扭、拖圖形旁邊的金色圓鈕、或按「轉」；轉的時候是連續的，放開停在最近的 15°。

import { el } from "../ui.js";

export const BH = 130;                      // 板子高幾格（寬跟戰鬥畫面一樣）
/** 右邊有按鈕的板子，圖最多畫到第幾格：按鈕欄占板子右邊 20%（style.css 的 .sbbtns），圖要留在它的左邊才不會被蓋住 */
export const usableW = (W) => Math.floor(W * 0.79);
export const SNAP = 15;                     // 放開時停在幾度的倍數
const RAD = Math.PI / 180;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
export const norm = (a) => ((a % 360) + 360) % 360;
export const snapDeg = (a, step = SNAP) => norm(Math.round(a / step) * step);

// ── 形狀：多邊形（單位＝格）。位置一律用「外框的中心」，轉、翻面都繞著中心 ──
/** 把形狀翻面（flip＝左右翻）、順時針轉 ang 度、放大 u 倍 → 以中心為原點的頂點 */
export function shapePts(pts, u = 1, ang = 0, flip = false) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD);
  return pts.map(([x, y]) => { const X = (x - cx) * (flip ? -1 : 1) * u, Y = (y - cy) * u; return [r4(X * c - Y * s), r4(X * s + Y * c)]; });
}
/** 不管轉到哪個角度，最遠會伸到離中心幾格（P＝以中心為原點的頂點）。排位置時留這麼多，轉來轉去也不會碰到別人 */
export const reach = (P) => Math.max(...P.map(([x, y]) => Math.hypot(x, y)));
/** 兩個形狀擺成這樣之後，是不是完全一樣（頂點一個對一個） */
export function sameShape(ptsA, angA, flipA, ptsB, angB = 0, flipB = false) {
  if (ptsA.length !== ptsB.length) return false;
  const A = shapePts(ptsA, 1, angA, flipA), B = shapePts(ptsB, 1, angB, flipB);
  return A.every(([x, y]) => B.some(([p, q]) => Math.abs(x - p) < 0.03 && Math.abs(y - q) < 0.03));
}
/** 點 (x, y) 在不在多邊形 P 裡面 */
export function inPoly(P, x, y) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if (yi > y !== yj > y && x < xi + ((y - yi) / (yj - yi)) * (xj - xi)) inside = !inside;
  }
  return inside;
}

// ── 畫圖的小工具（g＝畫布，座標單位＝格；顏色用 "#rrggbb" 或 rgba()） ──
/** 多邊形：P＝頂點（相對 (cx, cy)）；fill、stroke 可以不給 */
export function poly(g, P, cx, cy, fill, stroke, lw = 1.2, dash = null) {
  g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(cx + x, cy + y) : g.moveTo(cx + x, cy + y))); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = "round"; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]); }
}
/** 一條線 */
export function line(g, x0, y0, x1, y1, color, lw = 1, dash = null) {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "round"; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]);
}
/** 實心圓 */
export function disc(g, x, y, r, color, stroke = null, lw = 1) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
/** 一段弧線（角度用數學的：0＝右、逆時針為正；從 a0 到 a1） */
export function arc(g, cx, cy, r, a0, a1, color, lw = 1, dash = null) {
  g.beginPath(); g.arc(cx, cy, r, -a0 * RAD, -a1 * RAD, a1 > a0); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "butt"; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]);
}
/** 長方形 */
export function rect(g, x, y, w, h, fill, stroke = null, lw = 1, dash = null) {
  if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.setLineDash(dash ?? []); g.strokeRect(x, y, w, h); g.setLineDash([]); }
}
/** 字（中文、數字都可以）。size＝字高幾格；(x, y)＝中心 */
export function text(g, str, x, y, color = "#ffffff", size = 8, bold = true, align = "center") {
  g.font = `${bold ? 800 : 500} ${size}px system-ui, "Noto Sans TC", sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  // 淺色的字加一圈深色的邊：疊在什麼顏色上都讀得到。深色的字（寫在淺色卡片上的）不加，不然會糊成一團
  const m = /^#([0-9a-f]{6})$/i.exec(color), lum = m ? (parseInt(m[1].slice(0, 2), 16) * 3 + parseInt(m[1].slice(2, 4), 16) * 6 + parseInt(m[1].slice(4, 6), 16)) / 10 : 255;
  if (lum > 110) { g.lineWidth = size * 0.28; g.strokeStyle = "rgba(18,13,36,.85)"; g.lineJoin = "round"; g.strokeText(String(str), x, y); }
  g.fillStyle = color; g.fillText(String(str), x, y);
}
/** 畫一片（板子的 piece）：ramp＝[外框, 暗, 身體, 亮]；opts：alpha、stroke（外框顏色）、lw、dash、fill */
export function drawPiece(g, p, ramp = p.ramp, { alpha = 1, stroke = ramp[0], lw = 1.4, dash = null, fill = ramp[2], x = p.x, y = p.y } = {}) {
  g.globalAlpha = alpha;
  poly(g, p.P, x, y, fill, stroke, lw, dash);
  g.globalAlpha = 1;
}

/**
 * 開一塊操作板。host＝戰鬥畫面的 .battle；W＝板子寬幾格；title＝上面那行說明；
 * buttons＝右邊要哪幾顆鈕：內建 "rot"（轉）、"flip"（翻面）、"undo"（復原）、"reset"（重來），或自己的 { id, label, gold, on }。
 * 回傳 api：{ root, cv, g, W, pieces, add(piece), buttons, onDraw, onDrop, onChange, onDown/onMove/onUp, say, setTitle, label, close … }
 *   piece＝{ id, pts, ang（順時針幾度）, flip, x, y（中心，格）, ramp, u, canRot, fixed, pad }；板子幫它算頂點（p.P）、處理拖、轉、翻、復原
 *     pad＝拖到最右邊時，中心離按鈕欄至少幾格（沒給＝整片都留在按鈕欄左邊，不會躲到按鈕底下）
 */
export function openBoard(host, { W, title, buttons = ["rot", "flip", "undo", "reset"] }) {
  const cv = el("canvas.sbcv", { width: W * 2, height: BH * 2 }), g = cv.getContext("2d");
  cv.style.aspectRatio = `${W} / ${BH}`;
  const msg = el("div.sbtitle", {}, title);
  const BUILTIN = { rot: ["轉", true, () => act("rot")], flip: ["翻面", true, () => act("flip")], undo: ["復原", false, () => undo()], reset: ["重來", false, () => reset()] };
  const B = {};
  for (const b of buttons) {
    const [label, gold, on] = typeof b === "string" ? BUILTIN[b] : [b.label, b.gold, b.on];
    B[typeof b === "string" ? b : b.id] = el(`button.btn.small.sbbtn${gold ? ".gold" : ""}`, { onclick: () => { if (!locked) on(); } }, label);
  }
  const btns = el(`div.sbbtns${buttons.length <= 2 ? ".one" : ""}`, {}, ...Object.values(B));
  const body = el("div.sbbody", {}, cv, btns);
  const root = el("div.sealboard", {}, msg, body);
  host.append(root);

  const pieces = [], history = [];
  let sel = null, drag = null, twist = null, turn = null, custom = false, alive = true, t = 0, last = performance.now(), locked = false, scale = 2;
  const ptrs = new Map(), edge = buttons.length ? usableW(W) : W;          // 拖的片、轉的圓鈕最右邊只到這裡
  const api = { root, cv, g, W, pieces, buttons: B, btns, onDraw: null, onDrop: null, onChange: null, onDown: null, onMove: null, onUp: null, onUndo: null, title: msg, handle: true, rotStep: 45,
    get selected() { return sel; }, set selected(p) { sel = p; }, get locked() { return locked; }, set locked(v) { locked = v; }, get time() { return t; } };

  /** 換上面那行說明；say＝頁頁說的話（提示），顏色不一樣 */
  api.setTitle = (text_) => { msg.textContent = text_; msg.classList.remove("hint"); };
  api.say = (text_) => { msg.textContent = text_; msg.classList.add("hint"); };
  /** 在板子上放一行字（網頁的字）。(x, y)＝板子上的格 */
  api.label = (text_, x, y, cls = "") => { const d = el(`div.sblabel${cls}`, { style: `left:${(x / W) * 100}%;top:${(y / BH) * 100}%` }, text_); body.append(d); return d; };

  /** 把右邊的鈕換成幾個答案讓他選（做完之後「這是多少？」用）。opts＝[{ label, value }]；onPick(value, 那顆鈕) */
  api.choices = (opts, onPick) => {
    btns.replaceChildren(...opts.map((o) => el("button.btn.small.sbbtn.gold", { onclick: (e) => { if (!locked) onPick(o.value, e.currentTarget); } }, o.label)));
    btns.classList.remove("one"); btns.classList.add("col");
  };
  /**
   * 手指示範（2026-12-01 使用者：操作要很直觀）：一開始有一根半透明的手指在板子上示範一次手勢（一直重播），
   * 玩家自己一碰板子就消失。pts＝手指經過的幾個點（格）；只有一個點＝點一下。給函式的話每一格都重新問一次路線（東西會動的時候用）。
   */
  let demo = null, demoT = 0;
  api.demo = (pts) => { demo = pts; demoT = 0; };
  const drawDemo = (dt) => {
    if (!demo || locked) return;
    demoT += dt;
    const pts = typeof demo === "function" ? demo() : demo; if (!pts?.length) return;
    const tap = pts.length === 1, T = tap ? 1.5 : 2.6, u = (demoT % T) / T;
    // 出現 → 按下 → 移動 → 放開 → 停一下
    const press = tap ? u > 0.25 && u < 0.5 : u > 0.14 && u < 0.78, k = tap ? 0 : Math.max(0, Math.min(1, (u - 0.2) / 0.5)), e = k * k * (3 - 2 * k);
    if (u > 0.9) return;
    let len = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
    let d = e * len, x = pts[0][0], y = pts[0][1];
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const q = seg[i] ? Math.min(1, d / seg[i]) : 0; x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q; y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q; break; } d -= seg[i]; }
    const a = Math.min(1, u / 0.1) * (u > 0.82 ? (0.9 - u) / 0.08 : 1);
    if (press && !tap) { g.globalAlpha = a * 0.45; line(g, pts[0][0], pts[0][1], x, y, "#ffffff", 3, [1, 5]); }
    g.globalAlpha = a;
    if (press) disc(g, x, y, 11, "rgba(255,243,176,.35)");
    // 手指：一顆圓（指尖）＋下面一截（指節）
    g.beginPath(); g.roundRect(x - 4.5, y - 1, 9, 17, 4.5); g.fillStyle = "rgba(255,255,255,.92)"; g.fill(); g.strokeStyle = "rgba(42,32,80,.9)"; g.lineWidth = 1.2; g.stroke();
    disc(g, x, y, press ? 4.2 : 5.2, "#ffffff", "rgba(42,32,80,.9)", 1.2);
    g.globalAlpha = 1;
  };

  const remask = (p) => {
    p.P = shapePts(p.pts, p.u, p.ang, p.flip); p.r = reach(p.P);
    p.box = [Math.min(...p.P.map((q) => q[0])), Math.min(...p.P.map((q) => q[1])), Math.max(...p.P.map((q) => q[0])), Math.max(...p.P.map((q) => q[1]))];
  };
  api.add = (p) => { p.ang ??= 0; p.flip ??= false; p.home = [p.x, p.y]; p.tx = p.x; p.ty = p.y; remask(p); pieces.push(p); p.start = { ang: p.ang, flip: p.flip }; return p; };
  const snap = () => pieces.map((p) => ({ p, ang: p.ang, flip: p.flip, tx: p.tx, ty: p.ty, on: p.on }));
  const restore = (st) => { for (const s of st) { Object.assign(s.p, { ang: s.ang, flip: s.flip, tx: s.tx, ty: s.ty, on: s.on }); remask(s.p); } };
  api.push = () => { history.push(snap()); if (history.length > 40) history.shift(); };
  const canRot = (p) => p && p.canRot !== false && !p.fixed;
  function act(kind) {
    if (locked || !sel) return;
    if (kind === "rot" && !canRot(sel)) return;
    api.push();
    // 翻面＝把現在看到的樣子左右翻過來（所以轉的角度要跟著反過來）
    if (kind === "rot") sel.ang = norm(sel.ang + api.rotStep); else { sel.flip = !sel.flip; sel.ang = norm(-sel.ang); }
    remask(sel); sel.pop = 1;
    api.onChange?.(kind, sel);
  }
  function undo() { if (locked) return; if (api.onUndo?.()) return; if (!history.length) return; restore(history.pop()); api.onChange?.("undo", null); }
  function reset() {
    if (locked) return;
    api.push();
    for (const p of pieces) { p.ang = p.start.ang; p.flip = p.start.flip; p.tx = p.home[0]; p.ty = p.home[1]; p.on = false; remask(p); }
    api.onChange?.("reset", null);
  }
  api.act = act; api.remask = remask;

  // 螢幕座標 → 板子上的格
  api.toLocal = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * BH]; };
  const hit = (x, y) => {
    // 手指比較粗：外框外面多 6 格也算點到；同時點到好幾片的話，拿中心離手指最近的那一片
    let best = null, bd = 1e9;
    for (const p of pieces) {
      if (p.fixed || p.hidden) continue;
      const lx = x - p.x, ly = y - p.y, d = Math.hypot(lx, ly);
      if (lx >= p.box[0] - 8 && ly >= p.box[1] - 8 && lx <= p.box[2] + 8 && ly <= p.box[3] + 8 && d <= bd) { best = p; bd = d; }
    }
    return best;
  };
  // 轉的圓鈕：在選到的那一片「上面」，跟著它一起轉；太靠邊（或快被右邊的按鈕蓋住）就往板子裡面收
  const knob = (p) => {
    const a = p.ang * RAD, d = p.r + 15;
    return [Math.max(11, Math.min(edge - 11, p.x + Math.sin(a) * d)), Math.max(11, Math.min(BH - 11, p.y - Math.cos(a) * d))];
  };
  api.knobOf = knob;
  const pairAngle = () => { const [a, b] = [...ptrs.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; };
  const endRot = (p) => { p.ang = snapDeg(p.ang); remask(p); p.pop = 1; api.onChange?.("rot", p); };

  cv.addEventListener("pointerdown", (e) => {
    if (locked) return;
    demo = null;                              // 玩家自己動手了：示範的手指收起來
    const [x, y] = api.toLocal(e);
    ptrs.set(e.pointerId, [x, y]);
    try { cv.setPointerCapture?.(e.pointerId); } catch { /* 有些瀏覽器抓不到這根手指：沒關係，照樣收得到移動 */ }
    // 第二根手指放上來：兩指一扭，選到的那一片跟著轉
    if (ptrs.size === 2) {
      const p = drag?.p ?? sel;
      if (canRot(p) && !turn) { e.preventDefault(); api.push(); twist = { p, a0: pairAngle(), ang0: p.ang }; }
      return;
    }
    if (ptrs.size > 2) return;
    if (api.handle && canRot(sel) && !sel.hidden) {
      const [kx, ky] = knob(sel);
      if (Math.hypot(x - kx, y - ky) < 17) { e.preventDefault(); api.push(); turn = { p: sel, id: e.pointerId }; return; }
    }
    const p = hit(x, y);
    if (!p) { if (api.onDown?.(x, y)) { e.preventDefault(); custom = e.pointerId; } return; }
    e.preventDefault();
    sel = p; pieces.splice(pieces.indexOf(p), 1); pieces.push(p);            // 拿起來的放最上面
    drag = { p, id: e.pointerId, dx: p.x - x, dy: p.y - y, moved: false, x0: x, y0: y, before: snap() };
  });
  cv.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const [x, y] = api.toLocal(e);
    ptrs.set(e.pointerId, [x, y]);
    if (twist && ptrs.size >= 2) { twist.p.ang = norm(twist.ang0 + pairAngle() - twist.a0); remask(twist.p); }
    if (turn && turn.id === e.pointerId) { turn.p.ang = norm(Math.atan2(y - turn.p.y, x - turn.p.x) / RAD + 90); remask(turn.p); }
    if (custom === e.pointerId) api.onMove?.(x, y);
    if (drag && drag.id === e.pointerId) {
      if (Math.hypot(x - drag.x0, y - drag.y0) > 3) drag.moved = true;
      drag.p.x = drag.p.tx = Math.max(6, Math.min(edge - (drag.p.pad ?? drag.p.r), x + drag.dx)); drag.p.y = drag.p.ty = Math.max(6, Math.min(BH - 6, y + drag.dy));
      api.onDragMove?.(drag.p);
    }
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (twist && ptrs.size < 2) { const p = twist.p; twist = null; endRot(p); }
    if (turn && turn.id === e.pointerId) { const p = turn.p; turn = null; endRot(p); }
    if (custom === e.pointerId) { custom = false; api.onUp?.(); }
    if (drag && drag.id === e.pointerId) {
      const d = drag; drag = null;
      if (!d.moved) { api.onChange?.("select", d.p); return; }
      history.push(d.before);
      api.onDrop?.(d.p);                        // 任務決定：吸到目標上，或彈回原位
    }
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

  // 畫布的解析度跟著螢幕：一格畫成幾個螢幕上的點（線條、文字才會清楚）
  const fit = () => {
    const want = Math.max(1, Math.min(6, ((cv.clientWidth || 600) * (window.devicePixelRatio || 1)) / W));
    if (Math.abs(want - scale) > 0.01 || cv.width !== Math.round(W * want)) { scale = want; cv.width = Math.round(W * scale); cv.height = Math.round(BH * scale); }
  };
  const loop = (now) => {
    if (!alive || !root.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    for (const p of pieces) {
      if (drag?.p !== p) { p.x += (p.tx - p.x) * Math.min(1, dt * 16); p.y += (p.ty - p.y) * Math.min(1, dt * 16); }
      if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 6);
    }
    fit();
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, W, BH);
    api.onDraw?.(t, dt);
    // 轉的圓鈕：一條虛線連到圖形、一顆金色的圓、裡面一個「轉」的箭頭
    if (api.handle && !locked && canRot(sel) && !sel.hidden) {
      const [kx, ky] = knob(sel);
      line(g, sel.x, sel.y, kx, ky, "rgba(255,240,168,.7)", 1, [2, 2]);
      disc(g, kx, ky, 10.5, turn ? "#fff0a8" : "#f2c24a", "#5a3a10", 1.6);
      arc(g, kx, ky, 5.5, 60, 330, "#5a3a10", 1.8);
      poly(g, [[3, -7.6], [8.6, -4.4], [3.2, -1.2]], kx, ky, "#5a3a10");
    }
    drawDemo(dt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.close = () => { alive = false; root.classList.add("out"); setTimeout(() => root.remove(), 260); };
  api.dragging = () => drag?.p ?? null;
  api.turning = () => (turn ?? twist)?.p ?? null;
  return api;
}
