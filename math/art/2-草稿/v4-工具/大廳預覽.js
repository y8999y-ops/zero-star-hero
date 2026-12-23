// 開發用：在 /math/?mute&hour=12 的主控台 import 這個檔，直接進大廳看草稿。只改這個分頁裡的畫面，不動遊戲的檔案。
// 隱私權視窗只是先藏起來（沒有按同意）；import 之後這個分頁不會再寫魔數學院的存檔（同一個瀏覽器裡可能有別人玩到一半的進度）。
const W = (ms) => new Promise((r) => setTimeout(r, ms)), D = "/math/art/2-%E8%8D%89%E7%A8%BF/";
const KEY = "mosu-academy-save-v1", put = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) { if (k !== KEY) put.call(this, k, v); };
export async function hub(x = 0) {
  if (!document.querySelector("#pv")) { const st = document.createElement("style"); st.id = "pv"; st.textContent = ".privgate{display:none!important}"; document.head.append(st); }
  const g = window.__game, s = g.save; s.look ||= "a"; s.attr ||= "fire"; s.seenIntro = true; s.lv = Math.max(5, s.lv ?? 1);
  g.go("map"); await W(3500);
  document.querySelectorAll(".talk, .dialog, .talkback").forEach((e) => e.remove());
  await at(x);
}
export async function at(x) { const p = document.querySelector(".hubpan"), u = document.querySelector("#app").clientHeight / 270; p.scrollLeft = x * u; await W(900); return p.scrollLeft / u; }
/** 地板：h＝整張圖高幾格；name 不給＝換回遊戲現在的；已經收進分類的寫「小物件/hub-floor」 */
export async function floor(name, h = 72, filter = "none") {
  const f = document.querySelector(".hubfloor"), u = document.querySelector("#app").clientHeight / 270;
  f.style.backgroundImage = name ? `url(${D}${name}-v4-look/${name.split("/").pop()}.png?${Date.now()})` : "url(/math/assets/hub/floor.jpg)";
  f.style.backgroundSize = `auto ${(name ? h : 22) * u}px`; f.style.filter = name ? filter : ""; f.style.imageRendering = name ? "pixelated" : ""; await W(600);
}
