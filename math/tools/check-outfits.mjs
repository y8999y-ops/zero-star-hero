// 換裝全部組合檢查（企劃書 8b.3）：女生／男生 × 帽子 × 衣服 × 斗篷 × 魔杖 × 飾品（沒戴帽子時再 × 五個屬性色），
// 每個組合畫戰鬥圖所有姿勢、走路圖所有方向，檢查：
//   ・每一格（每張圖）色數 ≤16（主角含所有換裝）
//   ・沒有被格子邊裁掉（最外圈只能是黑外框或透明）
// 用法（在 math/ 底下）：node tools/check-outfits.mjs        （QUICK=1 只抽一部分，測試用）
import { heroFrame, heroWalkFrame } from "../fx/hero.js";
import { WEAR as SHOP, SETS, WEAR_SLOTS, wearOutfit } from "../src/wear.js";

const ATTR = ["#ff7a2f", "#3fa7ff", "#9be3ff", "#6fd46a", "#b483ff"];
const POSES = ["idle", "charge", "cast", "recover", "hurt", "win"];
const quick = !!process.env.QUICK;

export function checkFrame(f) {
  const cols = new Set();
  let edge = false;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const p = f.px[y * f.w + x]; if (!p) continue;
    cols.add(p);
    if ((x === 0 || y === 0 || x === f.w - 1) && p !== 0xff000000) edge = true;   // 外框（黑）剛好在邊上可以，有顏色的格子在邊上＝外面被裁掉
  }
  return { colors: cols.size, edge };
}

export function checkAll({ quick = false } = {}) {
  const opts = Object.fromEntries(WEAR_SLOTS.map((k) => [k, [null, ...SHOP[k].map((x) => x.id)]]));
  let n = 0, frames = 0, max = 0;
  const bad = [];
  const combos = [];
  for (const hat of opts.hat) for (const robe of opts.robe) for (const cape of opts.cape) for (const wand of opts.wand) for (const acc of opts.acc) combos.push({ hat, robe, cape, wand, acc });
  for (const st of SETS) for (const acc of opts.acc) combos.push({ ...st.pieces, acc });   // 穿齊套裝（有光點）
  const list = quick ? combos.filter((_, i) => i % 211 === 0).concat(SETS.map((st) => ({ ...st.pieces }))) : combos.filter((_, i) => process.env.ALL || i % 41 === 0);      // 新圖一張比較大：平常每 41 組抽 1 組（大約 1 分鐘），ALL=1 才全部跑（很久）
  for (const look of ["girl", "boy"]) for (const o of list) {
    wearOutfit(o);
    for (const attr of o.hat ? [ATTR[n % 5]] : ATTR) {
      n++;
      const fs = [];
      for (const pose of POSES) for (const t of quick ? [0.2] : [0.2, 1.1]) fs.push([`${pose}@${t}`, heroFrame(look, pose, t, attr)]);
      for (const dir of ["down", "up", "right"]) {
        fs.push([`${dir} idle`, heroWalkFrame(look, dir, "idle", 0.9, attr)]);
        for (const t of quick ? [0.05, 0.35] : [0.05, 0.2, 0.35, 0.5]) fs.push([`${dir} walk@${t}`, heroWalkFrame(look, dir, "walk", t, attr)]);
      }
      for (const [what, f] of fs) {
        frames++;
        const r = checkFrame(f);
        max = Math.max(max, r.colors);
        if (r.colors > 16 || r.edge) bad.push({ look, o, attr, what, ...r });
      }
    }
  }
  wearOutfit({});
  return { combos: n, frames, max, bad };
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("check-outfits.mjs")) {
  const t = Date.now();
  const r = checkAll({ quick });
  console.log(`組合 ${r.combos}、畫了 ${r.frames} 張，最多 ${r.max} 色（上限 16），有問題 ${r.bad.length} 張（${((Date.now() - t) / 1000).toFixed(1)} 秒）`);
  for (const b of r.bad.slice(0, 20)) console.log(" ", b.look, b.what, JSON.stringify(b.o), b.attr, `${b.colors} 色`, b.edge ? "碰到邊" : "");
  if (r.bad.length) process.exitCode = 1;
}
