# -*- coding: utf-8 -*-
"""可以接續的零件（頂端＋中間可重複＋底端，2026-12-01）：讀回之後的收尾。
原圖是一張圖上分開畫的三段（props_read --cell 讀回成 L-<kit>-<i>/）。三段要共用一套色盤、接起來不能在接縫多出外框，所以：
  1. 中段找「重複的長度」p（第 y 列跟第 y+p 列最像），再找接縫最乾淨的切點 s，切出一段 tile＝中段[s, s+p)
  2. 把 頂端＋tile×3＋底端 照原圖的相對位置（跨軸用原圖座標 / 格子）接成一整個物件
  3. 整個物件一起收尾（跟 building.py 同一套：外框黑、內線換材質深色、外框步進、壓色數、輕量修色點）
  4. 照接縫位置切回 頂端／tile／底端（三張同寬，直接疊就對齊），tile 取中間那一份，檢查跟上下兩份一樣（接得起來）
輸出 <work>/kit-<kit>/：top.png、tile.png、bottom.png、demo.png（頂＋tile×N＋底）、info.json（重複長度、切點、tile 跟前後份的差異格數）
用法：python kit_finish.py --kit rope-ladder --src 原圖.png --cell 8 --top 0 --mid 1 --bottom 2 3 --axis y --colors 16 --work art/2-草稿/kits-look
"""
import sys, os, json, argparse
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import building as B


def load(p): return np.asarray(Image.open(p).convert("RGBA")).copy()


def part_boxes(src, key, gap=6):
    """跟 props_read 一樣切出每個物件，回傳原圖裡的外框 (x0, y0, x1, y1)"""
    a = np.asarray(Image.open(src).convert("RGB")).astype(int)
    K = np.array([int(key.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)])
    fg = np.abs(a - K).sum(-1) >= 120

    def runs(mask, g):
        out, x, n = [], 0, len(mask)
        while x < n:
            if mask[x]:
                s = x
                while x < n and mask[x:x + g].any(): x += 1
                out.append((s, x))
            x += 1
        return out
    boxes = []
    for r0, r1 in [b for b in runs(fg.sum(1) > 2, gap * 4) if b[1] - b[0] > 20]:
        for c0, c1 in runs(fg[r0:r1].sum(0) > 2, gap):
            if c1 - c0 > 20:
                ys = np.nonzero(fg[r0:r1, c0:c1].sum(1) > 2)[0] + r0
                boxes.append((c0, ys.min(), c1, ys.max() + 1))
    return boxes


def period(M, lo=4):
    H = M.shape[0]; m = 3; best = None
    for p in range(lo, (H - 2 * m) // 2):
        A, Bq = M[m:H - m - p].astype(int), M[m + p:H - m].astype(int)
        vis = (A[..., 3] > 0) | (Bq[..., 3] > 0)
        d = (((A[..., 3] > 0) != (Bq[..., 3] > 0)) | (np.abs(A[..., :3] - Bq[..., :3]).sum(-1) > 60))[vis].mean()
        if best is None or d < best[0] - 0.02: best = (d, p)          # 差不多好時選短的
    return best[1]


def seam_cut(M, p, k=2):
    """切點 s：tile 的頭尾（s 附近、s+p 附近）最像，重複時接縫看不出來"""
    H = M.shape[0]; best = None
    for s in range(k + 1, H - p - k - 1):
        A, Bq = M[s - k:s + k].astype(int), M[s + p - k:s + p + k].astype(int)
        d = ((A[..., 3] > 0) != (Bq[..., 3] > 0)).sum() * 3 + (np.abs(A[..., :3] - Bq[..., :3]).sum(-1) > 40)[(A[..., 3] > 0) & (Bq[..., 3] > 0)].sum()
        if best is None or d < best[0]: best = (d, s)
    return best[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kit", required=True); ap.add_argument("--out", help="輸出名稱（同一張圖有兩套零件時用，例如石柱）"); ap.add_argument("--src", required=True)
    ap.add_argument("--cell", type=float, required=True); ap.add_argument("--key", default="#ff00ff")
    ap.add_argument("--top", type=int, nargs="+", required=True, help="頂端（或左端）是第幾個物件，可以好幾個")
    ap.add_argument("--mid", type=int, required=True); ap.add_argument("--bottom", type=int, nargs="+", required=True)
    ap.add_argument("--axis", choices=("y", "x"), default="y", help="y：上下接；x：左右接")
    ap.add_argument("--period", type=int, help="中段重複長度（不給就自己找）")
    ap.add_argument("--colors", type=int, default=16); ap.add_argument("--work", default=".")
    ap.add_argument("--no-contour", action="store_true"); ap.add_argument("--demo", type=int, default=4, help="示意圖接幾份 tile")
    A = ap.parse_args()
    A.src = os.path.abspath(A.src); os.chdir(A.work); out = f"kit-{A.out or A.kit}"; os.makedirs(out, exist_ok=True)
    boxes = part_boxes(A.src, A.key)
    img = lambda i: load(f"L-{A.kit}-{i}/{A.kit}-{i}.png")
    T = lambda a: a.transpose(1, 0, 2) if A.axis == "x" else a           # 一律當成「上下接」處理，x 的轉回來
    tb = lambda b: (b[1], b[0], b[3], b[2]) if A.axis == "x" else b
    M = T(img(A.mid)); p = A.period or period(M); s = seam_cut(M, p); tile = M[s:s + p]
    # 跨軸位置：原圖座標 / 格子（同一欄畫的，位置有意義）；讀回的圖寬可能跟原圖框差一兩格，用中心對齊
    def cross(i, a):
        x0, _, x1, _ = tb(boxes[i]); return int(round((x0 + x1) / 2 / A.cell - a.shape[1] / 2))
    tops = [(T(img(i)), cross(i, T(img(i)))) for i in A.top]
    bots = [(T(img(i)), cross(i, T(img(i)))) for i in A.bottom]
    cm = cross(A.mid, M)
    ht = max(t.shape[0] for t, _ in tops); hb = max(b.shape[0] for b, _ in bots)
    xs = [x for _, x in tops + bots] + [cm]; xe = [x + a.shape[1] for a, x in tops + bots] + [cm + M.shape[1]]
    X0 = min(xs); W = max(xe) - X0; Hh = ht + 3 * p + hb
    canvas = np.zeros((Hh, W, 4), np.uint8)
    for t, x in tops: canvas[ht - t.shape[0]:ht, x - X0:x - X0 + t.shape[1]] = np.where(t[..., 3:] > 0, t, canvas[ht - t.shape[0]:ht, x - X0:x - X0 + t.shape[1]])   # 頂端貼齊接縫
    for k in range(3): canvas[ht + k * p:ht + (k + 1) * p, cm - X0:cm - X0 + M.shape[1]] = tile
    for b, x in bots:
        y = ht + 3 * p; canvas[y:y + b.shape[0], x - X0:x - X0 + b.shape[1]] = np.where(b[..., 3:] > 0, b, canvas[y:y + b.shape[0], x - X0:x - X0 + b.shape[1]])
    asm = T(canvas)
    # 整個一起收尾（不裁切，接縫位置才對得上）
    a = np.pad(asm, ((3, 3), (3, 3), (0, 0)))
    a = B.blackline(a, A.out or A.kit, ".")
    a = B.outline_fix(a, not A.no_contour)
    a = B.cap(a, A.colors); a, nd = B.light_dots(a)
    a = T(a)                                                              # 回到上下接
    y1, y2 = 3 + ht, 3 + ht + 3 * p
    top, bottom = a[:y1], a[y2:]
    t0, t1, t2 = a[y1:y1 + p], a[y1 + p:y1 + 2 * p], a[y1 + 2 * p:y2]
    diff = lambda u, v: int((u != v).any(-1).sum())
    tile_f = t1
    # 去掉整個透明的欄（三張一起裁，保持對齊）
    allp = np.concatenate([top, tile_f, bottom]); cols = np.nonzero((allp[..., 3] > 0).any(0))[0]; c0, c1 = cols.min(), cols.max() + 1
    top, tile_f, bottom = top[:, c0:c1], tile_f[:, c0:c1], bottom[:, c0:c1]
    rows = np.nonzero((top[..., 3] > 0).any(1))[0]; top = top[rows.min():]
    rows = np.nonzero((bottom[..., 3] > 0).any(1))[0]; bottom = bottom[:rows.max() + 1]
    demo = np.concatenate([top] + [tile_f] * A.demo + [bottom])
    U = lambda q: Image.fromarray(T(q))
    U(top).save(f"{out}/top.png"); U(tile_f).save(f"{out}/tile.png"); U(bottom).save(f"{out}/bottom.png"); U(demo).save(f"{out}/demo.png")
    cols_used = len({tuple(q) for q in demo[demo[..., 3] > 0][:, :3]})
    info = {"axis": A.axis, "cell": A.cell, "period": p, "cut": s, "tile_vs_prev": diff(t0[:, c0:c1], tile_f), "tile_vs_next": diff(t2[:, c0:c1], tile_f),
            "size": {"top": list(U(top).size), "tile": list(U(tile_f).size), "bottom": list(U(bottom).size)}, "colours": cols_used, "dots": nd}
    json.dump(info, open(f"{out}/info.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(A.kit, json.dumps(info, ensure_ascii=False))


if __name__ == "__main__":
    main()
