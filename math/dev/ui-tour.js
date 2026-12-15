// 開發用：把常用的畫面走一遍，每個畫面跑 layoutAudit（遮擋、擠出去、斷行），再查按鈕和圖示有沒有超出畫面、換裝室有沒有要捲。
// 用法（瀏覽器主控台，存檔要有寵物）：const m = await import("/math/dev/ui-tour.js"); await m.uiTour()
import { layoutAudit } from "./layout-audit.js";

const W = (ms) => new Promise((r) => setTimeout(r, ms));
const UNDER = /wprof|qarrow|questbar|qtext|hubb|hubp|hublabel/;     // 彈窗底下的大廳（被蓋住是正常的）

export async function uiTour() {
  const g = window.__game, out = {};
  const run = (k) => {
    // 有彈窗時把底下的畫面先藏起來再量（不然彈窗後面的東西也會被算成「蓋住」）
    const under = document.querySelector("#app .cloudback") ? document.querySelector("#app > .screen") : null;
    if (under) under.style.visibility = "hidden";
    const list = layoutAudit().filter((x) => !UNDER.test(String(x)));
    if (under) under.style.visibility = "";
    const app = document.querySelector("#app").getBoundingClientRect();
    const off = [...document.querySelectorAll("#app .cloudback button, #app .screen:not(.hubscr) button, #app .uicon")]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > app.right + 1 || r.left < app.left - 1); }).map((e) => `超出畫面 ${e.className}`);
    if (list.length || off.length) out[k] = [...list, ...off].slice(0, 8);
  };
  const close = async () => { document.querySelectorAll(".cloudback").forEach((b) => b.remove()); await W(200); };
  const talkAway = async () => { for (let i = 0; i < 8; i++) { const t = document.querySelector(".talk, .dialog"); if (!t) break; const b = [...t.querySelectorAll(".choices button")]; if (b.length) b.at(-1).click(); else t.click(); await W(400); } };
  g.go("map"); await W(1500); await talkAway(); run("大廳");
  document.querySelector(".hubp.hubpet")?.click(); await W(900); run("寵物");
  for (const [i, sl] of [...document.querySelectorAll(".petslot")].entries()) { sl.click(); await W(250); run(`寵物${i}`); }
  await close();
  document.querySelector(".hubb.gboard")?.click(); await W(900); run("委託"); await close();
  document.querySelector(".menuBtn")?.click(); await W(900); run("選單"); await close();
  g.go("shop"); await W(1200);
  for (const [i] of [...document.querySelectorAll(".shoptabs .ui-tab")].entries()) { document.querySelectorAll(".shoptabs .ui-tab")[i].click(); await W(900); run(`商店${i}`); }
  document.querySelector(".shopleft2")?.click(); await W(1300);
  const scroll = [];
  for (const [i] of [...document.querySelectorAll(".wtabs .ui-tab")].entries()) {
    document.querySelectorAll(".wtabs .ui-tab")[i].click(); await W(300);
    const l = document.querySelector(".wlist"); if (l.scrollHeight > l.clientHeight + 1) scroll.push(`${i}:${l.scrollHeight}/${l.clientHeight}`);
    run(`換裝${i}`);
  }
  if (scroll.length) out["換裝室要捲"] = scroll;
  await close();
  g.go("menu"); await W(1500); run("地圖");
  g.go("academy", { academy: "fire" }); await W(1500); await talkAway(); run("學院");
  g.go("academy", { academy: "forest" }); await W(1500); await talkAway();
  [...document.querySelectorAll(".actabs .ui-tab")].at(-1)?.click(); await W(600); run("動手任務");
  g.go("library"); await W(1500); await talkAway(); run("圖書館");
  g.go("lessons"); await W(1200); run("魔法教室");
  { const l = document.querySelector(".lgrid"); if (l && l.scrollHeight > l.clientHeight + 1) out["魔法教室要捲"] = [`${l.scrollHeight}/${l.clientHeight}`]; }
  g.go("shop"); await W(1000);
  { const l = document.querySelector(".shoplist"); if (l && l.scrollHeight > l.clientHeight + 1) out["商店要捲"] = [`${l.scrollHeight}/${l.clientHeight}`]; }
  g.go("dorm"); await W(1800); run("宿舍");
  g.go("map");
  return out;
}
