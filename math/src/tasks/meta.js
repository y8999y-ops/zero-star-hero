// 素養任務的「名冊」（純資料，不碰畫面）：遊戲、老師後台、測試都讀這一份。
//   BOARD_META：20 塊操作板的名字、課綱條目、在哪一區、歸哪一座學院
//   DEFAULT_POOL：每一區預設輪流出哪些操作板；老師可以在後台改（applyTaskPool）
//   TRAP_LABEL：紀錄裡的「卡在哪種想法」代號 → 老師看得懂的一句話
//   noteTask：做完一次任務，更新存檔裡的累計（taskStat）——老師後台的報表從這裡來

export const BOARD_META = {
  place: { name: "位值盤", code: "N-4-1", topic: "一億以內的數", area: "g34", academy: "fire" },
  array: { name: "拆乘陣列", code: "N-4-2", topic: "較大位數的乘法", area: "g34", academy: "fire" },
  pack: { name: "分裝臺", code: "N-4-3", topic: "兩步驟問題（乘除、連除）", area: "g34", academy: "ice" },
  expr: { name: "算式拼卡", code: "R-4-1、R-4-2", topic: "併式與四則計算規律", area: "g34", academy: "ice" },
  angle: { name: "量角盤", code: "N-4-10、S-4-1、S-4-2", topic: "角度與旋轉角", area: "g34", academy: "forest" },
  tri: { name: "三角形分類", code: "S-4-7", topic: "三角形", area: "g34", academy: "forest" },
  frac: { name: "分數條", code: "N-4-5", topic: "同分母分數", area: "g34", academy: "water" },
  hundred: { name: "百格板", code: "N-4-7", topic: "二位小數", area: "g34", academy: "water" },
  route: { name: "路線圖", code: "N-4-9", topic: "公里", area: "g34", academy: "forest" },
  chart: { name: "長條圖", code: "D-4-1", topic: "長條圖與折線圖", area: "g34", academy: "thunder" },
  congruent: { name: "全等疊合", code: "S-4-6", topic: "平面圖形的全等", area: "g56", academy: "forest" },
  equiv: { name: "等值分數", code: "N-4-6", topic: "等值分數", area: "g56", academy: "water" },
  grid: { name: "格子圖", code: "S-4-3、N-4-11、R-4-3", topic: "周長與面積", area: "g56", academy: "forest" },
  round: { name: "概數滑桿", code: "N-4-4", topic: "概數", area: "g56", academy: "thunder" },
  lines: { name: "畫線板", code: "S-4-5", topic: "垂直與平行", area: "g56", academy: "forest" },
  numline: { name: "數線", code: "N-4-8", topic: "數線上的分數與小數", area: "g56", academy: "water" },
  timeline: { name: "時間線", code: "N-4-13", topic: "時間的加減", area: "g56", academy: "forest" },
  blocks: { name: "積木堆", code: "N-4-12、S-4-4", topic: "體積", area: "g56", academy: "forest" },
  pattern: { name: "數字表", code: "R-4-4", topic: "數量模式與奇偶", area: "g56", academy: "thunder" },
  quad: { name: "四邊形分類", code: "S-4-8", topic: "四邊形", area: "g56", academy: "forest" },
};
export const AREA_NAME = { g34: "刻度鐘塔（四年級上）", g56: "分晶溫室（四年級下）" };
export const DEFAULT_POOL = {
  g34: ["place", "angle", "array", "frac", "pack", "tri", "expr", "hundred", "route", "chart"],
  g56: ["congruent", "equiv", "grid", "round", "lines", "numline", "timeline", "blocks", "pattern", "quad"],
};

let pool = DEFAULT_POOL;
/** 這一區現在輪流出哪些操作板 */
export const taskPool = (grade) => pool[grade] ?? null;
/** 老師在後台改過的話套進來（null＝用預設）。只留認得的操作板；整區空的就用預設 */
export function applyTaskPool(p) {
  const next = {};
  for (const g of Object.keys(DEFAULT_POOL)) {
    const list = Array.isArray(p?.[g]) ? p[g].filter((b) => BOARD_META[b]) : [];
    next[g] = list.length ? [...new Set(list)] : DEFAULT_POOL[g];
  }
  pool = next;
}

// 「卡在哪種想法」：代號 → 給老師看的一句話。沒列到的代號（像「哪一個圖形放錯到哪一格」）後台會直接顯示代號
export const TRAP_LABEL = {
  "picked-bigger": "把大一號的圖形當成全等", "picked-other-shape": "把長得像的別種圖形當成全等", "never-flipped": "不知道全等可以翻面",
  "wrong-scale": "量角器讀錯圈（內外圈弄反）", "wrong-direction": "順時針、逆時針弄反", "same-end-wrong-way": "指針停對了但轉錯方向",
  "tilted-square": "斜著擺的正方形認不出來", "not-aligned": "三角板沒貼齊就畫（看起來垂直）", "missed-point": "畫的線沒有通過指定的點",
  "area-for-perimeter": "要周長卻用了面積", "perimeter-for-area": "要面積卻用了周長", "same-rotated": "把橫擺、直擺當成兩種長方形", "stopped-early": "沒找齊就說找完了",
  "cut-not-at-corner": "L 形切的地方不對（切出來不是長方形）", "bounding-box": "L 形直接用外框的長 × 寬", "outside-shape": "畫到圖形外面", "not-two-rects": "沒有切成兩塊長方形",
  "missed-hidden": "只數看得到的方塊（漏掉後面的）", "wrong-count": "方塊的數量不對", "not-cuboid": "堆出來的不是長方體",
  "add-denominators": "分數相加時分母也加起來", "whole-as-one-cell": "把整數 1 當成 1 格", "not-packed": "沒有從頭接著塗", "same-count": "格子切細了還塗一樣多格", "bigger-number-bigger": "數字大就以為分數大",
  "place-value": "小數的十分位、百分位弄反", "zero-changes-size": "以為 0.6 和 0.60 不一樣大", "misaligned-point": "小數相加沒有對齊小數點",
  "fraction-as-two-numbers": "把分數當成兩個整數（5 分之 3 當成 3.5）", "forgot-whole": "帶分數忘了整數部分",
  "missing-zero": "大數中間的 0 漏掉", "missed-cross-parts": "乘法只算兩塊、漏掉另外兩塊", "digits-side-by-side": "部分積直接寫在一起（8 和 12 寫成 812）", "forgot-tens": "十位乘出來忘了是幾十",
  "added-instead": "該乘除的地方用了加", "multiplied-instead-of-divided": "該除的地方用了乘",
  "muldiv-first": "有乘除還是從左邊算", "left-first": "同級運算沒有由左往右", parens: "忽略括號",
  "half-rounds-up": "剛好是 5 沒有進位", "round-wrong-side": "四捨五入往錯的那一頭", "ceil-as-round": "無條件進入做成四捨五入", "floor-as-round": "無條件捨去做成四捨五入",
  "sixty-as-hundred": "把 60 分當成 100 分", "hour-miscount": "小時數算錯", "minute-miscount": "分鐘算錯", "past-24": "過了半夜寫成 25 點、26 點", "am-pm": "上午、下午（12 時制與 24 時制）弄錯",
  "not-shortest": "沒有比過就選了一條路", "km-is-100m": "以為 1 公里是 100 公尺", "place-shift": "公尺的位數放錯（50 公尺寫成 500 公尺）",
  "cell-as-one": "一格代表 2 還是當成 1", "counted-cells": "讀圖只數格子、不看刻度", "max-not-difference": "問相差多少卻回答最多的", "high-not-steep": "把線最高的地方當成變化最大", "wrong-max": "折線圖找最大值找錯", "wrong-segment": "折線圖找變化最大的那一段找錯",
};
/** 代號 → 中文（沒列到的：圖形放錯格、奇偶、數線位置這幾種有固定的開頭） */
export function trapLabel(id) {
  if (TRAP_LABEL[id]) return TRAP_LABEL[id];
  if (id.startsWith("parity-")) return `奇偶判斷錯：${{ "oo+": "奇＋奇", "oe+": "奇＋偶", "ee+": "偶＋偶", "oo×": "奇×奇", "oe×": "奇×偶", "ee×": "偶×偶" }[id.slice(7)] ?? id.slice(7)}`;
  if (id.includes("@")) return `數線上放錯位置：${id.replace("@", " 放到 ")}`;
  if (id.includes(">")) return `圖形分錯類（${id}）`;
  return id;
}

/**
 * 做完一次任務：更新存檔裡這塊操作板的累計。
 * taskStat[board]＝{ n 做過幾次, clean 沒用提示做完幾次, best 最好的魔法等級, lv 做到第幾級, ms 一共花多久, hint 用過提示的次數, traps: { 代號: 次數 } }
 */
export function noteTask(save, board, level, tier, res) {
  const all = { ...(save.taskStat ?? {}) }, st = { n: 0, clean: 0, best: 0, lv: 0, ms: 0, hint: 0, traps: {}, ...(all[board] ?? {}) };
  st.n++; if (tier >= 3) st.clean++; if ((res?.hints ?? 0) > 0) st.hint++;
  st.best = Math.max(st.best, tier); st.lv = Math.max(st.lv, level); st.ms += Math.min(600000, res?.ms ?? 0);
  st.traps = { ...st.traps }; for (const t of res?.traps ?? []) st.traps[t] = (st.traps[t] ?? 0) + 1;
  all[board] = st; save.taskStat = all;
}
/** 這塊操作板對這個學生來說的狀態：0 還沒做、1 做過但常要提示、2 自己做得出來、3 做得漂亮 */
export const taskStatus = (st) => (!st?.n ? 0 : st.best >= 4 ? 3 : st.clean > 0 ? 2 : 1);
