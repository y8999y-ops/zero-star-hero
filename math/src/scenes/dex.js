// 墨水圖鑑（企劃書 E5）：淨化過的墨水怪會記下來（save.dex：種類 → 淨化幾次）。
// 還沒遇過的顯示黑影和「？？？」；遇過的顯示像素圖、名字、在哪一區、一句介紹、淨化次數。從圖書館大廳打開。

import { el, show } from "../ui.js";
import { sfx } from "../audio.js";
import { inkDropFrame } from "../../fx/ink-drop.js";
import { crookedFlowerFrame } from "../../fx/crooked-flower.js";
import { scatterPageFrame } from "../../fx/scatter-page.js";
import { doodleBatFrame } from "../../fx/doodle-bat.js";
import { chaosClockFrame } from "../../fx/chaos-clock.js";
import { crystalBugFrame } from "../../fx/crystal-bug.js";
import { minusShadeFrame } from "../../fx/minus-shade.js";
import { inkKingBabyFrame } from "../../fx/ink-king-baby.js";
import { inkKingPageFrame, inkKingGearFrame, inkKingCrystalFrame, inkKingTrueFrame } from "../../fx/ink-king-forms.js";

export const DEX = [
  { id: "ink", fn: inkDropFrame, name: "墨水滴", where: "星芽花園", text: "爆炸後第一隻成形的墨水怪。身上掛的是最簡單的題目。" },
  { id: "flower", fn: crookedFlowerFrame, name: "歪瓣花", where: "星芽花園", text: "被墨水染到的花，瓣數不對，還有兩瓣歪掉了。" },
  { id: "pages", fn: scatterPageFrame, name: "散頁怪", where: "千頁圖書館", text: "散掉的書頁黏成一團。要連續答對兩題才會散開。" },
  { id: "bat", fn: doodleBatFrame, name: "塗鴉蝙蝠", where: "書庫、鐘塔、禁書庫", text: "書頁上的亂畫活了過來，在書架之間亂飛。" },
  { id: "tick", fn: chaosClockFrame, name: "亂針鐘", where: "刻度鐘塔", text: "指針亂轉的懷錶，滴答聲吵個不停。" },
  { id: "bug", fn: crystalBugFrame, name: "碎晶蟲", where: "分晶溫室", text: "數晶碎片黏成的毛毛蟲。有一格水晶盾。" },
  { id: "shade", fn: minusShadeFrame, name: "負號影", where: "地下禁書庫", text: "「−」形狀的影子，倒著走。有一個分身，要答對兩題。" },
  { id: "king", fn: inkKingBabyFrame, name: "墨水大王・幼體", where: "星芽花園", text: "頭上插著歪花的大墨水滴，生氣中帶點委屈。", boss: true },
  { id: "kingPage", fn: inkKingPageFrame, name: "墨水大王・書頁鎧甲", where: "千頁圖書館", text: "戴著攤開的厚書當頭盔，拿著羽毛筆。", boss: true },
  { id: "kingGear", fn: inkKingGearFrame, name: "墨水大王・齒輪型", where: "刻度鐘塔", text: "背上的大齒輪一直轉，右眼戴著鐘面眼鏡。", boss: true },
  { id: "kingCrystal", fn: inkKingCrystalFrame, name: "墨水大王・晶刺型", where: "分晶溫室", text: "背上長滿會閃光的水晶刺。", boss: true },
  { id: "kingTrue", fn: inkKingTrueFrame, name: "墨水大王・真身", where: "地下禁書庫", text: "《無解之書》的心。其實很怕沒有人會回來把題目算完。", boss: true },
];

function canvasOf(fn, dark) {
  const f = fn("idle", 0);
  // 剪掉四周的空白（圖裡留給跳躍、飛行的空間），牠才不會看起來很小
  let x0 = f.w, x1 = 0, y0 = f.h, y1 = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.px[y * f.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const w = x1 - x0, h = y1 - y0, c = el("canvas.dexsp", { width: w, height: h }), g = c.getContext("2d");
  g.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), -x0, -y0);
  if (dark) { g.globalCompositeOperation = "source-in"; g.fillStyle = "#1c1533"; g.fillRect(0, 0, w, h); }
  return c;
}

// 2026-12-03 介面重新設計第 4 批：一本攤開的書。左頁十二格（圖＋名字，還沒遇過的是黑影和「？？？」），點一格，右頁看牠的大圖、在哪裡、介紹、淨化幾次。
//   離開在左上角（下面的「回圖書館大廳」拿掉）。
export function dexScene(game, { pick = null } = {}) {
  const s = game.save, dex = s.dex ?? {};
  const seen = DEX.filter((d) => dex[d.id]).length;
  let cur = pick ?? (DEX.find((d) => dex[d.id]) ?? DEX[0]).id;
  const right = el("div.ui-page.dexright");
  const cards = DEX.map((d) => {
    const n = dex[d.id] ?? 0;
    return el(`button.ui-slip.dexcard2${d.boss ? ".boss" : ""}${n ? "" : ".unknown"}`, { "data-id": d.id, "aria-label": n ? d.name : "還沒遇過", onclick: () => { if (cur !== d.id) { sfx("click"); cur = d.id; draw(); } } },
      canvasOf(d.fn, !n), el("span.dexname", {}, n ? d.name.replace("墨水大王・", "") : "？？？"));
  });
  function draw() {
    const d = DEX.find((x) => x.id === cur) ?? DEX[0], n = dex[d.id] ?? 0;
    cards.forEach((c) => c.classList.toggle("on", c.dataset.id === cur));
    right.replaceChildren(
      el("div.dexbig", {}, canvasOf(d.fn, !n)),
      el("div.dexname", {}, n ? d.name : "？？？"),
      el("div.dexwhere", {}, d.where),
      el("div.dextext", {}, n ? d.text : "還沒有遇過。去這個地方找找看！"),
      ...(n ? [el("div.dexcount", {}, `淨化 ${n} 次`)] : []));
  }
  draw();
  show(el("div.screen.dex.dex2", {},
    el("div.mbg", { style: { backgroundImage: `url(${new URL("../../assets/battle-hd/library/back.jpg", import.meta.url).href})` } }),
    el("button.btn.ui-back", { onclick: () => { sfx("click"); game.go("library"); } }, "回圖書館"),
    el("div.mtop", {}, el("span.ui-ribbon", {}, "墨水圖鑑"), el("span.acplace", {}, `遇過 ${seen} / ${DEX.length} 種`)),
    el("div.dexbook", {}, el("div.ui-page.dexleft", {}, el("div.dexgrid2", {}, ...cards)), right)));
}
