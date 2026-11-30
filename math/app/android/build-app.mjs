// 《魔數學院》Android 純軟體版（Capacitor，2026-11-30）：遊戲檔案內建在 App 裡，點開馬上玩、不靠 Chrome。
//   node app/android/build-app.mjs     （在 math/ 底下跑；npm run android）
//   → app/android/dist/魔數學院.apk（安裝用）、魔數學院.aab（上 Google Play 用）
// 做的事：
//   1. 打包網站（dist/）→ 複製成 App 裡的遊戲（www/math、www/pixelfx）
//   2. 在英文路徑的 ~/.mosu-build/capacitor 建 Capacitor 專案（第一次會下載 Capacitor 和 Gradle）
//   3. 調整原生設定：橫向、全螢幕（系統列滑出來時蓋在遊戲上）、背景色、圖示、版本號
//   4. Gradle 打包 → 用同一把簽章金鑰簽（~/.mosu-build/android/，跟之前的 App 同一把 → 直接覆蓋安裝）
// 更新：遊戲內建的更新（src/app-update.js）會下載改過的檔案存進 App，不用重裝。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const math = path.resolve(here, "../..");
const APP = JSON.parse(fs.readFileSync(path.join(here, "app.json"), "utf8"));
const work = process.env.MOSU_BUILD || path.join(os.homedir(), ".mosu-build");
const proj = path.join(work, "capacitor");
const bw = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".bubblewrap", "config.json"), "utf8"));   // Java、Android SDK 的位置
const keystore = path.join(work, "android", "mosu-release.keystore");
const secret = JSON.parse(fs.readFileSync(path.join(work, "android", "signing.json"), "utf8"));
const env = { ...process.env, JAVA_HOME: bw.jdkPath, ANDROID_HOME: bw.androidSdkPath, ANDROID_SDK_ROOT: bw.androidSdkPath };
const win = process.platform === "win32";
const run = (cmd, cwd = proj) => execSync(cmd, { cwd, stdio: "inherit", env });

// 1. 遊戲檔案
execFileSync(process.execPath, [path.join(math, "tools/pack-deploy.mjs")], { stdio: "inherit" });
const www = path.join(proj, "www");
fs.mkdirSync(proj, { recursive: true });
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(path.join(math, "dist/math"), path.join(www, "math"), { recursive: true });
fs.cpSync(path.join(math, "dist/pixelfx"), path.join(www, "pixelfx"), { recursive: true });
fs.rmSync(path.join(www, "math/sw.js"), { force: true });
fs.writeFileSync(path.join(www, "index.html"), '<!doctype html><meta charset="utf-8"><script>location.replace("/math/index.html")</script>');
const idx = path.join(www, "math/index.html");
fs.writeFileSync(idx, fs.readFileSync(idx, "utf8").replace("<head>", `<head>\n  <meta name="mosu-shell" content="${APP.versionCode}">`));

// 2. Capacitor 專案
if (!fs.existsSync(path.join(proj, "node_modules/@capacitor/android"))) {
  fs.writeFileSync(path.join(proj, "package.json"), JSON.stringify({ name: "mosu-academy-capacitor", private: true }, null, 2));
  run("npm install @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor/filesystem@6");
}
// 標題頁「退出遊戲」用的 App 外掛（2026-11-30 加的，舊的專案資料夾補裝）
if (!fs.existsSync(path.join(proj, "node_modules/@capacitor/app"))) run("npm install @capacitor/app@6");
fs.writeFileSync(path.join(proj, "capacitor.config.json"), JSON.stringify({
  appId: APP.packageId, appName: "魔數學院", webDir: "www",
  backgroundColor: "#17122a",
  android: { backgroundColor: "#17122a", allowMixedContent: false, webContentsDebuggingEnabled: !!process.env.MOSU_DEBUG },   // MOSU_DEBUG=1：可以用電腦的 Chrome 看 App 裡的畫面（找問題用）
  loggingBehavior: process.env.MOSU_DEBUG ? "production" : "debug",
  server: { androidScheme: "https" },
}, null, 2));
if (!fs.existsSync(path.join(proj, "android"))) run("npx cap add android");
run("npx cap sync android");

// 3. 原生設定
const A = path.join(proj, "android");
const patch = (f, fn) => { const p = path.join(A, f); fs.writeFileSync(p, fn(fs.readFileSync(p, "utf8"))); };
// 版本號、用本機已有的 build-tools（不用下載、不用同意 SDK 授權）
const bt = path.join(bw.androidSdkPath, "build-tools");
const real = (v) => { try { return fs.readFileSync(path.join(bt, v, "source.properties"), "utf8").includes(`Pkg.Revision=${v}`); } catch { return false; } };
const buildTools = fs.readdirSync(bt).filter(real).sort().reverse()[0];
patch("app/build.gradle", (s) => s
  .replace(/versionCode \d+/, `versionCode ${APP.versionCode}`)
  .replace(/versionName "[^"]*"/, `versionName "${APP.versionName}"`)
  .replace(/buildToolsVersion "[^"]*"\n\s*/g, "")
  .replace(/compileSdk(Version)? (rootProject\.ext\.compileSdkVersion|\d+)/, (m) => `${m}\n    buildToolsVersion "${buildTools}"`));
// 所有模組（Capacitor 本身、外掛）都用同一版 build-tools
{
  const root = path.join(A, "build.gradle");
  const mark = "// mosu: build-tools v2";
  let g = fs.readFileSync(root, "utf8");
  if (!g.includes(mark)) g += `
${mark}
subprojects {
  plugins.withId('com.android.library') { android.buildToolsVersion = "${buildTools}"; android.lint.checkReleaseBuilds = false; android.lint.abortOnError = false }
  plugins.withId('com.android.application') { android.buildToolsVersion = "${buildTools}"; android.lint.checkReleaseBuilds = false; android.lint.abortOnError = false }
}
`;   // lint 跟這版 Java 不合會當掉，打包時先不跑
  fs.writeFileSync(root, g);
}
// 橫向
patch("app/src/main/AndroidManifest.xml", (s) => s.includes("screenOrientation") ? s : s.replace(/<activity\s/, '<activity android:screenOrientation="sensorLandscape" '));
// 背景色（打開時不閃白）
patch("app/src/main/res/values/styles.xml", (s) => s.replace(/<item name="android:background">[^<]*<\/item>/g, "").replace(/(<style name="AppTheme.NoActionBar"[^>]*>)/, '$1\n        <item name="android:windowBackground">@color/mosuBg</item>'));
fs.writeFileSync(path.join(A, "app/src/main/res/values/mosu_colors.xml"), '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="mosuBg">#17122a</color></resources>\n');
// 全螢幕：上下系統列藏起來，從邊緣滑才暫時出現（蓋在遊戲上，遊戲不縮）
const mainJava = execSync(win ? `dir /s /b MainActivity.java` : `find . -name MainActivity.java`, { cwd: path.join(A, "app/src/main/java"), env }).toString().trim().split(/\r?\n/)[0];
fs.writeFileSync(mainJava, `package ${APP.packageId};

import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

// 魔數學院：全螢幕（系統列藏起來，從邊緣滑出來時暫時蓋在遊戲上）、螢幕不自動關
public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (getBridge() != null) getBridge().getWebView().clearCache(true);   // 每次打開都讀現在這一版的遊戲檔案（更新後不會用到舊程式）
    immersive();
  }
  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) immersive();
  }
  private void immersive() {
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    if (android.os.Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    c.hide(WindowInsetsCompat.Type.systemBars());
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
  }
}
`);
// 圖示（從 assets/app 的圖縮成各種大小）
execFileSync("python", ["-I", "-c", `
import sys
from PIL import Image
src = Image.open(sys.argv[1]).convert("RGBA")
for d, n in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
    im = src.resize((n, n), Image.NEAREST if n % 64 == 0 else Image.LANCZOS)
    for name in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
        im.save(sys.argv[2] + "/mipmap-" + d + "/" + name)
`, path.join(math, "assets/app/icon-512.png"), path.join(A, "app/src/main/res")], { stdio: "inherit" });
for (const d of ["mipmap-anydpi-v26"]) fs.rmSync(path.join(A, "app/src/main/res", d), { recursive: true, force: true });   // 用上面的圖，不用預設的向量圖示

// 4. 打包＋簽章
const gradlew = path.join(A, win ? "gradlew.bat" : "gradlew");
run(`"${gradlew}" assembleRelease bundleRelease --no-daemon`, A);
const apkDir = path.join(A, "app/build/outputs/apk/release");
const unsigned = path.join(apkDir, fs.readdirSync(apkDir).find((f) => f.endsWith(".apk")));
const tools = path.join(bt, buildTools);
const java = path.join(bw.jdkPath, "bin", win ? "java.exe" : "java");
const senv = { ...env, MOSU_KS_PASS: secret.password };
const aligned = path.join(work, "capacitor-aligned.apk"), signed = path.join(work, "capacitor-signed.apk"), aab = path.join(work, "capacitor-signed.aab");
execFileSync(path.join(tools, win ? "zipalign.exe" : "zipalign"), ["-f", "-p", "4", unsigned, aligned], { stdio: "ignore" });
execFileSync(java, ["-jar", path.join(tools, "lib", "apksigner.jar"), "sign", "--ks", keystore, "--ks-key-alias", secret.alias, "--ks-pass", "env:MOSU_KS_PASS", "--key-pass", "env:MOSU_KS_PASS", "--out", signed, aligned], { env: senv, stdio: "inherit" });
execFileSync(path.join(bw.jdkPath, "bin", win ? "jarsigner.exe" : "jarsigner"), ["-keystore", keystore, "-storepass:env", "MOSU_KS_PASS", "-keypass:env", "MOSU_KS_PASS", "-signedjar", aab, path.join(A, "app/build/outputs/bundle/release/app-release.aab"), secret.alias], { env: senv, stdio: "ignore" });
const out = path.join(here, "dist");
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(signed, path.join(out, "魔數學院.apk"));
fs.copyFileSync(aab, path.join(out, "魔數學院.aab"));
console.log(`\n完成：app/android/dist/魔數學院.apk（純軟體版 ${APP.versionName}、${APP.versionCode}，內建遊戲 ${JSON.parse(fs.readFileSync(path.join(www, "math/files.json"), "utf8")).version}）`);
