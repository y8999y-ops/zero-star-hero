// 整場遊戲的自動測試（2026-11-30 工程整理）：開本地雲端版伺服器 → 用無頭 Chrome 真的玩一遍 → 有錯就失敗。
//   npm run test:e2e
// 會測：標題頁、開場動畫按跳過到選人、主線第 1 關打完到結算、學院訓練打完、王戰打完、QR Code、登入彈窗。
// 戰鬥畫面有兩種畫法：平常這個測試關掉顯示卡，測的是備用畫法；GPU=1 npm run test:e2e 用顯示卡跑，測的是新特效那張畫布（src/battle/glview.js，2026-12-23）。
// ATTR=water 用別的屬性打（新特效每做好一個屬性都跑一次）。
// REDUCE=1 當作手機開了「減少動態效果」跑一遍（2026-12-23 起遊戲會照著少動，兩種都要能玩）。
// NEWFX=1 連還沒給使用者看過的新特效也打開（網址加 newfx），打一場看會不會壞。
// ONLY=王戰,主線 只跑名字裡有這些字的項目。不要同時跑兩份完整的：「版本更新」那項會打包到同一個 dist/，兩份會互搶。
// 需要電腦上有 Chrome 或 Edge（GitHub 的測試機有 Chrome）。找不到時設環境變數 CHROME=瀏覽器路徑。

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = 8790 + Math.floor(Math.random() * 100);
const CDP = 9400 + Math.floor(Math.random() * 100);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const list = [process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium-browser", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  return list.find((p) => p && fs.existsSync(p));
}

const procs = [];
const cleanup = () => procs.forEach((p) => { try { p.kill(); } catch {} });
process.on("exit", cleanup);

// 1. 伺服器（本地雲端版：遊戲＋後台＋假的 D1；資料庫用暫存檔，不碰開發用的 .local.sqlite）
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mosu-e2e-data-"));
async function startServer(port, extra = {}) {
  const p = spawn(process.execPath, [path.join(root, "tools/local-worker.mjs")], { env: { ...process.env, PORT: String(port), ADMIN_PASSWORD: "e2e-test", DB_FILE: path.join(tmp, `db-${port}.sqlite`), ...extra }, stdio: "ignore" });
  procs.push(p);
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return p; } catch {} await sleep(200); }
  throw new Error("伺服器沒有啟動");
}
await startServer(PORT);
const adminToken = (await (await fetch(`http://127.0.0.1:${PORT}/api/admin/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "e2e-test" }) })).json()).token;
const ops = (port, body) => fetch(`http://127.0.0.1:${port}/api/admin/ops`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${adminToken}` }, body: JSON.stringify(body) });

// 2. 無頭 Chrome
const chromePath = findChrome();
if (!chromePath) { console.error("找不到 Chrome／Edge，請設 CHROME 環境變數"); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "mosu-e2e-"));
const chrome = spawn(chromePath, ["--headless=new", ...(process.env.GPU ? [] : ["--disable-gpu"]), "--no-sandbox", "--mute-audio", `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
procs.push(chrome);
let ws;
for (let i = 0; i < 100 && !ws; i++) {
  try { const pg = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === "page"); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {}
  if (!ws) await sleep(200);
}
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map(); const errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails?.exception?.description ?? d.params.exceptionDetails?.text);
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map((a) => a.value ?? a.description).join(" "));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "evaluate failed");
  return r.result?.result?.value;
};
await send("Runtime.enable"); await send("Page.enable");
// 隱私權政策的同意視窗：測試一律當作同意過（網址有 gate 的那一項才真的測同意視窗）
await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__testAgree = !location.search.includes('gate')" });
await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
const phoneReduce = (on) => send("Emulation.setEmulatedMedia", { features: on ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [] });
await phoneReduce(!!process.env.REDUCE);

// 3. 測試
let failed = 0;
const ONLY = process.env.ONLY?.split(",");
async function check(name, fn) {
  if (ONLY && !ONLY.some((k) => name.includes(k))) return;
  const before = errors.length;
  try {
    await fn();
    if (errors.length > before) throw new Error("主控台有錯誤：" + errors.slice(before).join(" | "));
    console.log(`✔ ${name}`);
  } catch (e) { failed++; console.log(`✖ ${name}\n    ${e.message}`); }
}
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
// 剛換網頁時畫面還沒長出來，讀不到東西會丟錯：當作「還沒好」繼續等，最後真的等不到再把錯誤寫出來（2026-12-23）
const waitFor = async (expr, sec = 30) => { let err = ""; for (let i = 0; i < sec * 5; i++) { try { if (await js(expr)) return true; err = ""; } catch (e) { err = `（${e.message.split("\n")[0]}）`; } await sleep(200); } throw new Error(`等不到：${expr}${err}`); };
const open = async (q = "") => { await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/math/?mute${process.env.NEWFX ? "&newfx" : ""}${q}` }); await waitFor("!!window.__game && !!document.querySelector('#app > .screen:not(.boot)')", 20); };
// 按標題頁的「登入」：還沒連上伺服器時這顆鈕是停用的，要等到能按（GitHub 的測試機慢的時候，太早按會沒有反應，2026-12-23）
const tapLogin = async () => { await waitFor("!!document.querySelector('.titleacct:not(:disabled)')", 20); await js("document.querySelector('.titleacct').click()"); };
// 打完整場：點掉對話、按第一個能按的答案，直到出現結算畫面
const PLAY = `(async () => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 400; i++) {
    if (document.querySelector('.screen.result')) return 'result';
    const t = document.querySelector('.talk, .dialog'); if (t) { t.click(); await w(300); continue; }
    const b = [...document.querySelectorAll('.btn.answer')].find((x) => !x.disabled); if (b) { b.click(); await w(600); continue; }
    await w(300);
  }
  return 'timeout';
})()`;
const SAVE = (extra = "") => `(() => { localStorage.clear(); const g = window.__game; Object.assign(g.save, { look: 'girl', attr: '${process.env.ATTR ?? "fire"}', seenIntro: true ${extra} }); return 1; })()`;

await check("第一次使用：要讀完隱私權政策才能按同意", async () => {
  await open("&gate");
  await waitFor("!!document.querySelector('.privgate iframe')");
  const okBtn = "[...document.querySelectorAll('.privgate .btn')].find((b) => b.textContent === '同意')";
  assert(await js(`${okBtn}.disabled`), "還沒讀完就能按同意");
  // 一開始視窗裡是空白頁：要等政策真的載進來再捲，不然電腦忙的時候會捲到空白頁、一直等不到「同意」（2026-12-23）
  await waitFor("(() => { const d = document.querySelector('.privgate iframe').contentDocument; return !!d && d.URL.includes('privacy') && d.readyState === 'complete'; })()");
  await js("(() => { const w = document.querySelector('.privgate iframe').contentWindow; w.scrollTo(0, 1e6); w.dispatchEvent(new Event('scroll')); return 1; })()");
  await waitFor(`!${okBtn}.disabled`, 5);
  await js(`${okBtn}.click(); 1`);
  await sleep(300);
  assert(!(await js("!!document.querySelector('.privgate')")), "按了同意視窗沒關");
  assert(await js("!!localStorage.getItem('mosu-privacy-ok')"), "同意沒有記下來");
});

await check("標題頁打得開、有開始按鈕和 QR Code", async () => {
  await open();
  await waitFor("!!document.querySelector('.screen.title .titlemenu .btn.gold')");
  assert(await js("!!document.querySelector('.titleqr')"), "沒有 QR Code 按鈕");
  const pos = await js("(() => { const r = document.querySelector('.titleqr').getBoundingClientRect(); return [r.left, r.top]; })()");
  assert(pos[0] < 80 && pos[1] < 60, `QR Code 按鈕不在左上角（${pos}）`);
});

await check("手機開了「減少動態效果」：標題頁打得開、不會跳出錯視窗", async () => {
  await phoneReduce(true);
  try {
    await open();
    await sleep(1500);
    assert(await js("matchMedia('(prefers-reduced-motion: reduce)').matches"), "沒有模擬到減少動態效果");
    assert(!(await js("document.body.innerText.includes('出了一點問題')")), "跳出了出錯視窗");
  } finally { await phoneReduce(!!process.env.REDUCE); }
});

await check("手機開了「減少動態效果」：進遊戲後照著少動（舊存檔也是）；自己在設定選「完整」就照玩家選的", async () => {
  const less = "document.documentElement.classList.contains('reducemo')";
  const row = "[...document.querySelectorAll('.set-row')].find((r) => r.textContent.includes('介面動畫'))";
  const tab = "[...document.querySelectorAll('.settabs .ui-tab')].find((b) => b.textContent === '畫面')";
  const lit = async () => { await js("window.__game.go('settings', { from: 'title' }); 1"); await waitFor(`!!${tab}`, 5); await js(`${tab}.click(); 1`); await waitFor(`!!${row}?.querySelector('.btn.on')`, 5); return js(`${row}.querySelector('.btn.on').textContent`); };
  const sway = "[...document.querySelectorAll('.set-row')].find((r) => r.textContent.includes('畫面晃動')).querySelector('input')";
  const pick = (t) => js(`[...${row}.querySelectorAll('.btn')].find((b) => b.textContent === '${t}').click(); 1`);
  const setSave = (v) => js(`import('/math/src/save.js').then((m) => { localStorage.clear(); Object.assign(window.__game.save.settings, { motion: '${v}', shake: true }); m.writeSave(window.__game.save, { silent: true }); return 1; })`);
  try {
    await phoneReduce(false); await open(); await setSave("full"); await open();
    assert(!(await js(less)), "手機沒開，畫面卻變少動");
    await phoneReduce(true); await sleep(200);
    assert(await js(less), "玩到一半手機打開設定，遊戲沒有跟著改");
    await open(); await sleep(300);
    assert(await js(less), "舊存檔把手機的設定蓋掉了");
    assert((await lit()) === "減少", "設定頁亮的不是「減少」");
    assert(!(await js(`${sway}.checked`)), "「畫面晃動」沒有跟著關掉");
    await js(`${sway}.click(); 1`);
    await pick("完整");
    assert(!(await js(less)), "玩家選了「完整」卻還是少動");
    await open(); await sleep(300);
    assert(!(await js(less)) && (await lit()) === "完整", "重新打開後，玩家選的「完整」不見了");
    assert(await js(`${sway}.checked`), "重新打開後，玩家打開的「畫面晃動」不見了");
    await phoneReduce(false); await pick("減少"); await open(); await sleep(300);
    assert((await js(less)) && (await lit()) === "減少", "手機沒開，但玩家選了「減少」，要照玩家選的");
  } finally { await js("localStorage.clear(); 1"); await phoneReduce(!!process.env.REDUCE); await open(); }
});

await check("QR Code 彈窗：有圖、有網址、能關掉", async () => {
  await js("document.querySelector('.titleqr').click()");
  await waitFor("!!document.querySelector('.qrbox svg')", 5);
  assert((await js("document.querySelector('.qrurl').textContent")).includes("/math/"), "網址不對");
  await js("document.querySelector('.cloudmodal .btn.gold').click()");
  await waitFor("!document.querySelector('.qrbox')", 5);
});

await check("標題頁：一顆金色開始、設定和退出在右下角；退出遊戲會先確認；隱私權政策在遊戲裡打開", async () => {
  // 2026-12-01 使用者改排版：中間只留一顆金色的「開始」，設定、退出遊戲收到右下角（兩顆一樣大）
  const main = await js("[...document.querySelectorAll('.titlemenu .btn')].map((b) => b.className)");
  assert(main.length === 1 && main[0].includes("gold"), `中間應該只有一顆金色的開始按鈕：${JSON.stringify(main)}`);
  const sizes = await js("[...document.querySelectorAll('.titlebr .btn:not([hidden])')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.height), b.textContent]; })");
  assert(sizes.length === 2 && sizes[0][0] === sizes[1][0], `右下角的按鈕大小不一樣：${JSON.stringify(sizes)}`);
  assert(sizes[1][1] === "退出", "沒有退出");
  await js("[...document.querySelectorAll('.titlebr .btn:not([hidden])')][1].click(), 1");
  await waitFor("document.body.innerText.includes('確定要離開遊戲嗎')", 5);
  await js("document.querySelector('.cloudback').remove(), 1");
  await js("import('/math/src/scenes/settings.js').then((m) => m.openPrivacy()), 1");
  await waitFor("!!document.querySelector('.privframe')", 5);
  await sleep(800);
  assert(await js("document.querySelector('.privframe').contentDocument?.body?.innerText.includes('隱私權政策')"), "隱私權政策沒有顯示");
  await js("document.querySelector('.cloudback').remove(), 1");
});

await check("登入彈窗：學生／老師兩個分頁", async () => {
  await tapLogin();
  await waitFor("document.querySelectorAll('.cloudtab').length === 2", 5);
  await js("document.querySelector('.cloudback').remove()");
});

await check("開場動畫按跳過 → 船上選人 → 進大廳", async () => {
  await js("localStorage.clear(); window.__game.save = window.__game.save; window.__game.go('opening'); 1");
  await waitFor("!!document.querySelector('.csskip')", 10);
  await sleep(800);
  await js("document.querySelector('.csskip').click()");
  await waitFor("!!document.querySelector('.opicks')", 10);
  assert((await js("document.querySelectorAll('.csimg').length")) === 2, "選人時沒有船");
  await js("document.querySelectorAll('.opicks .btn')[0].click()");
  await waitFor("!!document.querySelector('.screen.hubscr')", 20);
});

await check("主線第 1 關打完到結算（有「完成」按鈕）", async () => {
  await open(); await js(SAVE());
  await js("window.__game.go('battle', { grade: 'g1', mode: 'stage', stage: 0 }); 1");
  await waitFor("!!document.querySelector('.battle')", 20);   // 第一次遇到某種怪物會先有頁頁的對話（PLAY 會點掉）
  assert((await js(PLAY)) === "result", "沒有打到結算");
  assert(await js("[...document.querySelectorAll('.resbtns .btn')].some((b) => b.textContent.includes('完成'))"), "結算沒有「完成」");
});

await check("學院訓練（四年級、5 題）打完到結算", async () => {
  await open(); await js(SAVE());
  await js("window.__game.go('battle', { grade: 'g1', mode: 'practice', practice: { academy: 'ice', branch: 'div', level: 0, count: 5 } }); 1");
  await waitFor("!!document.querySelector('.battle')", 20);   // 第一次遇到某種怪物會先有頁頁的對話（PLAY 會點掉）
  assert((await js(PLAY)) === "result", "沒有打到結算");
});

await check("手機開了「減少動態效果」：戰鬥畫面不晃；自己打開「畫面晃動」才會晃", async () => {
  // 真的打一場，記下畫面最多移幾格（兩種畫法都量）
  const play = async (shake) => {
    await open(); await js(SAVE());
    await js(`import('/math/src/settings.js').then((m) => { window.__game.save.settings.shake = '${shake}'; m.applySettings(window.__game.save.settings); return 1; })`);
    await js("import('/math/src/battle/stage.js').then(({ Stage: { prototype: P } }) => { window.__sway = 0; for (const [n, k] of [['drawView', 4], ['drawPlain', 2]]) { const f = P[n]; P[n] = function (...a) { window.__sway = Math.max(window.__sway, Math.abs(a[k]), Math.abs(a[k + 1])); return f.apply(this, a); }; } return 1; })");
    await js("window.__game.go('battle', { grade: 'g1', mode: 'practice', practice: { academy: 'ice', branch: 'div', level: 0, count: 5 } }); 1");
    await waitFor("!!document.querySelector('.battle')", 20);
    assert((await js(PLAY)) === "result", "沒有打到結算");
    return js("window.__sway");
  };
  try {
    await phoneReduce(true);
    const quiet = await play("auto"), chosen = await play("on");
    assert(quiet === 0, `畫面還是會晃（最多 ${quiet} 格）`);
    assert(chosen > 0, "玩家打開了「畫面晃動」，畫面卻不晃");
  } finally { await phoneReduce(!!process.env.REDUCE); }
});

await check("王戰打完到結算、題目不會晃也不會被遮", async () => {
  await open(); await js(SAVE(", lv: 12"));
  await js("window.__game.go('battle', { grade: 'g1', mode: 'boss' }); 1");
  await waitFor("!!document.querySelector('.battle')", 20);   // 第一次遇到某種怪物會先有頁頁的對話（PLAY 會點掉）
  await js("window.__seenMv = false; window.__mvIv = setInterval(() => { if (document.querySelector('.mv-shake, .mv-ink, .btn.answer.blot, .answers.shuffling')) window.__seenMv = true; }, 100); 1");
  assert((await js(PLAY)) === "result", "沒有打到結算");
  assert(!(await js("clearInterval(window.__mvIv), window.__seenMv")), "有干擾作答的招式");
});

await check("維護模式：學生看到「伺服器維護中」，結束後按重新檢查就能進標題", async () => {
  await ops(PORT, { maintenance: { on: true, message: "e2e 維護測試" } });
  await open().catch(() => {});
  await waitFor("document.body.innerText.includes('伺服器維護中') && document.body.innerText.includes('e2e 維護測試')", 15);
  await ops(PORT, { maintenance: { on: false } });
  await js("document.querySelector('[data-act=retry]').click()");
  await waitFor("!!document.querySelector('.screen.title')", 15);
});

await check("公告：發布後進標題頁自動跳出，左上角有「公告」按鈕", async () => {
  await ops(PORT, { notice: { title: "e2e 公告", body: "內容測試" } });
  await open();
  await waitFor("!!document.querySelector('.notice') && document.querySelector('.ntitle').textContent === 'e2e 公告'", 10);
  await js("document.querySelector('.notice .btn.gold').click()");
  assert(await js("!!document.querySelector('.titlenotice')"), "沒有公告按鈕");
  // 公告板的「更新內容」也看過 → 紅點消失
  await js("document.querySelector('.titlenotice').click(), 1");
  await waitFor("document.querySelectorAll('.notice .cloudtab').length === 2", 5);
  await js("document.querySelectorAll('.notice .cloudtab')[1].click(), 1");
  assert(await js("document.querySelectorAll('.nlog').length > 0"), "更新內容是空的");
  await js("document.querySelector('.notice .btn.gold').click(), 1");
  assert(await js("!document.querySelector('.titlenotice.new')"), "都看過了紅點還在");
  await ops(PORT, { notice: null });
});

await check("數值調整：後台改的數字會套進遊戲", async () => {
  await ops(PORT, { balance: { hpUnit: { g1: 77 } } });
  await open();
  assert((await js("import('/math/src/balance.js').then((m) => m.BALANCE.hpUnit.g1)")) === 77, "沒有套用");
  await ops(PORT, { balance: null });
});

await check("App 外殼太舊：後台設最低版本 → Android App 看到「請更新 App」，網頁版照玩", async () => {
  await ops(PORT, { minShell: { android: 5, windows: 0 } });
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/math/?mute&app=android&shell=1` });
  await waitFor("document.body.innerText.includes('請更新 App')", 15);
  await js("sessionStorage.clear(); 1");
  await open();                                      // 網頁版（沒有 app=）不受影響
  await waitFor("!!document.querySelector('.screen.title')", 10);
  await ops(PORT, { minShell: null });
});

await check("手機叫出系統列（畫面小一點點）時遊戲不縮、不重排；轉方向或縮很多才跟著變", async () => {
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
  await open();
  assert(await js("matchMedia('(pointer: coarse)').matches && document.documentElement.classList.contains('stablevp')"), "沒有當成觸控手機");
  const size = () => js("[document.querySelector('#app').clientWidth, document.querySelector('#app').clientHeight]");
  const before = await size();
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 350, deviceScaleFactor: 1, mobile: true });   // 系統列滑出來
  await sleep(400);
  const during = await size();
  assert(during[0] === before[0] && during[1] === before[1], `系統列出現時畫面變了：${before} → ${during}`);
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 250, deviceScaleFactor: 1, mobile: true });   // 縮很多（鍵盤）
  await sleep(400);
  assert((await size())[1] === 250, "縮很多時沒有跟著變");
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await sleep(400);
  assert((await size())[1] === 390, "變回來時沒有跟著變");
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await send("Emulation.setEmitTouchEventsForMouse", { enabled: false });
});

await check("大螢幕（2560×1440 放大 150%）：介面等比例放大填滿；手機大小不放大", async () => {
  await send("Emulation.setDeviceMetricsOverride", { width: 1707, height: 960, deviceScaleFactor: 1, mobile: false });
  await open();
  const big = await js("[Number(getComputedStyle(document.documentElement).getPropertyValue('--zoom')), document.querySelector('.titlemenu .btn.gold').getBoundingClientRect().width, document.querySelector('#app').getBoundingClientRect().width]");
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await open();
  const small = await js("[document.documentElement.classList.contains('uizoom'), document.querySelector('.titlemenu .btn.gold').getBoundingClientRect().width]");
  assert(big[0] >= 1.9 && big[0] <= 2, `放大倍數不對：${big[0]}`);
  assert(Math.abs(big[2] - 1707) < 2, `放大後沒有填滿：${big[2]}`);
  assert(!small[0] && big[1] > small[1] * 1.8, `大螢幕按鈕沒有放大：${big[1]} vs ${small[1]}`);
});

await check("一個帳號只能一台：別台登入後，這台跳「已經在其他裝置登入」並登出", async () => {
  const A = (m, u, body) => fetch(`http://127.0.0.1:${PORT}${u}`, { method: m, headers: { "content-type": "application/json", authorization: `Bearer ${adminToken}` }, body: body && JSON.stringify(body) }).then((r) => r.json());
  const c = await A("POST", "/api/admin/classes", { code: "E2E", name: "測試班" });
  const st = (await A("POST", "/api/admin/students/bulk", { classId: c.id, rows: [{ group: "1", seat: "01", name: "測試生" }] })).created[0];
  await open();
  await tapLogin();
  await waitFor("!!document.querySelector('.cloudinput')", 5);
  await js(`document.querySelector('.cloudinput').value = '${st.loginCode}'; document.querySelector('.cloudbtns .btn.gold').click(); 1`);
  await waitFor("document.querySelector('.titleacct')?.textContent.includes('測試生')", 10);
  // 「另一台」登入
  await fetch(`http://127.0.0.1:${PORT}/api/student/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: st.loginCode, device: "other" }) });
  await js("import('/math/src/cloud.js').then((m) => m.flushCloud(false))");
  await waitFor("document.body.innerText.includes('已經在其他裝置登入')", 10);
  assert(!(await js("!!localStorage.getItem('mosu-academy-cloud-v1')")), "這台還是登入狀態");
  await js("document.querySelectorAll('.cloudback').forEach((b) => b.remove())");
  await A("DELETE", `/api/admin/classes/${c.id}`);
});

await check("斷網：很快進標題、能打完一場；離線玩的進度在有網路時傳上去（不會被雲端舊存檔蓋掉）", async () => {
  const A = (m, u, body) => fetch(`http://127.0.0.1:${PORT}${u}`, { method: m, headers: { "content-type": "application/json", authorization: `Bearer ${adminToken}` }, body: body && JSON.stringify(body) }).then((r) => r.json());
  const c = await A("POST", "/api/admin/classes", { code: "OFF", name: "離線班" });
  const st = (await A("POST", "/api/admin/students/bulk", { classId: c.id, rows: [{ group: "1", seat: "02", name: "離線生" }] })).created[0];
  await open();
  await tapLogin();
  await waitFor("!!document.querySelector('.cloudinput')", 5);
  await js(`document.querySelector('.cloudinput').value = '${st.loginCode}'; document.querySelector('.cloudbtns .btn.gold').click(); 1`);
  await waitFor("document.querySelector('.titleacct')?.textContent.includes('離線生')", 10);
  // 斷網（App 版的遊戲檔案在 App 裡，連不到的只有伺服器 → 擋掉 /api/）→ 重新打開：很快到標題頁
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls: ["*/api/*"] });
  let coins = 0;
  try {
  const t0 = Date.now();
  await send("Page.reload");
  await waitFor("!!document.querySelector('#app > .screen.title')", 15);
  const took = Date.now() - t0;
  assert(took < 5000, `斷網時進標題太慢（${took} ms）`);
  // 離線玩：打完一場、晶幣變多
  await js(`(() => { Object.assign(window.__game.save, { look: 'girl', attr: '${process.env.ATTR ?? "fire"}', seenIntro: true }); window.__game.go('battle', { grade: 'g1', mode: 'stage', stage: 0 }); return 1; })()`);
  await waitFor("!!document.querySelector('.battle')", 15);
  assert((await js(PLAY)) === "result", "斷網時打不完一場");
  coins = await js("window.__game.save.coins");
  assert(coins > 0, "沒拿到晶幣");
  // 網路回來 → 重新打開：雲端存檔要是離線玩的那份
  } finally { await send("Network.setBlockedURLs", { urls: [] }); }
  await open();
  await waitFor("document.querySelector('.titleacct')?.textContent.includes('離線生')", 10);
  await sleep(1500);
  assert((await js("window.__game.save.coins")) === coins, "離線玩的進度被蓋掉了");
  const det = await A("GET", `/api/admin/students/${st.id}`);
  assert((det.save?.coins ?? det.student?.save?.coins ?? coins) === coins || JSON.stringify(det).includes(`"coins":${coins}`), "雲端沒有收到離線的進度");
  await js("localStorage.clear(); 1");
  await A("DELETE", `/api/admin/classes/${c.id}`);
});

await check("連線慢：打開時連不上，登入鈕會自己恢復（不用重新整理）、登入視窗不會被關掉", async () => {
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls: ["*/api/health*"] });
  try {
    await open();
    await waitFor("document.querySelector('.titleacct')?.textContent.includes('連線中')", 10);
    assert(await js("document.querySelector('.titleacct').disabled"), "還沒連上，登入鈕應該不能按");
    await js("window.__samePage = 1");
  } finally { await send("Network.setBlockedURLs", { urls: [] }); }
  await tapLogin();
  await waitFor("!!document.querySelector('.cloudinput')", 5);
  assert(await js("window.__samePage === 1"), "頁面被重新整理了");
  await sleep(1500);
  assert(await js("!!document.querySelector('.cloudinput')"), "登入視窗自己不見了");
  await js("document.querySelector('.cloudback').remove()");
});

await check("網站剛換版本、拿到的檔案新舊混在一起：不會卡在「載入中」，會自己重新打開", async () => {
  // 第一次打開：有一個檔案找不到；第二次：拿到舊的檔案（少了新程式要用的東西）；第三次正常
  let n = 0; const seen = [], hook = (m) => {
    const d = JSON.parse(m.data); if (d.method !== "Fetch.requestPaused") return; const id = { requestId: d.params.requestId };
    n++; if (n > 2) return void send("Fetch.continueRequest", id);
    send("Fetch.fulfillRequest", { ...id, responseCode: n === 1 ? 404 : 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from("export const old = 1;").toString("base64") });
  };
  ws.addEventListener("message", hook); await send("Fetch.enable", { patterns: [{ urlPattern: "*/src/fx-prefs.js*" }] });
  const before = errors.length;
  try {
    await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/math/?mute` });
    for (let i = 0; i < 200; i++) { const t = await js("window.__game ? 'ok' : document.querySelector('#preboot .ldmsg')?.textContent ?? ''").catch(() => ""); if (t && seen.at(-1) !== t) seen.push(t); if (t === "ok") break; await sleep(200); }
    assert(seen.at(-1) === "ok", `一直打不開，畫面停在「${seen.at(-1)}」`);
    assert(seen.some((t) => t.includes("正在更新")), `沒有告訴玩家正在更新：${JSON.stringify(seen)}`);
    await waitFor("!!document.querySelector('.screen.title')", 20);
    assert(n === 3, `應該第三次就打開（實際 ${n} 次）`);
  } finally { ws.removeEventListener("message", hook); await send("Fetch.disable"); errors.length = before; }        // 故意弄壞的那兩次會有錯誤訊息，不算
});

// 版本更新：用打包好的 dist（跟 Cloudflare 一樣）→ 先開一次（裝好更新程式）→ 伺服器換成新版本 → 再開，應該自動更新到新版本
await check("版本更新：伺服器有新版本 → 下載更新 → 換成新版本", async () => {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, [path.join(root, "tools/pack-deploy.mjs")], { stdio: "ignore" });
  const dist = path.join(tmp, "dist");
  fs.cpSync(path.join(root, "dist"), dist, { recursive: true });
  const P2 = PORT + 1;
  await startServer(P2, { DIST: dist });
  const v1 = JSON.parse(fs.readFileSync(path.join(dist, "math/version.json"), "utf8")).version;
  await send("Page.navigate", { url: `http://127.0.0.1:${P2}/math/?mute` });
  await waitFor("!!document.querySelector('.screen.title')", 20);
  await waitFor("!!navigator.serviceWorker.controller", 60);              // 更新程式裝好了
  assert((await js("document.querySelector('meta[name=mosu-version]').content")) === v1, "版本號不對");
  // 更新程式接手之後重新打開頁面（從裝置上讀）一定要打得開（2026-11-30：存到轉址過的頁面會變成「無法連上這個網站」）
  await send("Page.navigate", { url: `http://127.0.0.1:${P2}/math/?mute&app=android&shell=1` });
  await waitFor("!!document.querySelector('.screen.title')", 20);
  await js("sessionStorage.clear(); 1");
  // 裝置裡存的遊戲檔案壞了（以前更新時混到舊檔案）：會自己清掉重抓，存檔不能不見
  const before = errors.length, title = "!!window.__game && !!document.querySelector('.screen.title')";
  await js(`(async () => { window.__game.save.lv = 7; (await import('/math/src/save.js')).writeSave(window.__game.save, { silent: true }); const c = await caches.open('mosu-${v1}'); await c.put('/math/src/fx-prefs.js', new Response('export const old = 1;', { headers: { 'content-type': 'text/javascript' } })); return 1; })()`);
  await send("Page.navigate", { url: `http://127.0.0.1:${P2}/math/?mute` });
  await waitFor(title, 40);
  assert((await js("window.__game.save.lv")) === 7, "存檔不見了");
  await waitFor("!!navigator.serviceWorker.controller", 60);
  assert(!(await js(`caches.open('mosu-${v1}').then((c) => c.match('/math/src/fx-prefs.js')).then((r) => (r ? r.text() : '')).then((t) => t.startsWith('export const old'))`)), "壞掉的檔案還留在裝置裡");
  errors.length = before;
  // 換成新版本。像真的網站一樣，一開始有些檔案還是舊的（先是更新程式，再來是頁面、更新紀錄），過幾秒才全部換好：舊的不能存進新版本裡
  const v2 = "e2e" + Date.now().toString(36), file = (f) => path.join(dist, f), read = (f) => fs.readFileSync(file(f), "utf8"), { createHash } = await import("node:crypto");
  const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16), page = read("math/index.html").replace(`content="${v1}"`, `content="${v2}"`), log = read("math/src/changelog.js") + "\n// 新版本\n";
  let sw = read("math/sw.js").replace(JSON.stringify(v1), JSON.stringify(v2)); for (const [f, s] of [["math/index.html", page], ["math/src/changelog.js", log]]) sw = sw.replace(sha(read(f)), sha(s));
  fs.writeFileSync(file("math/version.json"), read("math/version.json").replaceAll(v1, v2));
  await sleep(31_000);                                                    // 後台的版本號快取 30 秒
  await js("sessionStorage.clear(); 1");
  await send("Page.navigate", { url: `http://127.0.0.1:${P2}/math/?mute` });
  await sleep(4000); fs.writeFileSync(file("math/sw.js"), sw); await sleep(7000); fs.writeFileSync(file("math/index.html"), page); fs.writeFileSync(file("math/src/changelog.js"), log);
  await waitFor(`document.querySelector('meta[name=mosu-version]')?.content === '${v2}' && ${title}`, 90);
  await waitFor(`caches.open('mosu-${v2}').then((c) => c.match('/math/src/changelog.js')).then((r) => (r ? r.text() : '')).then((t) => t.includes('// 新版本'))`, 40);
  assert(await js(`caches.open('mosu-${v2}').then((c) => c.match('/math/')).then((r) => r.text()).then((t) => t.includes('${v2}'))`), "存下來的頁面是舊的");
});

ws.close(); cleanup();
await sleep(500);
try { fs.rmSync(profile, { recursive: true, force: true }); fs.rmSync(tmp, { recursive: true, force: true }); } catch {}   // Windows 上 Chrome 剛關掉時資料夾可能還鎖著
console.log(failed ? `\n${failed} 項失敗` : "\n全部通過");
process.exit(failed ? 1 : 0);
