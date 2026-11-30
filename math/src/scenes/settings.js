// 設定畫面（企劃書 3.4）：聲音、遊戲、操作、畫面、其他。從標題和學院地圖都能打開。

import { el, show } from "../ui.js";
import { enterFullscreen } from "../fullscreen.js";
import { writeSave, resetSave } from "../save.js";
import { GAME_URL } from "../platform.js";
import { applySettings } from "../settings.js";
import { sfx } from "../audio.js";

export function settingsScene(game, { from = "title" } = {}) {
  const s = game.save, st = s.settings;
  const save = () => { writeSave(s); applySettings(st); };

  const toggle = (label, key, note) => el("label.set-row", {},
    el("span.set-label", {}, label, note ? el("small", {}, note) : null),
    el("input.switch", { type: "checkbox", checked: !!st[key], onchange: (e) => { st[key] = e.target.checked; save(); sfx("click"); } }));

  const choice = (label, key, options) => {
    const box = el("div.seg");
    const draw = () => box.replaceChildren(...options.map(([v, t]) =>
      el(`button.btn.small${st[key] === v ? ".on" : ""}`, { onclick: () => { st[key] = v; save(); sfx("click"); draw(); } }, t)));
    draw();
    return el("div.set-row", {}, el("span.set-label", {}, label), box);
  };

  const slider = (label, key) => {
    const val = el("span.val", {}, `${st[key]}`);
    return el("label.set-row", {}, el("span.set-label", {}, label),
      el("span.slider", {}, el("input", { type: "range", min: 0, max: 100, step: 10, value: st[key], oninput: (e) => { st[key] = Number(e.target.value); val.textContent = e.target.value; save(); }, onchange: () => sfx("click") }), val));
  };

  const group = (title, ...rows) => el("section.set-group", {}, el("h3", {}, title), ...rows);

  let clearStep = 0;
  const clearBtn = el("button.btn.red", { onclick: () => {
    if (clearStep === 0) { clearStep = 1; clearBtn.textContent = "再按一次確認清除"; return; }
    if (!confirm("最後確認：清除後無法復原。確定清除存檔？")) { clearStep = 0; clearBtn.textContent = "清除存檔"; return; }
    game.save = resetSave();
    applySettings(game.save.settings);
    game.go("title");
  } }, "清除存檔");

  show(el("div.screen.settings", {},
    el("h2", {}, "設定"),
    group("聲音",
      slider("音樂音量", "music"),
      slider("音效音量", "sfx"),
      toggle("全部靜音", "mute")),
    group("遊戲",
      choice("數學變魔法演出", "magic", [["full", "完整"], ["short", "簡短"]]),
      toggle("戰鬥文字放大", "bigText"),
      toggle("自動朗讀題目", "voice")),
    group("操作",
      toggle("左手模式", "lefty")),
    group("畫面",
      toggle("畫面晃動", "shake"),
      choice("閃光效果", "flash", [["full", "開"], ["soft", "減弱"]]),
      choice("介面動畫", "motion", [["full", "完整"], ["less", "減少"]]),
      el("button.btn", { onclick: () => enterFullscreen() }, "進入全螢幕")),
    group("其他",
      el("button.btn", { onclick: () => game.go("opening", { replay: true, back: from }) }, "重看開場動畫"),
      s.attr ? el("button.btn", { onclick: () => game.go("resonance", { retest: true }) }, "重新做共鳴儀式") : null,
      clearBtn,
      // 隱私權政策（2026-11-30）：App 版、離線版用系統瀏覽器開正式網站的那一頁
      el("button.btn", { onclick: () => { sfx("click"); openPrivacy(); } }, "隱私權政策")),
    el("button.btn.gold.big", { onclick: () => { sfx("click"); game.go(from); } }, "完成"),
  ));
}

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
