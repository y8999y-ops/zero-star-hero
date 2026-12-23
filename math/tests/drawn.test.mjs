// 手畫圖層（fx/_drawn.js、fx/art/*.js）：完全不動時要跟使用者通過的那張 PNG 一格不差；每一格動作都要乾淨。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { drawn, Cel } from "../fx/_drawn.js";

const FIGS = { "ink-drop": "ink-drop", "crooked-flower": "ink-flower", "minus-shade": "ink-shade", "scatter-page": "ink-page", "doodle-bat": "ink-bat", "chaos-clock": "ink-clock", "crystal-bug": "ink-bug", "pagepage-0": "pagepage", "pagepage-1": "pagepage-1", "pagepage-2": "pagepage-2", "pagepage-3": "pagepage-3", "ink-king-baby": "king-baby", "ink-king-page": "king-page", "ink-king-gear": "king-gear", "ink-king-crystal": "king-crystal", "ink-king-true": "king-true", dean: "dean", "dean-talk": "dean-talk", ...Object.fromEntries(["girl", "boy"].flatMap((g) => ["", "-side", "-back"].map((v) => [`hero-${g}${v}`, `hero-${g}${v}`]))) };
for (const k of ["fire", "water", "ice", "forest", "thunder"]) for (const s of ["egg", 0, 1, 2]) FIGS[`pet-${k}-${s}`] = `pet-${k}-${s}`;

/** 讀 8 位元 RGBA 的 PNG（通過的成品圖都是這種） */
function readPng(file) {
  const b = readFileSync(file), idat = []; let w = 0, h = 0;
  for (let p = 8; p < b.length;) {
    const n = b.readUInt32BE(p), type = b.toString("latin1", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); assert.equal(d[8], 8); assert.equal(d[9], 6); }
    if (type === "IDAT") idat.push(d);
    p += 12 + n;
  }
  const raw = inflateSync(Buffer.concat(idat)), S = w * 4, out = Buffer.alloc(S * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (S + 1)];
    for (let i = 0; i < S; i++) {
      const v = raw[y * (S + 1) + 1 + i], A = i >= 4 ? out[y * S + i - 4] : 0, B = y ? out[(y - 1) * S + i] : 0, C = y && i >= 4 ? out[(y - 1) * S + i - 4] : 0;
      const q = A + B - C, pa = Math.abs(q - A), pb = Math.abs(q - B), pc = Math.abs(q - C);
      out[y * S + i] = (v + [0, A, B, (A + B) >> 1, pa <= pb && pa <= pc ? A : pb <= pc ? B : C][f]) & 255;
    }
  }
  return { w, h, px: new Uint32Array(out.buffer, out.byteOffset, w * h) };
}

test("手畫圖層：不動的時候跟通過的成品圖一格不差", async () => {
  for (const [name, draft] of Object.entries(FIGS)) {
    const D = drawn((await import(`../fx/art/${name}.js`)).default);
    const f = new Cel(D, { l: 0, t: 0, r: 0, b: 0 }).put(D.names).finish(0, 0);
    const P = readPng(new URL(`../art/3-已通過/chars/${draft}.png`, import.meta.url));
    assert.deepEqual([f.w, f.h], [P.w, P.h], name);
    let diff = 0;
    for (let i = 0; i < P.px.length; i++) { const v = P.px[i] >>> 24 ? P.px[i] : 0; if (v !== f.px[i]) diff++; }
    assert.equal(diff, 0, `${name} 差 ${diff} 格`);
  }
});

const MOVES = [["ink-drop", "inkDropFrame", 28], ["crooked-flower", "crookedFlowerFrame", 28], ["minus-shade", "minusShadeFrame", 36], ["scatter-page", "scatterPageFrame", 28], ["doodle-bat", "doodleBatFrame", 32], ["chaos-clock", "chaosClockFrame", 28], ["crystal-bug", "crystalBugFrame", 24]];

/** 一格動作乾不乾淨：外圈都是外框色、沒有單獨凸出來的一格（allow＝通過的原圖本來就有幾個） */
function clean(f, what, allow = 0) {
  const OUT = 0xff2e1011, at = (x, y) => (x >= 0 && y >= 0 && x < f.w && y < f.h ? f.px[y * f.w + x] : 0);
  let open = 0, bump = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const v = at(x, y); if (!v) continue;
    const n = [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].filter((c) => !c).length;
    if (n && v !== OUT) open++;
    if (n >= 3) bump++;
  }
  assert.equal(open, 0, `${what}：外框有 ${open} 格沒閉合`);
  assert.ok(bump <= allow, `${what}：有 ${bump} 個單獨凸出來的格子（最多 ${allow}）`);
}

test("墨水怪的動作：每一格外框閉合、沒有單獨凸出的格子、12 色以內、畫布大小和腳底不跳、會動會眨眼", async () => {
  for (const [file, fn, n] of MOVES) {
    const F = (await import(`../fx/${file}.js`))[fn], ref = F("idle", 0), seen = new Set();
    for (const [pose, k] of [["idle", n], ["hurt", 1]]) for (let i = 0; i < k; i++) {
      const f = F(pose, i / 12);
      assert.deepEqual([f.w, f.h, f.ox, f.oy, f.k], [ref.w, ref.h, ref.ox, ref.oy, 0.75], `${file} ${pose}#${i}`);
      assert.ok(f.colors <= 12, `${file} ${pose}#${i} ${f.colors} 色`);
      clean(f, `${file} ${pose}#${i}`);
      seen.add(f.px.join());
    }
    assert.ok(seen.size >= 10, `${file} 要會動（${seen.size} 種格）`);
    assert.deepEqual(F("idle", 0).px, F("idle", n / 12).px, `${file} 循環接得起來`);
  }
});

test("墨水大王：五個樣子每一格都乾淨、24 色以內、循環接得起來；被打到會變樣子；齒輪一直在轉", async () => {
  const B = await import("../fx/ink-king-baby.js"), F = await import("../fx/ink-king-forms.js");
  for (const fn of [B.inkKingBabyFrame, F.inkKingPageFrame, F.inkKingGearFrame, F.inkKingCrystalFrame, F.inkKingTrueFrame]) {
    const ref = fn("idle", 0), seen = new Set();
    for (const [pose, k] of [["idle", 36], ["hurt", 1]]) for (let i = 0; i < k; i++) {
      const f = fn(pose, (i + 0.01) / 12), what = `${fn.name} ${pose}#${i}`;
      assert.deepEqual([f.w, f.h, f.ox, f.oy, f.k], [ref.w, ref.h, ref.ox, ref.oy, 0.75], what);
      assert.ok(f.colors <= 24, `${what} ${f.colors} 色`);
      clean(f, what);
      let edge = 0; for (let x = 0; x < f.w; x++) if (f.px[x] || f.px[(f.h - 1) * f.w + x]) edge++; for (let y = 0; y < f.h; y++) if (f.px[y * f.w] || f.px[y * f.w + f.w - 1]) edge++;
      assert.equal(edge, 0, `${what} 碰到畫布邊緣，會被切掉`);
      seen.add(f.px.join());
    }
    assert.ok(seen.size >= 20, `${fn.name} 要會動（${seen.size} 種格）`);
    assert.deepEqual(ref.px, fn("idle", 3).px, `${fn.name} 第 3 秒接得起來`);
    assert.notDeepEqual(fn("hurt", 0).px, ref.px);
  }
});

test("院長：站著和說話每一格都乾淨、16 色以內、畫布一樣大；說話嘴巴會開合", async () => {
  const { deanFrame } = await import("../fx/dean.js"), ref = deanFrame("idle", 0);
  for (const [pose, n] of [["idle", 36], ["talk", 24]]) {
    const seen = new Set();
    for (let i = 0; i < n; i++) {
      const f = deanFrame(pose, (i + 0.01) / 12), what = `院長 ${pose}#${i}`;
      assert.deepEqual([f.w, f.h, f.ox, f.oy, f.k], [ref.w, ref.h, ref.ox, ref.oy, 0.5], what);
      assert.ok(f.colors <= 16, `${what} ${f.colors} 色`);
      clean(f, what); seen.add(f.px.join());
    }
    assert.ok(seen.size >= 5, `院長 ${pose} 要會動`);
    assert.deepEqual(deanFrame(pose, 0).px, deanFrame(pose, n / 12).px, `院長 ${pose} 循環接得起來`);
  }
  assert.notDeepEqual(deanFrame("talk", 0).px, deanFrame("talk", 3.01 / 12).px, "張嘴和閉嘴要不一樣");
});

test("主角的新動作（還沒接進遊戲）：每一格都乾淨、16 色以內、畫布一樣大、循環接得起來；五種屬性都換得了色", async () => {
  const { heroCel, LOOP } = await import("../fx/hero-cel.js"), { ATTRS } = await import("../src/data.js");
  for (const look of ["girl", "boy"]) for (const view of ["side", "front", "back"]) {
    const ref = heroCel(look, view, "idle", 0), looks = new Set();
    for (const pose of view === "side" ? Object.keys(LOOP) : ["idle", "walk"]) {
      for (let i = 0; i < LOOP[pose]; i++) {
        const f = heroCel(look, view, pose, (i + 0.01) / 12), what = `${look} ${view} ${pose}#${i}`;
        assert.deepEqual([f.w, f.h, f.ox, f.oy, f.k], [ref.w, ref.h, ref.ox, ref.oy, 0.5], what);
        assert.ok(f.colors <= 16, `${what} ${f.colors} 色`);
        clean(f, what);
        if (view === "side") { const [x, y] = f.glow; assert.ok(f.px[y * f.w + x], `${what} 杖頭的光要在水晶上`); }
      }
      assert.deepEqual(heroCel(look, view, pose, 0).px, heroCel(look, view, pose, LOOP[pose] / 12).px, `${look} ${view} ${pose} 循環`);
      looks.add(heroCel(look, view, pose, 0.01).px.join());
    }
    assert.equal(looks.size, view === "side" ? 7 : 2, `${look} ${view} 每種動作要不一樣`);
    const cols = new Set(Object.values(ATTRS).map((a) => heroCel(look, view, "idle", 0, a.color).px.join()));
    assert.equal(cols.size, 5, `${look} ${view} 五種屬性要不同色`);
  }
});

test("主角的新換裝（還沒接進遊戲）：每一件單穿＋隨機搭配，三個方向和各種動作都乾淨、16 色以內、不碰畫布邊；套裝光點不蓋到角色", async () => {
  const { heroCel } = await import("../fx/hero-cel.js"), { WEAR, SETS } = await import("../src/wear.js");
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const wear = (o) => ({ ...(o.hat ? { hat: { shape: o.hat.shape, color: o.hat.color } } : {}), ...(o.robe ? { robe: { color: o.robe.color, pattern: o.robe.pattern } } : {}), ...(o.cape ? { cape: { color: o.cape.color } } : {}), ...(o.wand ? { wand: o.wand.kind } : {}), ...(o.acc ? { acc: o.acc.kind } : {}) });
  const list = Object.entries(WEAR).flatMap(([k, L]) => L.map((x) => wear({ [k]: x })));
  while (list.length < 60) list.push(wear(Object.fromEntries(Object.entries(WEAR).map(([k, L]) => [k, L[rnd(L.length + 1)]]))));
  const plain = {}, SHOW = [["side", "idle", 3], ["side", "cast", 0], ["side", "hurt", 0], ["side", "win", 5], ["front", "idle", 15], ["back", "walk", 4]];
  for (const [i, w] of list.entries()) for (const look of ["girl", "boy"]) for (const [view, pose, n] of SHOW) {
    const f = heroCel(look, view, pose, (n + 0.01) / 12, "#ff7a2f", w), what = `${look} ${view} ${pose} ${JSON.stringify(w)}`;
    assert.ok(f.colors <= 16, `${what} ${f.colors} 色`); clean(f, what);
    let edge = 0; for (let x = 0; x < f.w; x++) if (f.px[x] || f.px[(f.h - 1) * f.w + x]) edge++; for (let y = 0; y < f.h; y++) if (f.px[y * f.w] || f.px[y * f.w + f.w - 1]) edge++;
    assert.equal(edge, 0, `${what} 碰到畫布邊緣`);
    const base = (plain[`${look}${view}${pose}`] ??= heroCel(look, view, pose, (n + 0.01) / 12, "#ff7a2f").px.join());
    if (i < 25 && view === "side" && pose === "idle") assert.notEqual(f.px.join(), base, `${what} 穿上要看得出來`);
  }
  for (const st of SETS) {
    const w = wear(Object.fromEntries(Object.entries(st.pieces).map(([k, id]) => [k, WEAR[k].find((x) => x.id === id)]))), a = heroCel("girl", "front", "idle", 0, "#8a7cff", w), b = heroCel("girl", "front", "idle", 0, "#8a7cff", { ...w, spark: st.spark });
    let added = 0; a.px.forEach((v, i) => { if (v) assert.equal(b.px[i], v); else if (b.px[i]) added++; }); assert.ok(added > 0, `${st.name} 看得到光點`);
  }
});

test("頁頁：四個樣子 × 四種表情，每一格都乾淨、16 色以內；上下飄 1 秒接得起來", async () => {
  const { pagepageFrame } = await import("../fx/pagepage.js");
  for (let form = 0; form < 4; form++) {
    const ref = pagepageFrame("idle", 0, form), faces = new Set();
    for (const pose of ["idle", "talk", "happy", "worried"]) for (let i = 0; i < 36; i++) {
      const f = pagepageFrame(pose, i / 12, form);
      assert.deepEqual([f.w, f.h, f.ox, f.oy, f.k], [ref.w, ref.h, ref.ox, ref.oy, 1.25]);
      assert.ok(f.colors <= 16, `頁頁${form} ${pose}#${i} ${f.colors} 色`);
      clean(f, `頁頁${form} ${pose}#${i}`, form === 3 ? 9 : 0);   // 魔導書：兩顆光點的尖角 8 個、書角 1 個，原圖就有
      if (i === 2) faces.add(f.px.join());   // 第 3 格：說話的嘴巴這時候閉起來
    }
    assert.equal(faces.size, 4, `頁頁${form} 四種表情要不一樣`);
    assert.deepEqual(pagepageFrame("idle", 0, form).px, pagepageFrame("idle", 1, form).px, `頁頁${form} 第 1 秒接得起來`);
    assert.deepEqual(pagepageFrame("dance", 0, form).px, ref.px, "不認得的姿勢當待機");
  }
});
