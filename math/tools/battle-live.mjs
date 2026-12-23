// 在「真的遊戲」裡看新特效：開本地伺服器＋背景的 Chrome，進一場戰鬥，自己控制時間一格一格走，連介面一起拍下來。
// 用法（在 math/ 底下）：node tools/battle-live.mjs 輸出資料夾 [格號 0,8,14,20（0.04 秒一格，0＝放招前）]
//   環境變數 GRADE=g1|g2|g34|g56|jh  ATTR=fire  TIER=1  KIND=ink  BOSS=1（打王）  SUB=water（副屬性）  LOOK=girl|boy  PET=1
//            SIZE=844x390  DPR=2  OLD=1（強迫走舊畫法）  SLOW=4（處理器放慢幾倍）  GRAY=1（還沒恢復色彩）
//            ACT=spawn|hurt|melt|sink（不放招，改拍怪物的動作：出場、攻擊主角、被打倒散開、縮回墨水；BOSS=1 就是王的）
//            PLAIN=1（跟玩家一樣：還沒通過的新特效不打開）
//            SKIP=1（先把對話點掉；有解封印的關卡會看到操作板）
//            PROFILE=1（跟 EVAL 一起用：列出最花時間的函式）
//            EVAL='程式'（不拍照，進戰鬥後跑一段程式並印出結果；window.__stage 是戰鬥畫面）
//            REC=5（真的答對一題，照實際速度把整個畫面錄 5 秒；檔名是離打中幾毫秒，後面的格號不用給）。可以一起用 TIER、ULT、KILL、BOSS；WRONG=1 改成答錯（被怪物攻擊）、NOFILM=1 不錄影，只量遊戲自己有沒有停頓
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const env = process.env, [out = ".", list = "0,8,14,18,21,24,28,36"] = process.argv.slice(2), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), [VW, VH] = (env.SIZE ?? "844x390").split("x").map(Number);
const PORT = 8900 + Math.floor(Math.random() * 400), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "live-")), procs = []; process.on("exit", () => procs.forEach((p) => { try { p.kill(); } catch {} }));
const bye = (c) => { procs.forEach((p) => { try { p.kill(); } catch {} }); setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} process.exit(c); }, 400); };
procs.push(spawn(process.execPath, [path.join(root, "tools/local-worker.mjs")], { env: { ...env, PORT: String(PORT), ADMIN_PASSWORD: "live", DB_FILE: path.join(tmp, "db.sqlite") }, stdio: "ignore" }));
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {} await sleep(150); }
const CH = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p)), cdp = 9900 + Math.floor(Math.random() * 90);
procs.push(spawn(CH, ["--headless=new", "--mute-audio", "--no-first-run", ...(env.NOGPU ? ["--disable-gpu"] : []), `--remote-debugging-port=${cdp}`, `--user-data-dir=${path.join(tmp, "p")}`, "about:blank"], { stdio: "ignore" }));
let ws; for (let i = 0; i < 300 && !ws; i++) { try { const p = (await (await fetch(`http://127.0.0.1:${cdp}/json`)).json()).find((t) => t.type === "page"); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {} if (!ws) await sleep(100); }
if (!ws) { console.error("背景的瀏覽器 30 秒內沒有開起來（電腦太忙？），再跑一次"); bye(1); await sleep(9e3); }
await new Promise((r) => (ws.onopen = r)); let id = 0; const pend = new Map(), errs = [], film = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } if (d.method === "Page.screencastFrame") { film.push([d.params.metadata.timestamp * 1000, d.params.data]); ws.send(JSON.stringify({ id: ++id, method: "Page.screencastFrameAck", params: { sessionId: d.params.sessionId } })); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); if (d.method === "Runtime.consoleAPICalled" && ["error", "info"].includes(d.params.type)) errs.push(`[${d.params.type}] ` + d.params.args.map((a) => a.value ?? a.description).join(" ")); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }), js = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "err"); return r.result?.result?.value; };
const until = async (e, sec = 20) => { for (let i = 0; i < sec * 10; i++) { if (await js(e).catch(() => false)) return; await sleep(100); } throw new Error("等不到：" + e); };
try {
  await send("Runtime.enable"); await send("Page.enable"); await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__testAgree = true" }); await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: Number(env.DPR ?? 2), mobile: true });
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/math/?mute${env.PLAIN ? "" : "&newfx"}${env.OLD ? "&no3d" : ""}` }); await until("!!window.__game && !!document.querySelector('#app > .screen:not(.boot)')");
  const G = env.GRADE ?? "g1", attr = env.ATTR ?? "fire";
  await js(`(() => { localStorage.clear(); const g = window.__game; Object.assign(g.save, { look: '${env.LOOK ?? "girl"}', attr: '${attr}', seenIntro: true, lv: 12, stars: ${env.GRAY ? "{}" : `{ '${G}-boss': 3 }`} ${env.PET ? ", pets: g.save.pets" : ""} }); g.go('battle', { grade: '${G}', mode: '${env.BOSS ? "boss" : "stage"}', stage: 0 }); return 1; })()`);
  await until("!!window.__stage && !!window.__stage.monster && window.__stage.monster.rise >= 1", 30); await sleep(1600);
  if (env.SKIP) for (let i = 0; i < 6; i++) { await js("(() => { document.querySelector('.talk, .dialog')?.click(); return 1; })()"); await sleep(350); }
  if (env.SLOW) await send("Emulation.setCPUThrottlingRate", { rate: Number(env.SLOW) });
  if (env.KIND) await js(`(() => { const s = window.__stage; s.spawn(${!!env.BOSS}, '${env.KIND}'); Object.assign(s.monster, { rise: 1, hp: 90, maxHp: 90 }); return 1; })()`);
  // PROFILE=1：跑 EVAL 的時候順便記每個函式花多少時間，印出最花的前 24 個
  if (env.PROFILE) {
    await send("Profiler.enable"); await send("Profiler.setSamplingInterval", { interval: 200 }); await send("Profiler.start"); console.log(await js(env.EVAL)); const { result: { profile: P } } = await send("Profiler.stop"), T = new Map(), dt = P.timeDeltas, by = new Map(P.nodes.map((n) => [n.id, n])); let all = 0;
    P.samples.forEach((q, i) => { const n = by.get(q), k = `${n.callFrame.functionName || "(無名)"}  ${n.callFrame.url.split("/").slice(-2).join("/")}:${n.callFrame.lineNumber + 1}`; T.set(k, (T.get(k) ?? 0) + dt[i]); all += dt[i]; });
    for (const [k, v] of [...T].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${((v / all) * 100).toFixed(1).padStart(5)}%  ${(v / 1000).toFixed(0).padStart(5)} ms  ${k}`); bye(0); await sleep(9e3);
  }
  if (env.EVAL) { console.log(await js(env.EVAL)); if (errs.length) console.log("主控台：", errs.join("\n")); bye(0); await sleep(9e3); }
  // REC：照真的流程答一題（算得出來的才按；第一題算不出來就重開一場），照實際速度錄下來
  if (env.REC) {
    fs.mkdirSync(out, { recursive: true }); const go = `window.__game.go('battle', { grade: '${G}', mode: '${env.BOSS ? "boss" : "stage"}', stage: 0 })`;
    const pick = await js(`(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)), norm = (t) => t.replace(/[,，\\s]/g, "").replace(/−|－/g, "-");
      for (let k = 0; k < 8; k++) {
        window.__game.save.energy = ${env.ULT ? 3 : 0}; const old = window.__stage; ${go}; const root = () => (window.__stage !== old ? window.__stage?.cv.closest('.battle') : null); for (let i = 0; i < 120 && !root()?.querySelector('.btn.answer:not(:disabled)'); i++) { document.querySelector('.talk, .dialog')?.click(); await w(150); }
        const t = norm(root()?.querySelector('.bubble')?.textContent ?? "").replace(/×/g, "*").replace(/÷/g, "/").match(/^([\\d.+\\-*/()]+)[=＝][?？]$/); if (!t) continue; const v = String(Function("return " + t[1])()), b = [...root().querySelectorAll('.btn.answer')].find((x) => norm(x.textContent).replace(/^[A-DＡ-Ｄ][.、．]?/, "") === v); if (!b) continue;
        const s = window.__stage, m = s.monster, C = s.cast.bind(s), U = s.ultimate.bind(s), T = ${Number(env.TIER ?? 0)}; if (m && ${!env.BOSS}) { m.qLeft = ${env.KILL ? 1 : 3}; ${env.KILL ? "" : "m.hp = m.maxHp = m.maxHp * 2;"} } window.mark = {};
        const now = () => performance.timeOrigin + performance.now(), wrap = (p) => { window.mark.cast = now(); p.then(() => (window.mark.hit = now())); return p; }; s.cast = (t, ...r) => wrap(C(T || t, ...r)); s.ultimate = (...r) => wrap(U(...r)); const D = s.draw.bind(s); let prev = now(); s.draw = () => { const a = now(); if (window.mark.cast) { if (a - prev > (window.mark.gap ?? 0)) { window.mark.gap = a - prev; window.mark.at = prev - (window.mark.hit ?? a); } window.mark.n = (window.mark.n ?? 0) + 1; } prev = a; D(); }; const H = s.hurt.bind(s); s.hurt = (f) => { window.mark.cast = now(); return H((...a) => { window.mark.hit = now(); f?.(...a); }); }; window.press = () => { const n = [...document.querySelectorAll('.btn.answer:not(:disabled)')].find((x) => norm(x.textContent).replace(/^[A-DＡ-Ｄ][.、．]?/, "") ${env.WRONG ? "!==" : "==="} v); n?.click(); return !!n; }; await w(${env.BOSS ? 1800 : 700}); return t[1] + " = " + v; }
      return ""; })()`);
    if (!pick) throw new Error("八場的第一題都算不出來，再跑一次");
    if (!env.NOFILM) await send("Page.startScreencast", { format: "jpeg", quality: 82, everyNthFrame: 3 }); await sleep(250); for (let i = 0; i < 20 && !(await js("window.press()")); i++) await sleep(150); if (env.WRONG) for (let i = 0; i < 12 && !(await js("window.mark.cast ?? 0")); i++) { await sleep(500); await js("window.press()"); }      // 第一次選錯會有「回流」再選一次：一直選錯到怪物打過來 for (let i = 0; i < 90 && !(await js("window.mark.hit ?? 0")); i++) await sleep(100);
    await sleep(Number(env.REC) * 1000); await send("Page.stopScreencast"); const { cast, hit, gap, at, n: drawn } = await js("window.mark"); for (const f of fs.readdirSync(out)) if (/^[+-]\d+\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
    for (const [t, d] of film) { const n = Math.round(t - hit); fs.writeFileSync(path.join(out, `${n < 0 ? "-" : "+"}${String(Math.abs(n)).padStart(5, "0")}.jpg`), Buffer.from(d, "base64")); }
    console.log(`${pick}：${film.length} 張，出手到打中 ${Math.round(hit - cast)} 毫秒；遊戲自己畫了 ${drawn} 格，最長停 ${Math.round(gap)} 毫秒（打中後 ${Math.round(at)} 毫秒）；錄影漏格不算遊戲卡`); if (errs.length) console.log("主控台：", errs.join("\n")); bye(0); await sleep(9e3);
  }
  // 接手時間：遊戲自己的迴圈照跑但不動畫面，改由這裡一格一格走
  await js(`(() => { const s = window.__stage; s.u0 = s.update.bind(s); s.d0 = s.draw.bind(s); s.update = s.draw = () => {}; window.go1 = (dt = 0.04) => { for (let i = 0; i < 3; i++) s.u0(dt / 3); s.d0(); }; for (let i = 0; i < 20; i++) go1(); document.querySelectorAll('.qstack,.answers,.pagepage').forEach((n) => (n.style.${env.UI ? "outline" : "visibility"} = '${env.UI ? "" : "hidden"}')); return 1; })()`);
  fs.mkdirSync(out, { recursive: true }); const want = list.split(",").map(Number), last = Math.max(...want); let k = 0;
  const shot = async (n) => { const r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, String(n).padStart(2, "0") + ".png"), Buffer.from(r.result.data, "base64")); };
  if (want.includes(0)) await shot(0);
const ACT = { spawn: `s.spawn(${!!env.BOSS}, s.monster.kind); Object.assign(s.monster, { hp: 90, maxHp: ${env.BOSS ? "undefined" : 90} })`, hurt: "s.hurt()", melt: "if (s.monster) s.monster.hp = 0; s.purify()", sink: "s.purify(true)" }[env.ACT];
  if (ACT) await js(`(() => { const s = window.__stage; ${ACT}; s.lastHit = 0; return 1; })()`);
  else await js(`(() => { const s = window.__stage, T = ${Number(env.TIER ?? 1)}; window.hit = null; const p = ${env.ULT ? `s.ultimate(3, ${env.SUB ? `'${env.SUB}'` : "null"})` : `s.cast(T, 3, 'big', ${env.SUB ? `'${env.SUB}'` : "null"})`}; p.then(() => { window.hit = 1; const m = s.monster; if (m && ${!env.BOSS}) { const d = ${env.KILL ? "m.hp" : "Math.min(60, m.hp - 20)"}; m.hp -= d; s.damage(d, T >= 3 || ${!!env.ULT} ? 'crit' : 'hit', ${env.ULT ? 8 : "T + 1"}); ${env.KILL ? "s.purify();" : "s.flinch();"} } }); return 1; })()`);
  for (let n = 1; n <= last; n++) { await js("go1(); 1"); if (want.includes(n)) { await shot(n); k++; } }
  console.log(`${k} 張，打中 ${await js("window.__stage.lastHit")} 秒，畫法：${await js("window.__stage.view ? '顯示卡' : '一般'")}`); if (errs.length) console.log("主控台：", errs.join("\n")); bye(0);
} catch (e) { console.error(e.message, "\n", errs.join("\n")); bye(1); }
