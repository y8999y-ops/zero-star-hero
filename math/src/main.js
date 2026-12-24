// 《魔數學院》入口：讀存檔、切換畫面。

import { loadSave, setSaveListener, lastLoadIssue, SAVE_FAIL_EVENT } from "./save.js";
import { initCloud, queueSaveSync } from "./cloud.js";
import { bootOnline, watchOnline, hasPendingUpdate, runUpdate } from "./online.js";
import { autoFullscreen } from "./fullscreen.js";
import { stableViewport } from "./stable-viewport.js";
import { uiScale } from "./ui-scale.js";
import { installUiArt } from "./ui-art.js";
import { applySettings } from "./settings.js";
import { settingsScene, privacyGate, privacyAgreed } from "./scenes/settings.js";
import { quitGame, onBackButton, isApp, api, APP } from "./platform.js";
import { confirmBox } from "./confirm.js";
import { css } from "./inject-css.js";
import { el } from "./ui.js";
import { PAGE_VERSION } from "./online.js";
import { flushCloud } from "./cloud.js";
import { toast } from "./motion.js";
import { titleScene, lookScene, introScene } from "./scenes/intro.js";
import { resonanceScene } from "./scenes/resonance.js";
import { mapScene } from "./scenes/map.js";
import { hubScene } from "./scenes/hub.js";
import { areaScene } from "./scenes/area.js";
import { libraryScene } from "./scenes/library.js";
import { openingStory, ceremonyStory, afterResonanceStory, afterTutorialStory, endingStory } from "./scenes/story.js";
import { academyScene } from "./scenes/academy.js";
import { taskroomScene } from "./scenes/taskroom.js";
import { lessonScene, lessonList } from "./scenes/lesson.js";
import { dexScene } from "./scenes/dex.js";
import { shopScene, applyOutfit } from "./scenes/shop.js";
import { dormScene } from "./scenes/dorm.js";
import { resultScene } from "./scenes/result.js";
import { runBattle } from "./battle/battle.js";
import { battleIn, battleOut } from "./transition.js";
import { titleArt } from "./scenes/title-bg.js";
import { playMusic } from "./music.js";

// 統一轉場（2026-11-25 使用者：所有介面切換都要有統一轉場）：深紫色蓋上、中間轉一個金色魔法陣 → 換畫面 → 打開。
// 進戰鬥、戰鬥結束各有自己的魔法轉場（transition.js），不再疊一層。
const xfade = (() => { const d = document.createElement("div"); d.className = "xfade"; d.innerHTML = '<div class="xmark"></div>'; document.body.append(d); return d; })();
let switching = Promise.resolve(), firstShow = true;
const later = (ms) => new Promise((r) => setTimeout(r, ms));

// 存檔出問題時告訴玩家（第 11 批，2026-12-02）：寫不進去（空間滿、被封鎖）一分鐘最多提示一次；
// 讀檔時存檔壞掉（已經備份）或比程式新（舊版 App）→ 進遊戲後提示一次
let saveFailAt = 0;
globalThis.addEventListener?.(SAVE_FAIL_EVENT, () => {
  if (Date.now() - saveFailAt < 60000) return;
  saveFailAt = Date.now();
  toast("進度沒存到：這台裝置的空間可能滿了。", { ms: 4200 });
});
setTimeout(() => {
  const k = lastLoadIssue();
  if (k === "broken") toast("存檔讀不出來，已經先備份起來，重新開始一份新的。", { ms: 5200 });
  else if (k === "tooNew") toast("這個存檔是新版遊戲存的，請先更新遊戲再玩。", { ms: 5200 });
}, 2500);

const game = {
  save: loadSave(),
  go(scene, arg = {}) {
    if (firstShow || scene === "battle") { firstShow = false; return this.show(scene, arg); }
    if (scene === "title" && hasPendingUpdate()) return this.show(scene, arg);                                   // 有新版本、回標題就要更新：直接換成更新畫面（標題那張背景），不蓋紫色的轉場
    if (scene === "title" && document.querySelector("#app > .screen.title")) return this.show(scene, arg);      // 已經在標題頁（登入、登出）：直接更新，不蓋轉場
    switching = switching.then(async () => {
      xfade.classList.add("on"); await later(230);
      try { this.show(scene, arg); } catch (e) { crash(e, scene); }
      await later(90); xfade.classList.remove("on");
    });
    return switching;
  },
  // 換畫面都會把 #app 整個換掉：還沒同意隱私權政策就每次換完補上同意視窗（第一次使用一定要先同意，2026-12-01）
  show(scene, arg = {}) {
    try { this.leaveHook?.(); } catch (e) { console.error(e); }   // 上一個畫面要收尾的話（戰鬥停掉繪圖迴圈）
    this.leaveHook = null;
    this.scene = scene; this.backHook = null;          // 返回鍵：這個畫面要自己處理返回的話（戰鬥），進畫面後再掛上 backHook
    let r;
    try { r = this.showScene(scene, arg); } catch (e) { crash(e, scene); return; }
    if (r?.catch) r = r.catch((e) => crash(e, scene));
    if (!privacyAgreed()) setTimeout(() => privacyGate(async () => { if (!(await quitGame())) toast("請直接關掉這個分頁。"); }), 0);
    return r;
  },
  showScene(scene, arg = {}) {
    const s = this.save;
    // 還沒選外觀或屬性就先補完入學流程
    // 入學流程：開場動畫（選外觀）→ 學院全景，點共鳴之井（還沒有屬性也能點）→ 共鳴儀式 → 第一場戰鬥
    // 玩到一半發現新版本：回到標題頁時更新（線上遊戲基礎，online.js）
    if (scene === "title" && hasPendingUpdate()) { runUpdate(); return; }
    if (scene === "map" && !s.look) scene = "opening";
    if (scene === "map" && s.attr && !s.seenIntro) scene = "afterResonance";
    // 背景音樂：照畫面換（同一首不重來）
    const MUSIC = { title: "title", look: "title", intro: "title", opening: "title", settings: null, resonance: "library", afterResonance: "area", ceremony: "hub",
      map: "hub", academy: "hub", taskroom: "hub", shop: "hub", dorm: "hub", library: "library", lesson: "library", lessons: "library", dex: "library", menu: "hub",
      area: "area", ending: "ending", battle: arg.mode === "boss" ? "boss" : "battle" };
    if (scene in MUSIC && MUSIC[scene] !== null) playMusic(MUSIC[scene]);
    switch (scene) {
      case "title": return titleScene(this);
      case "look": return lookScene(this);
      case "intro": return introScene(this, arg);
      case "settings": return settingsScene(this, arg);
      case "resonance": return resonanceScene(this, arg);
      case "afterResonance": return afterResonanceStory(this);   // 劇情動畫：無解之書爆開、頁頁登場
      case "map": {                                       // 學院全景（2026-11-25 起沒有大地圖，改成點選）；從區域進去打的戰鬥打完回到區域
        const back = s.returnTo; s.returnTo = null;
        if (back?.scene === "area" && !arg.from) return areaScene(this, { grade: back.grade });
        if (back?.scene === "academy" && !arg.from) return academyScene(this, { academy: back.academy });
        return hubScene(this, arg);
      }
      case "area": return areaScene(this, arg);           // 受污染的區域（三群墨水怪＋王）
      case "opening": return openingStory(this, arg);     // 開場動畫＋選外觀（劇情動畫）
      case "ceremony": return ceremonyStory(this);         // 入學典禮（劇情動畫）
      case "taskroom": return taskroomScene(this, arg);   // 任務練習：自由練一塊操作板
      case "academy": return academyScene(this, arg);     // 學院裡面：兩種數學魔法的練習
      case "lesson": return lessonScene(this, arg);       // 圖書館・魔法教室（一種魔法）
      case "lessons": return lessonList(this);            // 圖書館・魔法教室（清單）
      case "ending": return endingStory(this);            // 結局（最終戰打完）
      case "dex": return dexScene(this);                  // 墨水圖鑑
      case "shop": return shopScene(this, arg);           // 學院商店
      case "dorm": return dormScene(this);                // 宿舍・你的房間
      case "library": return libraryScene(this);         // 千頁圖書館・大廳
      case "menu": return mapScene(this);                // 學院選單（所有區域、錯題本、成長日記）
      case "battle": {
        // 魔法轉場（對應玩家屬性）：全蓋住時建立戰鬥畫面；打完再轉場到結算
        //   出錯時（runBattle 丟例外）：先讓轉場打開（不然會一直停在載入），再顯示「哎呀，出了一點問題」
        const end = (r) => battleOut(s.attr, () => { this.scene = "result"; this.backHook = null; try { return r.mode === "tutorial" ? afterTutorialStory(this, r) : resultScene(this, r); } catch (e) { crash(e, "result"); } });
        return battleIn(s.attr, () => new Promise((ready) => {
          let opened = false; const ready1 = () => { if (!opened) { opened = true; ready(); } };
          try { runBattle(this, arg.grade ?? "g1", arg.mode, arg.stage ?? 0, end, ready1, arg.practice ?? null).catch((e) => { ready1(); crash(e, "battle"); }); }
          catch (e) { ready1(); crash(e, "battle"); }
        }), { boss: arg.mode === "boss" });
      }
    }
  },
};

// ── 出錯了不卡住（2026-12-02 第 11 批，盤點一-4）──
// 任何地方丟出沒接到的錯誤：畫面上出現遊戲自己的小視窗（回大廳／重新整理），同時回報到後台（/api/client-error，營運頁看得到）。
// 主控台照常印出（開發時看得到）。網路斷線、使用者取消這類不是程式錯誤的，不跳視窗也不回報。
css("crash", `.crashback { position: fixed; inset: 0; z-index: 98; background: rgba(11, 8, 24, .8); display: grid; place-items: center; padding: 16px; }
.crashbox { width: min(88%, 380px); display: flex; flex-direction: column; gap: 12px; align-items: center; text-align: center; padding: 18px 18px 14px; background: var(--panel, #241c3d); border: 2px solid var(--gold, #f2c24a); border-radius: 10px; }
.crashbox .ptitle { font-size: 20px; }
.crashtext { font-size: 15px; line-height: 1.6; color: #fff6dc; }
.crashbtns { display: flex; gap: 12px; justify-content: center; }
.crashbtns .btn { min-width: 120px; min-height: 44px; }`);
const IGNORE = /ResizeObserver loop|Failed to fetch|NetworkError|Load failed|network error|AbortError|The user aborted|cancelled|NotAllowedError|play\(\) request was interrupted|^Script error\.?$/i;
const errText = (e) => (e && (e.message || e.reason?.message)) || String(e ?? "");
let crashShown = false;
/** 出錯：印出來、回報、顯示小視窗（同一時間只有一個） */
function crash(e, scene = game.scene) {
  console.error(e);
  const msg = errText(e);
  if (IGNORE.test(msg) || e?.name === "AbortError") return;
  reportError(e, scene);
  showCrash();
}
function showCrash() {
  if (crashShown) return;
  crashShown = true;
  document.querySelector(".xfade")?.classList.remove("on");
  document.querySelectorAll(".transition").forEach((c) => c.remove());       // 轉場停在一半：拿掉，不然蓋住畫面
  const back = el("div.crashback", {}, el("div.panel.cloudmodal.crashbox", {},
    el("div.ptitle", {}, "哎呀，出了一點問題"),
    el("div.crashtext", {}, "別擔心，之前的進度都還在。\n按「回大廳」就能繼續玩。"),
    el("div.crashbtns", {},
      el("button.btn", { onclick: () => location.reload() }, "重新整理"),
      el("button.btn.gold", { onclick: () => { back.remove(); crashShown = false; try { const s = game.save; game.go(s?.look ? "map" : "title", { from: "menu" }); } catch (err) { console.error(err); location.reload(); } } }, "回大廳"))));
  back.querySelector(".crashtext").style.whiteSpace = "pre-line";
  document.body.append(back);
}
window.__crash = crash;   // 開發用：測錯誤視窗

// 錯誤回報：每台裝置每分鐘最多 5 筆（同一個錯誤一分鐘只送一次）；離線、送不出去就算了
const ERR_KEY = "mosu.errlog";
function reportError(e, scene) {
  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const now = Date.now(), msg = errText(e).slice(0, 500);
    let log = [];
    try { log = JSON.parse(localStorage.getItem(ERR_KEY) || "[]").filter((x) => now - x.t < 60000); } catch {}
    if (log.length >= 5 || log.some((x) => x.m === msg)) return;
    log.push({ t: now, m: msg });
    try { localStorage.setItem(ERR_KEY, JSON.stringify(log)); } catch {}
    const body = { msg, stack: String(e?.stack ?? e?.reason?.stack ?? "").slice(0, 4000), scene: String(scene ?? ""), ver: PAGE_VERSION, platform: APP?.platform ?? "web", ua: navigator.userAgent.slice(0, 300) };
    fetch(api("/api/client-error"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
  } catch {}
}
addEventListener("error", (ev) => {
  if (ev.target && ev.target !== window) return;          // 圖片、音效載入失敗（不是程式錯誤）
  crash(ev.error ?? ev.message);
});
addEventListener("unhandledrejection", (ev) => crash(ev.reason));

// ── 返回鍵（Android）、Esc（電腦）、瀏覽器的上一頁（2026-12-02 第 11 批，盤點一-6）──
// 1. 有視窗、面板：關掉最上面那一個（按它自己的 ✕／關閉／取消，跟手指點一樣）
// 2. 對話在跑：不動（對話選項裡有「離開」「先不要」的話選它）
// 3. 戰鬥中：問「要離開戰鬥嗎？」（battle.js 掛 game.backHook）
// 4. 其他畫面：按畫面自己的「回…」「離開…」鈕；大廳、標題才問要不要離開遊戲
const CLOSE_WORDS = /^(✕|關閉|取消|繼續戰鬥|先不要|不要|算了|離開|返回)$/;
const BACK_WORDS = /^(回(?!流|標題)|離開|完成$)/;
// 看得到：不能用 offsetParent（position: fixed 的視窗底 .cloudback、選單永遠是 null，會被當成看不到）
const onScreen = (n) => !!n && n.isConnected && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== "hidden";
const visible = (b) => b && !b.disabled && !b.hidden && onScreen(b);
const btnText = (b) => b.textContent.trim();
let backBusy = false;
async function goBack() {
  if (backBusy) return true;
  backBusy = true;
  try { return await backStep(); } catch (e) { console.error(e); return true; } finally { backBusy = false; }
}
async function backStep() {
  const app = document.querySelector("#app");
  if (!app || document.querySelector(".xfade.on, .transition")) return true;         // 正在換畫面
  if (document.querySelector(".crashback, .cfmback")) { document.querySelector(".cfmback")?.click(); return true; }   // 確認框：當成取消
  if (document.querySelector(".privgate")) return true;                               // 隱私權同意：一定要選
  // 1. 最上面的視窗、面板
  const layers = [...app.querySelectorAll(".cloudback, .panel:not(.cloudmodal), .explain")].filter(onScreen);
  const top = layers[layers.length - 1];
  if (top) {
    const btns = [...top.querySelectorAll("button")].filter(visible);
    const x = btns.find((b) => /^關閉/.test(b.getAttribute("aria-label") ?? "") || b.matches(".setclose, .pclose")) ?? btns.find((b) => CLOSE_WORDS.test(btnText(b)));
    if (x) x.click();
    else if (top.matches(".cloudback")) top.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return true;
  }
  // 2. 對話
  const talk = app.querySelector(".talk, .dialog");
  if (talk) { [...talk.querySelectorAll(".choices button")].filter(visible).find((b) => /^(離開|先不要|不要|算了|取消)$/.test(btnText(b)))?.click(); return true; }
  // 3. 畫面自己處理（戰鬥）
  if (game.backHook) { await game.backHook(); return true; }
  const scr = app.querySelector(":scope > .screen");
  if (!scr) return true;
  // 劇情、開場、共鳴儀式、選外觀：不能跳出去（要走完）
  if (scr.matches(".csscr, .story, .openingscr, .look, .boot")) return true;
  // 4. 大廳、標題：問要不要離開遊戲
  if (scr.matches(".title, .hubscr")) {
    const quitBtn = scr.matches(".title") && [...scr.querySelectorAll("button")].find((b) => visible(b) && /退出/.test(btnText(b)));
    if (quitBtn) { quitBtn.click(); return true; }
    if (await confirmBox("要離開遊戲嗎？", { ok: "離開", cancel: "繼續玩", danger: true })) {
      await Promise.race([flushCloud(true).catch(() => {}), later(600)]);
      if (!(await quitGame()) && !leaveSite()) toast("請直接關掉這個分頁。");
    }
    return true;
  }
  if (scr.matches(".settings")) { scr.querySelector(".setclose")?.click(); return true; }
  const own = [...scr.querySelectorAll("button")].filter(visible).find((b) => BACK_WORDS.test(btnText(b)));
  if (own) { own.click(); return true; }
  if (scr.matches(".result")) return true;        // 結算只有「繼續」（最終戰接結局）：不能跳過
  game.go("map", { from: "menu" });               // 找不到自己的返回鈕：回大廳
  return true;
}
window.mosuBack = goBack;      // 外殼（或測試）可以直接呼叫
const nativeBack = onBackButton(goBack);
// 電腦：Esc（確認框自己會接 Esc，這裡不重複）
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.repeat) return;
  if (document.querySelector(".cfmback")) return;
  if (e.target?.matches?.("input, textarea")) e.target.blur();
  e.preventDefault();
  setTimeout(goBack, 0);          // 等這個 Esc 傳完再處理：不然剛打開的確認框也會收到同一個 Esc、馬上關掉
}, true);
function onPop() { history.pushState({ mosu: 1 }, ""); goBack(); }
/** 網頁版確定要離開：拿掉攔截，退回進遊戲之前的那一頁（沒有上一頁就回傳 false，請他自己關分頁） */
function leaveSite() {
  if (isApp || history.length <= 2) return false;
  removeEventListener("popstate", onPop);
  history.go(-2);
  return true;
}
// 網頁版（和舊的 TWA 外殼）：先放一層假的「上一頁」，按返回只會退到這一層 → 我們處理完再放回去，不會真的離開網站
if (!nativeBack && !isApp && typeof history !== "undefined" && history.pushState) {
  try {
    if (!history.state?.mosu) history.pushState({ mosu: 1 }, "");     // 重新整理後 state 還在：不要再疊一層（不然「離開」退兩頁會退回遊戲自己）
    addEventListener("popstate", onPop);
  } catch {}
}

setSaveListener(queueSaveSync);
installUiArt();                   // 像素外框、按鈕（變成 CSS 變數）
applySettings(game.save.settings);
applyOutfit(game.save);           // 商店買的帽子、斗篷
stableViewport();                 // 叫出系統列時畫面不亂跳（2026-11-30）
uiScale();                        // 大螢幕介面等比例放大（2026-11-30）
autoFullscreen();
window.__game = game;   // 開發用：在主控台看存檔
// 先問伺服器（版本、維護、公告、數值）→ 標題頁 → 雲端登入（2026-11-30 第 2 批）
// 啟動時先載好的圖：標題頁背景（title-bg.js）、學院大廳的地板和天空的雲、花園的戰鬥背景（跑條跟著走）
const PRELOAD = ["assets/hub/floor.png", ...["hi", "big", "far-town", "mid", "near-town", "near"].map((n) => `assets/hub/sky/${n}.png`), "assets/battle-hd/garden/back.png", "assets/battle-hd/garden/mid.png", "assets/battle-hd/garden/ground.png"];
const preload = async (onProgress) => {
  let n = 0;
  const one = (src) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = () => { onProgress(++n / (PRELOAD.length + 1)); r(); }; im.src = src; });
  await Promise.all([...PRELOAD.map(one), titleArt().then(() => onProgress(++n / (PRELOAD.length + 1)))]);
};
bootOnline(game, { preload }).then(() => {
  game.go("title");
  watchOnline();
  initCloud(game).then(() => {
    // 掃碼或記住登入載入雲端存檔後，若還停在標題頁就刷新按鈕狀態
    if (document.querySelector("#app > .screen.title")) game.show("title");
  });
});
