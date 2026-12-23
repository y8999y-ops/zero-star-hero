// 設定畫面（企劃書 3.4）：聲音、遊戲、操作、畫面、其他。從標題和學院地圖都能打開。

import { el, show } from "../ui.js";
import { enterFullscreen } from "../fullscreen.js";
import { writeSave, resetSave } from "../save.js";
import { GAME_URL, isApp, APP } from "../platform.js";
import { applySettings } from "../settings.js";
import { sfx } from "../audio.js";
import { slideIn, reduced } from "../motion.js";
import { fxPrefs, sysReduced } from "../fx-prefs.js";
import { confirmBox } from "../confirm.js";

/** 設定的一列一列（設定頁、戰鬥中的「選項」共用）。onChange：改了之後要做的事（戰鬥要馬上套到畫面） */
export function settingRows(save, onChange = null) {
  const st = save.settings;
  const commit = () => { writeSave(save); applySettings(st); onChange?.(st); };
  // now：現在是哪一個（平常就是存檔裡那個）；note：名稱下面的小字，沒有就空著；on：打開時存什麼
  const toggle = (label, key, { now = () => !!st[key], note = () => "", on = true } = {}) => {
    const small = el("small", {}, note());
    return el("label.set-row", {}, el("span.set-label", {}, label, small),
      el("input.switch", { type: "checkbox", checked: now(), onchange: (e) => { st[key] = e.target.checked ? on : false; commit(); sfx("click"); small.textContent = note(); } }));
  };
  const choice = (label, key, options, { now = () => st[key], note = () => "" } = {}) => {
    const box = el("div.seg"), small = el("small");
    const draw = () => {
      small.textContent = note();
      box.replaceChildren(...options.map(([v, t]) =>
        el(`button.btn.small${now() === v ? ".on" : ""}`, { onclick: () => { st[key] = v; commit(); sfx("click"); draw(); } }, t)));
    };
    draw();
    return el("div.set-row", {}, el("span.set-label", {}, label, small), box);
  };
  const slider = (label, key) => {
    const val = el("span.val", {}, `${st[key]}`);
    return el("label.set-row", {}, el("span.set-label", {}, label),
      el("span.slider", {}, el("input", { type: "range", min: 0, max: 100, step: 10, value: st[key], oninput: (e) => { st[key] = Number(e.target.value); val.textContent = e.target.value; commit(); }, onchange: () => sfx("click") }), val));
  };
  // 這兩個沒選過的人照裝置系統的「減少動態效果」：亮著的是現在真正生效的那一個（2026-12-23）
  const bySys = (key) => () => (st[key] === "auto" && sysReduced() ? "照你裝置的「減少動態效果」" : "");
  const shakeRow = () => toggle("畫面晃動", "shake", { now: () => fxPrefs.shake, note: bySys("shake"), on: "on" });
  const motionRow = () => choice("介面動畫", "motion", [["on", "完整"], ["less", "減少"]], { now: () => (reduced() ? "less" : "on"), note: bySys("motion") });
  return { toggle, choice, slider, shakeRow, motionRow };
}

export function settingsScene(game, { from = "title" } = {}) {
  const s = game.save;
  const { toggle, choice, slider, shakeRow, motionRow } = settingRows(s);

  let clearStep = 0;
  const clearBtn = el("button.btn.red", { onclick: async () => {
    if (clearStep === 0) { clearStep = 1; clearBtn.textContent = "再按一次確認清除"; return; }
    if (!(await confirmBox("清除以後就找不回來了。\n真的要清除存檔嗎？", { title: "最後確認", ok: "清除存檔", cancel: "先不要", danger: true }))) { clearStep = 0; clearBtn.textContent = "清除存檔"; return; }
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
    ["control", "操作", () => [toggle("左手模式", "lefty", { note: () => "答案按鈕左右對調" })]],
    ["screen", "畫面", () => [shakeRow(), choice("閃光效果", "flash", [["full", "開"], ["soft", "減弱"]]), motionRow(),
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
  const tabs = el("div.settabs.ui-tabs"), body = el("section.set-group.setbody");
  const draw = (id) => {
    const ix = (x) => TABS.findIndex(([t]) => t === x), dir = Math.sign(ix(id) - ix(lastTab));
    lastTab = id;
    tabs.replaceChildren(...TABS.map(([t, name]) => el(`button.ui-tab${t === id ? ".on" : ""}`, { onclick: () => { if (t !== lastTab) { sfx("click"); draw(t); } } }, name)));
    body.replaceChildren(...TABS.find(([t]) => t === id)[2]().filter(Boolean));
    body.scrollTop = 0;
    slideIn(body, dir);
  };
  show(el("div.screen.settings", {},
    el("div.sethead", {},
      el("h2", {}, "設定"), tabs,
      el("button.pclose.setclose", { "aria-label": "關閉設定", title: "關閉", onclick: () => { sfx("click"); game.go(from); } }, "✕")),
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
    el("div.privhead", {}, el("div.ptitle", {}, "隱私權政策"), el("button.pclose", { "aria-label": "關閉", onclick: () => { sfx("click"); back.remove(); } }, "✕")),
    el("iframe.privframe", { src, title: "隱私權政策" })));
  document.querySelector("#app").append(back);
}

// 第一次使用要先讀完並同意隱私權政策（2026-12-01 使用者）。同意過記在這台裝置；政策改版（換 PRIVACY_VER）會再問一次。
//   要捲到最下面「同意」才能按（離線版的政策是別的網站、量不到捲動：等 8 秒）；不同意 → 說明要同意才能玩，可以回去看或離開遊戲
const PRIVACY_VER = "2026-12-01", PRIVACY_KEY = "mosu-privacy-ok";
export const privacyAgreed = () => { if (window.__testAgree) return true; try { return localStorage.getItem(PRIVACY_KEY) === PRIVACY_VER; } catch { return true; } };
export function privacyGate(onQuit) {
  if (privacyAgreed() || document.querySelector(".privgate")) return;
  const file = location.protocol === "file:";
  const back = el("div.cloudback.privgate");
  const tip = el("div.privtip", {}, "請把隱私權政策捲到最下面讀完，才能按「同意」。");
  const ok = el("button.btn.gold.small", { disabled: true, onclick: () => {
    if (ok.disabled) return;
    sfx("click");
    try { localStorage.setItem(PRIVACY_KEY, PRIVACY_VER); } catch {}
    back.remove();
  } }, "同意");
  const unlock = () => { if (!ok.disabled) return; ok.disabled = false; tip.textContent = "讀完了！按「同意」就可以開始玩。"; tip.classList.add("done"); };
  const no = el("button.btn.small", { onclick: () => {
    sfx("click");
    headBtns.hidden = tip.hidden = true;
    body.replaceChildren(el("div.privno", {},
      el("p", {}, "要同意隱私權政策才能使用《魔數學院》。"),
      el("p", {}, "政策寫的是遊戲會存哪些資料、怎麼保護、怎麼刪除。不確定的話，可以請爸爸媽媽或老師一起看。"),
      el("div.privbtns", {},
        el("button.btn.gold.small", { onclick: () => { sfx("click"); headBtns.hidden = tip.hidden = false; body.replaceChildren(frame); } }, "回去看"),
        el("button.btn.red.small", { onclick: () => { sfx("click"); onQuit?.(); } }, "離開遊戲"))));
  } }, "不同意");
  const frame = el("iframe.privframe", { src: file ? GAME_URL + "privacy.html" : "privacy.html", title: "隱私權政策" });
  frame.addEventListener("load", () => {
    let win = null;
    try { win = frame.contentWindow; void win.document.body; } catch { win = null; }
    if (!win) { setTimeout(unlock, 8000); return; }                           // 量不到捲動（別的網站）：等一下就能按
    const check = () => { const d = win.document.scrollingElement || win.document.documentElement; if (d.scrollTop + win.innerHeight >= d.scrollHeight - 24) unlock(); };
    win.addEventListener("scroll", check, { passive: true });
    setTimeout(check, 300);
  });
  const body = el("div.privbody", {}, frame), headBtns = el("div.privbtns", {}, no, ok);
  back.append(el("div.panel.cloudmodal.privacy", {},
    el("div.privhead", {}, el("div.ptitle", {}, "使用前請先讀完隱私權政策"), headBtns),
    tip, body));
  document.querySelector("#app").append(back);
}
