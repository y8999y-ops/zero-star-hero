// 測試 src/cloud.js 用：把會碰到畫面的模組換成空的（只在 tests/sync.test.mjs 開的子程序裡用，不影響其他測試）
//   node --import ./tests/fixtures/cloud-hooks.mjs tests/fixtures/cloud-sync-check.mjs
import * as mod from "node:module";

const enc = (code) => "data:text/javascript," + encodeURIComponent(code);
const STUB = {
  "ui.js": enc(`export const el = () => ({ append() {}, remove() {}, addEventListener() {}, classList: { add() {}, remove() {} } }); export const show = () => {};`),
  "audio.js": enc(`export const sfx = () => {};`),
  "settings.js": enc(`export const applySettings = () => {};`),
  "shop.js": enc(`export const applyOutfit = () => {};`),
  "platform.js": enc(`export const api = (p) => "http://sync.test" + p; export const openExternal = () => {}; export const isApp = false; export const APP = null;`),
};
const pick = (spec, parent) => (parent && /\/src\/cloud\.js$/.test(parent) ? STUB[spec.split("/").pop()] : null);

if (typeof mod.registerHooks === "function") {
  mod.registerHooks({ resolve(spec, ctx, next) { const u = pick(spec, ctx.parentURL); return u ? { url: u, shortCircuit: true } : next(spec, ctx); } });
} else {
  // 舊一點的 Node：用非同步的 register
  const loader = `const STUB = ${JSON.stringify(STUB)};
export async function resolve(spec, ctx, next) {
  if (ctx.parentURL && /\\/src\\/cloud\\.js$/.test(ctx.parentURL)) { const u = STUB[spec.split("/").pop()]; if (u) return { url: u, shortCircuit: true }; }
  return next(spec, ctx);
}`;
  mod.register(enc(loader), import.meta.url);
}
