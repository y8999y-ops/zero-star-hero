// 遊戲自己的確認框（取代瀏覽器的 confirm()，手機 App 裡比較好看、字也夠大）
// await confirmBox("要清除存檔嗎？", { ok: "清除", danger: true }) → true／false
import { el } from "./ui.js";
import { sfx } from "./audio.js";
import { css } from "./inject-css.js";

css("confirm", `.panel.cloudmodal.cfmbox { width: min(88%, 380px); gap: 14px; padding: 18px 18px 14px; }
.cfmtext { font-size: 17px; line-height: 1.6; color: #fff6dc; white-space: pre-line; }
.cfmbtns { display: flex; gap: 12px; justify-content: center; }
.cfmbtns .btn { min-width: 110px; }`);

export function confirmBox(text, { ok = "確定", cancel = "取消", danger = false, title = "" } = {}) {
  return new Promise((res) => {
    const app = document.querySelector("#app") ?? document.body;
    const done = (v) => { back.remove(); document.removeEventListener("keydown", key); res(v); };
    const key = (e) => { if (e.key === "Escape") done(false); else if (e.key === "Enter") done(true); };
    const back = el("div.cloudback.cfmback", { onclick: (e) => { if (e.target === back) done(false); } },
      el("div.panel.cloudmodal.cfmbox", {},
        title ? el("div.ptitle", {}, title) : null,
        el("div.cfmtext", {}, text),
        el("div.cfmbtns", {},
          el("button.btn", { onclick: () => { sfx("click"); done(false); } }, cancel),
          el(`button.btn${danger ? ".red" : ".gold"}`, { onclick: () => { sfx("click"); done(true); } }, ok))));
    document.addEventListener("keydown", key);
    app.append(back);
  });
}
