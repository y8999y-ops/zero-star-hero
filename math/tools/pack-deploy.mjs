// 打包 Cloudflare Workers 靜態資源到 dist/：
//   dist/math/      遊戲前端、程式像素圖、美術資源與建置好的題庫（不含 raw/art/docs）
//   dist/admin/     教師管理後台
//   dist/pixelfx/   戰鬥特效相依模組（從 ../pixelfx/src 複製）

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import crypto from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

function copy(src, dst) {
  if (!fs.existsSync(src)) { console.warn("略過不存在的路徑：", src); return; }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// 1. 遊戲本體 -> dist/math/
for (const rel of ["index.html", "privacy.html", "manifest.json", "style.css", "src", "fx", "assets", "data/questions/built", "data/quiz"]) {
  copy(path.join(root, rel), path.join(dist, "math", rel));
}

// 2. 教師後台 -> dist/admin/（遊戲標題頁的 QR Code 也用到 admin/qr.js → 另外放一份到 dist/math/admin/）
copy(path.join(root, "admin"), path.join(dist, "admin"));
copy(path.join(root, "admin", "qr.js"), path.join(dist, "math", "admin", "qr.js"));

// 3. pixelfx 特效庫 -> dist/pixelfx/src/
const pixelfxSrc = path.resolve(root, "..", "pixelfx", "src");
if (!fs.existsSync(pixelfxSrc)) {
  // Cloudflare 自動部署時 pixelfx（git submodule）可能還沒抓下來 → 先抓
  console.log("抓取 pixelfx 子模組…");
  try { execSync("git submodule update --init --depth 1 pixelfx", { cwd: path.resolve(root, ".."), stdio: "inherit" }); } catch {}
}
if (fs.existsSync(pixelfxSrc)) {
  copy(pixelfxSrc, path.join(dist, "pixelfx", "src"));
} else {
  console.error("❌ 找不到 ../pixelfx/src（戰鬥特效會壞掉），停止打包");
  process.exit(1);
}

// 3b. Android App 的網站驗證檔（App 和網站互相認證，App 才會全螢幕、沒有網址列）
const links = path.join(root, "app", "android", "assetlinks.json");
if (fs.existsSync(links)) {
  copy(links, path.join(dist, ".well-known", "assetlinks.json"));
  copy(links, path.join(dist, "math", "assetlinks.json"));      // 備份一份：靜態檔服務不收「.」開頭的資料夾時，Worker 從這裡給
}

// 4. 版本號、更新程式（2026-11-30 第 2 批：線上遊戲基礎）
//   version.json：後台 /api/version 讀這個告訴遊戲「最新版本」
//   index.html 加上 <meta name="mosu-version">：遊戲知道自己是哪一版
//   sw.js：更新程式（tools/sw-template.js），存好這一版的全部檔案
let version = (process.env.WORKERS_CI_COMMIT_SHA || "").slice(0, 7);
if (!version) { try { version = execSync("git rev-parse --short=7 HEAD", { cwd: root }).toString().trim(); } catch {} }
if (!version) version = "t" + Date.now().toString(36);
const builtAt = new Date().toISOString();
fs.writeFileSync(path.join(dist, "math", "version.json"), JSON.stringify({ version, builtAt }));
const idx = path.join(dist, "math", "index.html");
fs.writeFileSync(idx, fs.readFileSync(idx, "utf8").replace("<head>", `<head>
  <meta name="mosu-version" content="${version}">`));
const cached = [];
(function list(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) list(p);
    else cached.push("/" + path.relative(dist, p).split(path.sep).join("/"));
  }
})(path.join(dist, "math"));
(function list(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) list(p);
    else cached.push("/" + path.relative(dist, p).split(path.sep).join("/"));
  }
})(path.join(dist, "pixelfx"));
const files = cached.filter((f) => f !== "/math/version.json" && f !== "/math/sw.js" && f !== "/math/files.json");
// 更新包清單（2026-11-30 純軟體版）：每個檔案的指紋。App 開啟時比對，只下載改過的檔案（像線上手遊的「下載更新資源」）
//   網頁的更新程式（sw.js）也用同一份：指紋對得上才存進裝置（2026-12-23）
let hashes = {};
{
  const hash = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(dist, f.slice(1)))).digest("hex").slice(0, 16);
  const list = cached.filter((f) => f !== "/math/sw.js" && f !== "/math/files.json");
  const map = Object.fromEntries(list.map((f) => [f, hash(f)]));
  hashes = Object.fromEntries(files.map((f) => [f, map[f]]));
  fs.writeFileSync(path.join(dist, "math", "files.json"), JSON.stringify({ version, builtAt, files: map }));
}
const sw = fs.readFileSync(path.join(root, "tools", "sw-template.js"), "utf8").replace('"__VERSION__"', JSON.stringify(version)).replace("__HASHES__", JSON.stringify(hashes));
fs.writeFileSync(path.join(dist, "math", "sw.js"), sw);
console.log(`版本 ${version}（更新程式會存 ${files.length} 個檔案）`);

// 統計打包檔案數與大小
let nFiles = 0, bytes = 0;
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else { nFiles++; bytes += fs.statSync(p).size; }
  }
}
walk(dist);
console.log(`打包完成：dist/（${nFiles} 個檔案，約 ${(bytes / 1024 / 1024).toFixed(2)} MB）`);
