// 戰鬥新特效（fx/battle/）的檢查：不用顯示卡也不用瀏覽器，把每個屬性的四級從頭到尾演一遍。
// 看得到的部分（曝光、閃爍、有沒有蓋到臉）用 node tools/battle-fx.mjs check <屬性>；在真的遊戲裡看用 tools/battle-live.mjs。
import test from "node:test";
import assert from "node:assert/strict";
import { SPELLS, ULTS, ELEMENTS, MONSTER, MON_TIME, bumpPose, bumpTo } from "../fx/battle/index.js";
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

// ── 怪物自己的特效（fx/battle/monster.js）：散開、王散開、攻擊、出場、縮回 ──
const MINION = { inkDropFrame: "ink-drop", crookedFlowerFrame: "crooked-flower", scatterPageFrame: "scatter-page", doodleBatFrame: "doodle-bat", chaosClockFrame: "chaos-clock", crystalBugFrame: "crystal-bug", minusShadeFrame: "minus-shade" };
const KING = { inkKingBabyFrame: "ink-king-baby", inkKingPageFrame: "ink-king-forms", inkKingGearFrame: "ink-king-forms", inkKingCrystalFrame: "ink-king-forms", inkKingTrueFrame: "ink-king-forms" };
const load = async (all) => Promise.all(Object.entries(all).map(async ([fn, file]) => { const f = (await import(`../fx/${file}.js`))[fn]("hurt", 0); return { name: fn, sp: { px: f.px.slice(), w: f.w, h: f.h, ox: f.ox, oy: f.oy } }; }));
/** 從頭演到尾，回傳最多幾個零件、掉到地底下幾格 */
function play(name, sp, big, each = null) {
  const x = big ? 314 : 262, def = MONSTER[name], fx = def.make({ ...place(384, x), sp, mon: () => ({ x, w: big ? 52 : 34, h: big ? 67 : 44 }) }), c = fx.c; let most = 0, sunk = 0;
  for (let t = 0; t < def.life + 0.1; t += 1 / 30) {
    for (let k = 0; k < 3; k++) fx.update(1 / 90); fx.draw(); most = Math.max(most, c.ps.length); each?.(c);
    for (const p of c.ps) if (p.x != null) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${name}：有零件跑到不是數字的地方`);
    assert.ok(c.lights.length <= 4 && c.lights.every((q) => [q.x, q.y, q.r, q.i].every(Number.isFinite) && q.r > 0), `${name}：光的數字壞了`); assert.ok(c.amb.every((v) => v > 0 && v <= 1));
    const [sx, sy] = c.shaking(t); assert.ok(Math.abs(sx) <= 5 && Math.abs(sy) <= 3, `${name}：晃太大`);
    let deep = 0; for (const L of [c.front, c.back]) for (let y = Math.round(155 * S); y <= L.y1; y++) for (let X = 0; X < L.w; X++) if (L.b[(y * L.w + X) * 4]) deep++; sunk = Math.max(sunk, deep);
  }
  assert.equal(c.ps.length, 0, `${name}：結束後還剩零件`); assert.ok(most < 1000, `${name}：同時 ${most} 個零件，太多手機會慢`); assert.ok(sunk < 40, `${name}：${sunk} 格掉到地底下`);
}

test("怪物特效：七種小怪都散得乾淨，身體在時間內全部不見", async () => { for (const { name, sp } of await load(MINION)) { let gone = null; play("melt", sp, false, (c) => { if (gone == null && !c.shell.sprite()) gone = c.t; }); assert.ok(gone != null && gone <= MON_TIME.gone + 0.05, `${name}：${gone} 秒才不見`); } });
test("怪物特效：五個大王都散得乾淨，炸開之前身體還在", async () => { for (const { name, sp } of await load(KING)) { let gone = null, before = 0; play("meltBoss", sp, true, (c) => { if (c.t < MON_TIME.meltBoss) before = 1 - c.shell.n / c.shell.on.length; if (gone == null && !c.shell.sprite()) gone = c.t; }); assert.ok(before > 0.85, `${name}：還沒炸開就只剩 ${before}`); assert.ok(gone != null && gone <= MON_TIME.goneBoss + 0.05, `${name}：${gone} 秒才不見`); } });
test("怪物特效：攻擊、出場、縮回，小怪和王都演得完；撞完會回到原位", async () => {
  const [a] = await load(MINION), [b] = await load(KING); for (const n of ["hurt", "rise", "sink"]) { play(n, a.sp, false); play(n, b.sp, true); }
  const hit = bumpTo(76, false), end = MON_TIME.wind + MON_TIME.lunge; assert.equal(Math.round(bumpPose(end + 0.01, 262, hit).x), hit); const last = bumpPose(end + MON_TIME.hold + MON_TIME.back + 0.01, 262, hit); assert.ok(last.done && Math.round(last.x) === 262);
});
