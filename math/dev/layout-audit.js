// 排版檢查（開發用，2026-12-03 使用者：按鈕不要蓋到字，字也不要跑版）。
// 在遊戲頁面的主控台貼上（或用 import("/math/dev/layout-audit.js")），呼叫 layoutAudit()：
//   回傳一串問題：
//   ・蓋住：兩塊有字的東西（或按鈕和字）疊在一起（不是包含關係、也不是故意疊的徽章）
//   ・擠出去：字比它的框寬（被切掉或凸出去）
//   ・斷行：按鈕、標籤、標題裡的字折成兩行以上
//   ・出界：按鈕有一部分在畫面外
export function layoutAudit(root = document.querySelector("#app")) {
  const out = [];
  const vis = (e) => { const c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden" || Number(c.opacity) < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const shown = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) if (!vis(p)) return false; return true; };
  const name = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}「${(e.textContent ?? "").trim().slice(0, 12)}」`;
  // 有自己的字的元素（直接的文字節點）
  const texty = [...root.querySelectorAll("*")].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  // 字真正佔的範圍（不是框）
  const textRect = (e) => { const rs = []; for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); rs.push(...[...rg.getClientRects()].filter((r) => r.width > 1 && r.height > 1)); } if (!rs.length) return null; return { l: Math.min(...rs.map((r) => r.left)), t: Math.min(...rs.map((r) => r.top)), r: Math.max(...rs.map((r) => r.right)), b: Math.max(...rs.map((r) => r.bottom)), lines: new Set(rs.map((r) => Math.round(r.top / 6))).size }; };
  // 被捲動容器切掉的不算（看得到的部分才算）
  const clip = (e, R) => { let r = { ...R }; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(c.overflow + c.overflowX + c.overflowY)) { const q = p.getBoundingClientRect(); r = { l: Math.max(r.l, q.left), t: Math.max(r.t, q.top), r: Math.min(r.r, q.right), b: Math.min(r.b, q.bottom), lines: r.lines }; } } return r.r - r.l > 2 && r.b - r.t > 2 ? r : null; };
  const skip = (e) => e.closest(".fn, .fd, .frac, canvas, .hubname, .wpcoin");
  const items = texty.filter((e) => !skip(e)).map((e) => { const t = textRect(e); return t ? { e, t, c: clip(e, t) } : null; }).filter(Boolean);
  const W = innerWidth, H = innerHeight;
  for (const it of items) {
    const { e, t } = it, cs = getComputedStyle(e);
    const box = e.getBoundingClientRect();
    // 擠出去：字超出自己的框（左右）
    if (cs.overflow === "visible" && (t.r > box.right + 2 || t.l < box.left - 2)) out.push(`擠出去 ${name(e)}（字寬 ${Math.round(t.r - t.l)}、框寬 ${Math.round(box.width)}）`);
    if (/hidden|clip/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2 && cs.textOverflow !== "ellipsis") out.push(`被切掉 ${name(e)}`);
    // 斷行：按鈕、標籤、標題
    const btn = e.closest("button, .btn, .ui-ribbon, .ui-tab, [role=button]");
    if (t.lines > 1 && (e.matches("button, .btn, .ui-ribbon, .ui-tab, b, h1, h2, h3") || (btn && e.parentElement === btn && !e.matches("div")))) out.push(`斷行 ${name(e)}（${t.lines} 行）`);
    // 出界
    if (it.c && (it.c.l < -2 || it.c.r > W + 2 || it.c.t < -2 || it.c.b > H + 2)) out.push(`出界 ${name(e)}`);
  }
  // 蓋住：兩段字的範圍相交
  const act = items.filter((x) => x.c);
  for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
    const a = act[i], b = act[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const ox = Math.min(a.c.r, b.c.r) - Math.max(a.c.l, b.c.l), oy = Math.min(a.c.b, b.c.b) - Math.max(a.c.t, b.c.t);
    if (ox > 3 && oy > 5) out.push(`蓋住 ${name(a.e)} ✕ ${name(b.e)}（${Math.round(ox)}×${Math.round(oy)}）`);
  }
  // 按鈕的框蓋到別人的字
  const btns = [...root.querySelectorAll("button, .btn")].filter(shown);
  for (const b of btns) {
    const r = b.getBoundingClientRect();
    for (const it of act) {
      if (b.contains(it.e) || it.e.contains(b)) continue;
      const ox = Math.min(r.right, it.c.r) - Math.max(r.left, it.c.l), oy = Math.min(r.bottom, it.c.b) - Math.max(r.top, it.c.t);
      if (ox > 3 && oy > 3) {
        // 字的主人是這顆鈕的祖先（鈕疊在一張卡片上），或兩者不在同一疊（彈窗蓋住後面）→ 看點那個位置點到誰
        const cx = Math.max(r.left, it.c.l) + ox / 2, cy = Math.max(r.top, it.c.t) + oy / 2, top = document.elementFromPoint(cx, cy);
        const pop = top?.closest(".panel, .cloudback, .dialog, .talk"); if (pop && !pop.contains(it.e)) continue;   // 被彈窗蓋住的背景：不算
        const popB = b.closest(".panel, .cloudback, .dialog, .talk"); if (popB && !popB.contains(it.e)) continue;
        out.push(`按鈕蓋字 ${name(b)} ✕ ${name(it.e)}（${Math.round(ox)}×${Math.round(oy)}）`);
      }
    }
  }
  return [...new Set(out)];
}
if (typeof window !== "undefined") window.layoutAudit = layoutAudit;
