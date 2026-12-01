// 寵物的動態（企劃書 8b.1 寵物、8b.2 家園）：五隻各有自己的風格，六個姿勢。
// fx/pets.js 的 petFrame 呼叫這裡；這個檔不 import pets.js（避免互相 import）。
//
// 做法：把定稿的字元格拆成「部位」——身體、腳（左右兩組）、水泡、殼上的植物、烏龜的頭、海豹的前鰭，
// 每一格依姿勢算出位移；火舌、冰冠、閃電尾巴用換色與加減尖端格做動態；最後包一圈黑外框，再畫特效粒子。
// 拉開的地方（上半身抬起、頭伸出去、腳踏地身體抬起）用相鄰那格的顏色補上，不會破洞。
//
// 決定（企劃由我們負責，2026-12-02）：
// - 畫布：每隻每個樣子固定大小，左右各留 PAD_X 格、上面留 PAD_TOP 格給跳躍與特效；腳底中央 ox/oy 永遠不變。
// - 每秒 12 格。循環：idle 48 格（4 秒）、happy 10、cast 12（一次放完、最後回到站姿）、walk 8、sleep 36、eat 12。
//   不認得的姿勢當 idle。t 可以一直累加，這裡自己取餘數。
// - 節奏「快進慢出」：起跳一格就到半高、在頂端停兩格再落下；企鵝換邊一格就換過去、在一邊停久；
//   落地與起跳前都壓低一格（預備、緩衝）。
// - 特效只用那隻寵物色盤裡的顏色（加上外框黑，一張最多 12 色）。
//   睡覺的 z、海豹的睡泡泡要在亮的房間也看得到，所以包黑框；火星、水滴、雪花、電光、葉子是 1 格的粒子，不包框。
// - 各自的風格：
//   焰尾狐：每條火舌尖端輪流長短、亮心一跳一跳、偶爾飄火星；開心火更旺、火星變多；施法火舌最長、火花往外炸。
//   泡泡海豹：頭上水泡跟呼吸錯開上下飄、前鰭偶爾拍兩下；開心濺水滴；施法水泡升高、水花一圈。
//   霜冠企鵝：左右搖擺（身體輪流往兩邊歪一格）、冰冠一道亮光掃過、偶爾飄雪花；開心冒雪花；施法冰冠全亮、冰晶一圈。
//   六角龜：殼上的芽／葉／小樹隨風搖（越高搖越多）、頭偶爾縮進殼再探出來；開心冒葉子；施法樹大搖、葉子一圈。
//   雷紋貓：閃電尾巴一閃一閃、身邊跳小電光、雷球繞著身體轉；開心放電；施法往上打一道雷。

export const PAD_X = 5, PAD_TOP = 8;
export const PET_FRAMES = { idle: 48, happy: 10, cast: 12, walk: 8, sleep: 36, eat: 12 };
/** 每個姿勢一個循環幾秒（家園、面板要算時間可以用） */
export const PET_LOOP = Object.fromEntries(Object.entries(PET_FRAMES).map(([k, v]) => [k, v / 12]));

const OUT = 0xff000000;
const BODY = 0, BUB = 1, PLANT = 2, HEAD = 3, FLIP = 4, FOOT_A = 5, FOOT_B = 6, ORB = 7;
const FLOAT = (tag) => tag === BUB || tag === ORB;     // 會飄開的部位：拉開不補色
const hash = (n) => { n = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return n >>> 0; };

// 海豹前鰭的範圍（每個樣子手量的格子）：[x0, y0, x1, y1]，裡面的 3、4 色格算前鰭
const FLIPPER = { water: [[14, 19, 20, 21], [20, 24, 26, 26], [18, 35, 25, 38]] };

// ───────── 部位（每張圖算一次） ─────────
const rigs = new WeakMap();
function rigOf(P, id, form) {
  let R = rigs.get(P);
  if (R) return R;
  const { g, w, h } = P;
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? g[y][x] : ".");
  const tag = g.map((row) => row.map(() => BODY));
  const eyeCells = P.eyes.flatMap((e) => e.cells);
  const eye = eyeCells.length
    ? { x0: Math.min(...eyeCells.map((c) => c[0])), x1: Math.max(...eyeCells.map((c) => c[0])), y0: Math.min(...eyeCells.map((c) => c[1])), y1: Math.max(...eyeCells.map((c) => c[1])) }
    : { x0: Math.round(w * 0.65), x1: Math.round(w * 0.8), y0: Math.round(h * 0.3), y1: Math.round(h * 0.35) };
  const isEye = new Set(eyeCells.map(([x, y]) => y * w + x));
  const cells = (fn) => { const out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] !== "." && fn(x, y, g[y][x])) out.push([x, y]); return out; };
  R = { w, h, at, tag, eye, isEye, split: Math.round(h * 0.55), headBox: { x0: eye.x0 - 5, y1: eye.y1 + 3 } };

  // 腳：最下面一排（太少格就往上一排）分成左右兩組，往上兩三排都算腳
  let fy = h - 1;
  if ([...g[fy]].filter((c) => c !== ".").length < 3) fy--;
  let runs = [];
  for (let x = 0; x < w; x++) if (g[fy][x] !== ".") { if (runs.length && runs.at(-1)[1] === x - 1) runs.at(-1)[1] = x; else runs.push([x, x]); }
  if (runs.length === 1 && runs[0][1] - runs[0][0] >= 3) { const [a, b] = runs[0], m = (a + b + 1) >> 1; runs = [[a, m - 1], [m, b]]; }
  if (id !== "water") for (let y = fy - 1; y < h; y++) runs.forEach(([a, b], i) => { for (let x = a; x <= b; x++) if (g[y][x] !== ".") tag[y][x] = i % 2 ? FOOT_B : FOOT_A; });

  if (id === "fire" || id === "thunder") {
    // 火焰／閃電：y、Y 兩色的格子
    const fl = cells((x, y, c) => c === "y" || c === "Y");
    R.flame = new Set(fl.map(([x, y]) => y * w + x));
    R.flameCells = fl;
    // 每一欄最上面那格；尖端＝比左右兩欄都高（或一樣高）
    R.ty = {};
    for (const [x, y] of fl) R.ty[x] = Math.min(R.ty[x] ?? 99, y);
    R.colH = {};
    for (const [x] of fl) R.colH[x] = (R.colH[x] ?? 0) + 1;
    R.tips = Object.keys(R.ty).map(Number).filter((x) => R.ty[x] <= (R.ty[x - 1] ?? 99) && R.ty[x] <= (R.ty[x + 1] ?? 99));
    // 最大的那一塊是尾巴，算它的中心
    const seen = new Set(), comps = [];
    let best = [];
    for (const [sx, sy] of fl) {
      if (seen.has(sy * w + sx)) continue;
      const comp = [], st = [[sx, sy]];
      while (st.length) {
        const [x, y] = st.pop(), k = y * w + x;
        if (seen.has(k) || !R.flame.has(k)) continue;
        seen.add(k); comp.push([x, y]);
        st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      comps.push(comp);
      if (comp.length > best.length) best = comp;
    }
    // 雷紋貓的雷球：不是尾巴、旁邊沒有黏著身體的那一團（成長、進化的樣子畫在頭的右上方）
    if (id === "thunder") R.orbs = comps.filter((c) => c !== best && c.length >= 6 && c.every(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => { const k = at(x + dx, y + dy); return k === "." || k === "y" || k === "Y"; })));
    for (const c of R.orbs ?? []) for (const [x, y] of c) tag[y][x] = ORB;
    R.tail = { cx: Math.round(best.reduce((s, c) => s + c[0], 0) / best.length), cy: Math.round(best.reduce((s, c) => s + c[1], 0) / best.length), cells: best };
    // 亮心：跟淺色相鄰的深色格（長大時變淺）、跟深色相鄰的淺色格（縮小時變深）、被淺色包圍的淺色格（最亮時變白）
    const n4 = (x, y) => [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)];
    R.grow = new Set(fl.filter(([x, y]) => g[y][x] === "Y" && n4(x, y).includes("y")).map(([x, y]) => y * w + x));
    R.shrink = new Set(fl.filter(([x, y]) => g[y][x] === "y" && n4(x, y).includes("Y")).map(([x, y]) => y * w + x));
    R.deep = new Set(fl.filter(([x, y]) => g[y][x] === "y" && n4(x, y).every((c) => c === "y")).map(([x, y]) => y * w + x));
  }
  if (id === "water") {
    // 水泡：B、b，還有不是眼睛的白色高光；夾在頭裡面（左右都是身體）的那格留在身體上，飄走才不會破洞
    const bubCh = (x, y) => { const c = at(x, y); return c === "B" || c === "b" || (c === "w" && !isEye.has(y * w + x)); };
    const bub = cells((x, y) => bubCh(x, y) && !(at(x - 1, y) !== "." && !bubCh(x - 1, y) && at(x + 1, y) !== "." && !bubCh(x + 1, y)));
    for (const [x, y] of bub) tag[y][x] = BUB;
    const top = bub.filter(([, y]) => y <= eye.y0);       // 頭上那顆（第三個樣子還有一圈水冠）
    const pick = top.length ? top : bub;
    R.bub = { cx: Math.round(pick.reduce((s, c) => s + c[0], 0) / pick.length), top: Math.min(...pick.map((c) => c[1])), bot: Math.max(...pick.map((c) => c[1])) };
    const [x0, y0, x1, y1] = FLIPPER.water[form];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ("34".includes(at(x, y))) tag[y][x] = FLIP;
  }
  if (id === "ice") {
    // 冰冠：y、Y（幼年沒有冰冠，就不掃光）
    R.crown = cells((x, y, c) => c === "y" || c === "Y");
    const sums = R.crown.map(([x, y]) => x + y);
    R.cmin = Math.min(...sums); R.cmax = Math.max(...sums);
    R.crownSet = new Set(R.crown.map(([x, y]) => y * w + x));
  }
  if (id === "forest") {
    // 殼上面的都是植物；殼的那幾排裡面不是殼色的是頭
    let shellTop = 0, lastT = 0;
    for (let y = 0; y < h; y++) { if (!shellTop && g[y].includes("S")) shellTop = y; if (g[y].includes("T")) lastT = y; }
    const plant = cells((x, y) => y < shellTop);
    for (const [x, y] of plant) tag[y][x] = PLANT;
    const head = cells((x, y, c) => y >= shellTop && y <= lastT && "234ewp".includes(c));
    for (const [x, y] of head) tag[y][x] = HEAD;
    const ptop = Math.min(...plant.map((c) => c[1]));
    R.plant = { top: ptop, h: shellTop - ptop, shellTop, amp: form === 2 ? 2 : 1, cx: Math.round(plant.reduce((s, c) => s + c[0], 0) / plant.length) };
    R.head = { x0: Math.min(...head.map((c) => c[0])), y0: Math.min(...head.map((c) => c[1])) };
    R.shellTop = shellTop;
  }
  rigs.set(P, R);
  return R;
}

// ───────── 各姿勢共通的身體動作 ─────────
function base(S) {
  const n = S.n;
  switch (S.pose) {
    case "happy":   // 壓低 → 一格跳到半高 → 頂端停兩格 → 落下 → 落地壓低
      S.jump = [0, -3, -5, -6, -6, -5, -3, -1, 0, 0][n];
      S.lift = [-1, 0, 1, 1, 1, 0, 0, 0, 0, -1][n];
      S.closed = true;
      break;
    case "cast":    // 蓄力壓低兩格（閉眼集中）→ 跳起放魔法 → 慢慢落下 → 落地緩衝
      S.jump = [0, 0, 0, -3, -4, -4, -4, -3, -2, -1, 0, 0][n];
      S.lift = [0, -1, -1, 1, 1, 1, 0, 0, 0, 0, -1, 0][n];
      S.closed = n === 1 || n === 2;
      break;
    case "walk":    // 左腳、右腳輪流抬起，身體跟著上下
      S.foot = [n === 1 || n === 2 ? 1 : 0, n === 5 || n === 6 ? 1 : 0];
      S.bob = [0, -1, -1, 0, 0, -1, -1, 0][n];
      break;
    case "sleep":   // 趴低、慢慢吸氣（抬起）再吐氣
      S.closed = true;
      S.lift = n >= 12 && n < 26 ? 0 : -1;
      break;
    case "eat":     // 低頭咬兩下，抬頭嚼一嚼
      S.head = [0, [1, 2, 2, 1, 2, 2, 1, 0, 0, 0, 0, 0][n]];
      S.closed = [1, 2, 4, 5].includes(n);
      S.lift = n <= 6 ? -1 : 0;
      break;
    default: {      // 待機：上半身一呼一吸、偶爾眨眼
      const b = n % 24;
      S.lift = b >= 8 && b < 20 ? 1 : 0;
      S.closed = n === 44 || n === 45;
    }
  }
}

// ───────── 小工具 ─────────
const post = (S, x, y, c, behind = false) => S.post.push([x, y, c, behind]);
const glyph = (S, x, y, rows) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") S.pre.push([x + i, y + j, c]); }));
// 頭頂飄 z（兩個錯開半拍），慢慢往右上飄
function zzz(S, R, c, shape) {
  const rows = shape ?? [`${c}${c}${c}`, `.${c}.`, `${c}${c}${c}`];
  for (const ph of [0, 18]) {
    const age = (S.n + ph) % 36;
    if (age > 30) continue;
    const sx = Math.min(R.eye.x1 + 1, R.w - 2), sy = R.eye.y0 - 4;
    const rise = Math.min(Math.floor(age / 3), sy + PAD_TOP - 2);
    glyph(S, sx + Math.floor(age / 8), sy - rise, rows);
  }
}
// 粒子往外一圈：中心、數量、半徑、顏色
function ring(S, cx, cy, k, r, c, rot = 0, fall = 0) {
  for (let i = 0; i < k; i++) {
    const a = rot + (i / k) * Math.PI * 2;
    post(S, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8 + fall), c);
  }
}
const plus = (S, x, y, mid, arm, behind = false) => { post(S, x, y, mid, behind); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) post(S, x + dx, y + dy, arm, behind); };

// ───────── 各自的風格 ─────────
const STYLE = {
  // 焰尾狐
  fire(S, R) {
    const { n, f, pose } = S;
    const casting = pose === "cast";
    const power = casting ? (n >= 3 && n <= 8 ? 2 : n >= 1 && n <= 10 ? 1 : 0) : pose === "happy" ? 1 : pose === "sleep" ? -1 : 0;
    const tf = pose === "sleep" ? f >> 1 : f;                   // 睡覺時火慢慢晃
    // 火舌尖端：每條錯開，長 → 更長 → 縮回 → 短一格
    const WAVE = [0, 1, 1, 0, 0, -1];
    for (const x of R.tips) {
      const s = WAVE[(tf + (hash(x) % 6)) % 6] + power, ty = R.ty[x];
      if (s > 0) { for (let k = 1; k <= s; k++) if (R.at(x, ty - k) === ".") S.add.push([x, ty - k, k === s ? "Y" : "y"]); }
      else if (s < 0 && R.colH[x] >= 3) S.remove.add(ty * R.w + x);
    }
    // 亮心一跳一跳（十格裡兩格變大、兩格變小）；施法時最亮的地方變白
    const beat = casting && n >= 3 && n <= 8 ? 2 : pose === "happy" ? (n % 3 === 0 ? 1 : 0) : [1, 1, 0, 0, 0, 0, -1, -1, 0, 0][tf % 10];
    S.recolor = (x, y, c) => {
      const k = y * R.w + x;
      if (beat > 0 && R.grow.has(k)) return "y";
      if (beat < 0 && R.shrink.has(k)) return "Y";
      if (beat > 1 && R.deep.has(k)) return "w";
      return c;
    };
    // 火星：從某條火舌尖端飄起，亮 → 黃 → 暗紅
    const every = casting ? 0 : pose === "happy" ? 3 : pose === "sleep" ? 0 : 16, life = pose === "happy" ? 7 : 9;
    if (every && R.tips.length) for (let k = 0; k < 3; k++) {
      const start = Math.floor(f / every) * every - k * every, age = f - start;
      if (age < 0 || age >= life) continue;
      const tip = R.tips[hash(start) % R.tips.length];
      const x = tip + Math.round(Math.sin(age * 0.9 + (hash(start + 7) % 6)) * 1.2) + (hash(start + 3) % 3) - 1;
      post(S, x, R.ty[tip] - 2 - age + S.jump, age < 3 ? "y" : age < 6 ? "Y" : "3");
    }
    // 施法：尾巴中心往外炸一圈火花（白 → 淺 → 黃 → 橘）
    if (casting && n >= 4 && n <= 10) {
      const r = 3 + (n - 4) * 2.2, c = n < 6 ? "w" : n < 8 ? "y" : n < 10 ? "Y" : "3";
      ring(S, R.tail.cx, R.tail.cy + S.jump, 8, r, c, n * 0.15);
      if (n <= 8) ring(S, R.tail.cx, R.tail.cy + S.jump, 8, r * 0.6, n < 6 ? "y" : "Y", n * 0.15 + 0.4);
    }
    if (pose === "sleep") zzz(S, R, "c");
  },

  // 泡泡海豹
  water(S, R) {
    const { n, f, pose } = S;
    const casting = pose === "cast";
    // 水泡上下飄：跟呼吸（8～19 格抬起）錯開，身體低的時候水泡最高
    const tf = pose === "sleep" ? f >> 1 : f;
    let bv = -Math.round(1 - Math.cos((((tf + 12) % 24) / 24) * Math.PI * 2));
    if (pose === "happy") bv = [0, -1, -2, -2, -2, -2, -1, -1, 0, 0][n];
    if (casting) bv = [0, 0, 0, -1, -2, -3, -3, -2, -2, -1, 0, 0][n];
    S.part[BUB] = [0, bv];
    // 前鰭拍兩下（待機每 4 秒一次）；開心、施法拍得快；走路每一步拍一下
    const flap = pose === "happy" ? n % 2 === 1 : casting ? n >= 3 && n <= 8 && n % 2 === 1 : pose === "walk" ? n === 1 || n === 2 || n === 5 || n === 6 : pose === "idle" ? [30, 31, 33, 34].includes(n) : false;
    S.part[FLIP] = [0, flap ? -1 : 0];
    // 走路：海豹沒有腳，一蹭一蹭——前半身抬起、尾巴翹起來輪流
    if (pose === "walk") {
      S.bob = 0; S.lift = [0, 1, 1, 0, 0, 1, 1, 0][n];
      const up = n === 3 || n === 4 || n === 7 || n === 0;
      S.extra = (x, y) => (up && x < R.w * 0.22 && y >= R.split ? [0, -1] : null);
    }
    // 開心：從水泡濺出小水滴（拋物線落下）
    if (pose === "happy") for (let k = 0; k < 4; k++) {
      const age = (n - k * 2 + 10) % 10;
      if (age > 6) continue;
      const dir = k % 2 ? 1 : -1, sp = 1 + (k >> 1);
      post(S, R.bub.cx + dir * sp * age, R.bub.top - 1 + bv + S.jump - Math.round(3 * age - 0.6 * age * age), age < 2 ? "w" : age < 5 ? "b" : "B");
    }
    // 施法：水泡升到最高時炸出一圈水花，往外再往下落
    if (casting && n >= 5 && n <= 11) {
      const r = 2 + (n - 5) * 2, fall = (n - 5) * (n - 5) * 0.35;
      ring(S, R.bub.cx, R.bub.top + 1 + bv + S.jump, 10, r, n < 7 ? "w" : n < 9 ? "b" : "B", 0.3, fall);
    }
    // 睡覺：頭上冒小泡泡（不是 z）
    if (pose === "sleep") zzz(S, R, "b", [".b.", "bwb", ".b."]);
  },

  // 霜冠企鵝
  ice(S, R, form) {
    const { n, f, pose } = S;
    const casting = pose === "cast";
    // 企鵝步：身體上半輪流往左右歪一格（一格就換邊，在一邊停 10 格）
    if (pose === "idle") { const b = n % 24; S.tilt = b === 0 || b === 11 || b === 12 || b === 23 ? 0 : b < 12 ? 1 : -1; }
    if (pose === "walk") S.tilt = n < 4 ? 1 : -1;
    // 冰冠掃光：沿著斜線一道白光從左下掃到右上
    if (R.crown.length) {
      let pos = null;
      if (pose === "idle" && n >= 26 && n <= 35) pos = R.cmin - 2 + ((n - 26) / 9) * (R.cmax - R.cmin + 4);
      if (pose === "happy") pos = R.cmin - 2 + (n / 9) * (R.cmax - R.cmin + 4);
      if (casting && n >= 7) pos = R.cmin - 2 + ((n - 7) / 4) * (R.cmax - R.cmin + 4);
      const all = casting && n >= 3 && n <= 6;
      if (pos != null || all) S.recolor = (x, y, c) => (R.crownSet.has(y * R.w + x) && (all || Math.abs(x + y - pos) <= 1) ? "w" : c);
    }
    // 雪花：待機每 2 秒一片，從上面慢慢飄下來、左右晃（在身體後面）
    if (pose !== "happy" && pose !== "cast") for (const ph of [0, 24]) {
      const age = (f + ph) % 48;
      if (age > 30) continue;
      const seed = Math.floor((f + ph) / 48) * 2 + ph;
      const x = (hash(seed) % (R.w + 4)) - 2 + Math.round(Math.sin(age / 4) * 1.5), y = -PAD_TOP + 1 + Math.floor(age / 2);
      if (age % 8 < 4 && form > 0) plus(S, x, y, "c", "y", true); else post(S, x, y, "c", true);
    }
    // 開心：從冰冠冒出雪花往上散開
    if (pose === "happy") for (let k = 0; k < 5; k++) {
      const age = (n + k * 2) % 10;
      const x = R.eye.x0 - 6 + k * 3 + Math.round(Math.sin(age + k) * 1), y = R.eye.y0 - 4 - age + S.jump;
      if (age < 5) plus(S, x, y, "w", "y"); else post(S, x, y, "c");
    }
    // 施法：冰晶一圈往外長（十字 → 一格）
    if (casting && n >= 3 && n <= 10) {
      const cx = R.w / 2, cy = R.h * 0.45 + S.jump, r = 3 + (n - 3) * 2.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5, x = Math.round(cx + Math.cos(a) * r * 1.2), y = Math.round(cy + Math.sin(a) * r * 0.8);
        if (n < 8) plus(S, x, y, n < 5 ? "w" : "c", n < 6 ? "y" : "Y"); else post(S, x, y, "y");
      }
    }
    if (pose === "sleep") zzz(S, R, "c");
  },

  // 六角龜
  forest(S, R) {
    const { n, f, pose } = S;
    const casting = pose === "cast";
    // 植物隨風搖：越高的地方搖越多；待機 3 秒一來回
    const sin = (p) => Math.round(Math.sin(p * Math.PI * 2) * 1.3);
    let sw = sin((f % 36) / 36);
    if (pose === "sleep") sw = sin(((f >> 1) % 36) / 36);
    if (pose === "happy") sw = sin(n / 10);
    if (pose === "walk") sw = [0, 1, 1, 1, 0, -1, -1, -1][n];
    if (casting) sw = [0, 1, 1, -1, -2, -2, -1, 1, 1, 0, 0, 0][n];
    S.sway = sw;
    // 頭：待機偶爾縮進殼裡（頭畫在殼後面），再一下子探出來多一格，回到原位
    let hd = 0;
    if (pose === "idle") hd = n >= 30 && n <= 35 ? -1 : n === 36 || n === 37 ? 1 : 0;
    if (pose === "happy") hd = n >= 1 && n <= 6 ? 1 : 0;
    if (casting) hd = n >= 3 && n <= 8 ? 1 : n === 1 || n === 2 ? -1 : 0;
    if (pose === "sleep") hd = -1;
    if (pose === "walk") hd = n >= 1 && n <= 2 || n >= 5 && n <= 6 ? 1 : 0;
    S.part[HEAD] = [hd + (pose === "eat" ? 1 : 0), S.head[1]];
    S.headBehind = hd < 0;
    // 葉子：兩格一片（亮綠＋淺綠），一邊飄一邊翻
    const leaf = (x, y, age) => { post(S, x, y, "g"); post(S, x + (age % 4 < 2 ? 1 : -1), y + (age % 4 < 2 ? 0 : -1), "2"); };
    if (pose === "happy") for (let k = 0; k < 3; k++) {
      const age = (n + k * 3) % 10;
      leaf(R.plant.cx - 3 + k * 3 + Math.round(Math.sin(age * 0.8 + k) * 1.5), R.plant.top - 1 - age + S.jump, age);
    }
    if (pose === "idle" && n >= 12 && n < 30) {   // 待機偶爾掉一片葉子
      const age = n - 12;
      leaf(R.plant.cx + 2 + Math.round(Math.sin(age / 3) * 2), R.plant.top + Math.floor(age / 2), age);
    }
    // 施法：葉子轉一圈往外，中間閃黃光
    if (casting && n >= 4 && n <= 10) {
      const cx = R.plant.cx, cy = Math.round((R.plant.top + R.shellTop) / 2) + S.jump, r = 3 + (n - 4) * 2.2;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + n * 0.35; leaf(Math.round(cx + Math.cos(a) * r * 1.2), Math.round(cy + Math.sin(a) * r * 0.8), n + i); }
      if (n <= 6) plus(S, cx, cy, "s", "S");
    }
    if (pose === "sleep") { const hx = R.eye.x1; zzz(S, { ...R, eye: { ...R.eye, x1: hx - 2 } }, "s"); }
  },

  // 雷紋貓
  thunder(S, R, form) {
    const { n, f, pose } = S;
    const casting = pose === "cast";
    // 閃電尾巴：一閃一閃（b 亮、d 暗、n 普通）
    const PAT = "nnnbnnnnnnbbnnnnndnnnbnn";
    let st = PAT[f % 24];
    if (pose === "happy") st = n % 2 ? "b" : "n";
    if (casting) st = n >= 3 && n <= 8 ? "b" : n >= 1 ? "n" : "n";
    if (pose === "sleep") st = (f % 36) === 20 ? "n" : "d";
    S.recolor = (x, y, c) => {
      if (!R.flame.has(y * R.w + x)) return c;
      if (st === "b") return c === "Y" ? "y" : c === "y" ? "w" : c;
      if (st === "d") return c === "y" ? "Y" : c === "Y" ? "o" : c;
      return c;
    };
    // 雷球繞著身體轉（轉到後面時被身體擋住）
    const per = pose === "happy" ? 10 : casting ? 12 : pose === "sleep" ? 72 : pose === "walk" ? 24 : 36;
    const a = (((casting || pose === "happy" ? n : f) % per) / per) * Math.PI * 2;
    const cx = R.w / 2, cy = Math.round(R.h * 0.5), rx = R.w / 2 + 2, ry = Math.max(2, Math.round(R.h * 0.12));
    if (R.orbs.length) {
      // 圖上畫好的雷球：在原位繞小圈（施法時繞大圈）
      const r = casting && n >= 3 && n <= 9 ? 3 : 2;
      S.part[ORB] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r * 0.75)];
      const oc = R.orbs[0], ocx = Math.round(oc.reduce((s, c) => s + c[0], 0) / oc.length), ocy = Math.round(oc.reduce((s, c) => s + c[1], 0) / oc.length);
      post(S, ocx + Math.round(Math.cos(a - 0.9) * (r + 3)), ocy + Math.round(Math.sin(a - 0.9) * (r + 3) * 0.75) + S.jump - (ocy < R.split ? S.lift : 0), "Y", true);
    } else {
      // 幼年圖上沒有雷球：一顆小雷球繞著身體轉（轉到後面被身體擋住）
      const ox = Math.round(cx + Math.cos(a) * rx), oy = Math.round(cy + Math.sin(a) * ry) + (casting ? S.jump : 0);
      const behind = Math.sin(a) < 0;
      post(S, Math.round(cx + Math.cos(a - 0.5) * rx), Math.round(cy + Math.sin(a - 0.5) * ry) + (casting ? S.jump : 0), "Y", behind);
      post(S, ox, oy, "w", behind); post(S, ox, oy - 1, "Y", behind); post(S, ox, oy + 1, "Y", behind);
    }
    // 身邊跳小電光：每 5 格在尾巴旁邊閃一下（3 格的折線）
    const spark = (x, y, dir) => { post(S, x, y, "y"); post(S, x + dir, y - 1, "Y"); post(S, x, y - 2, "y"); };
    if (pose !== "sleep" && (f % 5 === 0 || f % 5 === 1)) {
      const seed = Math.floor(f / 5), c = R.tail.cells[hash(seed) % R.tail.cells.length];
      spark(c[0] + (hash(seed + 1) % 2 ? 2 : -2), c[1] - 1, hash(seed + 2) % 2 ? 1 : -1);
    }
    // 開心：放電，身體四周的折線電光每格換位置
    if (pose === "happy" || (casting && n >= 4 && n <= 9)) {
      const k = casting ? 6 : 3;
      for (let i = 0; i < k; i++) {
        const ang = ((hash(f * 7 + i) % 360) / 180) * Math.PI, d = R.w * 0.45 + (hash(f + i * 3) % 3);
        let x = Math.round(cx + Math.cos(ang) * d), y = Math.round(cy + Math.sin(ang) * d * 0.7) + S.jump;
        for (let j = 0; j < 4; j++) { post(S, x, y, j === 0 ? "w" : "Y"); x += Math.cos(ang) > 0 ? 1 : -1; y += j % 2 ? -1 : 1; }
      }
    }
    // 施法：從頭頂往上打一道雷（白芯、黃邊），打完留下兩格餘光
    if (casting && n >= 3 && n <= 7) {
      let x = Math.round((R.eye.x0 + R.eye.x1) / 2) - 2;
      let head = 0; while (head < R.h && R.at(x, head) === "." && R.at(x + 1, head) === ".") head++;
      const yTop = -PAD_TOP + 1, yBot = head - 2 + S.jump - (S.lift > 0 ? S.lift : 0);
      for (let y = yBot; y >= yTop; y--) {
        if ((yBot - y) % 3 === 2) x += ((yBot - y) / 3) % 2 ? 1 : -1;
        if (n <= 5) { post(S, x, y, "w"); post(S, x + 1, y, "Y"); }
        else if ((y + n) % 2) post(S, x, y, "y");
      }
    }
    if (pose === "sleep") zzz(S, R, "y");
  },
};

// ───────── 畫一格 ─────────
export function petMotion(P, id, form, pose, t) {
  pose = PET_FRAMES[pose] ? pose : "idle";
  const R = rigOf(P, id, form), FR = PET_FRAMES[pose];
  const f = Math.floor(t * 12 + 1e-6), n = ((f % FR) + FR) % FR;
  const S = { pose, n, f: ((f % 1440) + 1440) % 1440, lift: 0, jump: 0, bob: 0, closed: false, tilt: 0, sway: 0, foot: [0, 0], head: [0, 0], headBehind: false, part: {}, recolor: null, add: [], remove: new Set(), pre: [], post: [] };
  base(S);
  STYLE[id]?.(S, R, form);
  return draw(S, R, P);
}

function draw(S, R, P) {
  const { w, h } = R;
  const W = w + 2 + PAD_X * 2, H = h + 2 + PAD_TOP, AX = PAD_X + 1, AY = PAD_TOP + 1;
  // 字元格：閉眼、換色、刪掉縮短的火舌
  const g = P.g.map((r) => r.slice());
  if (S.closed) for (const e of P.eyes) for (const [x, y] of e.cells) {
    const above = g[e.top - 1]?.[x];
    g[y][x] = y === e.bot ? "e" : above && above !== "." && !"ew".includes(above) ? above : g[y][x - 1] && !"ew.".includes(g[y][x - 1]) ? g[y][x - 1] : "e";
  }
  const cells = new Map();          // key → [x, y, ch, tag]
  const key = (x, y) => (y + 64) * 512 + x + 64;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = g[y][x];
    if (c === "." || S.remove.has(y * w + x)) continue;
    if (S.recolor && !R.isEye.has(y * w + x)) c = S.recolor(x, y, c);
    cells.set(key(x, y), [x, y, c, R.tag[y][x]]);
  }
  for (const [x, y, c] of S.add) if (!cells.has(key(x, y))) cells.set(key(x, y), [x, y, c, y >= 0 && y < h && x >= 0 && x < w ? R.tag[y][x] : BODY]);

  // 每一格往哪裡移
  const { split } = R, hb = R.headBox, forest = !!R.plant;
  const dest = (x, y, tag) => {
    let dx = 0, dy = S.jump;
    const foot = tag === FOOT_A || tag === FOOT_B;
    if (y < split) { dy -= S.lift; dx += S.tilt; }
    if (!foot) dy += S.bob;
    else dy -= S.foot[tag === FOOT_A ? 0 : 1];
    const p = S.part[tag];
    if (p) { dx += p[0]; dy += p[1]; }
    const ex = S.extra?.(x, y, tag);
    if (ex) { dx += ex[0]; dy += ex[1]; }
    if (tag === PLANT) dx += Math.round((S.sway * R.plant.amp * (R.plant.shellTop - y)) / R.plant.h);
    if (!forest && S.pose === "eat" && x >= hb.x0 && y <= hb.y1) { dx += S.head[0]; dy += S.head[1]; }
    return [x + dx, y + dy];
  };
  const layerOf = (x, y, tag) => (tag === HEAD ? (S.headBehind ? 0 : 2) : !forest && S.pose === "eat" && x >= hb.x0 && y <= hb.y1 ? 2 : 1);

  const buf = new Array(W * H).fill(null);
  const put = (X, Y, c) => { X += AX; Y += AY; if (X >= 0 && Y >= 0 && X < W && Y < H) buf[Y * W + X] = c; };
  const moved = new Map();
  for (const [k, [x, y, c, tag]] of cells) moved.set(k, dest(x, y, tag));
  // 拉開的縫：原本相鄰（同一欄上下、同一排左右）移開超過一格，用相鄰那格的顏色補（水泡飄走不補）
  for (const [k, [x, y, c, tag]] of cells) {
    if (FLOAT(tag)) continue;
    const [X, Y] = moved.get(k);
    const dn = cells.get(key(x, y + 1)), rt = cells.get(key(x + 1, y));
    if (dn && !FLOAT(dn[3])) { const [X2, Y2] = moved.get(key(x, y + 1)); for (let yy = Y + 1; yy < Y2; yy++) { put(X, yy, c); if (X2 !== X) put(X2, yy, c); } }
    if (rt && !FLOAT(rt[3])) { const [X2, Y2] = moved.get(key(x + 1, y)); if (Y2 === Y) { const fc = tag === BODY && rt[3] !== BODY ? rt[2] : c; for (let xx = X + 1; xx < X2; xx++) put(xx, Y, fc); } }
  }
  for (const layer of [0, 1, 2]) for (const [k, [x, y, c, tag]] of cells) if (layerOf(x, y, tag) === layer) { const [X, Y] = moved.get(k); put(X, Y, c); }
  for (const [x, y, c] of S.pre) put(x, y, c);

  // 包黑框
  const px = new Uint32Array(W * H);
  for (let i = 0; i < W * H; i++) if (buf[i]) px[i] = P.pal[buf[i]];
  const out = px.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (px[i]) continue;
    if ((x > 0 && px[i - 1]) || (x < W - 1 && px[i + 1]) || (y > 0 && px[i - W]) || (y < H - 1 && px[i + W])) out[i] = OUT;
  }
  // 粒子（不包框；behind＝在身體後面，被身體擋住）
  for (const [x, y, c, behind] of S.post) {
    const X = x + AX, Y = y + AY;
    if (X < 0 || Y < 0 || X >= W || Y >= H || P.pal[c] == null) continue;
    if (behind && out[Y * W + X]) continue;
    out[Y * W + X] = P.pal[c];
  }
  const colors = new Set();
  for (const v of out) if (v) colors.add(v);
  // 腳底中央：原圖最下面一排有顏色的格子的中間（每一格都一樣，不會跳）
  const row = P.g[h - 1], xs = [...row].map((c, i) => (c !== "." ? i : -1)).filter((i) => i >= 0);
  const ox = Math.round((xs[0] + xs.at(-1)) / 2) + AX;
  return { w: W, h: H, ox, oy: AY + h, px: out, colors: colors.size };
}
