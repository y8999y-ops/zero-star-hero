// 家園（企劃書 8b.2）：房間格子、牆上掛位、地板與壁紙、舊存檔轉換、寵物走路的路線。只管資料，畫面在 scenes/dorm.js、圖在 home-art.js。
//
// 存檔 s.home = { layout: [{ id, x, y, flip }], wall: 壁紙 id, floor: 地板 id, seen: 看過的商店家具 id[] }
//   ・地板家具：x 0～7、y 0～2（房間地板 8×3 格，y 0 靠牆、2 靠前面）
//   ・牆上裝飾：y = -1，x 是掛位 0～2（窗戶左邊兩格、右邊一格）
//   ・flip：左右翻
// 決定（2026-12-01，企劃由我們負責）：
//   ・床固定在左下 3×2 格；門口（右邊牆上的陽台門）前面那一格、主角站的那一格不能放家具 → 地板能放 16 格
//   ・牆上裝飾三種，大家都有、不用買：獎盃架（打倒的王＝金獎盃）、學院畫框、星星卷軸。商店的家具都是地板家具
//   ・舊存檔 s.room（擺出來的家具 id）第一次進房間轉成 layout：放到原本預設位置最近的空格；s.room 留著不刪
//   ・地板、壁紙各五種，免費、點了馬上換

// 商店的家具清單由 scenes/dorm.js 交進來（useFurniture），這個檔才不會拉進畫面程式、Node 測試也跑得動
let FURN = [];
export const useFurniture = (list) => { FURN = list; };

export const ROOM = { W: 320, H: 180, wallH: 70, cols: 8, rows: 3, x0: 24, y0: 76, cw: 34, rh: 34 };
// 床佔的格子、門口、主角站的位置
export const BED = { x: 0, y: 1, w: 3, h: 2 };
export const DOOR_CELL = { x: 7, y: 0 };
export const HERO_CELL = { x: 3, y: 2 };
export const WALL_SLOTS = [40, 92, 222];       // 掛位中心的 x（牆上 y 10～56）

export const WALL_ITEMS = [
  { id: "w_trophy", name: "獎盃架", wall: true },
  { id: "w_frame", name: "學院畫框", wall: true },
  { id: "w_scroll", name: "星星卷軸", wall: true, art: "scroll" },
];
export const WALLS = [
  { id: "cream", name: "奶油條紋" },
  { id: "star", name: "星星夜空" },
  { id: "mint", name: "薄荷格子" },
  { id: "pink", name: "粉紅愛心" },
  { id: "wood", name: "木板牆" },
];
export const FLOORS = [
  { id: "wood", name: "木地板" },
  { id: "check", name: "紫白磁磚" },
  { id: "grass", name: "草綠地毯" },
  { id: "stone", name: "石磚" },
  { id: "rug", name: "星星地毯" },
];
// 舊版每件家具的位置（房間 240×135 的座標）→ 換算成新的格子
const OLD_SPOT = { f_urn: [46, 72], f_books: [76, 72], f_crystal: [160, 70], f_scope: [194, 72], f_lamp: [214, 126], f_planter: [168, 128] };

export const itemOf = (id) => WALL_ITEMS.find((w) => w.id === id) ?? FURN.find((f) => f.id === id) ?? null;
export const isWall = (id) => !!itemOf(id)?.wall;
/** 能擺的東西：買過的地板家具＋三種牆上裝飾 */
export const ownedItems = (s) => [...FURN.filter((f) => (s.owned ?? []).includes(f.id)), ...WALL_ITEMS];

/** 這一格本來就不能放（床、門口、主角） */
export function blockedCell(x, y) {
  if (x >= BED.x && x < BED.x + BED.w && y >= BED.y && y < BED.y + BED.h) return true;
  return (x === DOOR_CELL.x && y === DOOR_CELL.y) || (x === HERO_CELL.x && y === HERO_CELL.y);
}
export const inGrid = (x, y) => (y === -1 ? x >= 0 && x < WALL_SLOTS.length : x >= 0 && x < ROOM.cols && y >= 0 && y < ROOM.rows);
export const itemAt = (H, x, y) => H.layout.find((it) => it.x === x && it.y === y) ?? null;
/** 這件東西能不能放到 (x, y)：牆上的只能掛牆、地板的只能放地板；不能疊、不能擋床和門 */
export function canPlace(H, id, x, y) {
  if (!inGrid(x, y)) return false;
  if (isWall(id) !== (y === -1)) return false;
  if (y >= 0 && blockedCell(x, y)) return false;
  const o = itemAt(H, x, y);
  return !o || o.id === id;
}

/** 讀家園存檔；沒有就建一個（舊存檔 s.room 轉成格子）
 *  H.seen：進過房間時已經有的商店家具。之後新買的（不在 seen 裡）下次進房間自動擺出來（跟舊版「買了就擺出來」一樣）；
 *  收起來的還在 seen 裡，不會被自動擺回去。（2026-12-02 審查補上） */
export function homeOf(s) {
  const ownedF = FURN.filter((f) => (s.owned ?? []).includes(f.id)).map((f) => f.id);
  if (s.home && Array.isArray(s.home.layout)) {
    const H = s.home;
    H.wall ??= "cream"; H.floor ??= "wood";
    // 壞掉的格子拿掉：沒有的家具、超出格子、床門口主角那格、牆上地板放錯、同一件兩個、同一格兩件
    // 家具清單還沒交進來（FURN 空的）時不看「有沒有買」，才不會把地板家具全部刪掉
    const ok = new Set(ownedItems(s).map((f) => f.id)), ids = new Set(), cells = new Set();
    H.layout = H.layout.filter((it) => {
      if (!it || typeof it.id !== "string" || !inGrid(it.x, it.y)) return false;
      if (FURN.length && !ok.has(it.id)) return false;
      if (isWall(it.id) !== (it.y === -1) || (it.y >= 0 && blockedCell(it.x, it.y))) return false;
      const k = `${it.x},${it.y}`;
      if (ids.has(it.id) || cells.has(k)) return false;
      ids.add(it.id); cells.add(k); it.flip = !!it.flip;
      return true;
    });
    if (FURN.length) {
      if (!Array.isArray(H.seen)) H.seen = ownedF;          // 這個欄位加上去之前的存檔：現在有的都算看過
      for (const id of ownedF) if (!H.seen.includes(id)) { H.seen.push(id); if (!H.layout.some((i) => i.id === id)) autoPlace(H, id); }
    }
    return H;
  }
  const H = { layout: [], wall: "cream", floor: "wood", seen: ownedF };
  const old = Array.isArray(s.room) ? s.room.filter((id) => ownedF.includes(id)) : ownedF;   // 沒佈置過的舊存檔：買過的全部擺出來（跟舊版一樣）
  for (const id of [...new Set(old)]) autoPlace(H, id);
  H.layout.push({ id: "w_trophy", x: 2, y: -1, flip: false });   // 獎盃架照舊掛在窗戶右邊
  H.layout.push({ id: "w_frame", x: 0, y: -1, flip: false });    // 畫框掛在床上面，牆才不會空空的
  s.home = H;
  return H;
}
/** 放到舊版預設位置最近的空格（沒有舊位置的放房間中間附近） */
function autoPlace(H, id) {
  const [ox, oy] = OLD_SPOT[id] ?? [160, 100];
  // 舊座標換成新房間的座標（240 → 320 寬、地板從 56 → 72 開始）
  const nx = ox * (ROOM.W / 240), ny = ROOM.y0 + ((oy - 56) / 79) * (ROOM.rows * ROOM.rh);
  const cell = nearestFree(H, id, (nx - ROOM.x0) / ROOM.cw - 0.5, (ny - ROOM.y0) / ROOM.rh - 0.5);
  if (cell) H.layout.push({ id, x: cell.x, y: cell.y, flip: false });
}
/** 離 (fx, fy) 最近、可以放 id 的空格 */
export function nearestFree(H, id, fx, fy) {
  let best = null, bd = Infinity;
  for (let y = 0; y < ROOM.rows; y++) for (let x = 0; x < ROOM.cols; x++) {
    if (!canPlace(H, id, x, y) || itemAt(H, x, y)) continue;
    const d = (x - fx) ** 2 + (y - fy) ** 2 * 1.5;
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}
/** 第一個空的掛位 */
export const freeWallSlot = (H) => WALL_SLOTS.findIndex((_, i) => !itemAt(H, i, -1));

/** 放下（新的、或從別格移過來）；成功回傳 true */
export function placeItem(H, id, x, y) {
  if (!canPlace(H, id, x, y)) return false;
  const cur = H.layout.find((it) => it.id === id);
  if (cur) { cur.x = x; cur.y = y; } else H.layout.push({ id, x, y, flip: false });
  return true;
}
export const removeItem = (H, id) => { H.layout = H.layout.filter((it) => it.id !== id); };
export function flipItem(H, id) { const it = H.layout.find((i) => i.id === id); if (it) it.flip = !it.flip; return it; }

// ── 寵物走路：格子上找路（不能走進家具、床、主角那格） ──
/** 走得過去的格子：free(x, y) → true；回傳從 a 走到 b 的格子路線（含 a、b），走不到回 null */
export function findPath(cols, rows, free, a, b) {
  const key = (p) => p.y * cols + p.x, prev = new Map([[key(a), null]]), q = [a];
  while (q.length) {
    const p = q.shift();
    if (p.x === b.x && p.y === b.y) {
      const path = []; let k = key(p);
      while (k != null) { path.unshift({ x: k % cols, y: Math.floor(k / cols) }); k = prev.get(k); }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx, y: p.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= cols || n.y >= rows || prev.has(key(n)) || !free(n.x, n.y)) continue;
      prev.set(key(n), key(p)); q.push(n);
    }
  }
  return null;
}
/** 房間裡寵物可以走的格子 */
export const roomFree = (H) => (x, y) => !blockedCell(x, y) && !itemAt(H, x, y);

// ── 數晶盆栽（跟大廳分晶溫室同一套：每答對 15 題長大一階，第 4 階收成給經驗＋30；scenes/hub.js 的 planter()） ──
export const PLANT_STEP = 15;
export const okTotal = (s) => Object.values(s.diary ?? {}).reduce((a, d) => a + (d.ok ?? 0), 0);
// 雲端換回舊存檔時 base 可能比現在答對的總數大：當成剛種下（不會變成負的階段）
const grown = (s) => Math.max(0, okTotal(s) - (s.plant.base ?? 0));
export function plantStage(s) {
  if (!s.plant) return -1;
  return Math.min(4, Math.floor(grown(s) / PLANT_STEP));
}
/** 下一階還要答對幾題 */
export const plantLeft = (s) => (s.plant ? PLANT_STEP - (grown(s) % PLANT_STEP) : 0);
export const PLANT_LOOK = ["一顆發光的種子靜靜埋在土裡。", "冒出一根小小的嫩芽！", "長出兩片閃著微光的葉子。", "長成小苗了，頂端含著發光的花苞！", "開花了，結出數晶果實！"];
