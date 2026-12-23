// 線上遊戲基礎（2026-11-30 第 2 批，企劃書 12b）：像一般線上手遊，每次進遊戲先問伺服器
//   1. 最新版本是多少 → 不一樣就「下載更新中 xx%」→ 換成新版本（更新程式：tools/sw-template.js）
//   2. 維護中嗎 → 學生看到「伺服器維護中」；老師登入可以照玩
//   3. 公告 → 標題頁跳一次，之後在「公告」按鈕看
//   4. 數值調整 → 套到 src/balance.js（不用改版就能調平衡）
// 沒有後台（GitHub Pages 靜態版、離線版 html、連不上）就照舊直接玩。

import { toast, slideIn } from "./motion.js";
import { sharedTitleBg } from "./scenes/title-bg.js";
import { el, show } from "./ui.js";
import { sfx } from "./audio.js";
import { applyBalance, BALANCE } from "./balance.js";
import { applyTaskPool } from "./tasks/meta.js";
import { isTeacher, openLoginModal, onSyncInfo } from "./cloud.js";
import { api, isApp, APP } from "./platform.js";
import { CHANGELOG } from "./changelog.js";
import { loadingBar } from "./loading.js";

/** 這個畫面是哪一版（打包時寫進 index.html；本地開發＝"dev"） */
export const PAGE_VERSION = document.querySelector('meta[name="mosu-version"]')?.getAttribute("content") ?? "dev";
const SEEN_NOTICE = "mosu-notice-seen";
// App 外殼（2026-11-30 第 4 批）：Android／Windows App 打開時網址帶 ?app=android&shell=1 → 記住，後台可以要求最低版本
const SHELL = (() => {
  if (APP) return { app: APP.platform, shell: Number(APP.shell) || 1 };        // 純軟體版（遊戲內建在 App 裡）
  try {
    const q = new URLSearchParams(location.search), app = q.get("app"), shell = Number(q.get("shell"));
    if (app) sessionStorage.setItem("mosu-shell", JSON.stringify({ app, shell }));
    return JSON.parse(sessionStorage.getItem("mosu-shell") || "null");
  } catch { return null; }
})();
export const shellInfo = () => SHELL;
const RELOADED = "mosu-update-reloaded";

let info = null, lastCheck = 0, pendingUpdate = false;
export const onlineInfo = () => info;
export const hasPendingUpdate = () => pendingUpdate;

/** 離線中（App 版或正式網站連不上伺服器）：標題頁顯示「離線中」 */
let offline = false;
export const isOffline = () => offline;
async function fetchVersion() {
  if (navigator.onLine === false) return null;                     // 沒網路：不用等
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch(api("/api/version"), { cache: "no-store", signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const d = await r.json();
    return d?.ok ? d : null;
  } catch { return null; }
}
/** 後台給的數值表先檢查（2026-12-02）：只收 balance.js 有的欄位、型別要一樣，壞掉的欄位丟掉 */
export function safeBalance(patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return null;
  const kind = (v) => (Array.isArray(v) ? "arr" : v === null ? "null" : typeof v);
  const okLeaf = (v) => (typeof v === "number" && Number.isFinite(v)) || typeof v === "boolean" || typeof v === "string";
  const okDeep = (v, d = 0) => d < 4 && (okLeaf(v) || (Array.isArray(v) ? v.every((x) => okLeaf(x)) : v && typeof v === "object" && Object.values(v).every((x) => okDeep(x, d + 1))));
  /** @type {Record<string, any>} */
  const out = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in BALANCE)) continue;
    const cur = /** @type {any} */ (BALANCE)[k];
    if (kind(cur) !== kind(v)) continue;
    if (kind(v) === "number" && !Number.isFinite(v)) continue;
    if (!okDeep(v)) continue;
    out[k] = v;
  }
  return out;
}
const useBalance = (b) => applyBalance(safeBalance(b));

const newer = (d) => !!d && PAGE_VERSION !== "dev" && d.version !== "dev" && d.version !== PAGE_VERSION;

// ── 啟動畫面（2026-11-30 使用者：開啟時要有好看的跑條與小提示） ──
//   2026-12-01 使用者：下載更新和載入中用同一個畫面、不要跳 → 直接接手 index.html 一打開的那個畫面（#preboot）：
//   雲海、標題字都留著繼續動，只把「不知道進度」的條換成真的進度條（小提示也接著原本那則）
function bootScreen() {
  const pre = document.getElementById("preboot");
  const bar = loadingBar({ label: "連線中…", firstTip: pre?.querySelector("#pretip")?.textContent });
  let root, box;
  const bg = sharedTitleBg().cv;                                   // 跟標題頁同一張畫布：換畫面時背景不會重來
  if (pre) {
    pre.removeAttribute("id");
    box = pre.querySelector(".bootpanel");
    box.querySelector(".loader")?.replaceWith(bar.el);
    const old = pre.querySelector("canvas.titlebg"); if (old !== bg) { if (old) old.replaceWith(bg); else pre.prepend(bg); }
    root = pre;
  } else {
    box = el("div.bootpanel", {}, el("div.logo", {}, el("span.l1", {}, "魔數"), el("span.l2", {}, "學院")), bar.el);
    root = el("div.screen.boot", {}, bg, box);
  }
  return {
    root, box, bar,
    say(t) { bar.label(t); },
    progress(k) { bar.set(k); },
  };
}

/** 遊戲開始前跑一次。回傳時就可以進標題頁 */
export async function bootOnline(game, { preload } = {}) {
  bootGame = game;
  const scr = bootScreen();
  show(scr.root);
  scr.progress(0.1);
  info = await fetchVersion();
  scr.progress(0.35);
  lastCheck = Date.now();
  offline = !info && (isApp || /workers\.dev$/.test(location.hostname));
  if (!info) return finishBoot(scr, preload);          // 沒有後台（或離線）：照舊玩
  useBalance(info.balance); applyTaskPool(info.taskPool);          // 數值調整、老師選的操作板
  registerUpdater();
  if (isApp && !APP.applyUpdate) import("./app-update.js").then((m) => m.cleanOld(PAGE_VERSION)).catch(() => {});   // Android：刪掉舊版本的資料夾
  if (SHELL && Number(info.minShell?.[SHELL.app] ?? 0) > SHELL.shell) await shellTooOld(scr);
  if (info.maintenance?.on && !isTeacher()) await maintenance(scr, game);
  if (newer(info)) await (isApp ? runAppUpdate(scr, info.version) : runUpdate(scr, info.version));
  await finishBoot(scr, preload);
}

/** 最後一步：先把標題頁要用的圖載好（跑條走到滿），再進標題 */
async function finishBoot(scr, preload) {
  scr.say("準備學院中…");
  scr.progress(0.5);
  try { await Promise.race([preload?.((k) => scr.progress(0.5 + k * 0.45)), new Promise((r) => setTimeout(r, 6000))]); } catch {}
  scr.say("準備好了！");
  await scr.bar.done();
  scr.bar.stop();
}

// ── 純軟體版的更新（2026-11-30）：下載改過的檔案存進 App 裡 → 重新載入就是新版本 ──
async function runAppUpdate(scr, target) {
  try { if (sessionStorage.getItem(RELOADED) === target) return; sessionStorage.setItem(RELOADED, target); } catch {}
  const apply = APP.applyUpdate ?? (await import("./app-update.js")).applyUpdate;
  scr.say("發現新版本，下載更新中…");
  scr.progress(0);
  try {
    await apply(target, (p) => { scr.progress(p.done / p.total); scr.say("下載更新中…"); });
    scr.say("更新完成！");
    location.reload();
    await new Promise(() => {});
  } catch (e) {
    console.warn("更新失敗", e);
    scr.say("更新失敗，先用目前的版本玩。");
    await new Promise((r) => setTimeout(r, 1500));
  }
}

// ── App 外殼太舊：請去更新 App（網頁版不會遇到） ──
async function shellTooOld(scr) {
  const url = info.minShell?.[`${SHELL.app}Url`];
  scr.box.replaceChildren(
    el("div.ptitle", {}, "請更新 App"),
    el("div.bootmsg", {}, "這個版本的 App 太舊了，請先更新再玩。"),
    url ? el("div.cloudbtns", {}, el("a.btn.gold", { href: url, target: "_blank", rel: "noopener" }, "前往更新")) : null);
  await new Promise(() => {});
}

// ── 維護中 ──
async function maintenance(scr, game) {
  for (;;) {
    scr.box.replaceChildren(
      el("div.ptitle", {}, "伺服器維護中"),
      el("div.bootmsg", {}, info.maintenance.message || "正在更新遊戲，請稍後再來。"),
      el("div.cloudbtns", {},
        el("button.btn.gold", { "data-act": "retry" }, "重新檢查"),
        el("button.btn", { "data-act": "teacher" }, "老師登入")));
    const act = await new Promise((res) => scr.box.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) res(b.dataset.act); }, { once: false }));
    sfx("click");
    if (act === "teacher") {
      await new Promise((res) => openLoginModal(game, () => res()));
      if (isTeacher()) return;
      continue;
    }
    scr.box.replaceChildren(el("div.bootmsg", {}, "檢查中…"));
    info = (await fetchVersion()) ?? info;
    if (!info.maintenance?.on) return;
  }
}

// ── 更新 ──
let reg = null, updating = false;
function registerUpdater() {
  if (!("serviceWorker" in navigator) || PAGE_VERSION === "dev" || isApp) return;     // App 版有自己的更新（下載更新包）
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => (reg = r)).catch(() => {});
  // 新的更新程式裝好會自己換上（2026-11-30）：玩到一半換上的話，回標題頁時重新載入，避免新舊檔案混在一起
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !updating) pendingUpdate = true; });
}

/** 換成新版本：更新程式下載新檔案（顯示進度）→ 重新載入。重新載入過一次還是舊的就先照玩，不會一直重新整理 */
export async function runUpdate(scr = null, target = info?.version) {
  if (isApp) { if (!scr) { scr = bootScreen(); show(scr.root); } return runAppUpdate(scr, target); }
  try { if (sessionStorage.getItem(RELOADED) === target) return; sessionStorage.setItem(RELOADED, target); } catch {}
  updating = true;
  if (!scr) { scr = bootScreen(); show(scr.root); }
  scr.say("發現新版本，下載更新中…");
  scr.progress(0);
  const reload = () => location.reload();
  if (!("serviceWorker" in navigator)) return reload();
  const r = reg ?? (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => null));
  if (!r) return reload();
  let ok = true;
  await new Promise((done) => {
    const fail = setTimeout(done, 90_000);                       // 太久就直接重新載入
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data?.type === "mosu-progress" && e.data.version === target) { scr.progress(e.data.done / e.data.total); scr.say("下載更新中…"); }
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(fail); done(); });
    const watch = (w) => w && w.addEventListener("statechange", () => {
      if (w.state === "installed") w.postMessage({ type: "mosu-skip" });
      if (w.state === "redundant") { ok = false; clearTimeout(fail); done(); }           // 網站剛換版本、還拿不到新檔案（sw.js）：先玩原本的，下次打開再更新
    });
    r.addEventListener("updatefound", () => watch(r.installing));
    if (r.waiting) r.waiting.postMessage({ type: "mosu-skip" });
    watch(r.installing);
    // 網站剛換版本時，問到的可能還是舊的更新程式：每 5 秒再問一次，不要一直乾等（2026-12-23）
    const ask = () => r.update().then(() => { if (updating && !r.installing && !r.waiting) setTimeout(ask, 5000); }).catch(() => { clearTimeout(fail); done(); });
    ask();
  });
  scr.say(ok ? "更新完成！" : "先用目前的版本玩。");
  reload();
  await new Promise(() => {});
}

/** 玩到一半回到遊戲（切回 App、切回分頁）：隔 5 分鐘以上就再問一次；有新版本＝回標題頁時更新 */
export function watchOnline() {
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || Date.now() - lastCheck < 5 * 60_000) return;
    lastCheck = Date.now();
    const d = await fetchVersion();
    if (!d) return;
    offline = false;
    info = d; useBalance(d.balance); applyTaskPool(d.taskPool);
    if (newer(d) && !pendingUpdate) { pendingUpdate = true; toast("有新版本，回到標題頁就會自動更新", { ms: 4000 }); }
    setMaintenance(d.maintenance);
  });
  // 維護狀態也跟著同步回來（2026-12-02 第 11 批）：畫面一直開著的學生也收得到
  onSyncInfo((d) => {
    if (d && d.maintenance) setMaintenance(d.maintenance);
    // 雲端的存檔比這台的程式新：這台的進度沒有蓋上去（伺服器回 saveKept）→ 提醒更新，一次就好
    if (d?.saveKept && !oldAppWarned) { oldAppWarned = true; toast("這台的遊戲版本比較舊，進度沒有上傳。請先更新遊戲。", { ms: 6000 }); }
  });
}

// ── 玩到一半開始維護：蓋一層「伺服器維護中」，結束了就拿掉（老師登入可以照玩） ──
let maintBack = null, bootGame = null, oldAppWarned = false;
function setMaintenance(mt) {
  if (info) info.maintenance = mt ?? info.maintenance;
  const on = !!mt?.on && !isTeacher();
  if (!on) { maintBack?.remove(); maintBack = null; return; }
  const msg = mt.message || "正在更新遊戲，請稍後再來。";
  if (maintBack?.isConnected) { const m = maintBack.querySelector(".bootmsg"); if (m) m.textContent = msg; return; }
  const note = el("div.loginwarn", {}, "");
  const retry = el("button.btn.gold", { onclick: async () => {
    sfx("click");
    retry.disabled = true; note.textContent = "檢查中…";
    const d = await fetchVersion();
    retry.disabled = false;
    if (d) { info = d; useBalance(d.balance); applyTaskPool(d.taskPool); }
    if (d && !d.maintenance?.on) { setMaintenance(d.maintenance); toast("維護結束了，可以繼續玩！", { ms: 2500 }); return; }
    note.textContent = d ? "還在維護中，等一下再試。" : "連不上伺服器，等一下再試。";
  } }, "重新檢查");
  const teacher = el("button.btn", { onclick: () => { sfx("click"); openLoginModal(bootGame, () => { if (isTeacher()) setMaintenance(null); else { maintBack = null; setMaintenance(info?.maintenance); } }); } }, "老師登入");
  maintBack = el("div.cloudback.maintback", {},
    el("div.panel.cloudmodal", {},
      el("div.ptitle", {}, "伺服器維護中"),
      el("div.bootmsg", {}, msg),
      el("div.bootmsg", {}, "你的進度已經存好了。"),
      note,
      el("div.cloudbtns", {}, retry, teacher)));
  (document.querySelector("#app") ?? document.body).append(maintBack);
}
/** 測試用 */
export const _setMaintenance = setMaintenance;


// ── 公告（2026-11-30 使用者：標題頁做一個公告）：「公告」（後台發的）＋「更新內容」（src/changelog.js）兩頁 ──
const SEEN_LOG = "mosu-changelog-seen";
const seen = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const markSeen = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const noticeNew = () => !!info?.notice && seen(SEEN_NOTICE) !== String(info.notice.id);
const logNew = () => !!CHANGELOG[0] && seen(SEEN_LOG) !== (CHANGELOG[0].id ?? CHANGELOG[0].date);
/** 有沒看過的公告或更新內容（標題頁的「公告」按鈕顯示紅點） */
export const noticeUnseen = () => noticeNew() || logNew();
export function openNotice(tab = noticeNew() || (info?.notice && !logNew()) ? "notice" : "log") {
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
  const body = el("div.nboard");
  const tabs = el("div.cloudtabs");
  let prev = null;
  const draw = (t) => {
    const dir = prev && prev !== t ? (t === "log" ? 1 : -1) : 0;
    prev = tab = t;
    if (t === "notice" && info?.notice) markSeen(SEEN_NOTICE, String(info.notice.id));
    if (t === "log" && CHANGELOG[0]) markSeen(SEEN_LOG, CHANGELOG[0].id ?? CHANGELOG[0].date);
    if (!noticeUnseen()) document.querySelectorAll(".titlenotice.new").forEach((b) => b.classList.remove("new"));   // 標題頁可能重畫過，紅點一律拿掉
    tabs.replaceChildren(
      el(`button.cloudtab${t === "notice" ? ".on" : ""}`, { onclick: () => { sfx("click"); draw("notice"); } }, "公告"),
      el(`button.cloudtab${t === "log" ? ".on" : ""}`, { onclick: () => { sfx("click"); draw("log"); } }, "更新內容"));
    const n = info?.notice;
    body.replaceChildren(...(t === "notice"
      ? n ? [el("div.ntitle", {}, n.title), el("div.nbody", {}, n.body || "")] : [el("div.nbody.nempty", {}, "目前沒有公告。")]
      : CHANGELOG.map((c) => el("div.nlog", {}, el("div.ntitle", {}, c.title, el("small", {}, c.date)), el("ul", {}, ...c.items.map((x) => el("li", {}, x)))))));
    body.scrollTop = 0;
    slideIn(body, dir);
  };
  back.append(el("div.panel.cloudmodal.notice", {},
    el("div.ptitle", {}, "公告"), tabs, body,
    el("div.cloudbtns", {}, el("button.btn.gold", { onclick: () => { sfx("click"); back.remove(); } }, "知道了"))));
  document.querySelector("#app").append(back);
  draw(tab);
}
