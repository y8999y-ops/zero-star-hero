// ⚠ 舊做法（2026-11-30 改用純軟體版 build-app.mjs）：TWA＝App 打開線上網站、靠 Chrome。留著備用（npm run android:twa）。
// 《魔數學院》Android 版打包（2026-11-30 第 4 批）：TWA＝Google 官方的「網頁變 App」，App 打開就是線上的遊戲網站。
//   node app/android/build-apk.mjs        （在 math/ 底下跑）
// 做的事：
//   1. 簽章金鑰：第一次跑時建立（存在 C:\Users\<你>\.mosu-build\，不進 git；上架之後要一直用同一把，請備份）
//   2. 讀線上網站的 manifest.json（名稱、圖示、顏色）→ 產生 Android 專案（英文路徑的 .mosu-build\android\project，避免中文路徑讓工具出錯）
//   3. 用 Gradle 打包、簽章 → app/android/dist/魔數學院.apk（安裝用）與 .aab（上 Google Play 用）
//   4. 把 App 的簽章指紋寫進 app/android/assetlinks.json → 打包網站時放到 /.well-known/assetlinks.json
//      （網站和 App 互相認證，App 才會是全螢幕、沒有網址列）
// 需要：Java 17 與 Android SDK（~/.bubblewrap/config.json 指到 Unity 附的那一套）。

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { TwaManifest, TwaGenerator, ConsoleLog } = require("@bubblewrap/core");

const HOST = "mosu-academy.y8999y.workers.dev";
const APP = JSON.parse(fs.readFileSync(path.join(here, "app.json"), "utf8"));   // 套件名稱、版本號
const work = process.env.MOSU_BUILD || path.join(os.homedir(), ".mosu-build");
const proj = path.join(work, "android", "project");
const keystore = path.join(work, "android", "mosu-release.keystore");
const secretFile = path.join(work, "android", "signing.json");
const bw = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".bubblewrap", "config.json"), "utf8"));
const keytool = path.join(bw.jdkPath, "bin", process.platform === "win32" ? "keytool.exe" : "keytool");
const log = new ConsoleLog("mosu");

// 1. 簽章金鑰
fs.mkdirSync(path.dirname(keystore), { recursive: true });
let secret;
if (fs.existsSync(secretFile) && fs.existsSync(keystore)) secret = JSON.parse(fs.readFileSync(secretFile, "utf8"));
else {
  secret = { alias: "mosu", password: crypto.randomBytes(18).toString("base64url") };
  execFileSync(keytool, ["-genkeypair", "-keystore", keystore, "-alias", secret.alias, "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
    "-storepass", secret.password, "-keypass", secret.password, "-dname", "CN=Mosu Academy, O=Mosu Academy, C=TW"], { stdio: "ignore" });
  fs.writeFileSync(secretFile, JSON.stringify(secret, null, 2));
  console.log(`建立了新的簽章金鑰：${keystore}（密碼在 ${secretFile}，請備份這兩個檔）`);
}
const listing = execFileSync(keytool, ["-list", "-v", "-keystore", keystore, "-alias", secret.alias, "-storepass", secret.password]).toString();
const sha256 = listing.match(/SHA256:\s*([0-9A-F:]+)/)?.[1];
if (!sha256) throw new Error("讀不到簽章指紋");

// 2. Android 專案
const m = await TwaManifest.fromWebManifest(`https://${HOST}/math/manifest.json`);
Object.assign(m, {
  packageId: APP.packageId,
  host: HOST,
  name: "魔數學院",
  launcherName: "魔數學院",
  startUrl: `/math/?app=android&shell=${APP.versionCode}`,     // 遊戲用 shell 判斷外殼版本（後台營運頁的「App 最低版本」）
  fullScopeUrl: new URL(`https://${HOST}/math/`),
  display: "fullscreen",
  orientation: "landscape",
  appVersionCode: APP.versionCode,
  appVersionName: APP.versionName,
  enableNotifications: false,
  enableSiteSettingsShortcut: true,      // 一定要開：Google 的 TWA 函式庫開機時會去找這個畫面，關掉會一打開就當掉（2026-11-30 實機閃退）
  fallbackType: "customtabs",
  signingKey: { path: keystore, alias: secret.alias },
  generatorApp: "mosu-build-apk",
  minSdkVersion: 24,                 // Android 7.0 以上（Google 的 TWA 函式庫最低要 24）
});
// 上一次的 Gradle 背景程式會鎖住資料夾 → 先停掉再清
if (fs.existsSync(path.join(proj, "gradlew.bat")) || fs.existsSync(path.join(proj, "gradlew"))) {
  try { execFileSync(process.platform === "win32" ? path.join(proj, "gradlew.bat") : path.join(proj, "gradlew"), ["--stop"], { cwd: proj, stdio: "ignore", shell: process.platform === "win32", env: { ...process.env, JAVA_HOME: bw.jdkPath } }); } catch {}
}
fs.rmSync(proj, { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 });
fs.mkdirSync(proj, { recursive: true });
await new TwaGenerator().createTwaProject(proj, m, log);
await m.saveToFile(path.join(proj, "twa-manifest.json"));
// 用本機 SDK 已經有的 build-tools（Unity 附的 36.0.0），Gradle 就不會去下載預設的 35（下載要先同意 SDK 授權）
{
  const g = path.join(proj, "app", "build.gradle");
  // 只選「資料夾名稱＝裡面寫的版本」的那個（36.1.0 是給 Bubblewrap 找 zipalign 用的複本，Gradle 不認）
  const bt = path.join(bw.androidSdkPath, "build-tools");
  const real = (v) => { try { return fs.readFileSync(path.join(bt, v, "source.properties"), "utf8").includes(`Pkg.Revision=${v}`); } catch { return false; } };
  const have = fs.readdirSync(bt).filter(real).sort().reverse()[0];
  fs.writeFileSync(g, fs.readFileSync(g, "utf8").replace(/compileSdkVersion (\d+)/, `compileSdkVersion $1
    buildToolsVersion "${have}"`));
}

// 3. 打包：Gradle 打包 → 對齊 → 簽章（跟 Bubblewrap 的 build 一樣的步驟，但不用回答問題）
{
  const { Config, JdkHelper, AndroidSdkTools, GradleWrapper } = require("@bubblewrap/core");
  const config = new Config(bw.jdkPath, bw.androidSdkPath);
  const jdk = new JdkHelper(process, config);
  const sdk = await AndroidSdkTools.create(process, config, jdk, log);
  const cwd = process.cwd();
  process.chdir(proj);
  try {
    const gradle = new GradleWrapper(process, sdk, proj);
    if (process.platform === "win32") gradle.gradleCmd = `"${path.join(proj, "gradlew.bat")}"`;   // 有些環境不會從目前資料夾找指令
    await gradle.assembleRelease();
    await gradle.bundleRelease();
    // 簽章：直接呼叫 apksigner／jarsigner（不經過命令列字串，路徑有空格也沒問題；密碼用環境變數傳，不會出現在紀錄裡）
    const bt = path.join(bw.androidSdkPath, "build-tools", fs.readdirSync(path.join(bw.androidSdkPath, "build-tools")).sort().reverse()[0]);
    const java = path.join(bw.jdkPath, "bin", process.platform === "win32" ? "java.exe" : "java");
    const env = { ...process.env, MOSU_KS_PASS: secret.password };
    const unsigned = path.join(proj, "app/build/outputs/apk/release/app-release-unsigned.apk");
    execFileSync(path.join(bt, process.platform === "win32" ? "zipalign.exe" : "zipalign"), ["-f", "-p", "4", unsigned, path.join(proj, "app-release-unsigned-aligned.apk")], { stdio: "ignore" });
    execFileSync(java, ["-jar", path.join(bt, "lib", "apksigner.jar"), "sign", "--ks", keystore, "--ks-key-alias", secret.alias, "--ks-pass", "env:MOSU_KS_PASS", "--key-pass", "env:MOSU_KS_PASS",
      "--out", path.join(proj, "app-release-signed.apk"), path.join(proj, "app-release-unsigned-aligned.apk")], { env, stdio: "inherit" });
    execFileSync(path.join(bw.jdkPath, "bin", process.platform === "win32" ? "jarsigner.exe" : "jarsigner"), ["-keystore", keystore, "-storepass:env", "MOSU_KS_PASS", "-keypass:env", "MOSU_KS_PASS",
      "-signedjar", path.join(proj, "app-release-bundle.aab"), path.join(proj, "app/build/outputs/bundle/release/app-release.aab"), secret.alias], { env, stdio: "ignore" });
  } finally { process.chdir(cwd); }
}
const out = path.join(here, "dist");
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(proj, "app-release-signed.apk"), path.join(out, "魔數學院.apk"));
if (fs.existsSync(path.join(proj, "app-release-bundle.aab"))) fs.copyFileSync(path.join(proj, "app-release-bundle.aab"), path.join(out, "魔數學院.aab"));

// 4. 網站驗證檔
fs.writeFileSync(path.join(here, "assetlinks.json"), JSON.stringify([{
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: APP.packageId, sha256_cert_fingerprints: [sha256] },
}], null, 2) + "\n");
console.log(`\n完成：app/android/dist/魔數學院.apk（版本 ${APP.versionName}、${APP.versionCode}）\n簽章指紋 ${sha256} 已寫進 app/android/assetlinks.json（推上去後網站會帶這個檔）`);
