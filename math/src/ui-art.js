// 介面的像素美術（2026-12-03 介面重新設計，第 1 批；規範在 docs/介面設計規範.md）。
// 世界觀：《萬題之書》、頁頁是一張書頁、敵人是墨水、力量來自數晶 → 介面只用這四樣東西做：
//   書封（深色皮革＋金色書角）、書頁（羊皮紙）、書籤與緞帶、蠟封、索引標籤、數晶、墨水。
// 開遊戲時用程式把這幾張小圖畫好（九宮格），變成 CSS 變數，style.css 用 border-image／background 套上去。
//   --f-panel   書封：大的容器（黑外框、金邊、皮革、四角金屬書角和鉚釘）          九宮格邊 6 格
//   --f-paper   書頁：卡片、對話框、清單的一列（羊皮紙、下緣厚一點、四角小書角）    九宮格邊 6 格
//   --f-slip    紙條：小一點的書頁，放在書頁裡面當一格（沒有書角）                  九宮格邊 3 格
//   --b-norm    一般按鈕：羊皮紙標籤（墨線外框、下緣有厚度）                        九宮格邊 3 格
//   --b-gold    主要按鈕：金色書籤牌（一個畫面只有一顆）
//   --b-red     危險按鈕：紅色蠟封
//   --b-ok／--b-bad  答對、答錯
//   --t-tab／--t-tab-on  書側的索引標籤（上面圓、下面接著書頁）                     九宮格邊 3 格
//   --r-ribbon  書籤緞帶（標題用；左右兩端分岔）                                    左右各 8 格
//   --g-gem     數晶（圓形圖示鈕的底）　--g-gem-on 按下去
//   --i-ink     墨水漬（鎖住的東西上面蓋這個）
// 規則：外輪廓才用黑色，裡面的線不用黑色；每一張 12 色以內。每個像素畫成 3×3（S），放大時邊緣還是方方的。

const S = 3;

function pixels(w, h, fn) {
  const c = document.createElement("canvas"); c.width = w * S; c.height = h * S;
  const g = c.getContext("2d");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = fn(x, y, w, h);
    if (col) { g.fillStyle = col; g.fillRect(x * S, y * S, S, S); }
  }
  return `url(${c.toDataURL()})`;
}
// 距離外緣幾格（0＝最外面）
const ring = (x, y, w, h) => Math.min(x, y, w - 1 - x, h - 1 - y);
const corner = (x, y, w, h, r) => (x < r || x >= w - r) && (y < r || y >= h - r);
// 離最近的那個角：橫的幾格、直的幾格
const fromCorner = (x, y, w, h) => [Math.min(x, w - 1 - x), Math.min(y, h - 1 - y)];
const OUT = "#0b0818";        // 外輪廓（只有最外面一圈用）

// ── 書封：18×18，邊 6 格 ──
const cover = (fill, leather) => pixels(18, 18, (x, y, w, h) => {
  const k = ring(x, y, w, h), [dx, dy] = fromCorner(x, y, w, h);
  if (dx + dy === 0) return null;                                   // 角削掉一格
  if (k === 0) return OUT;
  // 四角的金屬書角：一個三角形，左上亮、斜邊暗，中間一顆鉚釘
  if (dx + dy <= 8 && dx <= 6 && dy <= 6) {
    if (dx === 3 && dy === 3) return "#6b4a12";                     // 鉚釘
    if (dx + dy === 8) return "#8a5e14";                             // 斜邊的暗線
    if (dx === 1 || dy === 1) return "#fff0b0";
    return dx + dy >= 6 ? "#d9a630" : "#f2c24a";
  }
  if (k === 1) return "#f2c24a";                                    // 金邊
  if (k === 2) return "#a8761c";
  if (k === 3) return leather;                                      // 皮革
  if (k === 4) return (x + y) % 2 ? leather : "#7a68b8";            // 一圈縫線
  if (k === 5) return leather;
  return fill;
});
// ── 書頁：18×18，邊 6 格 ──
const page = () => pixels(18, 18, (x, y, w, h) => {
  const k = ring(x, y, w, h), [dx, dy] = fromCorner(x, y, w, h);
  if (dx + dy === 0) return null;
  if (k === 0) return OUT;
  if (y >= h - 3 && k >= 1) return y === h - 2 ? "#8a6230" : "#a87c40";      // 下緣厚一點：一疊紙的側面
  if (dx + dy <= 5 && dx <= 4 && dy <= 4 && y < h - 3) {            // 小書角
    if (dx + dy === 5) return "#a8761c";
    return dx === 1 || dy === 1 ? "#fff0b0" : "#f2c24a";
  }
  if (k === 1) return "#c9a46a";
  if (k === 2) return "#fffaf0";
  if (k === 3) return "#f6ecd6";
  if (k === 4) return y === 4 ? "#f6ecd6" : "#e6d5ae";             // 裡面一圈淡淡的框線
  return "#f3e7cb";
});
// ── 紙條：10×10，邊 3 格 ──
const slip = (fill, edge) => pixels(10, 10, (x, y, w, h) => {
  const k = ring(x, y, w, h);
  if (corner(x, y, w, h, 1)) return null;
  if (k === 0) return "#5a4020";                                    // 放在書頁裡面：外框用深咖啡，不用黑
  if (y === h - 2) return edge;
  if (y === 1) return "#fffaf0";
  return fill;
});
// ── 按鈕：10×10，邊 3 格；上緣亮一條、下緣暗兩條＝厚度；左右各一條邊色 ──
const button = (fill, hi, lo, lo2, side, pressed) => pixels(10, 10, (x, y, w, h) => {
  if (corner(x, y, w, h, 1)) return null;
  const k = ring(x, y, w, h);
  if (k === 0) return OUT;
  if (!pressed && y === h - 2) return lo2;
  if (!pressed && y === h - 3) return lo;
  if (y === 1 || (pressed && y === 2)) return pressed ? lo : hi;
  if (x === 1 || x === w - 2) return side;
  return fill;
});
// ── 索引標籤：10×10，邊 3 格；上面兩個角圓、下面沒有邊（接著書頁） ──
const tab = (fill, hi, side) => pixels(10, 10, (x, y, w, h) => {
  if (y === 0 && (x === 0 || x === w - 1)) return null;
  if (y === 1 && (x === 0 || x === w - 1)) return OUT;
  if (y === 0 || x === 0 || x === w - 1) return y === 0 && (x === 1 || x === w - 2) ? null : OUT;
  if (y === 1 && (x === 1 || x === w - 2)) return OUT;
  if (y === 1) return hi;
  if (x === 1 || x === w - 2) return side;
  return fill;
});
// ── 緞帶：28×12，左右各 8 格（兩端分岔、往後折的地方暗一點） ──
const ribbon = () => pixels(28, 12, (x, y, w, h) => {
  const fx = Math.min(x, w - 1 - x);                               // 離左右端幾格
  if (fx < 5) {                                                    // 後面那一截（比較暗、低一點、尾巴分岔）
    if (y < 3) return null;
    const notch = Math.abs(y - 7) <= 2 - fx;                       // 尾端的 V 形缺口
    if (notch) return null;
    if (y === 3 || y === h - 1 || fx === 0 || Math.abs(y - 7) === 3 - fx) return OUT;
    return y >= h - 3 ? "#2e2270" : "#4a36a8";
  }
  if (fx === 5) return y < 2 || y > h - 3 ? null : y === 2 || y === h - 2 ? OUT : "#2e2270";      // 折進去的陰影
  if (y === 0 || y === h - 3) return OUT;
  if (y > h - 3) return null;
  if (y === 1) return "#b49cff";
  if (y === h - 4) return "#4a36a8";
  if (y === h - 5) return "#5a3ec0";
  return "#6a4ad8";
});
// ── 數晶：20×20 的八角寶石（金色的座、藍紫的切面、左上一點高光） ──
const gem = (pressed) => pixels(20, 20, (x, y, w, h) => {
  const cx = (w - 1) / 2, cy = (h - 1) / 2, ax = Math.abs(x - cx), ay = Math.abs(y - cy), d = Math.max(ax, ay, (ax + ay) * 0.72);
  if (d > 9.6) return null;
  if (d > 8.6) return OUT;
  if (d > 7) return (x + y < w - 1) ? "#fff0b0" : "#a8761c";       // 金座：左上亮、右下暗
  if (d > 6.2) return "#f2c24a";
  if (pressed) return x + y < w - 1 ? "#4a5ec8" : "#7a9cf0";
  if (ax + ay < 2.4) return "#eaf2ff";                              // 中心的檯面
  if (x < cx && y < cy) return ay > ax ? "#c8dcff" : "#a8c4ff";    // 四個切面，各一個明暗
  if (x >= cx && y < cy) return "#7a9cf0";
  if (x < cx && y >= cy) return "#6a86e8";
  return "#4a5ec8";
});
// ── 墨水漬：24×24，一灘潑開的墨（邊緣不規則）＋往下滴的三條＋旁邊幾滴小的＋左上一點反光 ──
const ink = () => {
  const C = [[11, 9, 6.2], [7, 10, 4.2], [15.5, 10.5, 4.6], [12, 13, 5], [9, 5.5, 2.6], [15, 5.5, 2.2], [5, 7, 1.8], [18.5, 7.5, 1.6]];      // 墨的身體：幾顆圓疊起來
  const DRIP = [[7, 12, 18], [12, 14, 22], [16, 13, 17]];                                                                        // 往下滴：[x, 從哪裡, 到哪裡]
  const DOTS = [[2.5, 12, 1.1], [21, 12.5, 1.1], [3.5, 3.5, 1], [20, 3, 0.9], [7, 20.5, 1.2], [12, 23.2, 1.2], [16, 19.3, 1.2]];
  const inside = (x, y) => C.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r) || DRIP.some(([dx, y0, y1]) => (x === dx || x === dx + 1) && y >= y0 && y <= y1) || DOTS.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  return pixels(24, 24, (x, y) => {
    if (!inside(x, y)) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => inside(x + p, y + q)) ? OUT : null;
    if ((x - 8.5) ** 2 + (y - 6.5) ** 2 <= 1.6) return "#b0a0f0";                 // 反光
    if ((x - 9.5) ** 2 + (y - 7.5) ** 2 <= 9) return "#3e2e80";
    return y > 13 ? "#150d30" : "#241850";
  });
};

export function installUiArt() {
  const r = document.documentElement.style;
  r.setProperty("--f-panel", cover("#241c3d", "#3a2c66"));
  r.setProperty("--f-panel2", cover("#2f2550", "#46367a"));
  r.setProperty("--f-paper", page());
  r.setProperty("--f-slip", slip("#f6ecd6", "#c9a46a"));
  r.setProperty("--f-slip-on", slip("#fff3b0", "#d9a630"));
  r.setProperty("--b-norm", button("#ead6a8", "#fff6dc", "#b8904e", "#7a5626", "#d9c08a", false));
  r.setProperty("--b-norm-on", button("#dcc694", "#fff6dc", "#b8904e", "#7a5626", "#ccb27a", true));
  r.setProperty("--b-gold", button("#f2c24a", "#fff6c8", "#c8922a", "#8a5e14", "#f8d878", false));
  r.setProperty("--b-gold-on", button("#e8b43a", "#fff6c8", "#c8922a", "#8a5e14", "#f2c24a", true));
  r.setProperty("--b-red", button("#d8484e", "#ff9a9a", "#a02a34", "#6a1a24", "#e8686c", false));
  r.setProperty("--b-red-on", button("#c83c44", "#ff9a9a", "#a02a34", "#6a1a24", "#d8484e", true));
  r.setProperty("--b-ok", button("#6fd46a", "#c8f4b0", "#3e9a44", "#2e7a34", "#8ae084", false));
  r.setProperty("--b-bad", button("#e0565b", "#ff9a9a", "#a02a34", "#6a1a24", "#e8686c", false));
  r.setProperty("--b-dark", button("#4a4266", "#6e6494", "#2c2642", "#1e1830", "#584e78", false));          // 深色底的按鈕（戰鬥裡疊在畫面上的小鈕）
  r.setProperty("--b-dark-on", button("#3e3658", "#6e6494", "#2c2642", "#1e1830", "#4a4266", true));
  r.setProperty("--t-tab", tab("#b89a68", "#d6bc8c", "#a88a58"));
  r.setProperty("--t-tab-on", tab("#f3e7cb", "#fffaf0", "#e6d5ae"));
  r.setProperty("--r-ribbon", ribbon());
  r.setProperty("--g-gem", gem(false));
  r.setProperty("--g-gem-on", gem(true));
  r.setProperty("--i-ink", ink());
}
