// 《魔數學院》Windows 版（Electron，2026-11-30 純軟體版）
//   遊戲檔案內建在軟體裡（resources/game），網址是 app://mosu/math/ → 點開馬上玩、不靠瀏覽器
//   更新：遊戲開啟時問伺服器版本，有新版就下載「改過的檔案」到 %APPDATA%\魔數學院\game-<版本>\，下次從那裡讀（像線上手遊下載更新資源）
//   F11 切換全螢幕（預設全螢幕）；Esc 離開全螢幕
const { app, BrowserWindow, protocol, ipcMain, shell, net, Menu } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");

const SERVER = "https://mosu-academy.y8999y.workers.dev";
const SHELL = 3;                                  // 外殼版本（後台「App 最低版本」的 windows 比這個大就要求更新軟體）

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

const bundled = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "game");
const dataDir = () => app.getPath("userData");
const activeFile = () => path.join(dataDir(), "active.json");

/** 現在用哪一份遊戲檔案：下載過的更新（有完整的 files.json）或內建的 */
function activeDir() {
  try {
    const a = JSON.parse(fs.readFileSync(activeFile(), "utf8"));
    if (a?.dir && fs.existsSync(path.join(a.dir, "math", "files.json"))) return a.dir;
  } catch {}
  return bundled;
}
const readManifest = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "math", "files.json"), "utf8")); } catch { return null; } };

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif", ".woff2": "font/woff2", ".ttf": "font/ttf" };

function serve(req) {
  const url = new URL(req.url);
  let p = decodeURIComponent(url.pathname);
  if (p === "/" || p === "") p = "/math/index.html";
  if (p.endsWith("/")) p += "index.html";
  const root = activeDir();
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(path.normalize(root)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return new Response("Not Found", { status: 404 });
  let body = fs.readFileSync(file);
  // 告訴遊戲：這是 Windows 版、外殼第幾版、後台在哪裡
  if (p === "/math/index.html") body = Buffer.from(body.toString("utf8").replace("<head>", `<head>\n  <meta name="mosu-api" content="${SERVER}">\n  <meta name="mosu-shell" content="${SHELL}">`));
  // no-store：更新之後重新載入一定讀到新的檔案（2026-11-30：沒加的話會用快取裡的舊程式，新功能沒生效）
  return new Response(body, { headers: { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" } });
}

// ── 更新：比對伺服器的 files.json，只下載改過的檔案 ──
let updating = null;
async function applyUpdate(win, target) {
  if (updating) return updating;
  updating = (async () => {
    const send = (done, total) => { try { win.webContents.send("mosu-progress", { done, total }); } catch {} };
    const remote = await (await net.fetch(`${SERVER}/math/files.json`, { cache: "no-store" })).json();
    if (!remote?.version || (target && remote.version !== target)) throw new Error("伺服器版本不一致");
    const cur = activeDir(), curMan = readManifest(cur) ?? { files: {} };
    const dir = path.join(dataDir(), `game-${remote.version}`);
    const tmp = dir + ".part";
    fs.rmSync(tmp, { recursive: true, force: true });
    const entries = Object.entries(remote.files);
    let done = 0;
    const queue = [...entries];
    const worker = async () => {
      while (queue.length) {
        const [f, h] = queue.shift();
        const out = path.join(tmp, f.slice(1));
        fs.mkdirSync(path.dirname(out), { recursive: true });
        const old = path.join(cur, f.slice(1));
        if (curMan.files[f] === h && fs.existsSync(old)) fs.copyFileSync(old, out);   // 沒改過：從現在的複製
        else {
          const r = await net.fetch(`${SERVER}${f}`, { cache: "no-store" });
          if (!r.ok) throw new Error(`下載失敗 ${f}（${r.status}）`);
          const buf = Buffer.from(await r.arrayBuffer());
          if (crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16) !== h) throw new Error(`檔案不完整 ${f}`);
          fs.writeFileSync(out, buf);
        }
        done++;
        if (done % 10 === 0 || done === entries.length) send(done, entries.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    fs.writeFileSync(path.join(tmp, "math", "files.json"), JSON.stringify(remote));
    fs.rmSync(dir, { recursive: true, force: true });
    fs.renameSync(tmp, dir);
    const prev = cur !== bundled ? cur : null;
    fs.writeFileSync(activeFile(), JSON.stringify({ version: remote.version, dir }));
    if (prev && prev !== dir) fs.rmSync(prev, { recursive: true, force: true });       // 刪掉上一版
    try { await win.webContents.session.clearCache(); await win.webContents.session.clearCodeCaches({}); } catch {}   // 清掉舊程式的快取
    return remote.version;
  })().finally(() => { updating = null; });
  return updating;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360,
    fullscreen: true, backgroundColor: "#17122a", title: "魔數學院", autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  win.loadURL("app://mosu/math/");
  // 外部連結（後台、Google Play…）用系統瀏覽器開
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === "Escape" && win.isFullScreen()) win.setFullScreen(false);
    else if (input.key === "F12" && !app.isPackaged) win.webContents.toggleDevTools();
  });
  return win;
}

app.whenReady().then(async () => {
  // 外殼更新後（或上次更新到一半）第一次開：清一次快取，確保讀到現在這一版的檔案
  try { const { session } = require("electron"); await session.defaultSession.clearCache(); await session.defaultSession.clearCodeCaches({}); } catch {}
  protocol.handle("app", serve);
  ipcMain.handle("mosu-info", () => ({ platform: "windows", shell: SHELL, version: readManifest(activeDir())?.version ?? "dev" }));
  ipcMain.handle("mosu-update", (e, target) => applyUpdate(BrowserWindow.fromWebContents(e.sender), target));
  ipcMain.handle("mosu-open", (e, url) => { if (/^https?:/.test(url)) shell.openExternal(url); });
  ipcMain.handle("mosu-quit", () => app.quit());               // 標題頁的「退出遊戲」
  ipcMain.handle("mosu-fullscreen", (e) => { const w = BrowserWindow.fromWebContents(e.sender); w.setFullScreen(!w.isFullScreen()); return w.isFullScreen(); });
  createWindow();
});
app.on("window-all-closed", () => app.quit());
