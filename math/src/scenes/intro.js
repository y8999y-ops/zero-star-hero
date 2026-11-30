// 標題、選外觀、入學劇情（世界觀第 7 節 1～2）。

import { el, show, dialog } from "../ui.js";
import { sfx } from "../audio.js";
import { resetSave, writeSave } from "../save.js";
import { getStudent, isCloudAvailable, isTeacher, accountLabel, openLoginModal, flushCloud } from "../cloud.js";
import { qrSvg } from "../../admin/qr.js";
import { isApp, GAME_URL, quitGame } from "../platform.js";
import { onlineInfo, noticeUnseen, openNotice, isOffline, PAGE_VERSION } from "../online.js";
import { reduced } from "../motion.js";
import { magicBookFrame } from "../../fx/magic-book.js";

// 遊戲網址的 QR Code（2026-11-26 使用者：標題頁要能打開）：線上就用現在的網址；離線版（file://）用正式網址
// 退出遊戲：先確認；網頁版關不掉分頁時提示自己關
function askQuit() {
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
  const msg = el("div.loginwarn", {}, "要離開魔數學院嗎？進度已經存好了。");
  back.append(el("div.panel.cloudmodal", {},
    el("div.ptitle", {}, "退出遊戲"), msg,
    el("div.cloudbtns", {},
      el("button.btn.red", { onclick: async () => { sfx("click"); msg.textContent = "儲存中…"; await flushCloud(false).catch(() => {}); if (!(await quitGame())) msg.textContent = "網頁版請直接關掉這個瀏覽器分頁。"; } }, "離開"),
      el("button.btn", { onclick: () => { sfx("click"); back.remove(); } }, "取消"))));
  document.querySelector("#app").append(back);
}

function openQr() {
  // 網頁版用現在的網址；App 版、離線版用正式網址
  const url = /^https?:$/.test(location.protocol) && !isApp ? location.origin + location.pathname : GAME_URL;
  const back = el("div.cloudback", { onclick: (e) => { if (e.target === back) back.remove(); } });
  const code = el("div.qrbox"); code.innerHTML = qrSvg(url, 220);
  back.append(el("div.panel.cloudmodal", {},
    el("div.ptitle", {}, "掃描進入遊戲"),
    code,
    el("div.qrurl", {}, url),
    el("div.cloudbtns", {}, el("button.btn.gold", { onclick: () => { sfx("click"); back.remove(); } }, "關閉"))));
  document.querySelector("#app").append(back);
}
import { heroFrame } from "../../fx/hero.js";
import { ATTRS } from "../data.js";
import { loadAreaArt } from "../battle/areaart.js";

export function titleScene(game) {
  const s = game.save;
  const started = !!s.attr;
  const st = getStudent();
  const bg = el("canvas.titlebg", { width: 384, height: 216 });
  const cloudBar = st || isTeacher() || isCloudAvailable()
    ? el("button.btn.small.titleacct", { onclick: () => { sfx("click"); openLoginModal(game, (changed) => { if (changed) game.show("title"); }); } },
        accountLabel())
    : null;
  // 2026-11-26 使用者：沒登入也能玩，但登入提示要明顯 → 下面一條提示列；按開始時再提醒一次
  const needLogin = !st && !isTeacher() && isCloudAvailable();
  const login = () => { sfx("click"); openLoginModal(game, (changed) => { if (changed) game.show("title"); }); };
  const start = () => {
    sfx("click");
    if (!needLogin) return game.go("map");
    const back = el("div.cloudback");
    back.append(el("div.panel.cloudmodal", {},
      el("div.ptitle", {}, "還沒登入喔"),
      el("div.loginwarn", {}, "不登入也可以玩，但進度只存在這台裝置，老師看不到你的學習紀錄。"),
      el("div.cloudbtns", {},
        el("button.btn.gold", { onclick: () => { back.remove(); login(); } }, "登入"),
        el("button.btn", { onclick: () => { sfx("click"); back.remove(); game.go("map"); } }, "先玩再說"))));
    document.querySelector("#app").append(back);
  };
  const who = st ? el("div.titlewho", {}, "歡迎回來，", el("b", {}, st.name)) : isTeacher() ? el("div.titlewho", {}, el("b", {}, "老師"), "試玩中") : null;
  // 離線中（2026-11-30 斷網測試）：告訴玩家進度先存在這台裝置，有網路時會自動同步
  const offBar = !isCloudAvailable() && isOffline() ? el("div.loginbar.offline", {}, el("span.lbdot.off"), st ? "離線中：進度先存在這台裝置，有網路時會自動同步" : "離線中：可以先玩，有網路時再登入") : null;
  const bar = needLogin ? el("button.loginbar", { onclick: login }, el("span.lbdot"), "還沒登入：進度只存在這台裝置", el("b", {}, "登入")) : null;
  if (needLogin) cloudBar?.classList.add("need");
  const qrBtn = el("button.btn.small.titleqr", { onclick: () => { sfx("click"); openQr(); } }, "QR Code");
  // 公告（2026-11-30 第 2 批）：有新公告時按鈕有紅點，第一次進標題頁自動打開一次
  // 2026-11-30 使用者：標題頁做一個公告 → 「公告」按鈕一直都在（公告＋更新內容）；有沒看過的就有紅點，第一次進標題頁自動打開
  const noticeBtn = el(`button.btn.small.titlenotice${noticeUnseen() ? ".new" : ""}`, { onclick: () => { sfx("click"); openNotice(); } }, "公告");
  const tl = el("div.titletl", {}, qrBtn, noticeBtn);
  const logo = el("div.logo", {}, el("span.l1", {}, el("span.lch", {}, "魔"), el("span.lch", {}, "數")), el("span.l2", {}, el("span.lch", {}, "學"), el("span.lch", {}, "院")));
  const tag = el("div.tag", {}, "數學是一種魔法");
  const ver = el("div.titlever", {}, `版本 ${PAGE_VERSION}`);
  const scr = el("div.screen.title", {}, bg, cloudBar, tl, logo, tag,
    who,
    // 2026-11-30 使用者：封面的按鈕都一樣大、要有退出遊戲（「重新入學」跟設定裡的「清除存檔」重複，拿掉）
    el("div.titlemenu", {},
      el("button.btn.gold", { onclick: start }, started ? "繼續冒險" : "開始入學"),
      el("button.btn", { onclick: () => { sfx("click"); game.go("settings", { from: "title" }); } }, "設定"),
      el("button.btn", { onclick: () => { sfx("click"); askQuit(); } }, "退出遊戲")),
    bar ?? offBar, ver,
  );
  show(scr);
  titleBackground(bg);
  const introMs = titleIntro(scr, { logo, tag, who, menu: scr.querySelector(".titlemenu"), late: [tl, cloudBar, ver, bar ?? offBar] });
  if (noticeUnseen() && onlineInfo()?.notice) setTimeout(() => { if (document.querySelector("#app > .screen.title") && !document.querySelector(".cloudback")) openNotice(); }, 600 + introMs);
}

// ── 標題開場（2026-11-30 使用者選 B「魔法書打開」）──
//   暗場 → 闔著的《萬題之書》降下來、發光 → 書打開（光爆開、書頁紙片飛出）→「魔 數 學 院」四個字從書裡飛到位置
//   → 副標淡入 → 按鈕一顆一顆滑上來。每次打開遊戲第一次看完整版（約 2.8 秒），之後回標題只播短版；點一下就跳過。
//   回傳：播完要多久（毫秒）
const INTRO_SEEN = "mosu-title-intro";
function titleIntro(scr, { logo, tag, who, menu, late }) {
  if (reduced()) return 0;
  let full = true;
  try { full = !sessionStorage.getItem(INTRO_SEEN); sessionStorage.setItem(INTRO_SEEN, "1"); } catch {}
  const anims = [], extra = [];
  const A = (node, kf, opt) => { if (!node) return null; const a = node.animate(kf, { fill: "backwards", easing: "cubic-bezier(.2,.8,.2,1)", ...opt }); anims.push(a); return a; };
  const letters = [...logo.querySelectorAll(".lch")];
  const btns = [...menu.children];
  let raf = 0, total;
  if (full) {
    total = 2900;
    const veil = el("div.tiveil"); scr.append(veil); extra.push(veil);
    A(veil, [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 2300, easing: "linear", fill: "forwards" });
    // 書：放在標題字的正中間（字在書上面）
    const cv = el("canvas.tibookcv", { width: 80, height: 52 });
    const burst = el("div.tiburst"), book = el("div.tibook", {}, el("div.tiglow"), cv, burst);
    logo.append(book); extra.push(book);
    const g = cv.getContext("2d");
    const paint = (pose, t) => { const f = magicBookFrame(pose, t); g.clearRect(0, 0, 80, 52); g.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0); };
    paint("closed");
    A(book, [{ transform: "translate(-50%, -50%) translateY(-120px)", opacity: 0 }, { transform: "translate(-50%, -50%)", opacity: 1 }], { duration: 650, easing: "cubic-bezier(.3,1.35,.5,1)" });
    A(book, [{ opacity: 1, transform: "translate(-50%, -50%)" }, { opacity: 0, transform: "translate(-50%, -50%) scale(.7) translateY(16px)" }], { delay: 1550, duration: 450, fill: "forwards", easing: "ease-in" });
    A(burst, [{ transform: "translate(-50%, -50%) scale(.15)", opacity: 0.95 }, { transform: "translate(-50%, -50%) scale(2.6)", opacity: 0 }], { delay: 1080, duration: 750, fill: "both", easing: "ease-out" });
    // 打開：650～1150ms 逐格畫
    const t0 = performance.now();
    const open = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0 - 650) / 480));
      paint(k >= 1 ? "open" : "opening", 1 - (1 - k) ** 2);
      if (k < 1 && book.isConnected) raf = requestAnimationFrame(open);
    };
    raf = requestAnimationFrame(open);
    setTimeout(() => { if (book.isConnected) sfx("flip"); }, 700);
    // 書頁紙片、光點從書裡噴出來
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + ((i / 13) - 0.5) * 2.6, d = 70 + ((i * 53) % 70);
      const p = el(`i.tipart${i % 3 ? "" : ".gold"}`); book.append(p);
      A(p, [{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: `translate(${Math.round(Math.cos(a) * d * 1.4)}px, ${Math.round(Math.sin(a) * d)}px) rotate(${(i % 2 ? 1 : -1) * 220}deg)`, opacity: 0 }],
        { delay: 1100 + (i % 4) * 40, duration: 900 + (i % 3) * 150, fill: "both", easing: "cubic-bezier(.1,.7,.3,1)" });
    }
    // 四個字從書的中間飛出來
    const cx = logo.offsetWidth / 2, cy = logo.offsetHeight / 2 + 36;           // 書的中間（.tibook 往下 36px）
    letters.forEach((n, i) => {
      const dx = cx - (n.offsetLeft + n.offsetWidth / 2), dy = cy - (n.offsetTop + n.offsetHeight / 2);
      A(n, [{ transform: `translate(${dx}px, ${dy}px) scale(.15) rotate(${i % 2 ? 40 : -40}deg)`, opacity: 0 }, { transform: "translate(0,0) scale(1.18)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }],
        { delay: 1250 + i * 120, duration: 560, easing: "cubic-bezier(.2,.9,.3,1)" });
    });
    setTimeout(() => { if (logo.isConnected) sfx("whoosh"); }, 1250);
    A(tag, [{ opacity: 0, transform: "translateY(8px)", letterSpacing: "12px" }, { opacity: 1, transform: "none" }], { delay: 1900, duration: 500 });
    A(who, [{ opacity: 0 }, { opacity: 1 }], { delay: 2050, duration: 400 });
    btns.forEach((b, i) => A(b, [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { delay: 2150 + i * 100, duration: 450, easing: "cubic-bezier(.3,1.4,.5,1)" }));
    late.forEach((n) => A(n, [{ opacity: 0 }, { opacity: 1 }], { delay: 2400, duration: 450 }));
  } else {
    total = 900;
    letters.forEach((n, i) => A(n, [{ opacity: 0, transform: "translateY(-26px) scale(1.2)" }, { opacity: 1, transform: "none" }], { delay: i * 60, duration: 380, easing: "cubic-bezier(.3,1.4,.5,1)" }));
    A(tag, [{ opacity: 0 }, { opacity: 1 }], { delay: 250, duration: 350 });
    A(who, [{ opacity: 0 }, { opacity: 1 }], { delay: 300, duration: 350 });
    btns.forEach((b, i) => A(b, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { delay: 300 + i * 70, duration: 360, easing: "cubic-bezier(.3,1.4,.5,1)" }));
    late.forEach((n) => A(n, [{ opacity: 0 }, { opacity: 1 }], { delay: 450, duration: 350 }));
  }
  // 點一下跳過：一層透明的蓋子先接住這一下（不會誤按到按鈕）
  const skip = el("div.tiskip"); scr.append(skip); extra.push(skip);
  const end = () => { cancelAnimationFrame(raf); anims.forEach((a) => { try { a.finish(); } catch {} }); extra.forEach((n) => n.remove()); };
  skip.addEventListener("pointerdown", (e) => { e.preventDefault(); end(); });
  setTimeout(end, total);
  return total;
}

// 標題背景：星芽花園背景圖的天空、雲（慢慢飄）、浮在空中的學院（輕輕浮），還有往上飄的光點
async function titleBackground(cv) {
  const art = await loadAreaArt("g1");
  if (!art || !cv.isConnected) return;
  const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
  let t = 0, last = performance.now();
  const rand = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const frame = (now) => {
    if (!cv.isConnected) return;
    t += Math.min(0.05, (now - last) / 1000); last = now;
    g.drawImage(art.base.color, 0, 0);
    for (const [l, sp] of [[art.cloudsLo.color, 3], [art.cloudsHi.color, 7]]) { const o = Math.round((t * sp) % 384); g.drawImage(l, -o, 0); g.drawImage(l, 384 - o, 0); }
    g.drawImage(art.island.color, 0, Math.round(Math.sin((t / 4) * Math.PI * 2) * 1.5) + 10);
    for (const [dy, sp] of [[80, 5], [110, 9]]) { const o = Math.round((t * sp) % 384); g.drawImage(art.cloudsLo.color, -o, dy); g.drawImage(art.cloudsLo.color, 384 - o, dy); }
    g.fillStyle = "rgba(23,18,42,0.35)"; g.fillRect(0, 0, 384, 216);                         // 壓暗一點，字比較清楚
    for (let i = 0; i < 30; i++) {
      const u = (t * (0.05 + rand(i) * 0.08) + rand(i + 7)) % 1, x = Math.round(rand(i + 3) * 384 + Math.sin(t + i) * 4), y = Math.round(216 - u * 230);
      if (Math.sin(t * 3 + i) < -0.4) continue;
      g.fillStyle = i % 3 ? "#fff3b0" : "#c9b8ff"; g.fillRect(x, y, 1, 1);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function lookScene(game) {
  const pickLook = (look) => { sfx("click"); game.save.look = look; writeSave(game.save); game.go("intro"); };
  show(el("div.screen.look", {},
    el("h2", {}, "你是哪一位新生？"),
    el("div.looks", {},
      el("button.btn.card", { onclick: () => pickLook("girl") }, heroCanvas("girl"), "女生"),
      el("button.btn.card", { onclick: () => pickLook("boy") }, heroCanvas("boy"), "男生")),
  ));
}

export async function introScene(game, { replay = false, back = "title" } = {}) {
  const root = el("div.screen.story", {}, el("div.storybg"));
  show(root);
  await dialog(root, [
    { who: "", text: "數律之地——萬物都照著數字運轉，而數學就是真正的魔法。" },
    { who: "圓周院長", text: "歡迎來到魔數學院！我是圓周院長，圓周率是三點一四一五九二六五三五八……" },
    { who: "", text: "院長講了很久很久……" },
    { who: "圓周院長", text: "咳！總之，新生請先站上「共鳴之井」，讓井水看看你喜歡怎麼想。" },
  ]);
  // 從設定重看時，看完回設定，不重做入學流程
  if (replay) game.go("settings", { from: back });
  else game.go("resonance");
}

// 典禮後、第一場戰鬥後的劇情：改成動畫演出，在 scenes/story.js

// 選外觀用的小預覽：待機動畫，屬性還沒決定，先用學院紫
function heroCanvas(look) {
  const c = el("canvas.heroPreview");
  c.width = 32; c.height = 50;
  const ctx = c.getContext("2d");
  let t = 0;
  const tick = () => {
    if (!c.isConnected && t > 0) return;
    const f = heroFrame(look, "idle", t, "#8a7cff");
    ctx.clearRect(0, 0, 32, 50);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer.slice(0)), f.w, f.h), 0, 0);
    t += 1 / 12;
    setTimeout(tick, 1000 / 12);
  };
  tick();
  return c;
}
