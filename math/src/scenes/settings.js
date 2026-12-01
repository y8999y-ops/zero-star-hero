// 設定畫面（企劃書 3.4）：聲音、遊戲、操作、畫面、其他。從標題和學院地圖都能打開。

import { el, show } from "../ui.js";
import { enterFullscreen } from "../fullscreen.js";
import { writeSave, resetSave } from "../save.js";
import { GAME_URL, isApp, APP } from "../platform.js";
import { applySettings } from "../settings.js";
import { sfx } from "../audio.js";
import { slideIn } from "../motion.js";

/** 設定的一列一列（設定頁、戰鬥中的「選項」共用）。onChange：改了之後要做的事（戰鬥要馬上套到畫面） */
export function settingRows(save, onChange = null) {
  const st = save.settings;
  const commit = () => { writeSave(save); applySettings(st); onChange?.(st); };
  const toggle = (label, key, note) => el("label.set-row", {},
    el("span.set-label", {}, label, note ? el("small", {}, note) : null),
    el("input.switch", { type: "checkbox", checked: !!st[key], onchange: (e) => { st[key] = e.target.checked; commit(); sfx("click"); } }));
  const choice = (label, key, options) => {
    const box = el("div.seg");
    const draw = () => box.replaceChildren(...options.map(([v, t]) =>
      el(`button.btn.small${st[key] === v ? ".on" : ""}`, { onclick: () => { st[key] = v; commit(); sfx("click"); draw(); } }, t)));
    draw();
    return el("div.set-row", {}, el("span.set-label", {}, label), box);
  };
  const slider = (label, key) => {
    const val = el("span.val", {}, `${st[key]}`);
    return el("label.set-row", {}, el("span.set-label", {}, label),
      el("span.slider", {}, el("input", { type: "range", min: 0, max: 100, step: 10, value: st[key], oninput: (e) => { st[key] = Number(e.target.value); val.textContent = e.target.value; commit(); }, onchange: () => sfx("click") }), val));
  };
  return { toggle, choice, slider };
}

export function settingsScene(game, { from = "title" } = {}) {
  const s = game.save;
  const { toggle, choice, slider } = settingRows(s);

  let clearStep = 0;
  const clearBtn = el("button.btn.red", { onclick: () => {
    if (clearStep === 0) { clearStep = 1; clearBtn.textContent = "再按一次確認清除"; return; }
    if (!confirm("最後確認：清除後無法復原。確定清除存檔？")) { clearStep = 0; clearBtn.textContent = "清除存檔"; return; }
    game.save = resetSave();
    applySettings(game.save.settings);
    game.go("title");
  } }, "清除存檔");

  // 2026-12-01 使用者：設定頁重新排版、分類從上排切換、右上角要有明顯的叉叉
  //   上排：左「設定」、中間分類分頁、右邊大 ✕（設定一改就存好，按 ✕ 回原本的畫面）；下面一次只顯示一個分類
  const row = (label, note, ctrl) => el("div.set-row", {}, el("span.set-label", {}, label, note ? el("small", {}, note) : null), ctrl);
  const TABS = [
    ["sound", "聲音", () => [slider("音樂音量", "music"), slider("音效音量", "sfx"), toggle("全部靜音", "mute")]],
    ["game", "遊戲", () => [choice("數學變魔法演出", "magic", [["full", "完整"], ["short", "簡短"]]), toggle("戰鬥文字放大", "bigText"), toggle("自動朗讀題目", "voice")]],
    ["control", "操作", () => [toggle("左手模式", "lefty", "答案按鈕左右對調")]],
    ["screen", "畫面", () => [toggle("畫面晃動", "shake"), choice("閃光效果", "flash", [["full", "開"], ["soft", "減弱"]]), choice("介面動畫", "motion", [["full", "完整"], ["less", "減少"]]),
      // 全螢幕：Windows 軟體用軟體自己的切換；Android App 本來就全螢幕（不顯示）；網頁用瀏覽器全螢幕
      APP?.toggleFullscreen ? row("全螢幕", null, el("button.btn.small", { onclick: () => { sfx("click"); APP.toggleFullscreen(); } }, "切換全螢幕"))
        : isApp ? null : row("全螢幕", null, el("button.btn.small", { onclick: () => { sfx("click"); enterFullscreen(); } }, "進入全螢幕"))]],
    ["other", "其他", () => [
      row("開場動畫", null, el("button.btn.small", { onclick: () => game.go("opening", { replay: true, back: from }) }, "重看")),
      s.attr ? row("共鳴儀式", "重新測一次你的屬性", el("button.btn.small", { onclick: () => game.go("resonance", { retest: true }) }, "重新做")) : null,
      row("隱私權政策", null, el("button.btn.small", { onclick: () => { sfx("click"); openPrivacy(); } }, "查看")),
      row("清除存檔", "清除後無法復原", clearBtn)]],
  ];
  if (!TABS.some(([t]) => t === lastTab)) lastTab = "sound";
  const tabs = el("div.settabs"), body = el("section.set-group.setbody");
  const draw = (id) => {
    const ix = (x) => TABS.findIndex(([t]) => t === x), dir = Math.sign(ix(id) - ix(lastTab));
    lastTab = id;
    tabs.replaceChildren(...TABS.map(([t, name]) => el(`button.btn.small${t === id ? ".on" : ""}`, { onclick: () => { if (t !== lastTab) { sfx("click"); draw(t); } } }, name)));
    body.replaceChildren(...TABS.find(([t]) => t === id)[2]().filter(Boolean));
    body.scrollTop = 0;
    slideIn(body, dir);
  };
  show(el("div.screen.settings", {},
    el("div.sethead", {},
      el("h2", {}, "設定"), tabs,
      el("button.btn.setclose", { "aria-label": "關閉設定", title: "關閉", onclick: () => { sfx("click"); game.go(from); } }, "✕")),
    body));
  draw(lastTab);
}
let lastTab = "sound";          // 上次看的分類（同一次遊戲裡記住）

// 隱私權政策（2026-11-30 使用者：放在遊戲裡顯示，不要跳出去）：遊戲裡的視窗直接顯示 privacy.html（網頁版、App 都內建這個檔；離線 html 沒有，就顯示正式網站的那一頁）
export function openPrivacy() {
  const src = location.protocol === "file:" ? GAME_URL + "privacy.html" : "privacy.html";
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
  // 標題列：左邊標題、右邊「關閉」（內容區放最大）
  back.append(el("div.panel.cloudmodal.privacy", {},
    el("div.privhead", {}, el("div.ptitle", {}, "隱私權政策"), el("button.btn.gold.small", { onclick: () => { sfx("click"); back.remove(); } }, "關閉")),
    el("iframe.privframe", { src, title: "隱私權政策" })));
  document.querySelector("#app").append(back);
}
