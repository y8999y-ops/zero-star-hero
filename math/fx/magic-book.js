// 《萬題之書》（標題頁開場用的魔法書，2026-11-30 使用者選 B「魔法書打開」）。跟頁頁的精裝書同一套顏色：
//   深藍書殼、金色護角與書框、封面中間一顆粉紅寶石；打開後是兩頁米色書頁、淡藍橫線、中間書縫的陰影。
// magicBookFrame(pose, t)：pose＝"closed" 闔上、"opening" 打開中（t＝0～1 打開多少）、"open" 打開
//   → { w, h, ox, oy, px, colors }（原點＝書的下緣中央）。16 色以內。
import { Grid } from "./_grid.js";

export const W = 80, H = 52, OX = 40, OY = 48;
const C = {
  navy: "#34407e", navyL: "#4a58a0", navyD: "#1f2856", inner: "#2a3468",
  gold: "#ffd35c", goldL: "#fff0a8", goldD: "#c08a2e",
  gem: "#ff7aa8", gemL: "#ffc2d6", gemD: "#c2406e", ribbon: "#e0565b",
  paper: "#fffaf0", paperS: "#efe3cb", paperD: "#d6c3a0", line: "#a9c9ec",
};
const BH = 40;                 // 書高
const BW = 30;                 // 一頁（封面）寬

// 封面（闔上時看到的那一面）：x0～x0+w-1，w 會隨打開變窄（從書背那邊翻）
function cover(g, x0, w, top, bot, { front = true } = {}) {
  if (w <= 0) return;
  for (let x = x0; x < x0 + w; x++) for (let y = top; y <= bot; y++) {
    const edge = x === x0 + w - 1 || y === bot;
    g.set(x, y, front ? (edge ? C.navyD : x - x0 < 2 ? C.navyL : C.navy) : edge ? C.navyD : C.inner);
  }
  if (!front) {
    // 封面內側：一圈細金線（壓在書頁下面的那一半會被蓋掉）
    if (w >= 6) { for (let x = x0 + 2; x < x0 + w - 2; x++) { g.set(x, top + 2, C.goldD); g.set(x, bot - 2, C.goldD); } for (let y = top + 2; y <= bot - 2; y++) { g.set(x0 + 2, y, C.goldD); g.set(x0 + w - 3, y, C.goldD); } }
    return;
  }
  const k = w / BW;                                            // 變窄時，圖案跟著縮
  if (w >= 8) {
    // 金色內框
    const fx0 = x0 + Math.max(2, Math.round(3 * k)), fx1 = x0 + w - Math.max(2, Math.round(4 * k)), fy0 = top + 3, fy1 = bot - 4;
    for (let x = fx0; x <= fx1; x++) { g.set(x, fy0, C.goldD); g.set(x, fy1, C.goldD); }
    for (let y = fy0; y <= fy1; y++) { g.set(fx0, y, C.goldD); g.set(fx1, y, C.goldD); }
    // 中間的寶石（菱形，金色鑲邊）
    const cx = Math.round(x0 + w / 2), cy = Math.round((top + bot) / 2), r = Math.max(1, Math.round(4 * k));
    for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
      if (Math.abs(dx) + Math.abs(dy) === r + 1) g.set(cx + dx, cy + dy, C.gold);
      else if (Math.abs(dx) + Math.abs(dy) <= r) g.set(cx + dx, cy + dy, dy < 0 && dx <= 0 ? C.gemL : dy > 0 && dx >= 0 ? C.gemD : C.gem);
    }
    // 寶石上下的金色小星
    for (const sy of [cy - r - 5, cy + r + 5]) { g.set(cx, sy, C.goldL); g.set(cx - 1, sy, C.gold); g.set(cx + 1, sy, C.gold); g.set(cx, sy - 1, C.gold); g.set(cx, sy + 1, C.gold); }
  }
  // 金色護角
  const cw = Math.min(4, Math.max(1, Math.round(4 * k)));
  for (const [ax, ay, sx, sy] of [[x0 + w - 1, top, -1, 1], [x0 + w - 1, bot, -1, -1]])
    for (let i = 0; i < cw; i++) for (let j = 0; j < 4 - i; j++) g.set(ax + sx * i, ay + sy * j, i === 0 || j === 0 ? C.gold : C.goldD);
}

// 一疊書頁（側邊看到的紙）
function pageBlock(g, x0, x1, top, bot) {
  for (let x = x0; x <= x1; x++) for (let y = top; y <= bot; y++) g.set(x, y, (y - top) % 2 ? C.paperS : C.paper);
}

// 打開的一頁（正面）：dir＝-1 左頁、1 右頁；靠書縫那邊往下彎一點，有陰影
function page(g, dir, top, bot) {
  for (let i = 0; i < BW - 1; i++) {
    const x = dir < 0 ? -1 - i : 1 + i;
    const dip = i < 3 ? 2 - Math.floor(i / 1.5) : 0;            // 書縫附近往下凹
    const lift = i > BW - 6 ? 0 : 0;
    for (let y = top + dip - lift; y <= bot - (i > BW - 4 ? 1 : 0); y++) {
      let c = C.paper;
      if (i < 2) c = C.paperD; else if (i < 4) c = C.paperS;        // 書縫的陰影
      if (y >= bot - 1) c = C.paperS;
      g.set(x, y, c);
    }
    // 淡藍橫線（像頁頁身上的線）
    if (i > 4 && i < BW - 4) for (let n = 0; n < 6; n++) { const y = top + 7 + n * 5; if (y < bot - 3 && !((n === 2 || n === 3) && i > 8 && i < BW - 8)) g.set(x, y, C.line); }
  }
  // 頁面中間一個金色的數學符號（左頁 ÷、右頁 ×），打開時發光
  const cx = dir * Math.round(BW / 2), cy = Math.round((top + bot) / 2);
  if (dir < 0) { g.set(cx - 2, cy, C.goldD); g.set(cx - 1, cy, C.goldD); g.set(cx, cy, C.goldD); g.set(cx + 1, cy, C.goldD); g.set(cx + 2, cy, C.goldD); g.set(cx, cy - 2, C.gold); g.set(cx, cy + 2, C.gold); }
  else for (let d = -2; d <= 2; d++) { g.set(cx + d, cy + d, C.goldD); g.set(cx + d, cy - d, C.goldD); }
}

export function magicBookFrame(pose = "closed", t = 0) {
  const k = pose === "closed" ? 0 : pose === "open" ? 1 : Math.max(0, Math.min(1, t));
  const g = new Grid(W, H, OX, OY);
  const bot = -1, top = bot - BH + 1;
  if (k < 0.5) {
    // 闔上～打開一半：右邊是書頁那疊，封面從書背（左邊）往左翻（越來越窄）；書一邊打開一邊往右移，到一半時書背剛好在中間（不會跳）
    const spine = -Math.round(BW / 2) + Math.round((BW / 2) * k * 2);
    pageBlock(g, spine + 1, spine + BW, top + 1, bot - 1);
    // 書背
    for (let y = top; y <= bot; y++) { g.set(spine - 1, y, C.navyD); g.set(spine, y, C.navyD); }
    for (const y of [top + 4, bot - 4]) { g.set(spine - 1, y, C.gold); g.set(spine, y, C.gold); }
    const w = Math.round(BW * (1 - k * 2));
    cover(g, spine + 1, w, top, bot);
  } else {
    // 打開一半之後：書攤開，左封面的內側從左邊翻下來（越來越寬），右邊是右頁
    for (let y = top; y <= bot; y++) { g.set(0, y, C.navyD); }                      // 書背（中間）
    cover(g, 1, BW + 1, top, bot, { front: false });                                // 右封面內側（墊在右頁下面）
    const lw = Math.round((BW + 1) * ((k - 0.5) * 2));
    cover(g, -lw, lw, top, bot, { front: false });                                  // 左封面內側
    page(g, 1, top + 1, bot - 1);
    if (k > 0.85) page(g, -1, top + 1, bot - 1);                                    // 封面翻到底，左頁才出來
    // 紅色書籤帶，從書縫下面垂出來
    if (k > 0.85) for (let y = bot + 1; y <= bot + 3; y++) { g.set(1, y, C.ribbon); g.set(2, y, y === bot + 3 ? null : C.ribbon); }
  }
  g.outline();
  return g.pixels();
}
