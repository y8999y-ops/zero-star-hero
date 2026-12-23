// 介面圖示集（2026-12-10 使用者：介面能用圖就用圖、少放字；圖交給 skill 重畫）。
// 規範（docs/介面設計規範.md）：像素畫、外輪廓黑（自動包一圈 OUT）、裡面的線不用黑；每張 12 色以內；一格畫成 3×3。
// 16×16 的字元格，"." 透明；光從左上來，每種顏色 2～3 階。
// 2026-12-23：36 點以上改用細緻版（icons-hd.js，34×34 逐格手畫）；這裡的 16 格版給 18 點的小圖示用。
// iconPixels(name, variant) → { w, h, px: 顏色字串陣列（含外框）}，Node 也能用（預覽、測試）；
// iconURL(name, variant) → data URL（瀏覽器用，快取）；icon(name, { variant, size }) → <img>。

import { HD, HD_PAL, HD_SUB } from "./icons-hd.js";

const OUT = "#0b0818";
// 共用色盤（每張圖只用到其中一部分）
const P = {
  G: "#fff0a8", Y: "#f5c030", D: "#b8761c",          // 金：亮、中、暗
  R: "#ff5a7a", r: "#c8304e", p: "#ffc0cc",          // 紅心：中、暗、亮
  B: "#a8dcff", b: "#6a7ae8", v: "#3c3a9e",          // 數晶藍紫：亮、中、暗
  W: "#fff6dc", w: "#e2cc9c", n: "#8a6038",          // 書頁：亮、暗、咖啡
  L: "#b8ec80", g: "#4cae55", k: "#2a6a3a",          // 綠
  I: "#6a58b8", i: "#2d2350", e: "#ffffff",          // 墨水：中、暗；白（眼睛、反光）
  K: "#ffd9bc", O: "#ff8a3c",                         // 膚色、橘
  T: "#f0c888", t: "#c88a48", u: "#7a4424",          // 餅乾、木頭：亮、中、暗
  S: "#eef0fa", s: "#a8aec8", q: "#5c627e",          // 銀：亮、中、暗
};
// 金屬徽章：把 h／m／d 換成這三階
const METAL = {
  bronze: { h: "#f6c49a", m: "#cc7a42", d: "#7e4424" },
  silver: { h: "#f4f6ff", m: "#b8c2dc", d: "#6a7494" },
  gold: { h: "#fff0a8", m: "#f5c030", d: "#a8681a" },
  star: { h: "#fff8d8", m: "#ffd84a", d: "#c0702a" },
};
// 五區的顏色（圓章外圈 X 中、x 暗；符號 a 亮、c 中、z 暗）
const AREA = {
  g1: { X: "#7ccf6a", x: "#3d8a42", a: "#ffd0e0", c: "#ff7aa8", z: "#c03c70" },   // 星芽花園：花
  g2: { X: "#d8a868", x: "#8a5a2e", a: "#fff6dc", c: "#a8dcff", z: "#5a6ac8" },   // 千頁圖書館：書
  g34: { X: "#e8b84a", x: "#9a6818", a: "#fff6dc", c: "#6a58b8", z: "#2d2350" },  // 刻度鐘塔：鐘
  g56: { X: "#6ac8c8", x: "#2e7a88", a: "#d8fff4", c: "#5fe0d0", z: "#2f8f9a" },  // 分晶溫室：數晶
  jh: { X: "#8a6ac8", x: "#4a3488", a: "#ffe9a0", c: "#c8a0ff", z: "#5a3aa8" },   // 地下禁書庫：鎖
};
const GRAY = { X: "#7a7690", x: "#4a4660", a: "#b8b4c8", c: "#8e8aa2", z: "#5e5a74", W: "#c8c4d4", w: "#a8a4b8" };

export const ICONS = {
  coin: [
    ".....DDDDDD.....",
    "...DDYYYYYYDD...",
    "..DYYGGGYYYYYD..",
    ".DYGGYYYYYYYYYD.",
    ".DYGYYYYbYYYYYD.",
    "DYGYYYYbBbYYYYYD",
    "DYGYYYbBBBbYYYYD",
    "DYYYYbBBBBBbYYYD",
    "DYYYYvbBBBbvYYYD",
    "DYYYYYvbBbvYYYDD",
    "DYYYYYYvbvYYYYDD",
    ".DYYYYYYvYYYYYD.",
    ".DYYYYYYYYYYYDD.",
    "..DDYYYYYYYYDD..",
    "...DDDYYYYDDD...",
    ".....DDDDDD.....",
  ],
  heart: [
    "................",
    "..rrrr....rrrr..",
    ".rRRRRr..rRRRRr.",
    "rRpRRRRrrRRRRRRr",
    "rRppRRRRRRRRRRRr",
    "rRpRRRRRRRRRRRrr",
    "rRRRRRRRRRRRRRrr",
    ".rRRRRRRRRRRRrr.",
    "..rRRRRRRRRRrr..",
    "...rRRRRRRRrr...",
    "....rRRRRRrr....",
    ".....rRRRrr.....",
    "......rRrr......",
    ".......rr.......",
    "................",
    "................",
  ],
  star: [
    ".......YD.......",
    "......GYYD......",
    "......GYYD......",
    ".....GGYYYD.....",
    "DDDDGGYYYYYDDDDD",
    "DGGGGYYYYYYYYYYD",
    ".DGGYYYYYYYYYYD.",
    "..DYYYYYYYYYYD..",
    "...DYYYYYYYYD...",
    "...DYYYYYYYYD...",
    "..DYYYYDDYYYYD..",
    "..DYYYD..DYYYD..",
    ".DYYYD....DYYYD.",
    ".DYYD......DYYD.",
    ".DDD........DDD.",
    "................",
  ],
  book: [
    "................",
    "...vvvvvvvvvvvv.",
    "..vbbbbbbbbbbbv.",
    "..vbBBbbbbbbbbv.",
    "..vbBbbbbYbbbbv.",
    "..vbbbbbYGYbbbv.",
    "..vbbbbYGGGYbbv.",
    "..vbbbbbYYYbbbv.",
    "..vbbbbbYbYbbbv.",
    "..vbbbbbbbbbbbv.",
    "..vbbbbbbbbbbbv.",
    "..vbbbbbbbbbbbv.",
    "..vvWWWWWWWWWWv.",
    "..vwWWWWWWWWWWv.",
    "...vwwwwwwwwwwv.",
    "................",
  ],
  ink: [
    ".......II.......",
    "......IIIi......",
    ".....IIIIIi.....",
    "....IIIIIIIi....",
    "...IeIIIIIIIi...",
    "..IIIIIIIIIIIi..",
    "..IIeeIIIeeIIi..",
    ".IIIeiIIIeiIIIi.",
    ".IIIIIIIIIIIIIi.",
    ".IIIIIiiiIIIIIi.",
    ".IIIIIIIIIIIIii.",
    "..IIIIIIIIIIii..",
    "...iIIIIIIIii...",
    ".iiiiIIIIiiiiii.",
    "................",
    "................",
  ],
  gift: [
    "....rR....Rr....",
    "...rRRr..rRRr...",
    "...rRRRrrRRRr...",
    "....rrRRRRrr....",
    ".wWWWWWRRWWWWWw.",
    ".wWWWWWRRWWWWWw.",
    ".wwwwwwRrwwwwww.",
    "..bBBBBRRBBBBb..",
    "..bBBBBRRBBBBb..",
    "..bBBBBRRBBBBb..",
    "..bBBBBRRBBBBb..",
    "..bBBBBRRBBBBb..",
    "..bbbbbRrbbbbb..",
    "..vvvvvrrvvvvv..",
    "................",
    "................",
  ],
  medal: [
    "...vb......bv...",
    "...vbb....bbv...",
    "....vbb..bbv....",
    ".....vbbbbv.....",
    "......vbbv......",
    ".....dddddd.....",
    "....dmmmmmmd....",
    "...dmhhmmmmmd...",
    "...dmhmmmmmmd...",
    "...dmhmmmmmmd...",
    "...dmmmmmmmmd...",
    "...dmmmmmmmdd...",
    "...ddmmmmmmdd...",
    "....ddmmmmdd....",
    ".....dddddd.....",
    "................",
  ],
  medalStar: [
    "...vb......bv...",
    "...vbb....bbv...",
    "....vbb..bbv....",
    ".....vbbbbv.....",
    "......vbbv......",
    ".....dddddd.....",
    "....dmmmmmmd....",
    "...dmhmmhmmmd...",
    "...dmmmhhhmmd...",
    "...dmhhhhhhhd...",
    "...dmmhhhhhmd...",
    "...dmmhhmhhdd...",
    "...ddmhmmmhdd...",
    "....ddmmmmdd....",
    ".....dddddd.....",
    "................",
  ],
  flame: [
    ".......R........",
    "......RY........",
    ".....RYY..R.....",
    "....RYYY.RY.....",
    "....RYGYRYY.....",
    "...RYGGYYYYR....",
    "..RYYGGGYYYYR...",
    "..RYGGWGGYYYR...",
    ".RYYGWWWGGYYYR..",
    ".RYGWWWWWGYYYR..",
    ".RYGWWWWWGYYR...",
    "..RYGWWWGYYR....",
    "...RYYGYYYR.....",
    "....RRRRRR......",
    "................",
    "................",
  ],
  check: [
    "................",
    "..............k.",
    ".............kL.",
    "............kLLk",
    "...........kLLk.",
    "..k.......kLLk..",
    ".kLk.....kLLk...",
    ".kLLk...kLLgk...",
    "..kLLk.kLLgk....",
    "...kLLkLLgk.....",
    "....kLLLgk......",
    ".....kLgk.......",
    "......kk........",
    "................",
    "................",
    "................",
  ],
  // 分頁：我（戴魔法帽的見習魔數師）、錯題本（筆記本＋紅書籤）、學院（塔）、每天（月曆）
  me: [
    ".........vb.....",
    "........vbb.....",
    ".......vbBb.....",
    "......vbbbbv....",
    ".....vbbbbbbv...",
    "...YYYYYYYYYYYY.",
    "....DDDDDDDDDD..",
    "....nKKKKKKKKn..",
    "....nKiKKKKiKn..",
    "....nKKKKKKKKn..",
    "....nKpKKKKpKn..",
    ".....nKKKKKKn...",
    "......nnnnnn....",
    "...bbbbbbbbbbb..",
    "..bBbbbbbbbbbbb.",
    "..bbbbbbbbbbbbb.",
  ],
  notebook: [
    "..nnnnnnnnnnnR..",
    "..nWWWWWWWWWWRr.",
    "..nWwwwwwwwWWRr.",
    "..nWWWWWWWWWWRr.",
    "..nWwwwwwwWWWRr.",
    "..nWWWWWWWWWWRr.",
    "..nWwwwwwwwwWRr.",
    "..nWWWWWWWWWWW..",
    "..nWwwwwwRWWRWn.",
    "..nWWWWWWWRRWWn.",
    "..nWwwwwwWRRWWn.",
    "..nWWWWWWRWWRWn.",
    "..nWWWWWWWWWWWn.",
    "..nwwwwwwwwwwwn.",
    "..nnnnnnnnnnnnn.",
    "................",
  ],
  tower: [
    ".......Y........",
    "......vbv.......",
    ".....vbBbv......",
    "....vbBbbbv.....",
    "...vbbbbbbbv....",
    "..vvvvvvvvvvv...",
    "...wWWWWWWWw....",
    "...wWWbbWWWw....",
    "...wWWvbWWWw....",
    "...wWWWWWWWw....",
    ".vvvWWWWWWWwvv..",
    ".vbbwWWnnWWwbbv.",
    ".vbbwWnnnnWwbbv.",
    ".vbbwWnnnnWwbbv.",
    ".vvvvvvvvvvvvvv.",
    "................",
  ],
  calendar: [
    "...n..n..n..n...",
    "..RnRRnRRnRRnR..",
    "..RRRRRRRRRRRR..",
    "..rrrrrrrrrrrr..",
    "..WWWWWWWWWWWW..",
    "..WwwWwwWwwWwW..",
    "..WwwWwwWwwWwW..",
    "..WWWWWWWWWWWW..",
    "..WwwWwwWOOWwW..",
    "..WwwWwwWOOWwW..",
    "..WWWWWWWWWWWW..",
    "..WwwWwwWwwWwW..",
    "..WwwWwwWwwWwW..",
    "..wwwwwwwwwwww..",
    "................",
    "................",
  ],
  // ── 2026-12-10 第二批：寵物食物、商店分頁、選單、委託、結算 ──
  cookie: [
    "................",
    ".....tttttt.....",
    "...ttTTTTTTtt...",
    "..tTTWTTTTTTTt..",
    ".tTWTTTTuTTTTTt.",
    ".tTWTuuTTTTTTTt.",
    "tTTTTuTTTTTuTTTt",
    "tTTTTTTTTTuuTTtt",
    "tTTuTTTTTTTTTTtt",
    "tTTuuTTTuTTTTTtt",
    ".tTTTTTTuuTTTtt.",
    ".tTTTTTTTTTTttt.",
    "..ttTTTTTTTttt..",
    "...tttttttttt...",
    "................",
    "................",
  ],
  jelly: [
    ".......Y........",
    "......YGY.......",
    ".....rrYrrr.....",
    "....rpeppRRr....",
    "....rpppRRRr....",
    "...rrRRRRRRrr...",
    "...rppppRRRRr...",
    "...rpepRRRRRr...",
    "..rrRRRRRRRRrr..",
    "..rpppppRRRRRr..",
    "..rpppRRRRRRRr..",
    "..rRRRRRRRRRrr..",
    "BBBBBBBBBBBBBBBb",
    ".bbbbbbbbbbbbbb.",
    "................",
    "................",
  ],
  cake: [
    "........k.......",
    ".......kRR......",
    "......RpRRr.....",
    "......rRRrr.....",
    "..pppppppppppR..",
    ".pWWpppppppppRr.",
    ".pRpppRpppRppRr.",
    ".wWWWWWWWWWWWWn.",
    ".wTTTTTTTTTTTTn.",
    ".wttttttttttttn.",
    ".wWWWWWWWWWWWWn.",
    ".wTTTTTTTTTTTTn.",
    ".wttttttttttttn.",
    ".nnnnnnnnnnnnnn.",
    "................",
    "................",
  ],
  go: [
    "................",
    "........G.......",
    "........GY......",
    "........GYY.....",
    "........GYYY....",
    ".GGGGGGGGYYYY...",
    ".GYYYYYYYYYYYY..",
    ".GYYYYYYYYYYYYY.",
    ".DYYYYYYYYYYYYD.",
    ".DYYYYYYYYYYYD..",
    ".DDDDDDDDYYYD...",
    "........DYYD....",
    "........DYD.....",
    "........DD......",
    "........D.......",
    "................",
  ],
  lock: [
    "................",
    ".....ssssss.....",
    "....sSSSSSSq....",
    "....sS....sq....",
    "....sS....sq....",
    "....sS....sq....",
    "..YYYYYYYYYYYY..",
    "..YGGGGGGGGGGD..",
    "..YGYYYYYYYYYD..",
    "..YGYYYDDYYYYD..",
    "..YGYYYDDYYYYD..",
    "..YGYYYYDYYYYD..",
    "..YGYYYYYYYYYD..",
    "..YYYYYYYYYYYD..",
    "..DDDDDDDDDDDD..",
    "................",
  ],
  hanger: [
    "................",
    "........sS......",
    ".......s..S.....",
    "..........S.....",
    ".........s......",
    "........s.......",
    ".......tt.......",
    "......tTTt......",
    ".....tTttTt.....",
    "....tTt..tTt....",
    "...tTt....tTt...",
    "..tTt......tTt..",
    ".tTTTTTTTTTTTTt.",
    ".uuuuuuuuuuuuuu.",
    "................",
    "................",
  ],
  hat: [
    "................",
    "..........vb....",
    ".........vbb....",
    "........vbbb....",
    ".......vbBbb....",
    "......vbBbbb....",
    ".....vbBbbbbv...",
    ".....vbBbbbbv...",
    "....vbBbbbbbbv..",
    "....vYYYYYYYYv..",
    "....vDDDDDDDDv..",
    "..vvbbbbbbbbbbv.",
    ".vbbbbbbbbbbbbbv",
    ".vvvvvvvvvvvvvv.",
    "................",
    "................",
  ],
  robe: [
    "................",
    "....bbbYYbbb....",
    "..bbBBbbYbbbbb..",
    ".bBBBbbbYbbbbbv.",
    ".bBBbbbbYbbbbbv.",
    ".bbbbbbbYbbbbvv.",
    "..vvbbbbYbbbvv..",
    "....bbbbYbbbv...",
    "....bBbbYbbbv...",
    "....bBbbYbbbv...",
    "....bbbbYbbbv...",
    "...bbbbbYbbbbv..",
    "...bbbbbYbbbbv..",
    "...vvvvvvvvvvv..",
    "................",
    "................",
  ],
  cape: [
    "................",
    "......YGGY......",
    ".....rRYYRr.....",
    "....rRRvvRRr....",
    "....rRvvvvRr....",
    "...rRpvvvvRRr...",
    "...rRpvvvvvRr...",
    "..rRpRvvvvvRRr..",
    "..rRpRvvvvvvRr..",
    ".rRpRRvvvvvvRRr.",
    ".rRpRbvvvvvvRRr.",
    "rRRRRbvvvvvbRRRr",
    "rrrrrr....rrrrrr",
    "................",
    "................",
    "................",
  ],
  wand: [
    "...........G....",
    "..........GYD...",
    "........GGGYYDD.",
    ".........GYYYD..",
    "........GYD.DYD.",
    ".........wn.....",
    "........wn......",
    ".......wn.......",
    "......wn........",
    ".....wn.........",
    "....wn..........",
    "...wn...........",
    "..wn............",
    ".nn.............",
    "................",
    "................",
  ],
  acc: [
    "................",
    "..G..........D..",
    "..G..........D..",
    "..YG........DD..",
    "...Y........D...",
    "...YG......DD...",
    "....YY....DD....",
    ".....YYYYDD.....",
    "......bBBb......",
    ".....bBeBbv.....",
    ".....bBBbbv.....",
    "......bbbv......",
    ".......bv.......",
    "................",
    "................",
    "................",
  ],
  chair: [
    "................",
    "....uuuuuuuu....",
    "....uTTTTTTu....",
    "....uTttttTu....",
    "....uTttttTu....",
    "....uTTTTTTu....",
    "....uTu..uTu....",
    "...uTTTTTTTTu...",
    "...uttttttttu...",
    "...uTu....uTu...",
    "...uTu....uTu...",
    "...uTu....uTu...",
    "...uuu....uuu...",
    "................",
    "................",
    "................",
  ],
  map: [
    "................",
    ".nnnnnnnnnnnnnn.",
    ".nWWWWwWWWWwWWn.",
    ".nWLLWwWWWWwWWn.",
    ".nLLgLwWWWWwRWn.",
    ".nWLgWwRWWRwWWn.",
    ".nWWWWRwRRWwWWn.",
    ".nWWWRWwWWWwWWn.",
    ".nWWRWWwWWWwLLn.",
    ".nWRWWWwWWWLLgn.",
    ".nRWRWWwWWWwLLn.",
    ".nWrWWWwWWWwWWn.",
    ".nRWRWWwWWWwWWn.",
    ".nnnnnnnnnnnnnn.",
    "................",
    "................",
  ],
  gear: [
    "......SSss......",
    "..Ss..SSss..sq..",
    "..SSSSSssssssq..",
    "...SSSssssssq...",
    ".SSSSs....ssqqq.",
    "SSSSs......sqqqq",
    "SSSs........sqqq",
    "..Ss........sq..",
    "..Ss........sq..",
    "sSSs........sqqq",
    "ssss........sqqq",
    ".sssq......sqqq.",
    "...ssqq..qqqqq..",
    "..sqqqqqqqqqqq..",
    "..sq..sqqq..qq..",
    "......sqqq......",
  ],
  door: [
    "................",
    ".....uuuuuu.....",
    "....uTTTTTTu....",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtYTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "...uTTtTTtTTu...",
    "..uuuuuuuuuuuu..",
    "..ssssssssssss..",
    "................",
    "................",
  ],
  cloud: [
    "................",
    "................",
    "................",
    "......WWWW......",
    ".....WWWWWWw....",
    "..WWWWWWbWWWw...",
    ".WWWWWWbBbWWWw..",
    "WWWWWWbBBBbWWWw.",
    "WWWWWWWWBWWWWWw.",
    "wWWWWWWWBWWWWww.",
    ".wwwwwwwwwwwww..",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  exp: [
    ".......e........",
    ".......B........",
    "......BBb.......",
    "......BBb.......",
    ".....BBBbb......",
    "...BBBBBbbbb....",
    "eBBBBBBbbbbbbbv.",
    "...bbbbbbbbv....",
    ".....bbbbv......",
    "......bbv.......",
    "......bbv.......",
    ".......v........",
    ".......v........",
    "................",
    "................",
    "................",
  ],
  paw: [
    "................",
    ".....rr..rr.....",
    "....rRRr.RRr....",
    "....rRRr.RRr....",
    ".rr..rr..rr..rr.",
    "rRRr........rRRr",
    "rRRr..rrrr..rRRr",
    ".rr..rRRRRr..rr.",
    "....rRRpRRRr....",
    "...rRRpRRRRRr...",
    "...rRRRRRRRRr...",
    "...rRRRRRRRRr...",
    "....rRRRRRRr....",
    ".....rrrrrr.....",
    "................",
    "................",
  ],
  house: [
    "................",
    ".......vv.......",
    "......vbbv......",
    ".....vbBbbv.....",
    "....vbBbbbbv....",
    "...vbBbbbbbbv...",
    "..vbbbbbbbbbbv..",
    ".vvvvvvvvvvvvvv.",
    "..wWWWWWWWWWWw..",
    "..wWBBWWWuuWWw..",
    "..wWBBWWuTTuWw..",
    "..wWWWWWuTTuWw..",
    "..wWWWWWuTYuWw..",
    "..wWWWWWuTTuWw..",
    "..wwwwwwwwwwww..",
    "................",
  ],
  wish: [
    "................",
    ".......B........",
    "......BB...Y....",
    "......BBb.YGY...",
    ".....BBBbb.Y....",
    ".....BBBbb......",
    "....BeBBbbb.....",
    "...BeBBBbbbb....",
    "...BeBBBBbbb....",
    "...BBBBBBbbv....",
    "...bBBBBbbbv....",
    "....bbBbbbv.....",
    ".....vvvvv......",
    "................",
    "................",
    "................",
  ],
  // 魔法書（魔法教室的單元）：封面 X／x／h，書頁 W／w；符號另外疊（UNIT_SYMBOL）
  unitBase: [
    "................",
    "...xxxxxxxxxxxx.",
    "..xXXXXXXXXXXXx.",
    "..xXhhXXXXXXXXx.",
    "..xXhXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xXXXXXXXXXXXx.",
    "..xxWWWWWWWWWWx.",
    "..xwWWWWWWWWWWx.",
    "...xwwwwwwwwwwx.",
    "................",
  ],
  // 五區圓章：外圈 X／x、內面書頁 W／w、中間的符號 a／c／z（符號另外疊上去，看 AREA_SYMBOL）
  areaBase: [
    ".....xxxxxx.....",
    "...xxXXXXXXxx...",
    "..xXXWWWWWWXXx..",
    ".xXWWWWWWWWWWXx.",
    ".xXWWWWWWWWWWXx.",
    "xXWWWWWWWWWWWwXx",
    "xXWWWWWWWWWWWwXx",
    "xXWWWWWWWWWWWwXx",
    "xXWWWWWWWWWWWwXx",
    "xXWWWWWWWWWWwwXx",
    "xXWWWWWWWWWWwwXx",
    ".xXWWWWWWWWwwXx.",
    ".xXwWWWWWWwwwXx.",
    "..xXXwwwwwwXXx..",
    "...xxXXXXXXxx...",
    ".....xxxxxx.....",
  ],
};
// ── 2026-12-10 第三批：魔法教室的十個單元＝十本魔法書（封面是學院的顏色，上面一個單元的符號） ──
// 封面 X 中、x 暗（也是符號的影子，不用黑）、h 亮；符號 a 亮、c 點綴
const UNIT_COVER = {
  fire: { X: "#e8603a", x: "#9a3424", h: "#ffa070", a: "#fff3c0", c: "#ffd84a" },
  water: { X: "#3c86e0", x: "#22488e", h: "#8cc4ff", a: "#f4fbff", c: "#ffd84a" },
  ice: { X: "#3fa2c8", x: "#1f5f80", h: "#a6e4fa", a: "#ffffff", c: "#ffd84a" },
  forest: { X: "#46a84e", x: "#25643a", h: "#90dc78", a: "#fff6dc", c: "#ffd84a" },
  thunder: { X: "#7a58d0", x: "#3e2c86", h: "#b89cff", a: "#fff0a0", c: "#ffd84a" },
};
// 單元 → 學院（跟 practice.js 的 ACADEMIES 一樣；這裡寫死，圖示檔才不用載入出題程式）
const UNIT_ACADEMY = { big: "fire", mul: "fire", frac: "water", dec: "water", div: "ice", mix: "ice", shape: "forest", measure: "forest", round: "thunder", seq: "thunder" };
// 符號：[左上 x, 左上 y, 格子, 要不要影子（細線的 ≈ 加影子會糊成一團）]；封面裡面是第 3～13 欄、第 2～11 列
const UNIT_SYMBOL = {
  big: [6, 3, ["...a...", "...a...", ".aaaaa.", "...a...", "...a...", ".......", ".aaaaa."]],          // ±
  mul: [6, 3, ["aa...aa", "aaa.aaa", ".aaaaa.", "..aaa..", ".aaaaa.", "aaa.aaa", "aa...aa"]],          // ×
  div: [6, 3, ["..aaa..", "..aaa..", ".......", "aaaaaaa", ".......", "..aaa..", "..aaa.."]],          // ÷
  mix: [6, 3, [".a...a.", "a.....a", "a..a..a", "a.aaa.a", "a..a..a", "a.....a", ".a...a."]],          // (＋)
  frac: [5, 3, ["..aacc..", ".aaaccc.", "aaaacccc", "aaaacccc", "aaaaaaaa", "aaaaaaaa", ".aaaaaa.", "..aaaa.."]],         // 少一塊的派
  dec: [5, 4, [".a...aaa", "aa...a..", ".a...aaa", ".a.....a", ".a.a.aaa"]],                           // 1.5
  shape: [6, 3, ["a......", "aa.....", "aaa....", "aa.a...", "aa..a..", "aa...a.", "aaaaaaa"]],        // 三角板
  measure: [6, 3, ["..aaa..", ".aaxaa.", "aaaxaaa", "aaaxxxa", "aaaaaaa", ".aaaaa.", "..aaa.."]],      // 時鐘
  round: [6, 4, [".aa...a", "a..aaa.", ".......", ".aa...a", "a..aaa."], false],        // ≈
  seq: [3, 3, ["....aa....", "....aa....", "..........", "..aa..aa..", "..aa..aa..", "..........", "aa..aa..aa", "aa..aa..aa"]],                                         // 點點排成三角形（規律）
};

// 圓章中間的符號（8×8，從 (4,4) 開始疊）
const AREA_SYMBOL = {
  g1: ["..c..c..", ".caccacz", "..cYYc..", ".ccYYcz.", "..zccz..", "...gg...", "..ggk...", "...k...."],
  g2: ["........", ".zz..zz.", "zaazzaaz", "zcczzccz", "zaazzaaz", "zcczzccz", "zaazzaaz", ".zzzzzz."],
  g34: ["..zzzz..", ".zaaaaz.", "zaacaaaz", "zaacaaaz", "zaaccaaz", "zaaaaaaz", ".zaaaaz.", "..zzzz.."],
  g56: ["...cc...", "..cacc..", ".caccz..", "caccczz.", ".cccz...", "..czz...", "...z....", "........"],
  jh: ["..zzzz..", ".z....z.", ".z....z.", "zccccccz", "zcaaaacz", "zcaazacz", "zcaaaacz", "zzzzzzzz"],
};

const grayOf = (hex) => { const n = parseInt(hex.slice(1), 16), l = Math.round(((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.55 + (n & 255) * 0.15) * 0.62 + 40); return `#${[l, l, l + 14].map((v) => Math.min(255, v).toString(16).padStart(2, "0")).join("")}`; };          // 還沒拿到、鎖住的
/** 一張圖的像素（含自動外框）：variant＝bronze／silver／gold／star（徽章）、g1～jh（五區圓章）、gray（鎖住、沒拿到） */
export function iconPixels(name, variant = null) {
  let rows = ICONS[name === "area" ? "areaBase" : name === "unit" ? "unitBase" : name];
  if (!rows) throw new Error(`沒有這個圖示：${name}`);
  rows = rows.map((r) => [...r]);
  let pal = { ...P };
  if (name === "medal" || name === "medalStar") Object.assign(pal, METAL[variant ?? "gold"]);
  if (name === "area") {
    const A = AREA[variant] ?? AREA.g1;
    Object.assign(pal, A);
    (AREA_SYMBOL[variant] ?? []).forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") rows[4 + j][4 + i] = ch; }));
  }
  if (name === "unit") {
    Object.assign(pal, UNIT_COVER[UNIT_ACADEMY[variant]] ?? UNIT_COVER.fire);
    const [ox, oy, sym, shadow = true] = UNIT_SYMBOL[variant] ?? [0, 0, []];
    const mine = new Set();
    sym.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") { rows[oy + j][ox + i] = ch; mine.add(`${ox + i},${oy + j}`); } }));
    // 符號的影子：右下一格是封面就塗暗色，符號在亮亮的封面上才浮得起來
    if (shadow) sym.forEach((r, j) => [...r].forEach((ch, i) => { const X = ox + i + 1, Y = oy + j + 1; if (ch !== "." && !mine.has(`${X},${Y}`) && rows[Y]?.[X] === "X") rows[Y][X] = "x"; }));
  }
  if (variant === "gray" || (name === "area" && variant?.endsWith?.("-off"))) {
    if (name === "area") { const A = AREA[variant.replace("-off", "")] ?? AREA.g1; Object.assign(pal, A); (AREA_SYMBOL[variant.replace("-off", "")] ?? []).forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") rows[4 + j][4 + i] = ch; })); }
    pal = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, grayOf(v)]));
  }
  const h = rows.length + 2, w = rows[0].length + 2;
  const px = Array.from({ length: h * w }, () => null);
  rows.forEach((r, y) => r.forEach((ch, x) => { if (ch !== ".") px[(y + 1) * w + x + 1] = pal[ch] ?? "#ff00ff"; }));
  const out = px.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[y * w + x]) continue;
    if ((x > 0 && px[y * w + x - 1]) || (x < w - 1 && px[y * w + x + 1]) || (y > 0 && px[(y - 1) * w + x]) || (y < h - 1 && px[(y + 1) * w + x])) out[y * w + x] = OUT;
  }
  return { w, h, px: out };
}

/** 細緻版的像素（36×36，含外框）：沒有這一張就回傳 null。variant 跟 iconPixels 一樣 */
export function hdPixels(name, variant = null) {
  const off = name === "area" && !!variant?.endsWith?.("-off"), key = name === "area" || name === "unit" || name === "attr" ? `${name}-${off ? variant.slice(0, -4) : variant}` : name, rows = HD[key];
  if (!rows) return null;
  let pal = { ...HD_PAL, ...HD_SUB[key] };
  if (name === "medal" || name === "medalStar") { const m = METAL[variant ?? "gold"] ?? METAL.gold; if (variant && variant !== "gold") Object.assign(pal, { 7: m.h, 8: m.m, 9: m.d }); }
  if (off || variant === "gray") pal = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, grayOf(v)]));
  const N = 36, px = Array.from({ length: N * N }, () => null), on = (x, y) => (rows[y - 1]?.[x - 1] ?? ".") !== ".";
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px[y * N + x] = on(x, y) ? pal[rows[y - 1][x - 1]] : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? "#11102e" : null;
  return { w: N, h: N, px };
}

import { css } from "./inject-css.js";
// 共用樣式：圖示本身、晶幣＋數字、只放圖示的分頁（選到的那一頁才顯示名字）
css("ui-icons", `
.uicon { image-rendering: pixelated; image-rendering: crisp-edges; flex: none; display: block; }
.uicon.hd { image-rendering: auto; }          /* 細緻版：先放大 4 倍再讓瀏覽器縮，任何螢幕倍率格子都一樣寬 */
.coinv { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; font-weight: 800; }
.coinv .uicon { display: inline-block; }
.itab { display: inline-flex !important; align-items: center; justify-content: center; gap: 6px; padding-left: 8px !important; padding-right: 8px !important; }
.itab .itname { display: none; }
.itab.on .itname { display: inline; }
`);

const cache = new Map();          // 16 格版：一格一個點，顯示時用整數倍放大（image-rendering: pixelated）；細緻版：一格 4 個點
export function iconURL(name, variant = null, hd = false) {
  const key = `${name}:${variant}:${hd}`;
  if (cache.has(key)) return cache.get(key);
  const fine = hd ? hdPixels(name, variant) : null, { w, h, px } = fine ?? iconPixels(name, variant), S = fine ? 4 : 1;
  const c = document.createElement("canvas"); c.width = w * S; c.height = h * S;
  const g = c.getContext("2d");
  px.forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect((i % w) * S, Math.floor(i / w) * S, S, S); } });
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}
/** 晶幣圖示＋數字（價錢、身上有多少）：<span class="coinv"><img> 30</span> */
export function coinTag(n, { size = 18, cls = "" } = {}) {
  const sp = document.createElement("span");
  sp.className = `coinv${cls ? " " + cls : ""}`;
  sp.setAttribute("aria-label", `${n} 晶幣`);
  const b = document.createElement("b"); b.textContent = String(n);
  sp.append(icon("coin", { size }), b);
  return sp;
}
/** 只放圖示的分頁鈕內容：[圖示, 名字（選到才顯示）]；按鈕本身加 class itab、aria-label */
export function tabFace(ic, name, size = 36) {
  const n = document.createElement("span"); n.className = "itname"; n.textContent = name;
  return [icon(ic, { size }), n];
}
/** <img class="uicon">：size＝顯示幾點（18 的倍數）。36 點以上用細緻版（icons-hd.js），比較小的用 16 格版，縮小了才看得清楚 */
export function icon(name, { variant = null, size = 36, alt = "", cls = "" } = {}) {
  const im = document.createElement("img");
  const hd = size >= 36 || name === "attr";      // attr＝五種屬性（fire、water、ice、forest、thunder），只有細緻版
  im.className = `uicon${hd ? " hd" : ""}${cls ? " " + cls : ""}`;
  im.src = iconURL(name, variant, hd);
  im.alt = alt; if (!alt) im.setAttribute("aria-hidden", "true");
  im.width = size; im.height = size;
  im.draggable = false;
  return im;
}
