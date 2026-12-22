// 千頁圖書館・大廳（企劃書 C3、C6）：《萬題之書》和頁頁的家，沒有被墨水污染。
// 這裡放魔法教室（不會的題目來學，scenes/lesson.js）、墨水圖鑑、萬題之書（看頁頁的樣子和找回的章數）、往上層書庫、地下禁書庫。
// 錯題本、成長日記在個人資料（大廳左上角的個人卡）——2026-12-15 同功能只放一處，圖書館不再放。
// 室內地磚還沒有參考圖（待辦 A9），先用暫用的畫面：暖色木頭背景＋書架色塊。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { GRADES } from "../data.js";
import { bookChapters, pagePageForm, pagePageLevel } from "../growth.js";
import { talk } from "../world/talk.js";
import { pagepageFrame } from "../../fx/pagepage.js";
import { icon } from "../ui-icons.js";
import { css } from "../inject-css.js";

// 2026-12-15 介面第三輪：四張大紙條（2×2）、像素圖示（跟個人資料同一套）；小字改成圖示＋數字
css("library-3", `
.lib2 .libgrid.lib3 { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); }
.lib3 .libspot2 { column-gap: 14px; padding: 0 10px; grid-template-columns: auto auto; justify-content: center; }
.lib3 .libspot2 .libic { grid-column: 1; grid-row: 1 / -1; width: 72px; height: 72px; }
.lib3 .libspot2 .lname { font-size: 20px; }
.lib3 .lstat { grid-column: 2; grid-row: 3; display: inline-flex; align-items: center; gap: 4px; font-size: 16px; font-weight: 800; color: #6a4a2a; }
.lib3 .lstat .uicon { width: 18px; height: 18px; }
@media (max-width: 620px) { .lib2 .libgrid.lib3 { grid-template-rows: none; grid-auto-rows: 88px; } }
`);

export function libraryScene(game) {
  const s = game.save;
  const page = el("canvas.libpage", { width: 54, height: 50 });
  const ctx = page.getContext("2d");
  let t = 0, alive = true;
  const tick = () => {
    if (!alive || !page.isConnected && t > 0.2) return;
    const f = pagepageFrame("idle", t, pagePageLevel(s));
    if (page.width !== f.w || page.height !== f.h) { page.width = f.w; page.height = f.h; }      // 頁頁每個樣子大小不一樣
    ctx.clearRect(0, 0, f.w, f.h);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
    t += 1 / 12; setTimeout(tick, 1000 / 12);
  };
  tick();
  // 錯題本裡有題目的單元（魔法教室裡排前面、標「要複習」）
  const weak = new Set(Object.values(s.review ?? {}).map((r) => r.branch).filter(Boolean)).size;
  const starsOf = (gid) => [1, 2, 3, "boss"].reduce((n, k) => n + (s.stars[`${gid}-${k}`] ?? 0), 0);
  const stat = (ic, text) => el("span.lstat", {}, ic ? icon(ic, { size: 18 }) : null, text != null ? el("b", {}, text) : null);
  const areaStat = (gid) => ((s.stars[`${gid}-boss`] ?? 0) > 0 ? stat("check", null) : stat("star", `${starsOf(gid)}/12`));
  // 2026-12-03 介面重新設計第 4 批（docs/介面設計規範.md）：
  //   ・背景是圖書館（調暗）、緞帶、左上角「回大廳」（下面的「離開圖書館」拿掉）。
  //   ・六個去處各一張大紙條（3×2，一頁看完），整張可以點。錯題本有錯題時是金色的（現在該做的）。
  //   ・「萬題之書」不再是一顆鈕：點左下角的頁頁，他自己說（能直接點圖的就不放按鈕）。
  //   2026-12-15：錯題本、成長日記拿掉（個人資料裡有）；四張 2×2；小字改成圖示＋數字（說明在提示裡）
  const spot = ([ic, variant], name, statNode, label, onclick, on = false) => el(`button.ui-slip.libspot2${on ? ".on" : ""}`, { "aria-label": label, title: label, onclick: () => { sfx("click"); onclick(); } },
    icon(ic, { variant, size: 72, cls: "libic" }), el("span.lname", {}, name), statNode);
  const root = el("div.screen.library.lib2", {},
    el("div.mbg", { style: { backgroundImage: `url(${new URL("../../assets/battle-hd/library/back.jpg", import.meta.url).href})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); alive = false; game.go("map", { map: "island", from: "library" }); } }, "回大廳"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, "千頁圖書館")),
    el("div.libgrid.lib3", {},
      spot(["book"], "魔法教室", weak ? stat("notebook", `${weak}`) : null, weak ? `魔法教室：${weak} 個單元要複習` : "魔法教室：不會的來這裡學", () => { alive = false; game.go("lessons"); }, weak > 0),
      spot(["ink"], "墨水圖鑑", stat(null, `${Object.keys(s.dex ?? {}).length}/12`), `墨水圖鑑：遇過 ${Object.keys(s.dex ?? {}).length} / 12 種`, () => { alive = false; game.go("dex"); }),
      spot(["area", "g2"], "上層書庫", areaStat("g2"), `上層書庫・${GRADES.g2.name}`, () => { alive = false; game.go("area", { grade: "g2" }); }),
      spot(["area", "jh"], "地下禁書庫", areaStat("jh"), `地下禁書庫・${GRADES.jh.name}`, () => { alive = false; game.go("area", { grade: "jh" }); })),
    el("button.libpp", { "aria-label": "頁頁（萬題之書）", onclick: () => { sfx("click"); bookTalk(); } }, page, el("span.libpptag", {}, `萬題之書 ${bookChapters(s)} 章`)));
  show(root);

  async function bookTalk() {
    await talk(root, [
      { who: "page", name: "頁頁", text: `這就是《萬題之書》！現在的我已經是「${pagePageForm(s)}」了。每個單元的星星越多，散落的書頁就會飛回來，我也會跟著長大喔！` },
    ]);
  }
}
