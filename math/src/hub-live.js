// 大廳十二棟建築的動態：掛上去、各走各的時間、輪流做大動作（2026-12-22 使用者：每棟都要有特效和動態，要錯開、不能太整齊）。
// 錯開的做法：
//   1. 每棟有自己的時鐘：開始的時間隨機、快慢 0.86～1.14 倍，換格的速度（每秒 8～11 格）和換格的時刻也不同，所以旗子、火、水不會同時換格。
//   2. 大動作（火焰竄高、放電、鐘響……）由 Director 一次只叫一棟：看得到的才輪、剛做過的先跳過、兩次之間空 0.6～2.6 秒（隨機）。
// 只畫畫面裡看得到的建築；一個畫面更新最多重畫兩棟。「減少動畫」時每棟畫一次就停。畫法在 fx/hub/。
import { HUB_FX } from "../fx/hub/index.js";
import { building, Pen, drawBuilding, groundShadow, drawShadow } from "../fx/hub/kit.js";

/** 決定現在輪到誰做大動作（不碰畫面，工具和測試也能用） */
export class Director {
  constructor(list, rand = Math.random) { this.rand = rand; this.now = null; this.next = 0.8 + rand() * 1.4; this.it = new Map(list.map(({ id, event }) => [id, { event, last: -20 - rand() * 20, k: Math.floor(rand() * 50) }])); }
  /** t＝秒；ids＝看得到的建築。回傳正在做大動作的 { id, p, k }，沒有就是 null */
  tick(t, ids) {
    if (this.now) { const p = t - this.now.at; if (p < this.it.get(this.now.id).event) return { id: this.now.id, p, k: this.now.k }; this.prev = this.now.id; this.now = null; this.next = t + 0.6 + this.rand() * 2; return null; }
    if (t < this.next) return null;
    // 越久沒動的越容易輪到；剛做完的那棟至少隔 7 秒
    const L = ids.filter((id) => this.it.has(id) && t - this.it.get(id).last > (id === this.prev ? 7 : 3)); if (!L.length) { this.next = t + 0.5; return null; }
    const W = L.map((id) => Math.min(30, t - this.it.get(id).last) ** 1.5); let r = this.rand() * W.reduce((a, b) => a + b, 0), i = 0; while (i < L.length - 1 && (r -= W[i]) > 0) i++;
    const o = this.it.get(L[i]); this.now = { id: L[i], at: t, k: ++o.k }; o.last = t + o.event;
    return { id: L[i], p: 0, k: o.k };
  }
}

/** 每棟自己的時鐘 */
export const clockOf = (rand = Math.random) => { const s = 0.86 + rand() * 0.28, a = rand() * 60, fps = 8 + rand() * 3; return { at: (t) => a + t * s, step: 1 / fps, due: rand() / fps }; };

/**
 * 掛到大廳：list＝[{ node（按鈕，裡面有靜態圖 img）, art（"fire"）, x, w（格） }]；view()＝看得到的範圍 [左, 右]（格）；still＝減少動畫
 * 回傳 tick(秒)，大廳每個畫面更新叫一次
 */
export function hubLive(list, { view, still = false }) {
  const all = list.map(({ node, art, x, w }) => {
    const fx = HUB_FX[art], P = fx.pad, c = { ...clockOf(), art, fx, x0: x - w / 2 - P[0], x1: x + w / 2 + P[2], ready: false };
    c.mount = () => {
      const B = building(art), g = c.g = new Pen(B, P), pc = (v, of) => `${(v / of) * 100}%`;
      const cv = Object.assign(document.createElement("canvas"), { className: "hublive", width: g.w, height: g.h });
      Object.assign(cv.style, { left: pc(-P[0], B.w), top: pc(-P[1], B.h), width: pc(g.w, B.w), height: pc(g.h, B.h) });
      c.ctx = cv.getContext("2d"); c.img = new ImageData(g.bytes, g.w, g.h); c.shadow = groundShadow(g); c.ready = true;
      node.querySelector("img").after(cv); node.classList.add("live");
    };
    return c;
  });
  const dir = new Director(all.map((c) => ({ id: c.art, event: c.fx.event })));
  const paint = (c, t, e) => { drawBuilding(c.g, still ? {} : c.fx, c.at(t), e); drawShadow(c.g, c.shadow); c.ctx.putImageData(c.img, 0, 0); };
  return (t) => {
    const [a, b] = view(), seen = all.filter((c) => c.x1 > a && c.x0 < b);
    for (const c of seen) if (!c.ready) { c.mount(); paint(c, t, null); }      // 剛滑進來的馬上畫
    if (still) return;
    const mid = seen.filter((c) => (c.x0 + c.x1) / 2 > a && (c.x0 + c.x1) / 2 < b).map((c) => c.art);      // 大動作只給整棟差不多都看得到的
    const now = dir.tick(t, mid);
    for (const c of seen.filter((c) => t >= c.due).sort((p, q) => p.due - q.due).slice(0, 2)) { c.due = Math.max(c.due + c.step, t); paint(c, t, now?.id === c.art ? { p: now.p, k: now.k } : null); }
  };
}
