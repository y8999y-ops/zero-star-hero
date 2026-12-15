// Unity 轉移：把網頁版「載入時算好的東西」原封不動匯出成資料，給 Unity 直接用（保證每個像素跟網頁版一樣）。
//   場景（每一關的遊玩層、各圖層、光源）、主角每個姿勢的像素、烘焙好的動畫（史萊姆、火把、煙、刀光）、連段數值。
// 執行：node --no-use-std-math-pow game/tools/unity/unity-export.mjs（1-2、1-3 的場景再各跑一次：STAGE=1-2 …）→ 寫到 unity/Assets/Resources/Baked/（.bytes 是 gzip 壓過的二進位）
// 改了網頁版的美術或數值之後重跑一次，Unity 就會用新的。
import { installDom } from "./node-dom.mjs";
installDom();
// STAGE=1-2 這樣跑：只匯出那一關的場景（其他資料每關都一樣）
const ONLY_STAGE = process.env.STAGE;
globalThis.sessionStorage = { getItem: (k) => (k === "zero-hero-stage" ? ONLY_STAGE ?? null : null), setItem() {}, removeItem() {} };
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const OUT = join(ROOT, "unity", "Assets", "Resources", "Baked");
mkdirSync(OUT, { recursive: true });

const L = await import("../../src/level.js");
const { POSES, starPixels } = await import("../../src/star.js");
const { A, slashAnim } = await import("../../src/assets.js");
const ATK_STAR = await import("../../fx/attacks/star.js");

// ---- 小工具：二進位寫入（小端）
class W {
  constructor() { this.parts = []; }
  i32(v) { const b = Buffer.alloc(4); b.writeInt32LE(v | 0); this.parts.push(b); return this; }
  f64(v) { const b = Buffer.alloc(8); b.writeDoubleLE(v); this.parts.push(b); return this; }
  str(s) { const b = Buffer.from(s, "utf8"); this.i32(b.length); this.parts.push(b); return this; }
  u32(a) { this.i32(a.length); this.parts.push(Buffer.from(new Uint32Array(a).buffer)); return this; }
  u8(a) { this.i32(a.length); this.parts.push(Buffer.from(new Uint8Array(a).buffer)); return this; }
  img(m) { if (!m) return this.i32(0).i32(0).u32([]); return this.i32(m.w).i32(m.h).u32(Uint32Array.from(m.px, (c) => c >>> 0)); }
  save(name) { const b = gzipSync(Buffer.concat(this.parts), { level: 9 }); writeFileSync(join(OUT, name), b); console.log(`  ${name}  ${(b.length / 1024).toFixed(0)} KB`); }
}

// ---- 1. 場景
{
  const b = L.BAKED_LEVEL(), w = new W();
  w.str("ZLV1").str(L.STAGE_ID).i32(L.LEVEL_W).i32(L.MAP_H).i32(L.FLOOR).i32(b.TALL ? 1 : 0).i32(b.UH).i32(b.PIN);
  w.u32(b.PF).u8(b.PFE);
  for (const k of ["back", "far", "mid", "near", "fg"]) w.img(b.layers[k]);
  w.img(b.UP_FAR).img(b.UP_MID);
  w.i32(b.CRYSTAL_LIGHTS.length); for (const c of b.CRYSTAL_LIGHTS) w.f64(c.x).f64(c.y).f64(c.r).f64(c.lv);
  w.i32(b.PROP_LIGHTS.length); for (const c of b.PROP_LIGHTS) w.f64(c.x).f64(c.y).f64(c.r).f64(c.lv).str(c.col);
  w.i32(L.TORCH_POS.length); for (const t of L.TORCH_POS) w.f64(t.x).f64(t.y);
  w.i32(b.BIG_CRYSTALS.length); for (const c of b.BIG_CRYSTALS) w.str(c.col).f64(c.x).f64(c.y).f64(c.x0).f64(c.y0).img(c.img);
  // 地形碰撞（map.js 的矩形）
  w.i32(L.geo.solids.length); for (const r of L.geo.solids) w.f64(r.x).f64(r.y).f64(r.w).f64(r.h);
  w.i32(L.geo.platforms.length); for (const p of L.geo.platforms) w.f64(p.x).f64(p.y).f64(p.w);
  w.save(`level-${L.STAGE_ID}.bytes`);
}
if (ONLY_STAGE) process.exit(0);

// ---- 2. 主角的姿勢（五個形態 × 每個姿勢）
{
  const names = [];
  for (const [k, v] of Object.entries(POSES)) {
    if (Array.isArray(v)) v.forEach((q, i) => names.push([`${k}#${i}`, q]));
    else names.push([k, v]);
  }
  names.push(["portrait", { eyes: "squint", look: 1, core: 2 }]);
  POSES.idle.forEach((q, i) => names.push([`title#${i}`, { ...q, scarf: 1 }]));   // 主畫面的主角（title.js：待機＋領巾被風吹）   // 大招特寫帶的臉（ult.js 的 PORTRAIT）
  const w = new W();
  const forms = ["star", "slime", "bat", "can", "spike", "paw"];
  w.str("ZHR1").i32(names.length * forms.length);
  for (const f of forms) for (const [n, q] of names) {
    const s = starPixels(f !== "star" ? { ...q, form: f } : q);
    const px = new Uint32Array(s.W * s.H);
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) px[y * s.W + x] = s.px[y][x] >>> 0;
    w.str(`${f}:${n}`).i32(s.W).i32(s.H).i32(s.ax).i32(s.ay).f64(s.core[0]).f64(s.core[1]).f64(s.hand[0]).f64(s.hand[1]).u32(px);
  }
  w.save("hero.bytes");
}

// ---- 3. 烘焙好的動畫（五個形態的連段招式＝slashAnim(招式, 形態)）
const { BAKED_COMBOS } = await import("../../src/player.js");
const { FORMS } = await import("../../src/forms.js");
const comboKeys = {};   // 形態 → [{ anim 名稱, 招式 }]
{
  const anims = {
    // 遊戲裡烘焙好的動畫（assets.js 的 A）全部匯出
    ...Object.fromEntries(Object.entries(A).filter(([k, v]) => v?.frames).map(([k, v]) => [k, v])),
    slash0: A.slash[0], slash1: A.slash[1], slash2: A.slash[2],
  };
  // 1-4 的王（boss.js 的 prepareBoss）：每個姿勢一組，名稱 boss:姿勢；fps 0、duration＝每張的秒數（0＝照 k 選張）
  const { prepareBoss } = await import("../../src/boss.js");
  for (const [pose, b] of Object.entries(prepareBoss())) anims["boss:" + pose] = { fps: 0, loop: false, duration: b.dt ?? 0, frames: b.frames };
  // 碎星鎮的居民、路人（npcs.js）：npc:id（待機）、npc:id:walk（走路）
  const { npcAnim, NPC_IDS } = await import("../../src/npcs.js");
  for (const id of NPC_IDS) { anims["npc:" + id] = npcAnim(id); anims["npc:" + id + ":walk"] = npcAnim(id, true); }
  anims["npc:mayor:talk"] = npcAnim("mayor", true);   // 鎮長的第二個動作是說話（揮翅膀），不是走路
  // 第 2 章的新魔物（只做在 Unity 版，網頁版沒有）：毒菇怪（game/fx/forest/poison-shroom.js）
  {
    const { bake } = await import("../../src/bake.js");
    const shroom = await import("../../fx/forest/poison-shroom.js");
    const poof = await import("../../../pixelfx/src/fx/spawn/poof.js");
    const FL = ["#5a5868", "#8a8898", "#b4b2c2", "#d6d4e2", "#ecebf4", "#f6f5fb", "#ffffff"], fl = (k) => FL.slice(-k);
    const WH = { white: true, palette: fl(7), stem: fl(5), spot: fl(4), shard: fl(4), light: 0 };
    anims.shroomWalk = bake(shroom, { light: 0.52 });
    anims.shroomPuff = { ...bake(shroom, { mode: "puff", light: 0.52 }), loop: false };
    anims.shroomWhite = bake(shroom, WH);
    anims.shroomWhitePuff = { ...bake(shroom, { ...WH, mode: "puff" }), loop: false };
    anims.poofShroom = bake(poof, { palette: ["#2a0e3a", "#4a1a5e", "#6c2a82", "#9242a6", "#b86ac6", "#c8f05a"], light: 0.4 });
    // 2026-12-15 第 2 章第 1 批：衝撞野豬（game/fx/forest/boar.js）：走、刨地（衝之前的預兆）、衝撞；閃白；菁英紅色
    const boar = await import("../../fx/forest/boar.js");
    const BW = { palette: fl(7), tusk: fl(3), moss: fl(4), dust: fl(3), shard: fl(4), light: 0 };
    const BR = { palette: ["#120606", "#2a0c0a", "#4a1410", "#6c1e16", "#922c20", "#b84634", "#e2785a"], moss: ["#2a0e0a", "#5a1a12", "#8c2a1a", "#c4462a"], light: 0.52 };
    for (const [n, o] of [["", { light: 0.52 }], ["White", BW], ["Elite", BR]]) {
      anims[`boar${n}Walk`] = bake(boar, o);
      anims[`boar${n}Paw`] = bake(boar, { ...o, mode: "paw" });
      anims[`boar${n}Charge`] = bake(boar, { ...o, mode: "charge" });
    }
    // 2026-12-15 第 2 章第 2 批：菁英毒菇怪（紅蓋子）、霧中鬼火（飄、現身、衝；菁英桃紅色火）、食人藤（待機、咬；菁英紅花）
    const SR = { palette: ["#160408", "#3a0a14", "#6a1222", "#9a1e30", "#c8323e", "#e8606a", "#ffa8a8"], light: 0.52 };
    anims.shroomEliteWalk = bake(shroom, SR);
    anims.shroomElitePuff = { ...bake(shroom, { ...SR, mode: "puff" }), loop: false };
    const wisp = await import("../../fx/forest/ghost-fire.js");
    const WW = { palette: fl(7), shard: fl(4), light: 0, hover: 0 };
    const WR = { palette: ["#14040e", "#3e0a2a", "#7a1650", "#c02a72", "#ff5a9a", "#ffc0dc", "#ffffff"], light: 0.7, hover: 0 };
    for (const [n, o] of [["", { light: 0.7, hover: 0 }], ["White", WW], ["Elite", WR]]) {
      anims[`wisp${n}Float`] = bake(wisp, o);
      anims[`wisp${n}Appear`] = { ...bake(wisp, { ...o, mode: "appear" }), loop: false };
      anims[`wisp${n}Charge`] = bake(wisp, { ...o, mode: "charge" });
    }
    anims.poofWisp = bake(poof, { palette: ["#0a0820", "#1c1450", "#33308e", "#4a62d0", "#7aa4ff", "#c8e2ff"], light: 0.6 });
    const vine = await import("../../fx/forest/vine-maw.js");
    const VW = { palette: fl(7), mouth: fl(5), tooth: fl(3), petal: fl(5), shard: fl(4), light: 0 };
    const VR = { petal: ["#2a060a", "#5a0e18", "#8e1a28", "#c8323c", "#f0707a"], light: 0.52 };
    for (const [n, o] of [["", { light: 0.52 }], ["White", VW], ["Elite", VR]]) {
      anims[`vine${n}Idle`] = bake(vine, o);
      anims[`vine${n}Bite`] = { ...bake(vine, { ...o, mode: "bite" }), loop: false };
    }
    anims.poofVine = bake(poof, { palette: ["#0a1206", "#1a2e0e", "#2e4a16", "#4a6e1e", "#9a4ac0", "#c88ae8"], light: 0.4 });
    // 2026-12-15 第 2 章第 3 批：狂化松鼠（跳、丟松果、松果本身；菁英深紅）、狂化啄木鳥（飛、俯衝、嘴卡在地上；菁英暗紫紅）
    const squirrel = await import("../../fx/forest/squirrel.js");
    const QW = { palette: fl(7), belly: fl(4), acorn: fl(5), shard: fl(4), light: 0 };
    const QR = { palette: ["#0c0204", "#2a060a", "#4a0c12", "#76141c", "#a8222a", "#d0443a", "#f07a5a"], light: 0.52 };
    for (const [n, o] of [["", { light: 0.52 }], ["White", QW], ["Elite", QR]]) {
      anims[`squirrel${n}Hop`] = bake(squirrel, o);
      anims[`squirrel${n}Throw`] = { ...bake(squirrel, { ...o, mode: "throw" }), loop: false };
    }
    anims.acorn = bake(squirrel, { mode: "acorn", light: 0.3 });
    anims.poofSquirrel = bake(poof, { palette: ["#140604", "#3a1208", "#6a220c", "#9a3a12", "#c85a1c", "#ffc070"], light: 0.4 });
    const pecker = await import("../../fx/forest/woodpecker.js");
    const PW = { lookObj: { body: fl(7), belly: fl(3), cap: fl(3), beak: fl(3), beakL: 1, crest: 1 }, shard: fl(4), light: 0 };
    const PR = { lookObj: { body: ["#0c0408", "#1e0a14", "#34121e", "#4e1c2a", "#6e2a3a", "#e8d8dc", "#ffffff"], belly: ["#8a6a6a", "#c09a9a", "#ecd0d0"], cap: ["#6a0a10", "#e0302a", "#ffa040"], beak: ["#5a4a30", "#a8946a", "#e0d0a0"], beakL: 1.2, crest: 1.6 }, light: 0.52 };
    for (const [n, o] of [["", { light: 0.52 }], ["White", PW], ["Elite", PR]]) {
      anims[`pecker${n}Fly`] = bake(pecker, o);
      anims[`pecker${n}Dive`] = bake(pecker, { ...o, mode: "dive" });
      anims[`pecker${n}Stuck`] = bake(pecker, { ...o, mode: "stuck" });
    }
    anims.poofPecker = bake(poof, { palette: ["#08080c", "#262632", "#5a5a6a", "#c81e28", "#e8e8ec", "#ffffff"], light: 0.4 });
    // 2026-12-15 第 2 章第 4 批：王「熊老闆」（2026-12-15 使用者通過的修改稿 bear-boss-v2.js），每個姿勢一組：bear:姿勢
    const bear = await import("../../fx/forest/bear-boss-v2.js");
    for (const m of ["idle", "rear", "slam", "charge", "throw", "eat"]) anims["bear:" + m] = { ...bake(bear, { mode: m, light: 0.6 }), loop: m === "idle" || m === "charge" || m === "eat" };
    anims.poofBoar = bake(poof, { palette: ["#1a120c", "#3a2618", "#563a24", "#765234", "#9a6e48", "#c49a6e"], light: 0.4 });
  }
  for (const [form, F] of Object.entries(FORMS)) {
    comboKeys[form] = BAKED_COMBOS.COMBO_DEF[F.combo].map((s, i) => { const n = `atk:${form}:${i}`; anims[n] = slashAnim(s.mod, form); return n; });
  }
  const w = new W();
  w.str("ZAN1").i32(Object.keys(anims).length);
  for (const [n, a] of Object.entries(anims)) {
    w.str(n).i32(a.fps).i32(a.loop ? 1 : 0).f64(a.duration).i32(a.frames.length);
    for (const f of a.frames) {
      w.i32(f.w).i32(f.h).i32(f.lx).i32(f.ly);
      if (!f.w) { w.i32(0); continue; }
      w.i32(f.light ? 1 : 0).u32(f.color);
      if (f.light) w.u32(f.light);
    }
  }
  w.save("anims.bytes");
}

// ---- 4. 連段數值（player.js 的 COMBO_DEF，五個形態）：前搖、命中時間、停頓、推力；技能的時間與速度
{
  const forms = {};
  for (const [form, F] of Object.entries(FORMS)) {
    forms[form] = BAKED_COMBOS.COMBO_DEF[F.combo].map((s, i) => ({
      anim: comboKeys[form][i], wind: s.wind, cancel: s.cancel, end: s.end, dmg: s.dmg, reach: s.reach, back: s.back, launch: !!s.launch, big: !!s.big,
      start: Math.min(0, ...s.mod.act.poses.map(([t]) => (t < 0 ? t * s.wind : 0))),
      hits: s.mod.act.hits.map((h) => ({ t: h.t, stop: h.stop ?? -1, push: h.push ?? -1, amp: h.amp ?? -1 })),
    }));
  }
  const { COMBO_DEF, ...k } = BAKED_COMBOS;
  const list = Object.entries(forms).map(([form, steps]) => ({ form, skill: FORMS[form].skill, steps }));
  writeFileSync(join(OUT, "combos.json"), JSON.stringify({ forms: list, ...k }, null, 1));
  console.log("  combos.json");
}
// ---- 4b. 技能樹的節點（形態、id、最高級）
{
  const { TREES } = await import("../../src/skilltree.js");
  const nodes = Object.entries(TREES).flatMap(([form, list]) => list.map((n) => ({ form, id: n.id, max: n.max, path: n.path, name: n.name })));
  writeFileSync(join(OUT, "tree.json"), JSON.stringify({ nodes }, null, 1));
  console.log("  tree.json");
}
// ---- 4c. 物品圖示（icons.js：每個 ICON_SIZE×ICON_SIZE，hex 顏色或空）
{
  const { ICONS, ICON_SIZE } = await import("../../src/icons.js");
  const { hex } = await import("../../../pixelfx/src/core/index.js");
  const w = new W();
  w.str("ZIC1").i32(ICON_SIZE).i32(Object.keys(ICONS).length);
  for (const [name, cells] of Object.entries(ICONS)) w.str(name).u32(Uint32Array.from(cells, (c) => (c ? hex(c) >>> 0 : 0)));
  w.save("icons.bytes");
}
// ---- 4d. 關卡流程（stages.js：事件、怪物擺放、祭壇、金幣堆、機關）＋寶箱等級
{
  const { STAGES } = await import("../../src/stage.js");
  const { CHEST_TIERS } = await import("../../src/chest-tiers.js");
  writeFileSync(join(OUT, "stages.json"), JSON.stringify({ stages: STAGES, chestTiers: CHEST_TIERS }, null, 1));
  console.log("  stages.json");
}
// ---- 4f. 碎星鎮（town.js）：載入時畫好的圖層（遠景、中景、街道、前景）、會發光的像素、光源
{
  const T = await import("../../src/town.js"), b = T.BAKED_TOWN(), w = new W();
  w.str("ZTN1").i32(T.TOWN_W).i32(b.FAR_W).i32(b.MID_W).i32(b.FG_W);
  w.u32(b.FAR).u32(b.MID).u32(b.MAIN).u32(b.FG).u8(b.EMIT);
  w.i32(b.LIGHTS.length); for (const [x, y, r, lv, col] of b.LIGHTS) w.f64(x).f64(y).f64(r).f64(lv).str(col);
  w.save("town.bytes");
}
// ---- 4e. 選關世界地圖（worldmap-art.js）：不會動的底圖（bakeBase）、地點、路（一串點）
{
  const WA = await import("../../src/worldmap-art.js");
  const w = new W();
  w.str("ZWM1").i32(WA.WM_W).i32(WA.WM_H).i32(WA.LMY).u32(WA.bakeBase());
  const ids = Object.keys(WA.NODES);
  w.i32(ids.length); for (const id of ids) w.str(id).f64(WA.NODES[id].x).f64(WA.NODES[id].y);
  w.i32(WA.segs.length); for (const s of WA.segs) { w.str(s.a).str(s.b).i32(s.pts.length); for (const [x, y] of s.pts) w.f64(x).f64(y); }
  w.save("worldmap.bytes");
}
// ---- 5. 比對測試的那串按鍵（輸出的遊戲用 -shot 自動玩時讀這份）
writeFileSync(join(OUT, "trace-script.json"), readFileSync(join(ROOT, "game", "tools", "unity", "unity-trace-script.json")));
console.log("  trace-script.json");
console.log("匯出完成：" + OUT);
