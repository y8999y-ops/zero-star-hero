// 打包 Windows 版：node app/windows/build.mjs（在 math/ 底下跑；npm run windows）
//   1. 打包網站（dist/）→ 把 dist/math、dist/pixelfx 複製到 app/windows/game（內建在軟體裡的遊戲）
//   2. electron-builder → app/windows/dist/魔數學院-安裝-<版本>.exe
//   只想先開來看：node app/windows/build.mjs --run
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const math = path.resolve(here, "../..");
execFileSync(process.execPath, [path.join(math, "tools/pack-deploy.mjs")], { stdio: "inherit" });
const game = path.join(here, "game");
fs.rmSync(game, { recursive: true, force: true });
fs.cpSync(path.join(math, "dist/math"), path.join(game, "math"), { recursive: true });
fs.cpSync(path.join(math, "dist/pixelfx"), path.join(game, "pixelfx"), { recursive: true });
fs.rmSync(path.join(game, "math/sw.js"), { force: true });            // 軟體版不用網頁的更新程式
fs.copyFileSync(path.join(math, "assets/app/icon-512.png"), path.join(here, "icon.png"));
const v = JSON.parse(fs.readFileSync(path.join(game, "math/files.json"), "utf8")).version;
console.log(`內建遊戲版本 ${v}`);
const bin = (n) => path.join(here, "node_modules", ".bin", process.platform === "win32" ? `${n}.cmd` : n);
if (process.argv.includes("--run")) execFileSync(bin("electron"), ["."], { cwd: here, stdio: "inherit", shell: true });
else execFileSync(bin("electron-builder"), ["--win", "nsis"], { cwd: here, stdio: "inherit", shell: true });
