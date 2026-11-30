// 線上遊戲基礎（2026-11-30 第 2 批，企劃書 12b）：像一般線上手遊，每次進遊戲先問伺服器
//   1. 最新版本是多少 → 不一樣就「下載更新中 xx%」→ 換成新版本（更新程式：tools/sw-template.js）
//   2. 維護中嗎 → 學生看到「伺服器維護中」；老師登入可以照玩
//   3. 公告 → 標題頁跳一次，之後在「公告」按鈕看
//   4. 數值調整 → 套到 src/balance.js（不用改版就能調平衡）
// 沒有後台（GitHub Pages 靜態版、離線版 html、連不上）就照舊直接玩。

import { el, show } from "./ui.js";
import { sfx } from "./audio.js";
import { applyBalance } from "./balance.js";
import { isTeacher, openLoginModal } from "./cloud.js";
import { api, isApp, APP } from "./platform.js";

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
const newer = (d) => !!d && PAGE_VERSION !== "dev" && d.version !== "dev" && d.version !== PAGE_VERSION;

// ── 啟動畫面 ──
function bootScreen() {
  const msg = el("div.bootmsg", {}, "連線中…");
  const bar = el("i"), barBox = el("div.bootbar", { hidden: true }, bar);
  const box = el("div.panel.bootpanel", {}, el("div.logo.small", {}, el("span.l1", {}, "魔數"), el("span.l2", {}, "學院")), msg, barBox);
  const root = el("div.screen.boot", {}, box);
  return {
    root, box,
    say(t) { msg.textContent = t; },
    progress(k) { barBox.hidden = false; bar.style.width = `${Math.round(k * 100)}%`; },
  };
}

/** 遊戲開始前跑一次。回傳時就可以進標題頁 */
export async function bootOnline(game) {
  const scr = bootScreen();
  show(scr.root);
  info = await fetchVersion();
  lastCheck = Date.now();
  offline = !info && (isApp || /workers\.dev$/.test(location.hostname));
  if (!info) return;                                   // 沒有後台（或離線）：照舊玩
  applyBalance(info.balance);
  registerUpdater();
  if (isApp && !APP.applyUpdate) import("./app-update.js").then((m) => m.cleanOld(PAGE_VERSION)).catch(() => {});   // Android：刪掉舊版本的資料夾
  if (SHELL && Number(info.minShell?.[SHELL.app] ?? 0) > SHELL.shell) await shellTooOld(scr);
  if (info.maintenance?.on && !isTeacher()) await maintenance(scr, game);
  if (newer(info)) await (isApp ? runAppUpdate(scr, info.version) : runUpdate(scr, info.version));
}

// ── 純軟體版的更新（2026-11-30）：下載改過的檔案存進 App 裡 → 重新載入就是新版本 ──
async function runAppUpdate(scr, target) {
  try { if (sessionStorage.getItem(RELOADED) === target) return; sessionStorage.setItem(RELOADED, target); } catch {}
  const apply = APP.applyUpdate ?? (await import("./app-update.js")).applyUpdate;
  scr.say("發現新版本，下載更新中…");
  scr.progress(0);
  try {
    await apply(target, (p) => { scr.progress(p.done / p.total); scr.say(`下載更新中… ${p.done} / ${p.total}`); });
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
  await new Promise((done) => {
    const fail = setTimeout(done, 90_000);                       // 太久就直接重新載入
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data?.type === "mosu-progress" && e.data.version === target) { scr.progress(e.data.done / e.data.total); scr.say(`下載更新中… ${e.data.done} / ${e.data.total}`); }
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(fail); done(); });
    const watch = (w) => w && w.addEventListener("statechange", () => { if (w.state === "installed") w.postMessage({ type: "mosu-skip" }); });
    r.addEventListener("updatefound", () => watch(r.installing));
    if (r.waiting) r.waiting.postMessage({ type: "mosu-skip" });
    watch(r.installing);
    r.update().catch(() => { clearTimeout(fail); done(); });
  });
  scr.say("更新完成！");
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
    info = d; applyBalance(d.balance);
    if (newer(d) && !pendingUpdate) { pendingUpdate = true; toast("有新版本，回到標題頁就會自動更新"); }
  });
}

function toast(text) {
  const t = el("div.ontoast", {}, text);
  document.querySelector("#app")?.append(t);
  setTimeout(() => t.remove(), 4000);
}

// ── 公告 ──
export const noticeUnseen = () => {
  const n = info?.notice;
  if (!n) return false;
  try { return localStorage.getItem(SEEN_NOTICE) !== String(n.id); } catch { return true; }
};
export function openNotice() {
  const n = info?.notice;
  if (!n) return;
  try { localStorage.setItem(SEEN_NOTICE, String(n.id)); } catch {}
  document.querySelectorAll(".titlenotice.new").forEach((b) => b.classList.remove("new"));   // 標題頁可能重畫過，紅點一律拿掉
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
  back.append(el("div.panel.cloudmodal.notice", {},
    el("div.ptitle", {}, "公告"),
    el("div.ntitle", {}, n.title),
    el("div.nbody", {}, n.body || ""),
    el("div.cloudbtns", {}, el("button.btn.gold", { onclick: () => { sfx("click"); back.remove(); } }, "知道了"))));
  document.querySelector("#app").append(back);
}
