// 介面圖示：細緻版（src/icons-hd.js）每張 34×34、顏色都有定義、不會太多色；每個會用到的名字都有圖
import test from "node:test";
import assert from "node:assert/strict";
import { HD, HD_PAL, HD_SUB } from "../src/icons-hd.js";
import { ICONS, iconPixels, hdPixels } from "../src/ui-icons.js";

test("細緻版圖示：34×34、顏色都有定義、最多 14 色（含外框）", () => {
  for (const [n, rows] of Object.entries(HD)) {
    assert.equal(rows.length, 34, `${n} 列數`);
    assert.ok(rows.every((r) => r.length === 34), `${n} 欄數`);
    const pal = { ...HD_PAL, ...HD_SUB[n] }, used = new Set(rows.join("").replaceAll(".", ""));
    for (const c of used) assert.match(pal[c] ?? "", /^#[0-9a-f]{6}$/, `${n} 的「${c}」沒有顏色`);
    assert.ok(new Set([...used].map((c) => pal[c])).size + 1 <= 14, `${n} 太多色`);
  }
});
test("每個圖示都有細緻版，含徽章、五區圓章（亮、暗）、十本魔法書、男女頭像、五種屬性", () => {
  const all = [...Object.keys(ICONS).filter((n) => !n.endsWith("Base")).map((n) => [n, null]), ["me-boy", null],
    ...["bronze", "silver", "gold", "star"].flatMap((v) => [["medal", v], ["medalStar", v]]),
    ...["g1", "g2", "g34", "g56", "jh"].flatMap((v) => [["area", v], ["area", `${v}-off`]]),
    ...["big", "mul", "div", "mix", "frac", "dec", "shape", "measure", "round", "seq"].map((v) => ["unit", v]), ["star", "gray"],
    ...["fire", "water", "ice", "forest", "thunder"].map((v) => ["attr", v])];
  for (const [n, v] of all) { const p = hdPixels(n, v); assert.ok(p && p.w === 36 && p.h === 36, `${n} ${v}`); assert.ok(p.px.some(Boolean)); }
  assert.notDeepEqual(hdPixels("area", "g1").px, hdPixels("area", "g1-off").px);
  assert.notDeepEqual(hdPixels("medal", "bronze").px, hdPixels("medal", "gold").px);
});
test("小的（18 點）還是 16 格版", () => { const p = iconPixels("coin"); assert.equal(p.w, 18); });
