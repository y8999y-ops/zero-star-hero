// 給遊戲用的 Windows 版功能（window.mosuApp）：版本、更新、用系統瀏覽器開連結、全螢幕
const { contextBridge, ipcRenderer } = require("electron");

const listeners = new Set();
ipcRenderer.on("mosu-progress", (e, p) => listeners.forEach((fn) => fn(p)));

contextBridge.exposeInMainWorld("mosuApp", {
  platform: "windows",
  shell: 3,
  info: () => ipcRenderer.invoke("mosu-info"),
  /** 下載新版本（只下載改過的檔案）；onProgress({done, total}) */
  applyUpdate: (target, onProgress) => {
    if (onProgress) listeners.add(onProgress);
    return ipcRenderer.invoke("mosu-update", target).finally(() => onProgress && listeners.delete(onProgress));
  },
  openExternal: (url) => ipcRenderer.invoke("mosu-open", url),
  toggleFullscreen: () => ipcRenderer.invoke("mosu-fullscreen"),
  quit: () => ipcRenderer.invoke("mosu-quit"),
});
