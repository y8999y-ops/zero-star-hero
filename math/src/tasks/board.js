// 操作板的底層（四年級素養任務企劃書 第 7.1 節，第 0 批）：
//   一塊像素畫的板子（畫布）＋右邊四顆鈕（轉、翻面、復原、重來）＋上面一行說明。
//   這裡只管「手勢」和「片」：拖放（靠近目標自動吸過去、放錯彈回）、旋轉（每次 90°）、翻面；
//   每一種任務（全等疊合、之後的量角盤…）自己決定目標、片、怎樣算完成。
// 共同規則：可以一直試、不限時；每一步都可以復原；滑鼠和手指都能用（不用長按、雙擊、多指）。

import { el } from "../ui.js";

export const BH = 96;                       // 板子高幾格（寬跟戰鬥畫面一樣）

// ── 形狀：頂點在整數格點上的多邊形（單位＝格），轉 90° 的倍數、左右翻面後還是在格點上 ──
/** 把形狀轉 rot 次 90°（順時針）、flip＝左右翻面，再平移到左上角對齊 (0,0) */
export function transform(pts, rot = 0, flip = false) {
  let out = pts.map(([x, y]) => [flip ? -x : x, y]);
  for (let i = 0; i < ((rot % 4) + 4) % 4; i++) out = out.map(([x, y]) => [-y, x]);
  const mx = Math.min(...out.map((p) => p[0])), my = Math.min(...out.map((p) => p[1]));
  return out.map(([x, y]) => [x - mx, y - my]);
}
/** 多邊形（單位：格，一格 u 像素）畫成一張「哪些像素在裡面」的表：{ w, h, a: Uint8Array } */
export function maskOf(pts, u) {
  const P = pts.map(([x, y]) => [x * u, y * u]);
  const w = Math.max(1, Math.round(Math.max(...P.map((p) => p[0])))), h = Math.max(1, Math.round(Math.max(...P.map((p) => p[1]))));
  const a = new Uint8Array(w * h), n = P.length;
  for (let y = 0; y < h; y++) {
    const yy = y + 0.5, xs = [];
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if (yi > yy !== yj > yy) xs.push(xi + ((yy - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(w, Math.round(xs[k + 1])); x++) a[y * w + x] = 1;
  }
  return { w, h, a };
}
/** 兩張表一不一樣：完全一樣回傳 0；不然回傳不一樣的像素比例（0～1） */
export function maskDiff(A, B) {
  const w = Math.max(A.w, B.w), h = Math.max(A.h, B.h);
  let d = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = x < A.w && y < A.h ? A.a[y * A.w + x] : 0, q = x < B.w && y < B.h ? B.a[y * B.w + x] : 0;
    if (p || q) n++; if (p !== q) d++;
  }
  return n ? d / n : 0;
}

const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const pack = ([r, g, b], a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

/** 把一張表畫到畫布上（像素畫：身體、左上亮邊、右下暗邊、外框）。ramp＝[外框, 暗, 身體, 亮] */
export function paintMask(D, W, H, m, x0, y0, ramp, alpha = 255) {
  const C = ramp.map((c) => pack(rgb(c), alpha)), at = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.a[y * m.w + x] : 0);
  for (let y = -1; y <= m.h; y++) for (let x = -1; x <= m.w; x++) {
    const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    if (at(x, y)) D[Y * W + X] = !at(x - 1, y) || !at(x, y - 1) ? C[3] : !at(x + 1, y) || !at(x, y + 1) ? C[1] : C[2];
    else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) D[Y * W + X] = C[0];
  }
}
/** 只畫外圈一圈（虛線會跑：phase 每格換一次）。color＝"#rrggbb" */
export function paintOutline(D, W, H, m, x0, y0, color, phase = 0, dash = 0) {
  const c = pack(rgb(color)), at = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.a[y * m.w + x] : 0);
  for (let y = -1; y <= m.h; y++) for (let x = -1; x <= m.w; x++) {
    if (at(x, y) || !(at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) continue;
    if (dash && ((x + y + phase) % (dash * 2) + dash * 2) % (dash * 2) >= dash) continue;
    const X = x0 + x, Y = y0 + y; if (X >= 0 && Y >= 0 && X < W && Y < H) D[Y * W + X] = c;
  }
}

/**
 * 開一塊操作板。host＝戰鬥畫面的 .battle；W＝板子寬幾格；title＝上面那行說明。
 * 回傳 { root, cv, W, D（這一格要畫的像素）, pieces, add(piece), buttons, onDraw, onDrop, onChange, toLocal, close }
 *   piece＝{ id, pts, rot, flip, x, y（中心，格）, home: [x, y], ramp, u }；板子幫它算 mask、處理拖、轉、翻、復原
 */
export function openBoard(host, { W, title }) {
  const cv = el("canvas.sbcv", { width: W, height: BH }), g = cv.getContext("2d");
  const img = g.createImageData(W, BH), D = new Uint32Array(img.data.buffer);
  const msg = el("div.sbtitle", {}, title);
  const mk = (t, cls, fn) => el(`button.btn.small.sbbtn${cls}`, { onclick: fn }, t);
  const B = {
    rot: mk("轉", ".gold", () => act("rot")), flip: mk("翻面", ".gold", () => act("flip")),
    undo: mk("復原", "", () => undo()), reset: mk("重來", "", () => reset()),
  };
  const root = el("div.sealboard", {}, msg, el("div.sbbody", {}, cv, el("div.sbbtns", {}, B.rot, B.flip, B.undo, B.reset)));
  host.append(root);

  const pieces = [], history = [];
  let sel = null, drag = null, alive = true, t = 0, last = performance.now(), locked = false;
  const api = { root, cv, W, D, pieces, buttons: B, onDraw: null, onDrop: null, onChange: null, title: msg, get selected() { return sel; }, set selected(p) { sel = p; }, get locked() { return locked; }, set locked(v) { locked = v; } };

  const remask = (p) => { p.mask = maskOf(transform(p.pts, p.rot, p.flip), p.u); };
  api.add = (p) => { p.rot ??= 0; p.flip ??= false; p.home = [p.x, p.y]; p.tx = p.x; p.ty = p.y; remask(p); pieces.push(p); p.start = { rot: p.rot, flip: p.flip }; return p; };
  const snap = () => pieces.map((p) => ({ p, rot: p.rot, flip: p.flip, tx: p.tx, ty: p.ty, on: p.on }));
  const restore = (st) => { for (const s of st) { Object.assign(s.p, { rot: s.rot, flip: s.flip, tx: s.tx, ty: s.ty, on: s.on }); remask(s.p); } };
  api.push = () => { history.push(snap()); if (history.length > 40) history.shift(); };
  function act(kind) {
    if (locked || !sel) return;
    api.push();
    if (kind === "rot") sel.rot = (sel.rot + 1) % 4; else sel.flip = !sel.flip;
    remask(sel); sel.pop = 1;
    api.onChange?.(kind, sel);
  }
  function undo() { if (locked || !history.length) return; restore(history.pop()); api.onChange?.("undo", null); }
  function reset() {
    if (locked) return;
    api.push();
    for (const p of pieces) { p.rot = p.start.rot; p.flip = p.start.flip; p.tx = p.home[0]; p.ty = p.home[1]; p.on = false; remask(p); }
    api.onChange?.("reset", null);
  }
  api.act = act; api.remask = remask;

  // 螢幕座標 → 板子上的格
  api.toLocal = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * BH]; };
  const hit = (x, y) => {
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i], m = p.mask, lx = Math.floor(x - (p.x - m.w / 2)), ly = Math.floor(y - (p.y - m.h / 2));
      // 手指比較粗：外面多 5 格也算點到
      if (lx >= -5 && ly >= -5 && lx < m.w + 5 && ly < m.h + 5) return p;
    }
    return null;
  };
  cv.addEventListener("pointerdown", (e) => {
    if (locked) return;
    const [x, y] = api.toLocal(e), p = hit(x, y);
    if (!p) return;
    e.preventDefault(); cv.setPointerCapture?.(e.pointerId);
    sel = p; pieces.splice(pieces.indexOf(p), 1); pieces.push(p);            // 拿起來的放最上面
    drag = { p, dx: p.x - x, dy: p.y - y, moved: false, x0: x, y0: y, before: snap() };
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const [x, y] = api.toLocal(e);
    if (Math.hypot(x - drag.x0, y - drag.y0) > 3) drag.moved = true;
    drag.p.x = drag.p.tx = Math.max(6, Math.min(W - 6, x + drag.dx)); drag.p.y = drag.p.ty = Math.max(6, Math.min(BH - 6, y + drag.dy));
  });
  const up = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) { api.onChange?.("select", d.p); return; }
    history.push(d.before);
    api.onDrop?.(d.p);                        // 任務決定：吸到目標上，或彈回原位
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

  const loop = (now) => {
    if (!alive || !root.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    for (const p of pieces) {
      if (drag?.p !== p) { p.x += (p.tx - p.x) * Math.min(1, dt * 16); p.y += (p.ty - p.y) * Math.min(1, dt * 16); }
      if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 6);
    }
    D.fill(0);
    api.onDraw?.(t, dt);
    g.putImageData(img, 0, 0);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  api.close = () => { alive = false; root.classList.add("out"); setTimeout(() => root.remove(), 260); };
  api.dragging = () => drag?.p ?? null;
  return api;
}
