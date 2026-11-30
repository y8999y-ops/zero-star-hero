// 整場遊戲的自動測試（2026-11-30 工程整理）：開本地雲端版伺服器 → 用無頭 Chrome 真的玩一遍 → 有錯就失敗。
//   npm run test:e2e
// 會測：標題頁、開場動畫按跳過到選人、主線第 1 關打完到結算、學院訓練打完、王戰打完、QR Code、登入彈窗。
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

// 1. 伺服器（本地雲端版：遊戲＋後台＋假的 D1）
const server = spawn(process.execPath, [path.join(root, "tools/local-worker.mjs")], { env: { ...process.env, PORT: String(PORT), ADMIN_PASSWORD: "e2e-test" }, stdio: "ignore" });
procs.push(server);
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {} await sleep(200); }

// 2. 無頭 Chrome
const chromePath = findChrome();
if (!chromePath) { console.error("找不到 Chrome／Edge，請設 CHROME 環境變數"); process.exit(1); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "mosu-e2e-"));
const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", "--no-sandbox", "--mute-audio", `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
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
await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });

// 3. 測試
let failed = 0;
async function check(name, fn) {
  const before = errors.length;
  try {
    await fn();
    if (errors.length > before) throw new Error("主控台有錯誤：" + errors.slice(before).join(" | "));
    console.log(`✔ ${name}`);
  } catch (e) { failed++; console.log(`✖ ${name}\n    ${e.message}`); }
}
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const waitFor = async (expr, sec = 30) => { for (let i = 0; i < sec * 5; i++) { if (await js(expr)) return true; await sleep(200); } throw new Error(`等不到：${expr}`); };
const open = async (q = "") => { await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/math/?mute${q}` }); await waitFor("!!window.__game && !!document.querySelector('#app > .screen')", 20); };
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
const SAVE = (extra = "") => `(() => { localStorage.clear(); const g = window.__game; Object.assign(g.save, { look: 'girl', attr: 'fire', seenIntro: true ${extra} }); return 1; })()`;

await check("標題頁打得開、有開始按鈕和 QR Code", async () => {
  await open();
  await waitFor("!!document.querySelector('.screen.title .btn.gold.big')");
  assert(await js("!!document.querySelector('.titleqr')"), "沒有 QR Code 按鈕");
});

await check("QR Code 彈窗：有圖、有網址、能關掉", async () => {
  await js("document.querySelector('.titleqr').click()");
  await waitFor("!!document.querySelector('.qrbox svg')", 5);
  assert((await js("document.querySelector('.qrurl').textContent")).includes("/math/"), "網址不對");
  await js("document.querySelector('.cloudmodal .btn.gold').click()");
  await waitFor("!document.querySelector('.qrbox')", 5);
});

await check("登入彈窗：學生／老師兩個分頁", async () => {
  await waitFor("!!document.querySelector('.titleacct')", 10);
  await js("document.querySelector('.titleacct').click()");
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

await check("王戰打完到結算、題目不會晃也不會被遮", async () => {
  await open(); await js(SAVE(", lv: 12"));
  await js("window.__game.go('battle', { grade: 'g1', mode: 'boss' }); 1");
  await waitFor("!!document.querySelector('.battle')", 20);   // 第一次遇到某種怪物會先有頁頁的對話（PLAY 會點掉）
  await js("window.__seenMv = false; window.__mvIv = setInterval(() => { if (document.querySelector('.mv-shake, .mv-ink, .btn.answer.blot, .answers.shuffling')) window.__seenMv = true; }, 100); 1");
  assert((await js(PLAY)) === "result", "沒有打到結算");
  assert(!(await js("clearInterval(window.__mvIv), window.__seenMv")), "有干擾作答的招式");
});

ws.close(); cleanup();
await sleep(500);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}   // Windows 上 Chrome 剛關掉時資料夾可能還鎖著
console.log(failed ? `\n${failed} 項失敗` : "\n全部通過");
process.exit(failed ? 1 : 0);
