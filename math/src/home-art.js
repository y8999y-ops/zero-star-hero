// 家園的像素圖（企劃書 8b.2）：壁紙、地板、床、窗、陽台門、獎盃架、畫框、數晶盆栽、食盆、愛心、陽台的風景。
// 都用程式一格一格畫（房間座標 320×180，畫布放大成整數倍）。物件畫在小畫布上，最後由 outline() 自動包一圈黑外框；
// 內線一律用同材質的暗色，不用黑。每個物件 16 色以內（下面每個 pal 都數得到）。

const cache = new Map();
/** 畫一個物件：draw(r) 裡用 r(x, y, w, h, 顏色) 一格一格塗；最後包黑外框。回傳 canvas（外框多 1 格，所以寬高各 +2） */
export function mk(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas"); c.width = w + 2; c.height = h + 2;
  const g = c.getContext("2d");
  const r = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x + 1, y + 1, ww, hh); };
  draw(r, g);
  outline(c);
  cache.set(key, c);
  return c;
}
/** 包黑外框：透明格旁邊（上下左右）有顏色的，塗成黑 */
export function outline(c) {
  const g = c.getContext("2d"), { width: W, height: H } = c, d = g.getImageData(0, 0, W, H), a = d.data;
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 0;
  const add = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) add.push((y * W + x) * 4);
  for (const i of add) { a[i] = 0; a[i + 1] = 0; a[i + 2] = 0; a[i + 3] = 255; }
  // 半透明的格子改成不透明（像素要整格）
  for (let i = 3; i < a.length; i += 4) if (a[i] > 0) a[i] = 255;
  g.putImageData(d, 0, 0);
}

// ── 壁紙（牆 0～70）：每種 3～4 色 ──
export function drawWall(c, id, W, H) {
  const P = {
    cream: ["#e8d8b8", "#dcc8a2", "#f4e8cc"],
    star: ["#33407a", "#2a3466", "#f2c24a", "#8fa0e0"],
    mint: ["#bfe3cf", "#a9d6be", "#d8f0e2"],
    pink: ["#f3c6d3", "#e79ab2", "#fbe0e8"],
    wood: ["#b98a5a", "#9a6e44", "#cfa06c"],
  }[id] ?? ["#e8d8b8", "#dcc8a2", "#f4e8cc"];
  c.fillStyle = P[0]; c.fillRect(0, 0, W, H);
  const r = (x, y, w, h, i) => { c.fillStyle = P[i]; c.fillRect(x, y, w, h); };
  if (id === "star") {
    for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) {
      const big = ((x * 7 + y * 3) % 5) === 0;
      if (big) { r(x + 3, y + 2, 1, 5, 2); r(x + 1, y + 4, 5, 1, 2); r(x + 3, y + 4, 1, 1, 2); }
      else r(x + 3, y + 4, 1, 1, 3);
    }
    for (let x = 0; x < W; x += 2) r(x, H - 6 + ((x / 2) % 2), 1, 1, 1);
  } else if (id === "mint") {
    for (let y = 0; y < H; y += 12) for (let x = (y / 12) % 2 ? 12 : 0; x < W; x += 24) r(x, y, 12, 12, 1);
    for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 12) r(x + 5, y + 5, 2, 2, 2);
  } else if (id === "pink") {
    for (let y = 2; y < H; y += 14) for (let x = (y % 28 === 2 ? 2 : 9); x < W; x += 14) {
      r(x, y + 1, 2, 2, 1); r(x + 3, y + 1, 2, 2, 1); r(x, y + 2, 5, 1, 1); r(x + 1, y + 3, 3, 1, 1); r(x + 2, y + 4, 1, 1, 1); r(x, y + 1, 1, 1, 2);
    }
  } else if (id === "wood") {
    for (let x = 0; x < W; x += 16) { r(x, 0, 1, H, 1); r(x + 1, 0, 1, H, 2); r(x + 9, ((x * 13) % 40) + 6, 1, 3, 1); }
    r(0, 30, W, 1, 1); r(0, 31, W, 1, 2);
  } else {
    for (let x = 0; x < W; x += 12) { r(x, 0, 4, H, 1); r(x + 6, 0, 1, H, 2); }
  }
}
// ── 地板（70～180）：每種 3～4 色；第一排上面有一條陰影（牆腳） ──
export function drawFloor(c, id, y0, W, H) {
  const P = {
    wood: ["#b07a4a", "#a26e42", "#8a5a36", "#c48c58"],
    check: ["#d9d2e9", "#b9aed4", "#9a8cbc"],
    grass: ["#7cb85a", "#6aa64c", "#4e8a3a", "#9cd070"],
    stone: ["#a8a4b4", "#94909f", "#76727f", "#bcb8c6"],
    rug: ["#8a3a5a", "#6e2c48", "#f2c24a", "#e08aa8"],
  }[id] ?? ["#b07a4a", "#a26e42", "#8a5a36", "#c48c58"];
  const h = H - y0, r = (x, y, w, hh, i) => { c.fillStyle = P[i]; c.fillRect(x, y0 + y, w, hh); };
  r(0, 0, W, h, 0);
  if (id === "wood") {
    for (let y = 0, k = 0; y < h; y += 12, k++) {
      r(0, y, W, 12, k % 2); r(0, y, W, 1, 2);
      for (let x = (k * 37) % 60; x < W; x += 60) r(x, y + 1, 1, 11, 2);
      r(0, y + 1, W, 1, 3);
    }
  } else if (id === "check") {
    for (let y = 0, k = 0; y < h; y += 14, k++) for (let x = k % 2 ? 14 : 0; x < W; x += 28) r(x, y, 14, 14, 1);
    for (let y = 0; y < h; y += 14) r(0, y, W, 1, 2);
  } else if (id === "grass") {
    for (let y = 0; y < h; y += 6) for (let x = ((y / 6) % 2) * 3; x < W; x += 6) r(x, y + 2, 1, 2, (x + y) % 4 ? 1 : 3);
    r(10, 4, W - 20, 1, 2); r(10, h - 6, W - 20, 1, 2); r(10, 4, 1, h - 10, 2); r(W - 11, 4, 1, h - 10, 2);
  } else if (id === "stone") {
    for (let y = 0, k = 0; y < h; y += 14, k++) {
      r(0, y, W, 1, 2);
      for (let x = k % 2 ? 0 : 14; x < W; x += 28) r(x, y, 1, 14, 2);
      for (let x = k % 2 ? 2 : 16; x < W; x += 28) r(x, y + 2, 8, 1, 3);
      for (let x = k % 2 ? 20 : 6; x < W; x += 28) r(x, y + 9, 3, 2, 1);
    }
  } else if (id === "rug") {
    r(0, 0, W, h, 1); r(8, 4, W - 16, h - 8, 0);
    r(8, 4, W - 16, 1, 2); r(8, h - 5, W - 16, 1, 2); r(8, 4, 1, h - 8, 2); r(W - 9, 4, 1, h - 8, 2);
    for (let y = 12; y < h - 8; y += 18) for (let x = (y % 36 === 12 ? 24 : 42); x < W - 16; x += 36) { r(x, y, 1, 5, 2); r(x - 2, y + 2, 5, 1, 2); }
    for (let y = 18; y < h - 8; y += 18) for (let x = 33 + (y % 36 ? 0 : 18); x < W - 16; x += 36) r(x, y, 1, 1, 3);
  }
  c.fillStyle = "#00000033"; c.fillRect(0, y0, W, 2);
}
/** 壁紙、地板小樣（選單上的小方塊，放大 3 倍） */
export function swatch(kind, id) {
  const c = document.createElement("canvas"); c.width = 48; c.height = 30;
  const g = c.getContext("2d");
  if (kind === "wall") drawWall(g, id, 48, 30); else drawFloor(g, id, 0, 48, 30);
  return c;
}

// ── 床（佔左下 3×2 格）：側面看，左邊床頭板、右邊床尾板；被子是藍色金邊 ──
export const bed = () => mk("bed", 98, 52, (r) => {
  const wd = "#6e4a2e", w = "#8a5a36", wl = "#b07a4a";
  r(0, 0, 8, 50, w); r(1, 1, 2, 47, wl); r(6, 0, 2, 50, wd); r(0, 0, 8, 2, wl);           // 床頭板
  r(90, 18, 8, 32, w); r(91, 19, 2, 29, wl); r(96, 18, 2, 32, wd);                        // 床尾板
  r(8, 34, 82, 10, w); r(8, 34, 82, 1, wl); r(8, 43, 82, 1, wd);                          // 床框
  r(8, 18, 82, 16, "#fffaf0"); r(8, 30, 82, 4, "#d8d0e0");                               // 床單
  r(8, 12, 24, 10, "#fffaf0"); r(8, 20, 24, 2, "#d8d0e0"); r(11, 13, 6, 2, "#ffffff"); r(31, 13, 1, 7, "#d8d0e0");   // 枕頭
  r(34, 16, 56, 22, "#3b4a9a"); r(34, 16, 56, 2, "#5566c0"); r(34, 36, 56, 2, "#2a3570");  // 被子
  r(34, 18, 2, 18, "#f2c24a"); r(36, 33, 54, 1, "#f2c24a");
  for (let x = 46; x < 88; x += 14) { r(x, 25, 1, 3, "#f2c24a"); r(x - 1, 26, 3, 1, "#f2c24a"); }
  r(2, 44, 4, 6, wd); r(92, 44, 4, 6, wd);                                                  // 腳
});
// ── 窗戶（白天的天空、窗簾） ──
export const windowArt = () => mk("window", 60, 42, (r) => {
  const wd = "#5a3a26", w = "#8a5a36";
  r(0, 0, 60, 42, w); r(0, 40, 60, 2, wd);
  r(4, 4, 52, 32, "#9cd6f8"); r(4, 28, 52, 8, "#bfe6fb");
  r(10, 10, 12, 3, "#ffffff"); r(8, 12, 18, 3, "#ffffff"); r(36, 18, 10, 2, "#ffffff");
  r(29, 4, 2, 32, w); r(4, 19, 52, 2, w);
  r(0, 0, 9, 38, "#e07a8a"); r(6, 0, 2, 38, "#b0566a"); r(0, 0, 9, 2, "#b0566a");           // 窗簾
  r(51, 0, 9, 38, "#e07a8a"); r(52, 0, 2, 38, "#b0566a"); r(51, 0, 9, 2, "#b0566a");
});
// ── 陽台門（玻璃門，看得到外面的天空和盆栽的葉子） ──
export const doorArt = () => mk("door", 30, 54, (r) => {
  const wd = "#5a3a26", w = "#8a5a36", wl = "#b07a4a";
  r(0, 0, 30, 54, w); r(1, 1, 2, 52, wl); r(27, 0, 3, 54, wd);
  r(5, 5, 20, 22, "#9cd6f8"); r(5, 21, 20, 6, "#bfe6fb"); r(14, 5, 2, 22, w);
  r(7, 7, 5, 2, "#ffffff"); r(18, 20, 4, 4, "#52a03e"); r(19, 18, 2, 2, "#7cd060");      // 外面的葉子
  r(5, 31, 20, 18, wl); r(5, 31, 20, 1, "#cf9a64"); r(6, 33, 18, 14, w);
  r(22, 30, 3, 3, "#f2c24a"); r(22, 32, 3, 1, "#a8761c");                                  // 門把
});
// ── 獎盃架：打倒的王＝金獎盃，沒打倒是灰色空位 ──
export const trophyArt = (won) => mk("trophy" + won.join(""), 56, 22, (r) => {
  r(0, 18, 56, 4, "#8a5a36"); r(0, 18, 56, 1, "#b07a4a"); r(2, 21, 52, 1, "#6e4a2e");
  won.forEach((on, i) => {
    const x = 3 + i * 11, A = on ? "#f2c24a" : "#c9b89a", D = on ? "#a8761c" : "#9a8a70", L = on ? "#fff0b0" : "#ddd0b8";
    r(x, 3, 8, 6, A); r(x - 1, 4, 1, 3, A); r(x + 8, 4, 1, 3, A);                           // 杯子、把手
    r(x + 3, 9, 2, 4, A); r(x + 1, 13, 6, 3, A); r(x + 1, 15, 6, 1, D);
    r(x + 6, 3, 2, 6, D); r(x + 1, 4, 2, 2, L);
    if (on) r(x + 3, 0, 2, 2, "#fff0b0");
  });
});
// ── 學院畫框：金框裡畫一座浮空島和學院高塔 ──
export const frameArt = () => mk("frame", 36, 28, (r) => {
  r(0, 0, 36, 28, "#f2c24a"); r(0, 26, 36, 2, "#a8761c"); r(34, 0, 2, 28, "#a8761c"); r(0, 0, 36, 1, "#fff0b0");
  r(3, 3, 30, 22, "#9cd6f8"); r(3, 16, 30, 9, "#bfe6fb");
  r(6, 6, 6, 2, "#ffffff"); r(24, 9, 6, 2, "#ffffff");
  r(9, 17, 18, 3, "#52a03e"); r(9, 17, 18, 1, "#7cd060"); r(11, 20, 14, 2, "#8a5a36"); r(14, 22, 8, 2, "#6e4a2e");   // 浮空島
  r(16, 8, 4, 9, "#e8e0f8"); r(16, 8, 1, 9, "#b9aed4"); r(15, 6, 6, 2, "#7a5cd0"); r(17, 4, 2, 2, "#7a5cd0"); r(17, 11, 2, 2, "#5b8ff9");   // 高塔
});

// ── 數晶盆栽：0 種子、1 嫩芽、2 兩片葉子、3 花苞、4 開花結數晶果實；-1 空盆 ──
// 葉子、花用字元格一格一格畫（"." 透明）
const chars = (r, rows, pal, ox, oy, mirror = false) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") r(ox + (mirror ? row.length - 1 - x : x), oy + y, 1, 1, pal[ch]); }));
const LEAF = [
  "......LLLL..",
  "..HHLLLLLLL.",
  ".HLLLLLLDDLL",
  "..LLDDDDD...",
  "....DD......",
];
const BUD = [
  "..PPP..",
  ".PLPPP.",
  ".PLPPd.",
  ".PPPPd.",
  "..Pdd..",
];
const FLOWER = [
  "...PPP...PPP...",
  "..PLLPP.PLLPP..",
  "..PLPPPCPPPPd..",
  "...PPPCECPPd...",
  "PPPPPCEECCPPPPP",
  "PLLPPCCECCPPPPd",
  "PLPPPPCCCDPPPdd",
  ".PPPPPPCDPPPPd.",
  "..PPPd...PPdd..",
  "...dd.....dd...",
];
export const plantArt = (stage) => mk("plant" + stage, 36, 52, (r) => {
  const tc = "#c8643c", td = "#9a4a2c", tl = "#e08a5a", soil = "#5a3a26";
  const G = { L: "#52a03e", D: "#3a7a2e", H: "#9ce07a" };
  const F = { P: "#c890ff", L: "#f0d8ff", d: "#9a5ad8", C: "#7ae0ff", E: "#e0fbff", D: "#3aa0d0" };
  // 盆子
  r(4, 34, 28, 5, tl); r(4, 34, 28, 1, "#f0a878"); r(4, 38, 28, 1, td);
  r(7, 39, 22, 13, tc); r(7, 39, 3, 13, tl); r(26, 39, 3, 13, td); r(9, 50, 18, 2, td);
  r(6, 33, 24, 2, soil);
  if (stage === 0) { r(16, 30, 4, 3, F.C); r(17, 30, 2, 1, F.E); r(19, 31, 1, 2, F.D); }
  if (stage < 1) return;
  const top = [0, 24, 20, 12, 12][stage];                          // 莖的頂端
  r(17, top, 2, 33 - top, G.L); r(18, top, 1, 33 - top, G.D);
  if (stage === 1) { chars(r, LEAF.slice(0, 4).map((x) => x.slice(4)), G, 10, 21); chars(r, LEAF.slice(0, 4).map((x) => x.slice(4)), G, 19, 19, true); return; }
  chars(r, LEAF, G, 5, 24); chars(r, LEAF, G, 19, 20, true);
  if (stage >= 3) { chars(r, LEAF.slice(0, 4), G, 8, 15); }
  if (stage === 3) chars(r, BUD, F, 14, 7);
  if (stage === 4) chars(r, FLOWER, F, 11, 3);
});
// ── 寵物食盆（有食物時冒出一小堆） ──
export const bowlArt = (food) => mk("bowl" + (food ?? ""), 24, 13, (r) => {
  const F = { cookie: ["#e0a050", "#b07830", "#f8d090"], jelly: ["#ff8ab0", "#d05a80", "#ffd0e0"], cake: ["#fff0f4", "#e0b8c8", "#ff8ab0"] }[food];
  if (F) { r(5, 0, 14, 5, F[0]); r(7, 0, 6, 2, F[2]); r(14, 2, 5, 3, F[1]); r(3, 3, 18, 2, F[0]); }
  r(0, 4, 24, 3, "#8fa0e0"); r(0, 4, 24, 1, "#c8d0f8");
  r(2, 7, 20, 5, "#5b6ac0"); r(2, 7, 4, 5, "#7a88d8"); r(18, 7, 4, 5, "#3e4a98"); r(5, 12, 14, 1, "#3e4a98");
  r(10, 8, 4, 3, "#f2c24a");                                                                  // 盆子上的星星
});
// ── 愛心（7×6，外框黑）、睡覺的 z ──
export const heartArt = () => mk("heart", 7, 6, (r) => {
  r(0, 1, 7, 2, "#e0565b"); r(1, 0, 2, 1, "#e0565b"); r(4, 0, 2, 1, "#e0565b"); r(1, 3, 5, 1, "#e0565b"); r(2, 4, 3, 1, "#e0565b"); r(3, 5, 1, 1, "#e0565b");
  r(1, 1, 1, 1, "#ff9ab0"); r(5, 2, 1, 2, "#b03a48"); r(4, 4, 1, 1, "#b03a48");
});
export const zArt = () => mk("z", 5, 5, (r) => { r(0, 0, 5, 1, "#e8e0f8"); r(3, 1, 1, 1, "#e8e0f8"); r(2, 2, 1, 1, "#e8e0f8"); r(1, 3, 1, 1, "#e8e0f8"); r(0, 4, 5, 1, "#e8e0f8"); });

// ── 陽台的風景：天空、遠方的浮空島、欄杆、木頭地板、左邊是房間的牆和門 ──
export function drawBalcony(c, W, H, t = 0) {
  const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  r(0, 0, W, H, "#7cc4f0"); r(0, 40, W, 30, "#9cd6f8"); r(0, 70, W, 30, "#bfe6fb");
  // 雲（慢慢往右飄，整格移動）
  const cx = Math.floor((t * 3) % (W + 80)) - 60;
  for (const [x, y, w] of [[cx, 14, 40], [cx + 150, 30, 30], [(cx + 240) % (W + 80) - 40, 8, 26]]) { r(x, y, w, 5, "#ffffff"); r(x + 6, y - 4, w - 14, 4, "#ffffff"); r(x + 2, y + 5, w - 4, 1, "#e0f2fc"); }
  // 遠方的浮空島
  r(200, 58, 60, 6, "#6aa64c"); r(206, 64, 48, 4, "#8a7a68"); r(214, 68, 30, 3, "#6e6050");
  r(224, 40, 6, 18, "#e8e0f8"); r(222, 36, 10, 4, "#7a5cd0"); r(226, 32, 2, 4, "#7a5cd0");
  r(84, 74, 36, 4, "#6aa64c"); r(88, 78, 28, 3, "#8a7a68");
  // 欄杆
  const rl = "#e8dcc4", rd = "#b8a888";
  r(0, 72, W, 5, rl); r(0, 76, W, 1, rd);
  for (let x = 36; x < W; x += 12) { r(x, 77, 4, 23, rl); r(x + 3, 77, 1, 23, rd); }
  r(0, 98, W, 4, rl); r(0, 101, W, 1, rd); r(0, 71, W, 1, "#000000");
  // 木頭地板
  for (let y = 102, k = 0; y < H; y += 10, k++) { r(0, y, W, 10, k % 2 ? "#c48c58" : "#b07a4a"); r(0, y, W, 1, "#8a5a36"); for (let x = (k * 29) % 50; x < W; x += 50) r(x, y + 1, 1, 9, "#8a5a36"); }
  r(0, 102, W, 2, "#00000033");
  // 左邊：房間的牆、門
  r(0, 0, 34, 104, "#e8d8b8"); r(30, 0, 4, 104, "#c8b498"); r(34, 0, 1, 104, "#000000");
}
