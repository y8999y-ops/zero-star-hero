// 戰鬥新特效（fx/battle/）的檢查：不用顯示卡也不用瀏覽器，把每個屬性的四級從頭到尾演一遍。
// 看得到的部分（曝光、閃爍、有沒有蓋到臉）用 node tools/battle-fx.mjs check <屬性>；在真的遊戲裡看用 tools/battle-live.mjs。
import test from "node:test";
import assert from "node:assert/strict";
import { SPELLS, ULTS, ELEMENTS } from "../fx/battle/index.js";
import { palUsed, S } from "../fx/battle/core.js";
import { SHAKE } from "../fx/battle/parts.js";

const place = (W, x) => ({ W, H: 216, px: 76, ground: 144, tipA: [91, 87], tipB: [109, 110], hit: [x - 1, 121], mon: () => ({ x, w: 38, h: 47 }) });

for (const attr of Object.keys(SPELLS)) test(`新特效 ${attr}：四級和大招都演得完、時間對、不會畫到壞掉`, () => {
  assert.ok(ELEMENTS.includes(attr)); assert.equal(SPELLS[attr].length, 4);
  [...SPELLS[attr], ULTS[attr]].forEach((def, i) => {
    const big = i === 4, name = `${big ? "大招" : `第 ${i + 1} 級`} ${def.name}`;
    assert.ok(def.hit >= 0.6 && def.hit <= (big ? 2.6 : 1.5), `${name}：${def.hit} 秒才打中，太久`);
    assert.ok(def.life > def.hit + 0.8 && def.life <= (big ? 5 : 4), `${name}：全長 ${def.life} 秒`);
    // 最極端的兩種：平板最窄（怪物離主角只有 90 格）、手機最寬
    for (const [W, x] of [[288, 166], [480, 358]]) {
      const fx = def.make(place(W, x)), c = fx.c; let most = 0, released = null, sunk = 0;
      for (let t = 0; t < def.life + 0.1; t += 1 / 30) {
        for (let k = 0; k < 3; k++) fx.update(1 / 90); if (Math.round(t * 30) % 2 === 0) fx.draw(); most = Math.max(most, c.ps.length); if (c.released && released == null) released = c.t;
        for (const p of c.ps) if (p.x != null) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${name}：有零件跑到不是數字的地方`);
        for (const q of c.lights) assert.ok([q.x, q.y, q.r, q.i].every(Number.isFinite) && q.r > 0, `${name}：光的數字壞了`);
        assert.ok(c.lights.length <= 4, `${name}：同時 ${c.lights.length} 個光，最多 4 個`); assert.ok(c.amb.every((v) => v > 0 && v <= 1), `${name}：環境光 ${c.amb}`);
        const [sx, sy] = c.shaking(t); assert.ok(Math.abs(sx) <= 5 && Math.abs(sy) <= 3, `${name}：晃太大（${sx}, ${sy}），使用者說過兩次太晃`);
        if (Math.round(t * 30) % 4) continue; let deep = 0; for (const L of [c.front, c.back]) for (let y = Math.round(155 * S); y <= L.y1; y++) for (let X = 0; X < L.w; X++) if (L.b[(y * L.w + X) * 4]) deep++; sunk = Math.max(sunk, deep);
      }
      assert.ok(released != null && released < def.hit, `${name}：要先出手才打中`); assert.equal(c.ps.length, 0, `${name}：結束後還剩 ${c.ps.length} 個零件`);
      assert.ok(most < (big ? 1400 : 1000), `${name}：同時 ${most} 個零件，太多手機會慢`); assert.ok(sunk < 40, `${name}（寬 ${W}）：${sunk} 格掉到地底下`);
    }
  });
});

test("新特效：色盤沒有用滿、震動是使用者要的強度", () => { assert.ok(palUsed() <= 256); assert.equal(SHAKE, 0.42); });
