// 分數條（課綱 N-4-5 同分母分數、N-4-6 等值分數；四年級素養任務企劃書 第 7.2 節 ⑪，第 4 批）
//   一條是 1，切成一樣大的幾格。點或劃過格子就塗色。
//   同分母分數（刻度鐘塔，makeFrac）：
//     1 塗出一個假分數，再選它是幾又幾分之幾
//     2 加法：第一個數已經塗好，把第二個數接著塗，再選答案
//     3 塗出一個帶分數，再選它是幾分之幾
//   等值分數（分晶溫室，makeEquiv）：上面一條是題目（例如 2 分之 1），下面一條可以按「切細」切成更多格
//     1、2 把下面那一條切細、塗出跟上面一樣長，找出 2 種（第 2 級 3 種）
//     3 兩個分數比大小：把格子比較大的那一條切到跟另一條一樣細，再選誰大
//   課程手冊寫的範圍：分母小於 20；等值分數只做「一個分母是另一個的倍數」的四組（2 配 4、6、8、10；4 配 8；3 配 6、9；5 配 10）；
//     不可以提早教約分、擴分、通分——所以畫面只說「切細一點」「一樣長」，發現題也不下「分子分母同乘」的結論。
//   故意放的陷阱：分子分母各自相加（1/4＋2/4 算成 3/8）；格子切細了還塗一樣多格；以為分母大的分數就大。
// 題目是程式自己出的。

import { openBoard, rect, line, text } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
/** 分數的說法：4 分之 3、1 又 4 分之 3 */
export const fr = (n, d) => `${d} 分之 ${n}`;
export const mixed = (q, r, d) => (r ? `${q} 又 ${fr(r, d)}` : `${q}`);
const MULT = { 2: [4, 6, 8, 10], 3: [6, 9], 4: [8], 5: [10] };

export function makeFrac(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const d = pick([3, 4, 5, 6, 8]);
  if (level === 2) { const a = int(Math.ceil(d / 2), d - 1), b = int(d - a + 1, d - 1); return { type: "frac", code: "N-4-5", level: 2, seed, mode: "add", d, a, b, n: a + b }; }      // 一定會超過 1
  const q = int(1, 2), r = int(1, d - 1);
  return { type: "frac", code: "N-4-5", level: Math.min(3, level), seed, mode: level >= 3 ? "toImproper" : "toMixed", d, n: q * d + r, q, r };
}
export function makeEquiv(level = 1, seed = Date.now()) {
  const R = rnd(seed), pick = (a) => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1));
  if (level >= 3) {
    // 比大小：a/d 和 c/e（e 是 d 的倍數）。兩個數不要一樣大的機會多一點
    const d = pick([2, 3, 4, 5]), e = pick(MULT[d]), a = int(1, d - 1), k = e / d;
    const c = Math.max(1, Math.min(e - 1, a * k + pick([-1, 1, 1, 0])));
    return { type: "equiv", code: "N-4-6", level: 3, seed, mode: "compare", d, a, e, c };
  }
  const d = level === 2 ? 2 : pick([2, 3]), a = d === 2 ? 1 : int(1, 2);
  return { type: "equiv", code: "N-4-6", level, seed, mode: "find", d, a, need: level === 2 ? 3 : 2, list: MULT[d] };
}

const BX = 16, BHt = 28;          // 分數條：左邊、高
let BW = 240;                    // 寬：跟著板子的寬度（開板子的時候算）
const fitW = (W) => { BW = Math.max(200, Math.min(320, Math.floor(W * 0.79) - 50)); };
// 一條分數條：d 格、fill(i) 回傳這一格的顏色（沒塗＝null）
function bar(g, y, d, fill, bright = false) {
  rect(g, BX, y, BW, BHt, "rgba(36,28,70,.8)");
  for (let i = 0; i < d; i++) { const c = fill(i); if (c) rect(g, BX + (i * BW) / d, y, BW / d, BHt, c); }
  for (let i = 1; i < d; i++) line(g, BX + (i * BW) / d, y, BX + (i * BW) / d, y + BHt, "rgba(255,255,255,.75)", 1);
  rect(g, BX, y, BW, BHt, null, bright ? "#fff3b0" : "#ffffff", 1.8);
}
// 直式的分數（分子在上、分母在下）
function stack(g, n, d, x, y, color = "#ffffff", size = 9) {
  text(g, n, x, y - size * 0.62, color, size); text(g, d, x, y + size * 0.62, color, size);
  line(g, x - size * 0.6, y, x + size * 0.6, y, color, 1.2);
}

/** 同分母分數 */
export function runFrac(host, def, { W, onHint, onCharge } = {}) {
  fitW(W);
  const t0 = performance.now(), traps = new Set(), { d } = def, NB = 3, YS = [14, 52, 90];
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, badT = -1, asking = false, mode = 1, painting = false, showCount = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  const cells = new Uint8Array(NB * d);           // 0 沒塗、1 題目先塗好的、2 自己塗的
  if (def.mode === "add") for (let i = 0; i < def.a; i++) cells[i] = 1;
  const want = def.mode === "add" ? def.b : def.n, count = () => cells.reduce((n, c) => n + (c === 2 ? 1 : 0), 0);
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: 2, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const bad = (trap, t) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + t); giveHint(); };
  function giveHint() {
    if (asking) return;
    if (tries >= 6 && hints < 3) { hints = 3; say(3, `我們一起塗：一格是 ${fr(1, d)}，一格一格數。`); for (let i = 0; i < cells.length; i++) if (cells[i] === 2) cells[i] = 0; let k = 0; for (let i = 0; i < cells.length && k < want; i++) if (!cells[i]) { cells[i] = 2; k++; } setTimeout(() => check(true), 900); }
    else if (tries >= 4 && hints < 2) { hints = 2; showCount = true; say(2, "我把你塗了幾格寫在旁邊。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, `一條切成 ${d} 格，一格就是 ${fr(1, d)}。${def.mode === "toImproper" ? `整數的 1 是滿滿一條（${d} 格）。` : `${fr(want, d)} 就是 ${want} 格。`}`); }
  }
  function check(auto = false) {
    if (!auto) steps++;
    const n = count(), all = n + (def.mode === "add" ? def.a : 0);
    if (n !== want) {
      if (def.mode === "toImproper" && n === def.q + def.r) return bad("whole-as-one-cell", `整數的 ${def.q} 是 ${def.q} 條「滿滿的」，不是 ${def.q} 格。`);
      return bad(null, `${n > want ? "塗太多了" : "還不夠"}。${def.mode === "add" ? `要再塗 ${fr(def.b, d)}，也就是 ${def.b} 格。` : "一格一格數數看。"}`);
    }
    for (let i = 0; i < all; i++) if (!cells[i]) return bad("not-packed", "從第一條開始一格接一格塗，滿了再換下一條，這樣才看得出有幾條滿的。");
    ask();
  }
  function ask() {
    asking = true;
    const n = def.n, q = Math.floor(n / d), r = n % d;
    let right, wrongs;
    if (def.mode === "toMixed") { board.setTitle(`${fr(n, d)} 是幾又幾分之幾？（看看有幾條是滿的）`); right = mixed(q, r, d); wrongs = [mixed(r, q, d), mixed(q, r, n), mixed(q + 1, r, d)]; }
    else if (def.mode === "toImproper") { board.setTitle(`${mixed(q, r, d)} 一共是幾格？寫成分數是多少？`); right = fr(n, d); wrongs = [fr(q + r, d), fr(q * 10 + r, d), fr(n, d * q)]; }
    else { board.setTitle(`${fr(def.a, d)} ＋ ${fr(def.b, d)} 是多少？`); right = fr(n, d); wrongs = [fr(n, d * 2), fr(def.a * def.b, d), fr(n, d * d)]; }
    const opts = [...new Set([right, ...wrongs])].slice(0, 3).sort();
    board.choices(opts.map((v) => ({ label: v, value: v })), (v, btn) => {
      steps++;
      if (v === right) return finish();
      tries++; btn.disabled = true;
      if (def.mode === "add" && v === fr(n, d * 2)) traps.add("add-denominators");
      if (++wrongPicks >= 2) { hints = 3; say(3, def.mode === "toMixed" ? `滿的有 ${q} 條，還多 ${r} 格，是 ${right}。` : `一共塗了 ${n} 格，每格是 ${fr(1, d)}，所以是 ${right}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2400); }
      else { hints = Math.max(hints, 1); say(1, def.mode === "add" && v === fr(n, d * 2) ? `格子的大小沒有變，還是一條切成 ${d} 格，所以下面的數還是 ${d}。` : `數數看：滿的有幾條？還多幾格？一格是 ${fr(1, d)}。`); }
    });
    board.btns.classList.add("wide");
  }
  const title = def.mode === "add" ? `綠色的是 ${fr(def.a, d)}。接著再塗上 ${fr(def.b, d)}：手指碰到哪一格，就塗到那一格。` : def.mode === "toImproper" ? `塗出 ${mixed(def.q, def.r, d)}：手指碰到哪一格，就塗到那一格。（一條是 1）` : `塗出 ${fr(def.n, d)}：手指碰到哪一格，就塗到那一格。（一條是 1）`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "clear", label: "重來", on: () => { for (let i = 0; i < cells.length; i++) if (cells[i] === 2) cells[i] = 0; } }] });
  board.handle = false;
  // 2026-12-01 使用者：操作要很直觀 → 「塗到手指的地方」：碰到第幾格，就從頭塗到那一格（不用一格一格點）；手指移到最左邊外面＝全部擦掉
  const pre = def.mode === "add" ? def.a : 0;
  const at = (x, y) => { const b = YS.findIndex((yy) => y >= yy - 6 && y <= yy + BHt + 6); if (b < 0 || x < BX - 16 || x > BX + BW + 8) return null; return x < BX ? b * d - 1 : b * d + Math.min(d - 1, Math.floor(((x - BX) / BW) * d)); };
  const fillTo = (i) => { if (i == null) return; for (let k = pre; k < cells.length; k++) cells[k] = k <= i ? 2 : 0; };
  board.onDown = (x, y) => { if (asking) return false; const i = at(x, y); if (i == null) return false; fillTo(i); painting = true; onCharge?.(0.5); return true; };
  board.onMove = (x, y) => { if (painting) fillTo(at(x, y)); };
  board.onUp = () => { painting = false; };
  board.demo([[BX + ((pre % d) + 0.5) * (BW / d), YS[Math.floor(pre / d)] + 13], [BX + BW * 0.85, YS[Math.floor(pre / d)] + 13]]);
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    YS.forEach((y, b) => {
      bar(g, y, d, (i) => { const v = cells[b * d + i]; return v === 1 ? "#58d0b8" : v === 2 ? (flash ? "#ff7a7a" : "#f2c24a") : null; }, doneT >= 0);
      text(g, "1", BX - 8, y + BHt / 2, "#b9aee6", 9);
    });
    stack(g, 1, d, BX + BW / d / 2, YS[0] + BHt / 2, cells[0] ? "#2a1b05" : "#b9aee6", 7);
    if (showCount || asking || doneT >= 0) text(g, `${count() + (def.mode === "add" ? def.a : 0)} 格`, BX + BW + 6, YS[1] + BHt / 2, "#fff0a8", 8, true, "left");
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.cells = cells; result.geom = { BX, BW, YS, BHt };
  return result;
}

/** 等值分數 */
export function runEquiv(host, def, { W, onHint, onCharge } = {}) {
  fitW(W);
  const t0 = performance.now(), traps = new Set(), Y1 = 26, Y2 = 80, cmp = def.mode === "compare";
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, badT = -1, asking = false, mode = 1, painting = false, guide = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  // 找等值：下面那一條切成 cut 格、自己塗；比大小：上面那一條（a/d）可以切細，塗色跟著變細（長度不變）
  const cuts = cmp ? [def.d, ...MULT[def.d]] : def.list;
  let ci = 0, cut = cuts[0], cells = new Uint8Array(cut);
  const found = [];
  let board;
  const say = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: cmp ? 2 : def.need * 2, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps], found: found.length }), 900); };
  const bad = (trap, t) => { tries++; badT = board.time; if (trap) traps.add(trap); board.say("頁頁：" + t); giveHint(); };
  function giveHint() {
    if (asking) return;
    if (tries >= 6 && hints < 3) {
      hints = 3; board.locked = true;
      if (cmp) { say(3, `我們一起切：把上面那一條切成 ${def.e} 格，兩條的格子就一樣大了。`); setTimeout(() => { cut = def.e; ci = cuts.indexOf(cut); board.locked = false; ask(); }, 1200); }
      else { say(3, "我們一起做：切細之後，塗到跟上面一樣長。"); const go = () => { if (found.length >= def.need) { board.locked = false; return finish(); } const c = cuts.find((v) => !found.includes(v)); cut = c; ci = cuts.indexOf(c); cells = new Uint8Array(cut); const k = (def.a * cut) / def.d; for (let i = 0; i < k; i++) cells[i] = 1; setTimeout(() => { found.push(cut); setTimeout(go, 500); }, 900); }; setTimeout(go, 900); }
    } else if (tries >= 4 && hints < 2) { hints = 2; guide = true; say(2, cmp ? "一直按「切細」，切到上面那一條的格線跟下面的格線對齊。" : "粉紅色的虛線是上面那一條塗到的地方。下面塗到一樣長。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; say(1, cmp ? "格子一樣大才好比。把上面那一條切細，切到跟下面的格子一樣大。" : "格子切細了，每一格變小了，所以要多塗幾格才會一樣長。"); }
  }
  const keep = () => {
    steps++;
    const k = cells.reduce((n, c) => n + c, 0), need = (def.a * cut) / def.d;
    if (!k) { board.say("頁頁：先在下面那一條塗色。"); steps--; return; }
    if (k !== need) return bad(k === def.a ? "same-count" : null, k === def.a ? "格子變小了，塗一樣多「格」會比較短。要塗到一樣「長」。" : `${k > need ? "太長了" : "還不夠長"}。對齊上面那一條塗到的地方。`);
    for (let i = 0; i < k; i++) if (!cells[i]) return bad("not-packed", "從最左邊開始一格接一格塗，才好比長短。");
    if (found.includes(cut)) { board.say("頁頁：這個找過了。按「切細」換一種切法。"); return; }
    found.push(cut); onCharge?.(found.length / def.need);
    if (found.length >= def.need) return finish();
    board.setTitle(`找到 ${found.length} 種了：${found.map((c) => fr((def.a * c) / def.d, c)).join("、")}。按「切細」再找一種。`);
  };
  const finer = () => { steps++; ci = (ci + 1) % cuts.length; cut = cuts[ci]; if (!cmp) cells = new Uint8Array(cut); };
  function ask() {
    asking = true;
    const L = fr(def.a, def.d), Rr = fr(def.c, def.e), l = def.a * def.e, r = def.c * def.d, right = l > r ? "L" : l < r ? "R" : "E";
    board.setTitle(`${L} 和 ${Rr}，哪一個比較大？`);
    board.choices([{ label: `${L} 大`, value: "L" }, { label: `${Rr} 大`, value: "R" }, { label: "一樣大", value: "E" }], (v, btn) => {
      steps++;
      if (v === right) return finish();
      tries++; btn.disabled = true;
      if ((v === "R" && def.c > def.a) || (v === "L" && def.a > def.c)) traps.add("bigger-number-bigger");
      if (++wrongPicks >= 2) { hints = 3; say(3, `切成一樣大的格子：${L} 是 ${(def.a * def.e) / def.d} 格，${Rr} 是 ${def.c} 格。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2400); }
      else { hints = Math.max(hints, 1); say(1, "不是看數字大小。兩條的格子現在一樣大了，比比看哪一條塗得長。"); }
    });
    board.btns.classList.add("wide");
  }
  const check = () => { steps++; if (cut !== def.e) return bad("not-aligned", "格子還不一樣大。按「切細」，切到上面的格線跟下面的對齊。"); ask(); };
  const title = cmp ? `${fr(def.a, def.d)} 和 ${fr(def.c, def.e)} 誰大？先把上面那一條切到跟下面的格子一樣大。` : `把下面那一條塗到跟上面的 ${fr(def.a, def.d)} 一樣長（手指碰到哪、塗到哪），找出 ${def.need} 種。按「切細」換切法。`;
  board = openBoard(host, { W, title, buttons: cmp ? [{ id: "cut", label: "切細", gold: true, on: finer }, { id: "ok", label: "好了", gold: true, on: check }] : [{ id: "cut", label: "切細", gold: true, on: finer }, { id: "keep", label: "收下", gold: true, on: keep }, { id: "clear", label: "重來", on: () => cells.fill(0) }] });
  board.handle = false;
  const at = (x, y) => (y >= Y2 - 8 && y <= Y2 + BHt + 8 && x >= BX - 16 && x <= BX + BW + 8 ? (x < BX ? -1 : Math.min(cut - 1, Math.floor(((x - BX) / BW) * cut))) : null);
  const fillTo = (i) => { if (i == null) return; for (let k = 0; k < cut; k++) cells[k] = k <= i ? 1 : 0; };
  board.onDown = (x, y) => { if (asking || cmp) return false; const i = at(x, y); if (i == null) return false; fillTo(i); painting = true; return true; };
  board.onMove = (x, y) => { if (painting) fillTo(at(x, y)); };
  board.onUp = () => { painting = false; };
  if (!cmp) board.demo([[BX + 8, Y2 + 13], [BX + BW * 0.22, Y2 + 13]]);
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    if (cmp) {
      // 上面：a/d，切細之後格線變多、塗的長度不變
      bar(g, Y1, cut, (i) => (i < (def.a * cut) / def.d ? "#58d0b8" : null), cut === def.e);
      bar(g, Y2, def.e, (i) => (i < def.c ? "#f08ab0" : null));
      stack(g, def.a, def.d, BX + BW + 12, Y1 + BHt / 2, "#c8fff0"); stack(g, def.c, def.e, BX + BW + 12, Y2 + BHt / 2, "#ffd8e8");
      if (cut !== def.d) text(g, `切成 ${cut} 格`, BX + BW / 2, Y1 - 8, "#fff0a8", 8);
    } else {
      bar(g, Y1, def.d, (i) => (i < def.a ? "#58d0b8" : null));
      stack(g, def.a, def.d, BX + BW + 12, Y1 + BHt / 2, "#c8fff0");
      bar(g, Y2, cut, (i) => (cells[i] ? (flash ? "#ff7a7a" : "#f2c24a") : null), doneT >= 0);
      text(g, `切成 ${cut} 格`, BX + BW / 2, Y2 - 8, "#fff0a8", 8);
      const k = cells.reduce((n, c) => n + c, 0); if (k) stack(g, k, cut, BX + BW + 12, Y2 + BHt / 2, "#fff0a8");
      // 對齊用的虛線（提示第二層才有）
      if (guide) { const x = BX + (def.a * BW) / def.d; line(g, x, Y1, x, Y2 + BHt + 4, "#ff8ab0", 1.4, [3, 2]); }
    }
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.geom = { BX, BW, Y1, Y2, BHt }; result.state = () => ({ cut, cells, found });
  return result;
}
