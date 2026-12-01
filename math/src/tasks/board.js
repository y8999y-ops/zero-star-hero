// 操作板的底層（四年級素養任務企劃書 第 7.1 節）：
//   一塊像素畫的板子（畫布）＋右邊幾顆鈕＋上面一行說明。
//   這裡只管「手勢」和「片」：拖放、旋轉、翻面、復原、重來；
//   每一種任務（全等疊合、量角盤、圖形分類、畫線板…）自己決定目標、片、怎樣算完成。
// 共同規則：可以一直試、不限時；每一步都可以復原；滑鼠和手指都能用（不用長按、雙擊）。
// 旋轉（2026-12-01 使用者：要更細、更直觀，兩隻手指可以直接轉）：
//   ・兩根手指：按住一片再放上第二根手指，兩指一扭，圖形跟著轉
//   ・一根手指或滑鼠：選到的那一片旁邊有一顆圓鈕，拖著它繞圈
//   ・按鈕「轉」：一次 45°
//   轉的時候是連續的；放開時停在最近的 15°。

import { el } from "../ui.js";

export const BH = 96;                       // 板子高幾格（寬跟戰鬥畫面一樣）
export const SNAP = 15;                     // 放開時停在幾度的倍數
const RAD = Math.PI / 180;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
export const norm = (a) => ((a % 360) + 360) % 360;
export const snapDeg = (a, step = SNAP) => norm(Math.round(a / step) * step);

// ── 形狀：多邊形（單位＝格）。位置一律用「外框的中心」，轉、翻面都繞著中心 ──
/** 把形狀翻面（flip＝左右翻）、順時針轉 ang 度、放大 u 倍 → 以中心為原點的頂點（像素） */
export function shapePts(pts, u = 1, ang = 0, flip = false) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD);
  return pts.map(([x, y]) => { const X = (x - cx) * (flip ? -1 : 1) * u, Y = (y - cy) * u; return [r4(X * c - Y * s), r4(X * s + Y * c)]; });
}
/** 頂點（像素，以中心為原點）→「哪些像素在裡面」的表：{ w, h, a, ox, oy }（ox、oy＝表的左上角離中心多遠） */
export function rasterize(P) {
  const ox = Math.floor(Math.min(...P.map((p) => p[0]))), oy = Math.floor(Math.min(...P.map((p) => p[1])));
  const w = Math.max(1, Math.ceil(Math.max(...P.map((p) => p[0]))) - ox), h = Math.max(1, Math.ceil(Math.max(...P.map((p) => p[1]))) - oy);
  const a = new Uint8Array(w * h), n = P.length;
  for (let y = 0; y < h; y++) {
    const yy = oy + y + 0.5, xs = [];
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if (yi > yy !== yj > yy) xs.push(xi + ((yy - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k] - ox)); x < Math.min(w, Math.round(xs[k + 1] - ox)); x++) a[y * w + x] = 1;
  }
  return { w, h, a, ox, oy };
}
export const maskOf = (pts, u, ang = 0, flip = false) => rasterize(shapePts(pts, u, ang, flip));
const at = (m, x, y) => (x >= m.ox && y >= m.oy && x < m.ox + m.w && y < m.oy + m.h ? m.a[(y - m.oy) * m.w + (x - m.ox)] : 0);
/** 兩張表（中心對齊）哪些像素不一樣：fn(x, y)（相對中心）每個不一樣的像素叫一次；回傳不一樣的比例 */
export function maskDiff(A, B, fn) {
  const x0 = Math.min(A.ox, B.ox), y0 = Math.min(A.oy, B.oy), x1 = Math.max(A.ox + A.w, B.ox + B.w), y1 = Math.max(A.oy + A.h, B.oy + B.h);
  let d = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const p = at(A, x, y), q = at(B, x, y);
    if (p || q) n++; if (p !== q) { d++; fn?.(x, y); }
  }
  return n ? d / n : 0;
}
/** 兩個形狀擺成這樣之後，是不是完全一樣（頂點一個對一個）。用頂點比，不用像素比：斜著轉的時候像素會差一兩格 */
export function sameShape(ptsA, angA, flipA, ptsB, angB = 0, flipB = false) {
  if (ptsA.length !== ptsB.length) return false;
  const A = shapePts(ptsA, 1, angA, flipA), B = shapePts(ptsB, 1, angB, flipB);
  return A.every(([x, y]) => B.some(([p, q]) => Math.abs(x - p) < 0.03 && Math.abs(y - q) < 0.03));
}

const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const pack = ([r, g, b], a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
/** "#rrggbb" → 畫布用的顏色數字 */
export const col = (c, a = 255) => pack(rgb(c), a);

/** 把一張表畫到畫布上（像素畫：身體、左上亮邊、右下暗邊、外框）。(cx, cy)＝中心；ramp＝[外框, 暗, 身體, 亮] */
export function paintMask(D, W, H, m, cx, cy, ramp, alpha = 255) {
  const C = ramp.map((c) => pack(rgb(c), alpha)), x0 = cx + m.ox, y0 = cy + m.oy;
  const in_ = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.a[y * m.w + x] : 0);
  for (let y = -1; y <= m.h; y++) for (let x = -1; x <= m.w; x++) {
    const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    if (in_(x, y)) D[Y * W + X] = !in_(x - 1, y) || !in_(x, y - 1) ? C[3] : !in_(x + 1, y) || !in_(x, y + 1) ? C[1] : C[2];
    else if (in_(x - 1, y) || in_(x + 1, y) || in_(x, y - 1) || in_(x, y + 1)) D[Y * W + X] = C[0];
  }
}
/** 只畫外圈一圈（虛線會跑：phase 每格換一次）。color＝"#rrggbb" */
export function paintOutline(D, W, H, m, cx, cy, color, phase = 0, dash = 0) {
  const c = pack(rgb(color)), x0 = cx + m.ox, y0 = cy + m.oy;
  const in_ = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.a[y * m.w + x] : 0);
  for (let y = -1; y <= m.h; y++) for (let x = -1; x <= m.w; x++) {
    if (in_(x, y) || !(in_(x - 1, y) || in_(x + 1, y) || in_(x, y - 1) || in_(x, y + 1))) continue;
    if (dash && ((x + y + phase) % (dash * 2) + dash * 2) % (dash * 2) >= dash) continue;
    const X = x0 + x, Y = y0 + y; if (X >= 0 && Y >= 0 && X < W && Y < H) D[Y * W + X] = c;
  }
}
const put = (D, W, H, x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) D[y * W + x] = c; };
/** 一條線（c＝col() 的顏色）。dash＝幾格畫、幾格空；thick＝2 時畫兩格粗 */
export function paintLine(D, W, H, x0, y0, x1, y1, c, dash = 0, phase = 0, thick = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, k = 0;
  for (let n = 0; n < 2000; n++, k++) {
    if (!dash || ((k + phase) % (dash * 2) + dash * 2) % (dash * 2) < dash) { put(D, W, H, x0, y0, c); if (thick > 1) { if (dx >= dy) put(D, W, H, x0, y0 + 1, c); else put(D, W, H, x0 + 1, y0, c); } }
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}
/** 實心圓 */
export function paintDisc(D, W, H, cx, cy, r, c) {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) put(D, W, H, cx + x, cy + y, c);
}
/** 一圈弧線（角度用數學的：0＝右、逆時針為正；a0 → a1） */
export function paintArc(D, W, H, cx, cy, r, a0, a1, c, dash = 0) {
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * RAD * r) * 1.5));
  for (let i = 0; i <= n; i++) {
    if (dash && Math.floor(i / (dash * 1.5)) % 2) continue;
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    put(D, W, H, Math.round(cx + Math.cos(a) * r), Math.round(cy - Math.sin(a) * r), c);
  }
}
// 3×5 的小數字（量角器上的刻度）
const DIGIT = { 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001111", x: "000101010101000" };
/** 小數字，(cx, cy)＝中心 */
export function paintText(D, W, H, str, cx, cy, c) {
  const s = String(str), w = s.length * 4 - 1;
  let x0 = Math.round(cx - w / 2); const y0 = Math.round(cy - 2.5);
  for (const ch of s) {
    const g = DIGIT[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === "1") put(D, W, H, x0 + (i % 3), y0 + Math.floor(i / 3), c);
    x0 += 4;
  }
}

/**
 * 開一塊操作板。host＝戰鬥畫面的 .battle；W＝板子寬幾格；title＝上面那行說明；
 * buttons＝右邊要哪幾顆鈕：內建 "rot"（轉）、"flip"（翻面）、"undo"（復原）、"reset"（重來），或自己的 { id, label, gold, on }。
 * 回傳 api：{ root, cv, W, D, pieces, add(piece), buttons, onDraw, onDrop, onChange, onDown/onMove/onUp, say, setTitle, label, close … }
 *   piece＝{ id, pts, ang（順時針幾度）, flip, x, y（中心，格）, ramp, u, canRot, fixed }；板子幫它算 mask、處理拖、轉、翻、復原
 */
export function openBoard(host, { W, title, buttons = ["rot", "flip", "undo", "reset"] }) {
  const cv = el("canvas.sbcv", { width: W, height: BH }), g = cv.getContext("2d");
  const img = g.createImageData(W, BH), D = new Uint32Array(img.data.buffer);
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
  let sel = null, drag = null, twist = null, turn = null, custom = false, alive = true, t = 0, last = performance.now(), locked = false;
  const ptrs = new Map();
  const api = { root, cv, W, D, pieces, buttons: B, btns, onDraw: null, onDrop: null, onChange: null, onDown: null, onMove: null, onUp: null, onUndo: null, title: msg, handle: true, rotStep: 45,
    get selected() { return sel; }, set selected(p) { sel = p; }, get locked() { return locked; }, set locked(v) { locked = v; }, get time() { return t; } };

  /** 換上面那行說明；say＝頁頁說的話（提示），顏色不一樣 */
  api.setTitle = (text) => { msg.textContent = text; msg.classList.remove("hint"); };
  api.say = (text) => { msg.textContent = text; msg.classList.add("hint"); };
  /** 在板子上放一行字（中文用網頁的字，不用像素字）。(x, y)＝板子上的格 */
  api.label = (text, x, y, cls = "") => { const d = el(`div.sblabel${cls}`, { style: `left:${(x / W) * 100}%;top:${(y / BH) * 100}%` }, text); body.append(d); return d; };

  const remask = (p) => { p.mask = maskOf(p.pts, p.u, p.ang, p.flip); p.r = Math.max(...shapePts(p.pts, p.u).map(([x, y]) => Math.hypot(x, y))); };
  api.add = (p) => { p.ang ??= 0; p.flip ??= false; p.home = [p.x, p.y]; p.tx = p.x; p.ty = p.y; remask(p); pieces.push(p); p.start = { ang: p.ang, flip: p.flip }; return p; };
  const snap = () => pieces.map((p) => ({ p, ang: p.ang, flip: p.flip, tx: p.tx, ty: p.ty, on: p.on, extra: api.onSnap?.(p) }));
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
    // 手指比較粗：外框外面多 5 格也算點到；同時點到好幾片的話，拿中心離手指最近的那一片
    let best = null, bd = 1e9;
    for (const p of pieces) {
      const m = p.mask; if (p.fixed || p.hidden) continue;
      const lx = Math.floor(x - p.x) - m.ox, ly = Math.floor(y - p.y) - m.oy, d = Math.hypot(x - p.x, y - p.y);
      if (lx >= -5 && ly >= -5 && lx < m.w + 5 && ly < m.h + 5 && d <= bd) { best = p; bd = d; }
    }
    return best;
  };
  // 轉的圓鈕：在選到的那一片「上面」，跟著它一起轉；太靠邊就往板子裡面收
  const knob = (p) => {
    const a = p.ang * RAD, d = p.r + 10;
    return [Math.max(6, Math.min(W - 6, p.x + Math.sin(a) * d)), Math.max(6, Math.min(BH - 6, p.y - Math.cos(a) * d))];
  };
  const pairAngle = () => { const [a, b] = [...ptrs.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; };
  const endRot = (p) => { p.ang = snapDeg(p.ang); remask(p); p.pop = 1; api.onChange?.("rot", p); };

  cv.addEventListener("pointerdown", (e) => {
    if (locked) return;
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
      if (Math.hypot(x - kx, y - ky) < 11) { e.preventDefault(); api.push(); turn = { p: sel, id: e.pointerId }; return; }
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
      drag.p.x = drag.p.tx = Math.max(6, Math.min(W - 6, x + drag.dx)); drag.p.y = drag.p.ty = Math.max(6, Math.min(BH - 6, y + drag.dy));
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

  const KNOB = [col("#5a3a10"), col("#f2c24a"), col("#fff0a8")];
  const loop = (now) => {
    if (!alive || !root.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    for (const p of pieces) {
      if (drag?.p !== p) { p.x += (p.tx - p.x) * Math.min(1, dt * 16); p.y += (p.ty - p.y) * Math.min(1, dt * 16); }
      if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 6);
    }
    D.fill(0);
    api.onDraw?.(t, dt);
    // 轉的圓鈕（一條點點連到圖形、一顆金色的圓、裡面一個彎箭頭的缺口）
    if (api.handle && !locked && canRot(sel) && !sel.hidden) {
      const [kx, ky] = knob(sel), X = Math.round(kx), Y = Math.round(ky);
      paintLine(D, W, BH, sel.x, sel.y, X, Y, KNOB[2], 1, 0);
      paintDisc(D, W, BH, X, Y, 6, KNOB[0]); paintDisc(D, W, BH, X, Y, 5, turn ? KNOB[2] : KNOB[1]);
      paintArc(D, W, BH, X, Y, 3, 40, 310, KNOB[0]); put(D, W, BH, X + 3, Y - 3, KNOB[0]); put(D, W, BH, X + 1, Y - 3, KNOB[0]); put(D, W, BH, X + 3, Y - 1, KNOB[0]);
    }
    g.putImageData(img, 0, 0);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.close = () => { alive = false; root.classList.add("out"); setTimeout(() => root.remove(), 260); };
  api.dragging = () => drag?.p ?? null;
  api.turning = () => (turn ?? twist)?.p ?? null;
  return api;
}
