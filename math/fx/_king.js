// 墨水大王五個樣子共用的動作骨架（2026-12-22 換成逐格手畫的圖，使用者通過）：
//   呼吸＝肚子抽掉一兩排（上面整塊往下沉，墨水灘跟著攤開一點）、整隻慢慢左右搖；被打到＝壓扁、往後仰、＞＜、張嘴。
//   眼睛、眉毛、嘴巴、皇冠這些永遠整塊搬（hard），身體和斗篷一排一排搬（soft）。一個循環 3 秒（36 格）。
import { Cel, rowMap, colMap, tick } from "./_drawn.js";

export const FR = 36;
const BREATH = [0, 0, 0, 1, 1, 2, 2, 2, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0];
const SHUT = ["ee________ee", "eee______eee", "_eeee__eeee_", "__eeeeeeee__", "____eeee____"];
const GT = ["WWW________", "WWWWW______", "__WWWWW____", "____WWWWW__", "______WWWWW", "________WWW", "______WWWWW", "____WWWWW__", "__WWWWW____", "WWWWW______", "WWW________"];
const LT = GT.map((r) => [...r].reverse().join(""));
const OUCH = ["__eeeee__", "_eeeeeee_", "eeeccceee", "eecccccee", "_eecccee_", "__eeeee__"];

/** 圓的波：f 第幾格、late 慢幾格 → −1～1 */
export const wave = (f, late = 0, turns = 1) => Math.sin(((f - late) / FR) * Math.PI * 2 * turns);

/** 一格動作的骨架。cuts：呼吸時抽掉哪兩排；crush：被打到時抽掉哪幾排（都在肚子，不能碰到眼睛）；top、base：從哪裡開始搖、哪裡不動；pud：墨水灘從哪兩欄加寬 */
export function rig(D, f, hurt, { cuts, crush, top, base, pud, amp = 2, pad = {} }) {
  const cut = hurt ? crush : cuts.slice(0, BREATH[f % 18]), drop = cut.length, rows = rowMap(D.h, { cut });
  const s = hurt ? 4 : wave(f) * amp, lean = (y) => Math.round(s * Math.max(0, (base - y) / (base - top)) ** 1.3);
  const c = new Cel(D, { l: 9, r: 9, t: 12, b: 2, ...pad });
  const K = {
    c, f, hurt, drop, lean,
    /** 一排一排搬：身體、斗篷。more(原本的列) → 再多往右幾格 */
    soft(names, more = null, opt = {}) { c.put(names, { ...opt, row: (y) => { const sy = rows(y); return [lean(sy) + (more ? more(sy) : 0), sy]; } }); return K; },
    /** 整塊搬：跟著身體第 y 列走，再多 dx、dy */
    hard(names, y, dx = 0, dy = 0, opt = {}) { c.put(names, { ...opt, dx: lean(y) + dx, dy: drop + dy }); return K; },
    puddle() { const m = colMap(pud[0], pud[1], hurt ? 3 : drop); c.put("水灘", { col: (x) => [m(x), 0] }); return K; },
    /** 臉：eyes 每隻眼睛的左上角（14×14）；mouth 嘴的左上角 */
    face(eyes, mouth) {
      const y = eyes[0][1] + 7, dx = lean(y), at = (x, yy, r) => c.stamp(x + dx, yy + drop, r);
      if (hurt) { eyes.forEach(([x, yy], i) => at(x + 1, yy + 1, i ? LT : GT)); at(mouth[0] + 1, mouth[1] - 1, OUCH); return K; }
      if (f === 26 || f === 27) eyes.forEach(([x, yy]) => at(x + 1, yy + 6, SHUT)); else c.put("眼", { dx, dy: drop });
      c.put(["眉", "嘴"], { dx, dy: drop });
      return K;
    },
    /** 收尾：補小縫、收鋸齒、放外框 */
    done: (ox, oy) => c.plug(90).smooth().tidy().finish(ox, oy, true),
  };
  return K;
}

/** 會轉的齒輪：照手畫那幾顆量的大小（cx、cy 中心，R 齒尖、r 齒根、tw 齒的半寬、n 幾齒、rot 轉幾度），光從左上來，亮邊、暗邊寬 b 格。
 *  ri：環的內圈半徑（大齒輪中間是空的，用 spoke 半寬的輪輻接到中間 hub）；hole：中間的洞。low：從中心往下幾格開始變暗面；flat：整顆塗成一個顏色（墊在下面當黑邊） */
export function gear(c, cx, cy, { R, r, tw, n, rot = 0, ri = 0, spoke = 0, hub = 0, hole = 0, b = 1, low = 99, flat = null }) {
  const step = (Math.PI * 2) / n, off = (rot * Math.PI) / 180 - Math.PI / 2;
  const side = (dx, dy, d) => { const a = Math.atan2(dy, dx) - off; return Math.abs(d * Math.sin(a - Math.round(a / step) * step)); };
  const ring = (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); return d <= R && d >= ri && (d <= r || side(dx, dy, d) <= tw); };
  const arm = (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); return d <= ri + 1 && d >= hub && side(dx, dy, d) <= spoke; };
  const each = (test, fn) => { for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) if (test(x, y)) c.set(x, y, fn(x, y)); };
  if (flat) { each(ring, () => flat); return; }
  if (spoke) each(arm, (x, y) => (!arm(x, y - b) ? "y" : !arm(x, y + b) || !arm(x + b, y) ? "o" : "G"));
  each(ring, (x, y) => {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (hole && d < hole) return "v";
    if (hole && d < hole + 1.3) return "o";
    if (!hole || d > r - 2) { if (!ring(x - (b > 1 ? 1 : 0), y - b) || !ring(x - b, y)) return "y"; if (b > 1 && (!ring(x + 1, y + b) || !ring(x + b, y))) return "o"; }
    return y + 0.5 - cy > low ? "G" : "g";
  });
}

/** 一道光斜斜掃過水晶：ramp 由暗到亮，光走到的地方亮 1～2 階 */
export const glint = (ramp, at, wide = 3) => (k, x, y) => { const i = ramp.indexOf(k), d = Math.abs(x + y * 0.6 - at); return i < 0 || d > wide ? k : ramp[Math.min(ramp.length - 1, i + (d < wide / 2 ? 2 : 1))]; };

/** 姿勢、時間 → 第幾格（受傷只有一格） */
export const kingFrame = (frame, pose, t) => { const f = pose === "hurt" ? 0 : tick(t, FR); return frame(`${pose === "hurt" ? "hurt" : "idle"}${f}`, pose === "hurt", f); };
