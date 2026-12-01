// 換裝（src/wear.js、fx/hero-wear.js，企劃書 8b.3）
import "./setup.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEAR, WEAR_SLOTS, SETS, wearOutfit, setOf } from "../src/wear.js";
import { OUTFIT } from "../fx/hero.js";
import { heroWalkFrame } from "../fx/hero-walk.js";
import { checkAll } from "../tools/check-outfits.mjs";

test("換裝：抽一部分組合，每張圖 16 色以內、沒有被格子邊裁掉（全部組合：node tools/check-outfits.mjs）", () => {
  const r = checkAll({ quick: true });
  assert.equal(r.bad.length, 0, JSON.stringify(r.bad.slice(0, 3)));
  assert.ok(r.max <= 16);
});

test("換裝：舊存檔的帽子、舊的「斗篷」r_*（其實是長袍）照舊穿得上", () => {
  wearOutfit({ hat: "h_obsidian", robe: "r_ink" });
  assert.equal(OUTFIT.hat.color, "#3a2e48");
  assert.equal(OUTFIT.robe.color, "#221c30");
  assert.equal(OUTFIT.cape, null);
  for (const id of ["h_night", "h_sakura", "h_gold", "h_silver", "h_obsidian"]) assert.ok(WEAR.hat.some((x) => x.id === id), id);
  for (const id of ["r_wine", "r_forest", "r_snow", "r_ink"]) assert.ok(WEAR.robe.some((x) => x.id === id), id);
  wearOutfit({});
});

test("換裝：每一欄 3～6 件、套裝四件都在商品裡；穿齊才有光點", () => {
  for (const k of WEAR_SLOTS) assert.ok(WEAR[k].length >= 3 && WEAR[k].length <= 6, k);
  for (const st of SETS) for (const [k, id] of Object.entries(st.pieces)) assert.ok(WEAR[k].some((x) => x.id === id), `${st.id} ${id}`);
  const st = SETS[0];
  wearOutfit({ ...st.pieces, wand: null });
  assert.equal(OUTFIT.spark, null);
  const a = heroWalkFrame("girl", "down", "idle", 0.3);
  wearOutfit(st.pieces);
  assert.equal(setOf(st.pieces).id, st.id);
  assert.ok(OUTFIT.spark);
  // 光點只畫在空格上：有光點的那張，原本有顏色的格子一格都沒變（不會蓋到角色）
  wearOutfit({ ...st.pieces });
  const b = heroWalkFrame("girl", "down", "idle", 0.3);
  OUTFIT.spark = null;
  const c = heroWalkFrame("girl", "down", "idle", 0.3);
  let added = 0;
  for (let i = 0; i < b.px.length; i++) { if (c.px[i]) assert.equal(b.px[i], c.px[i]); else if (b.px[i]) added++; }
  assert.ok(added > 0, "看得到光點");
  assert.ok(a.px.length === b.px.length);
  wearOutfit({});
});
