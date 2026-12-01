// 路線圖（課綱 N-4-9 長度「公里」；四年級素養任務企劃書 第 7.2 節 ⑯，第 6 批）
//   學院島的小地圖：幾個地點、中間的路上寫著幾公尺。從綠色的起點出發，**一個一個點相鄰的地點**走到星星；走過的路會變成金色。
//   走到之後按「好了」，再選這條路一共多長（幾公里幾公尺）。
//     1 走到終點（哪一條路都可以）
//     2 找最短的路
//     3 找最短的路，地圖大一點
//   課程手冊寫的範圍：1 公里＝1000 公尺；複名數只做加減；這一條沒有提到用小數表示，所以答案寫成「1 公里 50 公尺」，不寫 1.05 公里。
//     手冊列的常見錯誤：以為 1 公里＝100 公尺。
//   故意放的陷阱：1050 公尺寫成 1 公里 500 公尺、或 10 公里 50 公尺。
// 題目是程式自己出的（路的長度隨機，地點的位置固定）。

import { openBoard, line, disc, text, poly } from "./board.js";

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
// 地點的位置（比例：x 0～1、y 0～1）和哪些地點之間有路
const MAPS = {
  small: { nodes: [["碼頭", 0.06, 0.55], ["花園", 0.36, 0.14], ["圖書館", 0.4, 0.86], ["鐘塔", 0.7, 0.48], ["溫室", 0.95, 0.2]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [3, 4]], from: 0, to: 4 },
  big: { nodes: [["碼頭", 0.05, 0.5], ["花園", 0.27, 0.12], ["圖書館", 0.27, 0.88], ["大廳", 0.5, 0.5], ["鐘塔", 0.74, 0.12], ["溫室", 0.74, 0.88], ["禁書庫", 0.96, 0.5]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6]], from: 0, to: 6 },
};
/** 幾公尺 → 「1 公里 50 公尺」 */
export const km = (m) => `${Math.floor(m / 1000) ? `${Math.floor(m / 1000)} 公里` : ""}${m % 1000 ? `${Math.floor(m / 1000) ? " " : ""}${m % 1000} 公尺` : ""}` || "0 公尺";

export function makeRoute(level = 1, seed = Date.now()) {
  const R = rnd(seed), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const map = level >= 3 ? "big" : "small", M = MAPS[map];
  // 路長：50 的倍數。重新抽到「最短的路只有一條、而且超過 1 公里」為止
  for (let k = 0; k < 200; k++) {
    const len = M.edges.map(() => int(5, 14) * 50), all = paths(M, len).sort((a, b) => a.d - b.d);
    if (all[0].d > 1000 && all[0].d % 1000 !== 0 && all[1].d - all[0].d >= 100) return { type: "route", code: "N-4-9", level: Math.min(3, level), seed, map, len, shortest: all[0].d, mode: level === 1 ? "any" : "shortest" };
  }
  return { type: "route", code: "N-4-9", level: 1, seed, map: "small", len: [400, 650, 500, 350, 800, 450], shortest: 1200, mode: "any" };
}
// 從起點到終點、不走回頭路的所有走法
function paths(M, len) {
  const out = [], adj = (n) => M.edges.map((e, i) => (e[0] === n ? [e[1], i] : e[1] === n ? [e[0], i] : null)).filter(Boolean);
  const walk = (n, seen, d) => { if (n === M.to) return out.push({ d, nodes: [...seen] }); for (const [m, i] of adj(n)) if (!seen.includes(m)) walk(m, [...seen, m], d + len[i]); };
  walk(M.from, [M.from], 0);
  return out;
}

export function runRoute(host, def, { W, onHint, onCharge } = {}) {
  const t0 = performance.now(), traps = new Set(), Wu = Math.floor(W * 0.79), M = MAPS[def.map];
  const PX = (u) => 22 + u * (Wu - 44), PY = (v) => 20 + v * 96, P = M.nodes.map(([, u, v]) => [PX(u), PY(v)]);
  let steps = 0, tries = 0, hints = 0, done = null, doneT = -1, asking = false, badT = -1, showSum = false, guide = false;
  const result = new Promise((res) => (done = res));
  let wrongPicks = 0;          // 選答案那一步錯了幾次（跟前面動手時的錯分開算）
  let path = [M.from];
  const edgeOf = (a, b) => M.edges.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
  const total = () => path.slice(1).reduce((s, n, i) => s + def.len[edgeOf(path[i], n)], 0);
  const best = paths(M, def.len).sort((a, b) => a.d - b.d)[0];
  let board;
  const sayP = (lv, t) => { board.say("頁頁：" + t); onHint?.(lv, t); };
  const finish = () => { if (doneT >= 0) return; doneT = 0; board.locked = true; onCharge?.(1); setTimeout(() => done({ ok: true, steps, par: best.nodes.length + 1, tries, hints, ms: Math.round(performance.now() - t0), traps: [...traps] }), 900); };
  const giveHint = () => {
    if (asking) return;
    if (tries >= 6 && hints < 3) { hints = 3; sayP(3, "我們一起走最短的這一條。"); board.locked = true; path = [M.from]; let k = 1; const go = () => { if (k >= best.nodes.length) { board.locked = false; return check(true); } path.push(best.nodes[k++]); setTimeout(go, 450); }; setTimeout(go, 700); }
    else if (tries >= 4 && hints < 2) { hints = 2; guide = true; showSum = true; sayP(2, "粉紅色的是最短的路。我也把你走了多長寫在下面。"); }
    else if (tries >= 2 && hints < 1) { hints = 1; showSum = true; sayP(1, "把每一條可以走的路都加加看，比一比哪一條最短。我把你現在走了多長寫在下面。"); }
  };
  function check(auto = false) {
    if (!auto) steps++;
    if (path.at(-1) !== M.to) { board.say("頁頁：還沒走到星星。點下一個相鄰的地點。"); if (!auto) steps--; return; }
    if (def.mode === "shortest" && total() !== def.shortest) { tries++; badT = board.time; traps.add("not-shortest"); board.say(`頁頁：這條路可以到，可是還有更短的。${hints ? "" : "把別條路也加加看。"}`); return giveHint(); }
    ask();
  }
  function ask() {
    asking = true;
    const T = total(), k = Math.floor(T / 1000), r = T % 1000, right = km(T);
    // 錯的：十位、百位放錯（50 公尺 ↔ 500 公尺）；以為 1 公里＝100 公尺
    const w1 = r === 0 ? `${k} 公里 ${k} 公尺` : `${k} 公里 ${r < 100 ? r * 10 : Math.round(r / 10)} 公尺`;
    const w2 = `${Math.floor(T / 100)} 公里 ${T % 100 ? `${T % 100} 公尺` : ""}`.trim();
    board.setTitle(`走到了！這條路一共 ${T} 公尺，是幾公里幾公尺？`);
    board.choices([...new Set([right, w1, w2])].sort().map((v) => ({ label: v, value: v })), (v, btn) => {
      steps++;
      if (v === right) return finish();
      tries++; btn.disabled = true; traps.add(v === w2 ? "km-is-100m" : "place-shift");
      if (++wrongPicks >= 2) { hints = 3; sayP(3, `1000 公尺是 1 公里。${T} 公尺裡有 ${k} 個 1000，還剩 ${r} 公尺，所以是 ${right}。`); board.locked = true; setTimeout(() => { board.locked = false; finish(); }, 2800); }
      else { hints = Math.max(hints, 1); sayP(1, v === w2 ? "1 公里是 1000 公尺，不是 100 公尺。" : `先拿出整數的 1000 公尺當作公里，看看還剩下多少公尺。`); }
    });
    board.btns.classList.add("wide");
  }
  const title = def.mode === "shortest" ? `從${M.nodes[M.from][0]}走到${M.nodes[M.to][0]}，找「最短」的路。一個一個點相鄰的地點。` : `從${M.nodes[M.from][0]}走到${M.nodes[M.to][0]}。一個一個點相鄰的地點，走過的路會變金色。`;
  board = openBoard(host, { W, title, buttons: [{ id: "ok", label: "好了", gold: true, on: () => check() }, { id: "back", label: "退一步", on: () => { if (path.length > 1 && !asking) path.pop(); } }, { id: "clear", label: "重走", on: () => { if (!asking) path = [M.from]; } }] });
  board.handle = false;
  board.onDown = (x, y) => {
    if (asking) return false;
    const n = P.findIndex(([px, py]) => Math.hypot(x - px, y - py) < 17); if (n < 0) return false;
    const cur = path.at(-1);
    if (n === cur) return true;
    if (path.length > 1 && n === path.at(-2)) { path.pop(); steps++; return true; }      // 點前一個地點＝退一步
    if (edgeOf(cur, n) < 0) { badT = board.time; board.say(`頁頁：${M.nodes[cur][0]}和${M.nodes[n][0]}之間沒有路。點旁邊有路連著的地點。`); return true; }
    if (path.includes(n)) { board.say("頁頁：這裡走過了。不用繞回來。"); return true; }
    path.push(n); steps++; onCharge?.(n === M.to ? 0.6 : 0.3);
    if (n === M.to) board.setTitle("走到了！按「好了」。（想換一條路可以按「重走」）");
    return true;
  };
  // 示範：點起點旁邊的一個地點（第 1 級才示範；找最短的路不示範，免得被帶著走）
  if (def.mode === "any") { const nb = M.edges.find((e) => e.includes(M.from)); board.demo([P[nb[0] === M.from ? nb[1] : nb[0]]]); }
  board.onDraw = (t, dt) => {
    if (doneT >= 0) doneT += dt;
    const g = board.g, flash = badT >= 0 && t - badT < 0.5 && Math.floor(t * 12) % 2 === 0;
    const onPath = (a, b) => path.some((n, i) => i > 0 && ((path[i - 1] === a && n === b) || (path[i - 1] === b && n === a)));
    const onBest = (a, b) => best.nodes.some((n, i) => i > 0 && ((best.nodes[i - 1] === a && n === b) || (best.nodes[i - 1] === b && n === a)));
    M.edges.forEach(([a, b], i) => {
      const used = onPath(a, b);
      if (guide && onBest(a, b) && !used) line(g, P[a][0], P[a][1], P[b][0], P[b][1], "#ff8ab0", 7);
      line(g, P[a][0], P[a][1], P[b][0], P[b][1], used ? (flash ? "#ff7a7a" : "#f2c24a") : "rgba(255,255,255,.55)", used ? 5 : 2.4, used ? null : [5, 4]);
      const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2;
      g.beginPath(); g.roundRect(mx - 14, my - 7, 28, 14, 4); g.fillStyle = used ? "#fff0a8" : "#f1ecff"; g.fill(); g.strokeStyle = "#2a2050"; g.lineWidth = 1; g.stroke();
      text(g, def.len[i], mx, my + 0.5, "#2a1b05", 9);
    });
    M.nodes.forEach(([name], n) => {
      const [x, y] = P[n], cur = n === path.at(-1), start = n === M.from, goal = n === M.to, on = path.includes(n);
      const next = !asking && doneT < 0 && edgeOf(path.at(-1), n) >= 0 && !on;      // 現在可以走過去的地點：外面一圈會跳
      if (next) disc(g, x, y, 14 + Math.sin(t * 5) * 1.5, "rgba(255,243,176,.28)");
      disc(g, x, y, 11, start ? "#58d0b8" : on ? "#f2c24a" : "#7a6cc0", cur ? "#ffffff" : "#2a2050", cur ? 2.6 : 1.4);
      if (goal) poly(g, [[0, -6.5], [1.9, -2], [6.5, -2], [2.8, 1.2], [4.2, 6], [0, 3.2], [-4.2, 6], [-2.8, 1.2], [-6.5, -2], [-1.9, -2]], x, y, on ? "#2a1b05" : "#fff0a8");
      text(g, name, x, y + (y > 80 ? -18 : 18), "#ffffff", 8);
    });
    if (showSum || asking || doneT >= 0) text(g, `已經走了 ${total()} 公尺`, Wu / 2, 124, "#fff0a8", 8);
  };
  result.then(() => setTimeout(() => board.close(), 100));
  result.board = board; result.P = P; result.best = best; result.state = () => ({ path, asking, total: total() });
  return result;
}
