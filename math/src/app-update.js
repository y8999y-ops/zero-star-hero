// Android 純軟體版（Capacitor）的更新（2026-11-30）：像線上手遊「下載更新資源」
//   比對伺服器的 files.json 和 App 裡的 → 沒改過的檔從 App 裡複製、改過的從伺服器下載（檢查指紋）
//   → 存到 App 的資料夾 game-<版本>/ → 叫 App 之後都從那裡讀（重新載入就是新版本）
// Windows 版不走這裡（Electron 的 main.js 自己做）。

import { API_BASE } from "./platform.js";

const P = () => window.Capacitor?.Plugins ?? {};

async function sha16(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}
function b64(buf) {
  const u = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function applyUpdate(target, onProgress) {
  const { Filesystem, WebView } = P();
  if (!Filesystem || !WebView) throw new Error("這個 App 不能更新");
  const remote = await (await fetch(`${API_BASE}/api/files/math/files.json`, { cache: "no-store" })).json();
  if (!remote?.version || (target && remote.version !== target)) throw new Error("伺服器版本不一致");
  const cur = await fetch("/math/files.json", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ files: {} }));
  const dir = `game-${remote.version}`;
  const entries = Object.entries(remote.files);
  let done = 0;
  const queue = [...entries];
  const worker = async () => {
    while (queue.length) {
      const [f, h] = queue.shift();
      const same = cur.files?.[f] === h;
      const r = await fetch(same ? f : `${API_BASE}/api/files${f}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`下載失敗 ${f}（${r.status}）`);
      const buf = await r.arrayBuffer();
      if (!same && (await sha16(buf)) !== h) throw new Error(`檔案不完整 ${f}`);
      await Filesystem.writeFile({ path: `${dir}${f}`, data: b64(buf), directory: "DATA", recursive: true });
      done++;
      if (done % 10 === 0 || done === entries.length) onProgress?.({ done, total: entries.length });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  await Filesystem.writeFile({ path: `${dir}/math/files.json`, data: JSON.stringify(remote), directory: "DATA", encoding: "utf8", recursive: true });
  await Filesystem.writeFile({ path: `${dir}/index.html`, data: '<!doctype html><meta charset="utf-8"><script>location.replace("/math/index.html")</script>', directory: "DATA", encoding: "utf8", recursive: true });
  const { uri } = await Filesystem.getUri({ path: dir, directory: "DATA" });
  const base = decodeURIComponent(uri.replace(/^file:\/\//, ""));
  await WebView.setServerBasePath({ path: base });          // 換成新版本（App 會重新載入）
  await WebView.persistServerBasePath();                   // 下次打開也用新版本
  return remote.version;
}

/** 刪掉舊版本的資料夾（開遊戲時跑一次） */
export async function cleanOld(currentVersion) {
  const { Filesystem } = P();
  if (!Filesystem) return;
  try {
    const { files } = await Filesystem.readdir({ path: "", directory: "DATA" });
    for (const f of files) {
      const name = typeof f === "string" ? f : f.name;
      if (name.startsWith("game-") && name !== `game-${currentVersion}`) await Filesystem.rmdir({ path: name, directory: "DATA", recursive: true }).catch(() => {});
    }
  } catch {}
}
