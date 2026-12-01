// 換裝（企劃書 8b.3）：主角身上一件一件分開畫的衣物——帽子、衣服花紋、斗篷、魔杖頭、飾品、套裝光點。
// hero.js（戰鬥、側面 3/4）與 hero-walk.js（走路：正面、背面、側面）共用這裡的畫法。
//
// 色數（每一格算，主角含所有換裝 ≤16）：主角固定用 16 個「色位」，換裝只換色位的顏色、不加新色位——
//   黑外框、膚、膚暗（也當腮紅與張嘴：原本的腮紅色併進來，空出一個色位給斗篷）、眼、白、髮、髮暗、金、金暗、
//   帽（屬性色或帽子的顏色）、帽暗、帽亮、袍、袍暗、斗篷、斗篷暗。
//   飾品、花紋、魔杖頭、光點都只用上面這些色位（例：圍巾用金與金暗、眼鏡框用金暗、花紋用白／金／膚暗／帽亮）。
// 外框：outline() 只描黑色外輪廓；衣物裡面的分界一律用同材質的暗色（專案規則）。
// 套裝光點畫在 outline() 之後、只畫在空格子（背景）上：不會蓋到角色，也不會被描黑邊。

/** 主角現在穿的（shop.js 的 applyOutfit 依存檔設定；換裝室試穿也是改這裡）。null＝預設的樣子 */
export const OUTFIT = {
  hat: null,     // { shape: "witch"|"beret"|"star"|"round"|"wide"|"crown", color }
  robe: null,    // { color, pattern: "stars"|"hem"|"buttons"|"frost"|"petal"|null }
  cape: null,    // { color }
  wand: null,    // { kind: "moon"|"flower"|"ice"|"star"|"leaf" }
  acc: null,     // { kind: "scarf"|"bow"|"clip"|"glasses" }
  spark: null,   // 穿齊一整套：光點用的色位名稱 ["white", "gold"]…
};

// ── 帽子 ──
// view："side"＝面向右（戰鬥圖、走路側面）、"front"＝面向鏡頭、"back"＝背面
// tip：帽尖晃動（姿勢給的 -1～2）；by＝帽簷高度
export function drawHat(g, P, shape, cx, cy, tip, view) {
  const by = cy - 5, side = view === "side", back = view === "back";
  const dir = side ? -1 : 1;                 // 帽尖往哪邊倒：側面往後（左），正背面往右
  const shade3 = (x0, x1) => (x, y) => (x < x0 + (by - y) * 0.15 ? P.hatL : x > x1 - (by - y) * 0.22 ? P.hatS : P.hat);
  const brim = (rx, ry = 1.6) => g.ellipse(cx, by, rx, ry, (nx, ny) => (ny > 0.2 ? P.hatS : nx < -0.4 ? P.hatL : P.hat));
  const band = (x0, w, h = 2) => { g.rect(x0, by - h - (h === 2 ? 0 : 0), w, h, P.gold); g.rect(x0 + w - 3, by - h, 3, h, P.goldS); };

  if (shape === "girl" || shape === "round") {
    // 圓頂大帽：寬帽冠，軟軟地往後垂一個短帽尖，帽冠上一顆小星
    brim(9);
    const shade = (x, y) => (x < cx - 2.5 + (by - y) * 0.2 ? P.hatL : x > cx + 2.5 - (by - y) * 0.1 ? P.hatS : P.hat);
    g.poly([[cx - 6, by - 1], [cx + 6, by - 1], [cx + 4.5, by - 6], [cx + 1.5, by - 9], [cx - 2.5, by - 9], [cx - 5, by - 6]], shade);
    if (side) {
      const tx = cx - 6.5 - tip * 0.7;
      g.poly([[cx - 3, by - 8.5], [cx + 1.5, by - 9], [cx - 1, by - 11], [tx, by - 10], [tx - 0.5, by - 8.5]], (x, y) => (y < by - 10 ? P.hatL : P.hat));
      g.set(tx - 0.5, by - 8, P.hatS);
    } else {
      const tx = cx + 6 - tip * 0.7;
      g.poly([[cx - 1, by - 8.5], [cx + 2, by - 9], [cx + 1, by - 11], [tx, by - 10], [tx + 0.5, by - 8.5]], (x, y) => (y < by - 10 ? P.hatL : P.hat));
    }
    g.rect(cx - 5.5, by - 2, 11, 2, P.gold); g.rect(cx + 2.5, by - 2, 3, 2, P.goldS);
    if (!back) { const sx = cx + 2 - (side ? 0 : 2); g.set(sx, by - 6, P.gold); g.set(sx - 1, by - 5, P.gold); g.set(sx + 1, by - 5, P.gold); g.set(sx, by - 4, P.gold); }
    if (shape === "round" && !back) g.set(cx - 3, by - 7, P.white);       // 白銀圓帽：帽冠上多一點亮光
  } else if (shape === "boy") {
    // 尖頂帽：往上收尖、帽尖往後歪
    brim(9);
    const tipX = (side ? cx - 5 : cx + 1) - tip, tipY = by - 15;
    g.poly([[cx - 5.5, by - 1], [cx + 5.5, by - 1], [cx + (side ? 1.5 : 2.5), by - 9], [tipX, tipY], [cx - 2.5, by - (side ? 8 : 8.5)]], shade3(cx - 2, cx + 2.5));
    g.rect(cx - 5, by - 3, 10, 2, P.gold); g.rect(cx + 2, by - 3, 3, 2, P.goldS);
    g.set(tipX, tipY, P.hatL);
  } else if (shape === "witch") {
    // 星夜尖帽：又高又細，帽尖往後折下來；帽身有兩顆小白星，帽帶上一彎金月亮
    brim(9.5);
    const k = side ? -1 : 1;
    g.poly([[cx - 5.5, by - 1], [cx + 5.5, by - 1], [cx + 2, by - 10], [cx - 2, by - 10]], shade3(cx - 2, cx + 2.5));
    // 折下來的帽尖：先往上再往後下垂
    const ex = cx + k * (6 + tip * 0.6), ey = by - 12 + Math.max(0, tip) * 0.4;
    g.poly([[cx - 2, by - 10], [cx + 2, by - 10], [cx + k * 1.5, by - 15], [ex, ey], [ex - k * 0.5, ey + 1.5], [cx + k * 1.8, by - 12]], (x, y) => (y < by - 13 ? P.hatL : (x - cx) * k > 2.5 ? P.hatS : P.hat));
    g.set(ex, ey + 1, P.hatL);
    g.rect(cx - 5, by - 3, 10, 2, P.goldS);                 // 暗金帽帶，月亮比較跳
    if (!back) {
      const mx = side ? cx + 2 : cx;
      g.set(mx, by - 3, P.gold); g.set(mx + 1, by - 2, P.gold); g.set(mx, by - 2, P.white);
      g.set(cx - 1.5, by - 6, P.white); g.set(cx + 1, by - 8, P.white);
    }
  } else if (shape === "wide") {
    // 黑曜大魔女帽：特別寬的帽簷，帽身歪一邊、帽尖軟軟垂下，金扣環
    brim(11, 1.8);
    const k = side ? -1 : 1;
    g.poly([[cx - 6, by - 1], [cx + 6, by - 1], [cx + 3.5, by - 7], [cx + k * 1, by - 11], [cx - 3.5, by - 7]], shade3(cx - 2.5, cx + 3));
    const ex = cx + k * (7 + tip * 0.6), ey = by - 9;
    g.poly([[cx - 2, by - 9], [cx + 2.5, by - 9.5], [cx + k * 2, by - 12.5], [ex, ey], [ex - k * 1, ey + 1.5]], (x, y) => (y < by - 11 ? P.hatL : P.hat));
    g.rect(cx - 5.5, by - 3, 11, 2, P.hatS);                // 帽帶用帽子的暗色，金扣環
    if (!back) { const bx = side ? cx + 1 : cx - 1; g.rect(bx, by - 3, 2, 2, P.gold); g.set(bx + 1, by - 3, P.goldS); }
  } else if (shape === "beret") {
    // 櫻花貝雷帽：扁扁的圓帽斜斜戴，往後（側面）或往右（正面）歪，頂上一個小梗，旁邊一朵小花
    const ox = side ? -1.5 : 1;
    g.ellipse(cx + ox, by - 1.8, 7.2, 2.6, (nx, ny) => (ny > 0.45 ? P.hatS : nx < -0.35 && ny < 0.2 ? P.hatL : P.hat));
    g.rect(cx - 5, by + 0, 10, 1, P.hatS);                  // 帽口的邊
    g.set(cx + ox * 0.4, by - 5, P.hatS); g.set(cx + ox * 0.4 + (side ? -1 : 1), by - 6, P.hatS);   // 小梗
    if (!back) {
      const fx = side ? cx + 3 : cx - 3, fy = by - 1;      // 小花：白瓣、金心
      g.set(fx, fy - 1, P.white); g.set(fx - 1, fy, P.white); g.set(fx + 1, fy, P.white); g.set(fx, fy + 1, P.white); g.set(fx, fy, P.gold);
    }
  } else if (shape === "star") {
    // 金星星睡帽：軟軟的長帽子，帽身往後（側面）／往旁邊（正面）垂到肩膀，尖端掛一顆大星星；下面一圈反摺的帽口
    // （第一、二版是圓頂毛帽＋彈簧星，看起來像頭盔 → 改成垂下來的睡帽，剪影跟其他帽子都不一樣）
    const k = side ? -1 : 1, sway = tip * 0.5;
    const ex = cx + k * (8.5 + sway), ey = by + 3;               // 星星掛的位置（在頭旁邊）
    g.ellipse(cx, by - 2, 6, 3.6, (nx, ny) => (nx < -0.3 && ny < 0 ? P.hatL : nx > 0.5 ? P.hatS : P.hat));   // 圓圓的帽頂
    // 垂下來的帽身：一條往旁邊彎下去的軟管（上面亮、下面暗）
    g.poly([[cx - k * 1, by - 5.5], [cx + k * 3, by - 6.5], [cx + k * 6.5, by - 4.5], [ex + k * 1, ey - 1], [ex - k * 1, ey - 1], [cx + k * 4.5, by - 1]],
      (x, y) => (y < by - 5 ? P.hatL : (x - cx) * k > 5 && y > by - 2 ? P.hatS : P.hat));
    g.rect(cx - 6.5, by - 1, 13, 2, P.hatS); g.rect(cx - 6.5, by - 1, 5, 1, P.hat);   // 反摺的帽口
    if (!back) for (const x of [-4, -1, 2, 5]) g.set(cx + x, by, P.hat);          // 毛線紋
    // 五角星（5×5）：中心白、身體帽亮色、下方兩腳是金色
    const sx = ex, sy = ey + 1;
    for (const [dx, dy] of [[0, -2], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [1, 2]]) g.set(sx + dx, sy + dy, dy > 0 && dx !== 0 ? P.gold : P.hatL);
    g.set(sx, sy, P.white);
  } else if (shape === "crown") {
    // 森之花冠：一圈葉子（帽子色），上面三朵小花（白瓣金心、粉瓣）；頭頂的頭髮看得到
    const y = by + 0.5;
    g.rect(cx - 5.5, y, 11, 1, P.hatS);
    g.rect(cx - 5, y - 1, 10, 1, P.hat);
    for (const x of [-4.5, 0, 4.5]) g.set(cx + x, y - 2, P.hatL);    // 葉尖
    const flowers = back ? [[-3, P.white], [3, P.skinS]] : side ? [[-3.5, P.skinS], [0.5, P.white], [4, P.skinS]] : [[-4, P.skinS], [0, P.white], [4, P.skinS]];
    for (const [x, pc] of flowers) { const fx = cx + x; g.set(fx - 1, y - 1, pc); g.set(fx + 1, y - 1, pc); g.set(fx, y - 2, pc); g.set(fx, y, pc); g.set(fx, y - 1, P.gold); }
  }
}

// ── 魔杖頭（杖身已經畫好，這裡畫最上面的那顆） ──
// (tx, ty) 是杖頭位置（跟原本 2×2 水晶的右下角同一格），回傳杖身顏色給呼叫的人用
export const wandShaft = (P, kind) => (kind === "ice" ? P.white : kind === "star" ? P.gold : P.goldS);
export function drawWandTip(g, P, kind, tx, ty) {
  if (kind === "moon") {
    // 彎月：金色月牙＋一顆白星
    for (const [dx, dy] of [[0, -2], [-1, -1], [-1, 0], [0, 1], [1, 1]]) g.set(tx + dx, ty + dy - 1, P.gold);
    g.set(tx, ty - 3, P.goldS); g.set(tx + 1, ty - 2, P.white);
  } else if (kind === "flower") {
    // 雛菊：白瓣、金心
    const x = tx - 0.5, y = ty - 1.5;
    g.set(x, y - 1, P.white); g.set(x - 1, y, P.white); g.set(x + 1, y, P.white); g.set(x, y + 1, P.white); g.set(x, y, P.gold);
  } else if (kind === "ice") {
    // 冰晶：直直的菱形，中間白
    const x = tx - 0.5;
    g.set(x, ty - 4, P.hatL); g.set(x - 1, ty - 2, P.hatL); g.set(x + 1, ty - 2, P.hatL);
    g.set(x, ty - 3, P.white); g.set(x, ty - 2, P.white); g.set(x, ty - 1, P.hatL);
  } else if (kind === "leaf") {
    // 新芽：兩片葉子（帽子色位：穿森林套裝時是綠的）往左右張開，中間一顆金色芽苞
    const x = tx - 0.5;
    g.set(x - 1, ty - 1, P.hat); g.set(x - 2, ty - 2, P.hatL); g.set(x - 1, ty - 2, P.hat);
    g.set(x + 1, ty - 1, P.hatS); g.set(x + 2, ty - 2, P.hat); g.set(x + 1, ty - 2, P.hatS);
    g.set(x, ty - 2, P.goldS); g.set(x, ty - 3, P.gold);
  } else if (kind === "star") {
    // 星星：金色十字星、中心白
    const x = tx - 0.5, y = ty - 1.5;
    g.set(x, y - 1, P.gold); g.set(x - 1, y, P.gold); g.set(x + 1, y, P.gold); g.set(x, y + 1, P.goldS); g.set(x, y, P.white);
    g.set(x, y - 2, P.gold);
  } else {
    // 學院木杖：2×2 數晶
    g.rect(tx - 1, ty - 1, 2, 2, P.hatL); g.set(tx, ty - 1, P.white);
  }
}

// ── 斗篷：畫在最底層（身體、頭髮之前） ──
// side：從肩膀往後（左）飄，下襬比袍子寬；sw＝飄的程度（出手時往後甩）、wave＝下襬一格一格的擺動
export function drawCapeSide(g, P, L, Y, sw = 0, wave = 0) {
  const top = -15 + Y, bot = -2 + Y;
  const ex = (y) => { const k = (y - top) / (bot - top); return -5 + L + (-10 - sw - (-5 + L)) * k; };   // 外緣
  g.poly([[-4 + L, top], [2 + L, top], [-1, bot - 1], [-4, bot], [-10 - sw, bot + (wave > 0 ? 0 : -1)], [-9 - sw, bot - 4], [-6 + L, top + 3]], (x, y) => {
    const e = ex(y);
    if (y >= bot - 0.5) return P.capeS;                     // 下襬內側
    if (Math.round(x) === Math.round(e + 2.5) && y > top + 3) return P.capeS;   // 一道摺痕
    return x > -3 + L ? P.capeS : P.cape;                     // 靠身體那邊在陰影裡
  });
  g.rect(-1 + L, top, 3, 1, P.capeS);                         // 肩上那一圈
}
// front：從正面看，斗篷從肩膀兩邊露出來、下襬比袍子寬兩格
export function drawCapeFront(g, P, Y) {
  const top = -14 + Y;
  g.poly([[-6, top], [6, top], [9, -2], [-9, -2]], (x, y) => (x > 4 ? P.capeS : y > -4 ? P.capeS : P.cape));
}
// 正面的斗篷扣：在領口（披肩／衣領之後畫）
export function drawCapeClasp(g, P, x, y) { g.set(x - 2, y, P.cape); g.set(x + 2, y, P.capeS); }
// back：背面整片蓋住背，左亮右暗，中間兩道摺痕，下襬波浪
export function drawCapeBack(g, P, Y, wave = 0) {
  const top = -14 + Y;
  g.poly([[-6, top], [6, top], [9, -3], [-9, -3]], (x, y) => (x > 4 - (y - top) * 0.1 ? P.capeS : (x === -3 || x === 2) && y > top + 3 ? P.capeS : P.cape));
  g.rect(-5, top, 10, 1, P.capeS);                            // 領子那一圈
  for (let x = -8; x <= 8; x++) g.set(x, -2, (x + wave) % 3 === 0 ? null : P.capeS);   // 下襬一格一格起伏
}

// ── 衣服花紋（畫完袍子、還沒畫手之前）：只改「袍子色」的格子 ──
export function drawPattern(g, P, pattern, Y, front = true) {
  if (!pattern) return;
  const on = (x, y, c) => { const v = g.get(x, y); if (v === P.robe || v === P.robeS) g.set(x, y, c); };
  if (pattern === "stars") for (const [x, y] of [[-3, -10], [3, -8], [-4, -6], [2, -5], [-1, -7], [5, -5]]) on(x, y + Y, P.white);
  else if (pattern === "petal") for (const [x, y] of [[-3, -10], [3, -9], [-4, -6], [2, -6], [-1, -8], [4, -4], [-2, -4]]) on(x, y + Y, P.skinS);
  else if (pattern === "hem") for (let x = -7; x <= 7; x++) { on(x, -5 + Y, P.gold); on(x, -4 + Y, x > 4 ? P.goldS : P.robeS); }
  else if (pattern === "buttons") { if (front) for (const y of [-10, -7, -4]) on(2, y + Y, P.gold); }
  else if (pattern === "frost") for (let x = -7; x <= 7; x++) on(x, (x & 1 ? -4 : -5) + Y, P.hatL);
}

// ── 飾品 ──
// 圍巾：金黃色的粗圍巾（金、金暗），脖子一圈＋尾巴往後飄（側面）／垂在胸前（正面）
// 第一輪用斗篷色位：棕斗篷配棕圍巾像揹帶、看不出來是圍巾 → 改成金色，配哪件斗篷都看得到
export function drawScarf(g, P, view, L, Y, sw = 0) {
  const y = -15 + Y;
  if (view === "side") {
    g.rect(-4 + L, y, 9, 3, P.gold); g.rect(2 + L, y, 3, 3, P.goldS); g.rect(-4 + L, y + 2, 9, 1, P.goldS);
    // 尾巴：兩格寬、往後平平地飄（出手時飄更遠），尾端一格暗色
    // （第三輪：出手時尾巴整條拉平太長，像一根棍子 → 尾巴固定 3～4 格，出手時往上翹一格）
    const x0 = -4 + L, ex = x0 - 3 - (sw > 0 ? 1 : 0), up = sw > 1 ? -1 : 0;
    g.rect(ex, y + 1 + up, x0 - ex, 2, P.gold); g.rect(ex, y + 2 + up, x0 - ex, 1, P.goldS);
    g.set(ex - 1, y + 2 + up, P.goldS);
  } else if (view === "front") {
    g.rect(-5, y, 10, 3, P.gold); g.rect(2, y, 3, 3, P.goldS); g.rect(-5, y + 2, 10, 1, P.goldS);
    g.rect(1, y + 3, 3, 4, P.gold); g.rect(3, y + 3, 1, 4, P.goldS); g.rect(1, y + 6, 3, 1, P.goldS);   // 垂在胸前的一條
  } else {
    g.rect(-5, y, 10, 3, P.gold); g.rect(2, y, 3, 3, P.goldS); g.rect(-5, y + 2, 10, 1, P.goldS);
    g.rect(-3, y + 3, 3, 4, P.gold); g.rect(-1, y + 3, 1, 4, P.goldS); g.rect(-3, y + 6, 3, 1, P.goldS);
  }
}
// 大蝴蝶結：綁在後腦（側面）／頭的右上（正面），用帽子色位
export function drawBow(g, P, x, y) {
  g.rect(x - 2, y - 1, 2, 3, P.hat); g.rect(x + 1, y - 1, 2, 3, P.hat);
  g.set(x - 2, y - 1, P.hatL); g.set(x + 2, y + 1, P.hatS); g.set(x - 2, y + 1, P.hatS);
  g.set(x, y, P.hatS);
}
// 男生的蝴蝶結（2026-12-02 審查）：綁在頭上會落在臉旁邊、像一塊胎記 → 男生改成領口的領結。用斗篷色位（領子是帽子色，同色會看不見）
// 沒穿斗篷時用袍子色（第二輪：預設的紫色斗篷色位跟紫色領子太像，看不清楚）
export function drawBowTie(g, P, x, y, cape = false) {
  const c = cape ? P.cape : P.robe, cS = cape ? P.capeS : P.robeS;
  g.set(x - 2, y - 1, c); g.set(x - 1, y - 1, c); g.set(x + 1, y - 1, c); g.set(x + 2, y - 1, cS);
  g.set(x - 2, y, c); g.set(x - 1, y, c); g.set(x, y, cS); g.set(x + 1, y, c); g.set(x + 2, y, cS);
  g.set(x - 2, y + 1, cS); g.set(x - 1, y + 1, c); g.set(x + 1, y + 1, cS); g.set(x + 2, y + 1, cS);
}
// 星星髮夾：金色十字星夾在瀏海上
export function drawClip(g, P, x, y) { g.set(x, y - 1, P.gold); g.set(x - 1, y, P.gold); g.set(x + 1, y, P.goldS); g.set(x, y + 1, P.goldS); g.set(x, y, P.white); }
// 圓眼鏡：圍在 2×2 眼睛外面的一圈（金暗，內線不用黑），右上角一格反光
export function drawGlassLens(g, P, ex, ey) {
  for (const [dx, dy] of [[0, -1], [1, -1], [-1, 0], [2, 0], [-1, 1], [2, 1], [0, 2], [1, 2]]) g.set(ex + dx, ey + dy, P.goldS);
}

// ── 套裝光點：繞著身體慢慢飄、一閃一閃；只畫在空格（背景）上 ──
export function drawSparkles(g, P, cols, t, cx = 0, cy = -18) {
  if (!cols) return;
  const free = (x, y) => g.get(x, y) == null && g.get(x, y) !== undefined && inGrid(g, x, y);
  const N = 4;
  for (let i = 0; i < N; i++) {
    const a = (t / 3.2 + i / N) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * 13), y = Math.round(cy + Math.sin(a) * 17 + Math.sin(a * 2) * 2);
    const ph = (t * 1.3 + i * 0.37) % 1;                       // 一閃：點 → 十字 → 點 → 不見
    const col = P[cols[i % cols.length]];
    if (ph < 0.75) { if (free(x, y)) g.set(x, y, ph > 0.25 && ph < 0.5 ? P.white : col); }
    if (ph > 0.25 && ph < 0.5) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x + dx, y + dy)) g.set(x + dx, y + dy, col);
  }
}
const inGrid = (g, x, y) => { x = Math.round(x) + g.OX; y = Math.round(y) + g.OY; return x >= 0 && y >= 0 && x < g.W && y < g.H; };
