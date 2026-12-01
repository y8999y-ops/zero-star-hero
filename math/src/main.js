// 《魔數學院》入口：讀存檔、切換畫面。

import { loadSave, setSaveListener } from "./save.js";
import { initCloud, queueSaveSync } from "./cloud.js";
import { bootOnline, watchOnline, hasPendingUpdate, runUpdate } from "./online.js";
import { autoFullscreen } from "./fullscreen.js";
import { stableViewport } from "./stable-viewport.js";
import { uiScale } from "./ui-scale.js";
import { installUiArt } from "./ui-art.js";
import { applySettings } from "./settings.js";
import { settingsScene, privacyGate, privacyAgreed } from "./scenes/settings.js";
import { quitGame } from "./platform.js";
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
import { loadAreaArt } from "./battle/areaart.js";
import { playMusic } from "./music.js";

// 統一轉場（2026-11-25 使用者：所有介面切換都要有統一轉場）：深紫色蓋上、中間轉一個金色魔法陣 → 換畫面 → 打開。
// 進戰鬥、戰鬥結束各有自己的魔法轉場（transition.js），不再疊一層。
const xfade = (() => { const d = document.createElement("div"); d.className = "xfade"; d.innerHTML = '<div class="xmark"></div>'; document.body.append(d); return d; })();
let switching = Promise.resolve(), firstShow = true;
const later = (ms) => new Promise((r) => setTimeout(r, ms));

const game = {
  save: loadSave(),
  go(scene, arg = {}) {
    if (firstShow || scene === "battle") { firstShow = false; return this.show(scene, arg); }
    if (scene === "title" && hasPendingUpdate()) return this.show(scene, arg);                                   // 有新版本、回標題就要更新：直接換成更新畫面（標題那張背景），不蓋紫色的轉場
    if (scene === "title" && document.querySelector("#app > .screen.title")) return this.show(scene, arg);      // 已經在標題頁（登入、登出）：直接更新，不蓋轉場
    switching = switching.then(async () => {
      xfade.classList.add("on"); await later(230);
      try { this.show(scene, arg); } catch (e) { console.error(e); }
      await later(90); xfade.classList.remove("on");
    });
    return switching;
  },
  // 換畫面都會把 #app 整個換掉：還沒同意隱私權政策就每次換完補上同意視窗（第一次使用一定要先同意，2026-12-01）
  show(scene, arg = {}) {
    const r = this.showScene(scene, arg);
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
        const end = (r) => battleOut(s.attr, () => (r.mode === "tutorial" ? afterTutorialStory(this, r) : resultScene(this, r)));
        return battleIn(s.attr, () => new Promise((ready) => runBattle(this, arg.grade ?? "g1", arg.mode, arg.stage ?? 0, end, ready, arg.practice ?? null)), { boss: arg.mode === "boss" });
      }
    }
  },
};

setSaveListener(queueSaveSync);
installUiArt();                   // 像素外框、按鈕（變成 CSS 變數）
applySettings(game.save.settings);
applyOutfit(game.save);           // 商店買的帽子、斗篷
stableViewport();                 // 叫出系統列時畫面不亂跳（2026-11-30）
uiScale();                        // 大螢幕介面等比例放大（2026-11-30）
autoFullscreen();
window.__game = game;   // 開發用：在主控台看存檔
// 先問伺服器（版本、維護、公告、數值）→ 標題頁 → 雲端登入（2026-11-30 第 2 批）
// 啟動時先載好的圖：標題頁背景（星芽花園）、學院大廳的大圖（跑條跟著走）
const PRELOAD = ["assets/hub/floor.jpg", "assets/battle-hd/garden/back.jpg", "assets/battle-hd/garden/mid.png", "assets/battle-hd/garden/ground.png"];
const preload = async (onProgress) => {
  let n = 0;
  const one = (src) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = () => { onProgress(++n / (PRELOAD.length + 1)); r(); }; im.src = src; });
  await Promise.all([...PRELOAD.map(one), loadAreaArt("g1").then(() => onProgress(++n / (PRELOAD.length + 1)))]);
};
bootOnline(game, { preload }).then(() => {
  game.go("title");
  watchOnline();
  initCloud(game).then(() => {
    // 掃碼或記住登入載入雲端存檔後，若還停在標題頁就刷新按鈕狀態
    if (document.querySelector("#app > .screen.title")) game.show("title");
  });
});
