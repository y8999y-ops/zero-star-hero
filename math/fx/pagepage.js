// 頁頁（《萬題之書》掉下來的一頁，主角的夥伴）。2026-12-22 換成逐格手畫的圖（fx/art/pagepage-0～3.js，使用者通過）。
// 四個樣子（form，《萬題之書》恢復幾章）：0 一張紙、1 小冊子、2 精裝書、3 魔導書。
// 姿勢：idle 拍翅膀飄著、talk 說話、happy 開心（眼睛瞇起來、冒星星）、worried 擔心（皺眉、流汗）。
// 動作是把手畫圖層搬位置：身體慢慢上下飄、翅膀一直拍、頭上的羽毛慢半拍跟著晃；眼睛和嘴永遠整塊搬，不變形。
// 原點 (ox, oy)＝身體正下方 7 格的地方（頁頁是飄著的）。
import { drawn, Cel, tick, memo } from "./_drawn.js";
import a0 from "./art/pagepage-0.js";
import a1 from "./art/pagepage-1.js";
import a2 from "./art/pagepage-2.js";
import a3 from "./art/pagepage-3.js";

const TAU = Math.PI * 2, FR = 36;                         // 上下飄、拍翅膀都是 1 秒接得起來（只放前 1 秒也不會跳）；3 秒眨一次眼
// 每個樣子：身體圖層、左眼和右眼的 x、眼睛的 y、嘴的 x、翅膀根部的 x、原點 x、頭頂特效的位置
const FORM = [
  { D: a0, body: ["紙", "折角", "上線", "下線"], L: 10, R: 19, y: 21, m: 15, wl: 7, wr: 24, ox: 16, oy: 43 },
  { D: a1, body: ["冊子", "釘書針", "上線", "下線"], L: 12, R: 22, y: 22, m: 17, wl: 7, wr: 29, ox: 18, oy: 44 },
  { D: a2, body: ["書", "上線", "下線"], L: 16, R: 24, y: 22, m: 20, wl: 7, wr: 32, ox: 20, oy: 46 },
  { D: a3, body: ["書", "寶石", "星", "上線", "下線"], L: 15, R: 25, y: 22, m: 20, wl: 7, wr: 32, ox: 20, oy: 46 },
].map((f) => ({ ...f, D: drawn({ ...f.D, pal: { ...f.D.pal, 1: "#8fd0ff", 2: "#ffd35c" }, fam: { ...f.D.fam, 1: f.D.lines.replace("K", "")[0], 2: f.D.lines.replace("K", "")[0] } }, 1.25) }));

const FLAP = [-4, -2, 1, 3, 2, -1];                       // 翅膀尖端上下幾格（6 格拍一下）
const SHUT = ["e__e", "eeee", "_ee_"], SMILE = ["_ee_", "eeee", "e__e"];
const SMALL = ["eeee", "_ee_"], SAD = ["_ee_", "eeee", "e__e"];
const STAR = ["__22__", "__22__", "222222", "222222", "__22__", "__22__"], SWEAT = ["_11_", "1111", "1111", "_11_"];

const frame = memo((pose, f, form) => {
  const F = FORM[form], { D } = F, a = (f / FR) * TAU;
  const bob = Math.round((pose === "happy" ? 2.4 : 1.6) * Math.sin(a * (pose === "happy" ? 6 : 3)));
  const w = FLAP[(pose === "happy" ? f * 2 : f) % 6] + (pose === "worried" ? 2 : 0), sway = Math.round(1.6 * Math.sin(a * 3 - 1.2));
  const c = new Cel(D, { l: 5, r: 6, t: 5, b: 4 });
  c.put("左翅", { dy: bob, col: (x) => [x, Math.round((w * Math.max(0, F.wl - x)) / 6)] });
  c.put("右翅", { dy: bob, col: (x) => [x, Math.round((w * Math.max(0, x - F.wr)) / 6)] });
  // 一張紙的樣子：下半截輕輕飄；裝訂成書以後是硬的，不飄
  c.put(F.body, { dy: bob, row: form ? null : (y) => [y > 32 ? -Math.sign(sway) : 0, y] });
  c.put("腮紅", { dy: bob });
  const shut = pose === "idle" && (f === 30 || f === 31);
  for (const x of [F.L, F.R]) if (shut) c.stamp(x, F.y + 1 + bob, SHUT); else if (pose === "happy") c.stamp(x, F.y + bob, SMILE);
  if (!shut && pose !== "happy") c.put("眼", { dy: bob });
  if (pose === "worried") c.stamp(F.L, F.y - 3 + bob, ["__ee", "eee_"]).stamp(F.R, F.y - 3 + bob, ["ee__", "_eee"]);
  if (pose === "worried") c.stamp(F.m, F.y + 4 + bob, SAD);
  else if (pose === "talk" && Math.floor(f / 2) % 2) c.stamp(F.m, F.y + 5 + bob, SMALL);
  else c.put("嘴", { dy: bob });
  c.put("羽毛", { dy: bob, row: (y) => [Math.round((sway * Math.max(0, 12 - y)) / 10), y] });
  c.smooth();
  if (form === 3) { const k = Math.round(2 * Math.sin(a * 3 + 2)); if (pose !== "worried") c.put("上光點", { dy: k }); c.put("下光點", { dy: -k }); }     // 魔導書旁邊的兩顆光點，一顆上一顆下
  if (pose === "worried") c.stamp(F.wr + 2, 12 + bob + (f % 12 >> 2), SWEAT);
  if (pose === "happy") { const k = Math.floor(f / 3) % 2; c.stamp(k ? -3 : -1, k ? 11 : 7, STAR); if (form < 3) c.stamp(F.wr + (k ? 4 : 2), k ? 3 : 7, STAR); }   // 魔導書右邊本來就有光點
  return c.finish(F.ox, F.oy);
});

export function pagepageFrame(pose = "idle", t = 0, form = 0) {
  const p = ["idle", "talk", "happy", "worried"].includes(pose) ? pose : "idle", f = tick(t, FR), n = Math.max(0, Math.min(3, form | 0));
  return frame(`${p}${f}:${n}`, p, f, n);
}
