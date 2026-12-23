// 見習魔數師（玩家）和同學：2026-12-23 換成逐格手畫的新圖（113 格高，使用者通過），圖和動作在 fx/hero-cel.js。
// 這裡只管「現在穿什麼」和各畫面呼叫的入口：
//   heroFrame(look, pose, t, attr)                    側面、戰鬥用：idle、charge、cast、recover、hurt、win
//   heroWalkFrame(look, dir, pose, t, attr, hair)     dir：down 正面、up 背面、right 右、left 左；pose：idle、walk。hair＝同學的髮色 [亮, 暗]，有給就不套用玩家的換裝
// → { w, h, ox, oy, px（0xAABBGGRR，0＝透明）, colors, k, glow }；原點＝腳底中央；glow＝杖頭水晶的位置（側面才有）
import { heroCel, HERO_K, LOOP } from "./hero-cel.js";
export { HERO_K, LOOP as HERO_LOOP };

/** 主角現在穿的（wear.js 的 applyOutfit 依存檔設定；換裝室、商店試穿也是改這裡）。null＝預設的樣子 */
export const OUTFIT = {
  hat: null,     // { shape: "witch"|"beret"|"star"|"round"|"wide"|"crown", color }
  robe: null,    // { color, pattern: "stars"|"hem"|"buttons"|"frost"|"petal"|null }
  cape: null,    // { color }
  wand: null,    // { kind: "moon"|"flower"|"ice"|"star"|"leaf" }
  acc: null,     // { kind: "scarf"|"bow"|"clip"|"glasses" }
  spark: null,   // 穿齊一整套：光點的顏色 ["gold", "white"]…
};
const wearing = () => ({ hat: OUTFIT.hat, robe: OUTFIT.robe, cape: OUTFIT.cape, wand: OUTFIT.wand?.kind ?? null, acc: OUTFIT.acc?.kind ?? null, spark: OUTFIT.spark });

export function heroFrame(look, pose = "idle", t = 0, attr = "#8a7cff") { return heroCel(look, "side", pose, t, attr, wearing()); }

const VIEW = { down: "front", up: "back", right: "side", left: "side" }, flipped = new WeakMap();
export function heroWalkFrame(look, dir = "down", pose = "idle", t = 0, attr = "#8a7cff", hair = null) {
  const f = heroCel(look, VIEW[dir] ?? "front", pose, t, attr, hair ? { hair } : wearing());
  if (dir !== "left") return f;
  let r = flipped.get(f);          // 左＝右翻過來
  if (!r) {
    const px = new Uint32Array(f.px.length);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px[y * f.w + x] = f.px[y * f.w + f.w - 1 - x];
    flipped.set(f, (r = { ...f, px, ox: f.w - 1 - f.ox, glow: f.glow && [f.w - 1 - f.glow[0], f.glow[1]] }));
  }
  return r;
}
