// 測試用：不開瀏覽器，讓操作板（src/tasks/）在 Node 裡真的跑起來。
//   畫布換成一個假的：不真的畫，只記下「這一格畫面在哪些地方畫了東西」（單位＝板子的格），測試就能直接算位置。
//   手指也可以模擬：假畫布的大小剛好是 W × 130，所以事件的 clientX、clientY 就是第幾格。
//   時間要用 node:test 的假時鐘（mock.timers）：tick 一格畫面＝50 毫秒，提示、帶著做的等待也跟著走。

import { mock } from "node:test";
import { BH } from "../../src/tasks/board.js";

const root = /** @type {any} */ (globalThis), FAKES = ["document", "window", "requestAnimationFrame"];
let queue = [], now = 0, W = 384, saved = null;

class El {
  constructor(tag) { Object.assign(this, { tag, nodeType: 1, className: "", style: { setProperty() {} }, dataset: {}, kids: [], on: {}, isConnected: true, clientWidth: W, text: "" }); }
  classList = { add: (c) => { this.className += ` ${c}`; }, remove: (c) => { this.className = this.className.split(" ").filter((k) => k !== c).join(" "); } };
  setAttribute(k, v) { this[k === "style" ? "css" : k] = v; }
  addEventListener(t, f) { this.on[t] = f; }
  append(...k) { this.kids.push(...k); }
  replaceChildren(...k) { this.kids = k; }
  remove() { this.isConnected = false; }
  get textContent() { return this.text || this.kids.map((k) => (typeof k === "string" ? k : k.textContent)).join(""); }
  set textContent(v) { this.text = v; }
  getBoundingClientRect() { return { left: 0, top: 0, width: W, height: BH }; }
  getContext() { return (this.g ??= recorder()); }
}

/** 一行字大概多寬：中文、全形＝1 個字高，數字、符號＝0.62，空白＝0.3（寧可估寬一點） */
const textWidth = (str, size) => [...String(str)].reduce((n, c) => n + (c === " " ? 0.3 : c.charCodeAt(0) < 0x2e80 && !"→↘↙".includes(c) ? 0.62 : 1), 0) * size;

/** 假的畫布：boxes＝這一格畫面畫到的範圍 { l, t, r, b, what } */
function recorder() {
  let path = [];
  const g = { boxes: [], rec: true, lineWidth: 1, font: "", textAlign: "center" };
  const add = (l, t, r, b, what) => { if (g.rec) g.boxes.push({ l, t, r, b, what }); };
  const commit = (pad, what) => { if (g.rec && path.length) { const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]); add(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, what); } };
  const words = (str, x, y) => {
    if (!g.rec) return;
    const size = Number(/([\d.]+)px/.exec(g.font)?.[1] ?? 10), w = textWidth(str, size), l = g.textAlign === "left" ? x : g.textAlign === "right" ? x - w : x - w / 2;
    add(l, y - size / 2, l + w, y + size / 2, `字「${str}」`);
  };
  return Object.assign(g, {
    beginPath: () => { path = []; }, closePath() {}, setLineDash() {}, setTransform() {}, strokeText() {}, clearRect: () => { g.boxes.length = 0; },
    moveTo: (x, y) => path.push([x, y]), lineTo: (x, y) => path.push([x, y]),
    arc: (x, y, r) => path.push([x - r, y - r], [x + r, y + r]), roundRect: (x, y, w, h) => path.push([x, y], [x + w, y + h]),
    fill: () => commit(0, "圖形"), stroke: () => commit(g.lineWidth / 2, "線"),
    fillRect: (x, y, w, h) => add(x, y, x + w, y + h, "方塊"), strokeRect: (x, y, w, h) => add(x, y, x + w, y + h, "方框"), fillText: words,
  });
}

/** 用完要收掉：所有測試檔在同一個程式裡跑（run.mjs），不收的話別的測試會以為有瀏覽器 */
export function closeFake() {
  if (saved) FAKES.forEach((k, i) => { if (saved[i] === undefined) delete root[k]; else root[k] = saved[i]; });
  saved = null; queue = [];
}

/** 開一塊操作板。kind＝seal.js 的 BOARDS 其中一個，def＝make 出來的題目，w＝板子寬幾格 */
export function openFake(kind, def, w) {
  W = w; queue = []; now = performance.now();
  saved ??= FAKES.map((k) => root[k]);
  root.document = { createElement: (t) => new El(t) }; root.window = { devicePixelRatio: 1 };
  root.requestAnimationFrame = (f) => queue.push(f);
  const run = kind.run(new El("div"), def, { W }), board = run.board, cv = board.cv;
  const point = (type, x, y, id) => cv.on[`pointer${type}`]?.({ clientX: x, clientY: y, pointerId: id, preventDefault() {} });
  const api = {
    run, board,
    /** 走幾格畫面（只記最後一格畫了什麼） */
    tick: (n = 1) => { for (let i = 1; i <= n; i++) { cv.g.rec = i === n; now += 50; mock.timers.tick(50); const q = queue; queue = []; q.forEach((f) => f(now)); } },
    /** 現在畫面上的東西：畫布上畫的＋疊在板子上的字（.sblabel，字高大約 8 格、小字 6.6 格） */
    drawn: () => [...cv.g.boxes, ...board.root.kids[1].kids.filter((k) => k.className.includes("sblabel")).map((k) => { const x = (Number(/left:([\d.]+)%/.exec(k.css)?.[1]) / 100) * W, w2 = textWidth(k.textContent, k.className.includes("sub") ? 6.6 : 8) / 2; return { l: x - w2, r: x + w2, what: `標籤「${k.textContent}」` }; })],
    /** 按住 (x0, y0)、拖到 (x1, y1)、放開 */
    drag: (x0, y0, x1, y1) => { point("down", x0, y0, 1); point("move", (x0 + x1) / 2, (y0 + y1) / 2, 1); point("move", x1, y1, 1); point("up", x1, y1, 1); },
    /** 右邊的按鈕（現在能按的）；press(那顆) 或 press("好了") */
    buttons: () => board.btns.kids.filter((b) => b.on?.click || b.onclick).filter((b) => !b.disabled),
    press: (b) => { const n = typeof b === "string" ? api.buttons().find((k) => k.textContent === b) : b; (n.on.click ?? n.onclick)({ currentTarget: n }); },
  };
  return api;
}
