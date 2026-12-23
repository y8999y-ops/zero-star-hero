// 開發用：在 /math/?mute 的主控台 import 這個檔，看劇情動畫裡換成草稿的樣子。只改這個分頁，不動遊戲檔案、不寫存檔。
const KEY = "mosu-academy-save-v1", put = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) { if (k !== KEY) put.call(this, k, v); };
const st = document.createElement("style"); st.textContent = ".privgate{display:none!important}"; document.head.append(st);
/** swap({ "story/ship.png": "ship" })：劇情裡出現這張圖就換成 草稿/ship-v4-look/ship.png；已經收進分類的寫「標題與劇情/ship」 */
export function swap(map, on = true) {
  const go = () => { for (const im of document.querySelectorAll(".csscr img, .csscr canvas")) for (const k in map) if (im.src?.endsWith(k)) { im.src = `/math/art/2-%E8%8D%89%E7%A8%BF/${map[k]}-v4-look/${map[k].split("/").pop()}.png?${Date.now()}`; im.style.imageRendering = "pixelated"; } };
  if (on) new MutationObserver(go).observe(document.body, { childList: true, subtree: true });
}
export const play = (name, arg) => window.__game.go(name, arg);
/** bg({ "story/night.jpg": "night" })：劇情的大背景換成草稿；用高度對齊（1 格＝畫面高/216），畫面比草稿還寬時才放大 */
export function bg(map) {
  const go = () => { for (const d of document.querySelectorAll(".csbg")) for (const k in map) if (d.style.backgroundImage.includes(k)) { d.style.backgroundImage = `url(/math/art/2-%E8%8D%89%E7%A8%BF/${map[k]}-v4-look/${map[k].split("/").pop()}.png?${Date.now()})`; d.style.backgroundSize = d.offsetWidth / d.offsetHeight > 480 / 216 ? "cover" : "auto 100%"; d.style.backgroundPosition = "center"; d.style.imageRendering = "pixelated"; } };
  new MutationObserver(go).observe(document.body, { childList: true, subtree: true });
}
