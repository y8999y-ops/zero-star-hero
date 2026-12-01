# -*- coding: utf-8 -*-
"""讓圖自己頭尾接得起來（左右 x、上下 y）：圖的頭尾各拿一條 k 格寬的帶子疊在一起，
找一條「兩邊差最少」的切線（動態規劃，每列最多偏一格），切線左邊用尾巴的格子、右邊用開頭的格子，圖寬少 k 格。
每一格都是原圖的格子，不混色、不糊。接縫檢查用 seam_check.py（ratio ≈ 1 就看不出來）。
用法：python seam_fix.py --src in.png --out out.png --axis x [--band 24] [--preview 預覽.png]"""
import argparse
import numpy as np
from PIL import Image


def cost(L, R):
    c = np.abs(L[..., :3].astype(int) - R[..., :3].astype(int)).sum(-1)
    c[(L[..., 3] > 0) != (R[..., 3] > 0)] = 1000                     # 一邊有東西一邊透明：形狀斷掉，最不想切在這
    c[(L[..., 3] == 0) & (R[..., 3] == 0)] = 0
    return c


def quilt_x(a, k):
    H, W = a.shape[:2]; L, R = a[:, :k], a[:, W - k:]
    e = cost(L, R).astype(float); e[:, 0] = 1e9                        # 切線不能走第 0 欄（那樣就是原本的接縫）
    D = e.copy(); back = np.zeros((H, k), int)
    for y in range(1, H):
        for x in range(k):
            lo, hi = max(0, x - 1), min(k, x + 2); j = lo + int(np.argmin(D[y - 1, lo:hi]))
            D[y, x] += D[y - 1, j]; back[y, x] = j
    path = np.zeros(H, int); path[-1] = int(np.argmin(D[-1]))
    for y in range(H - 1, 0, -1): path[y - 1] = back[y, path[y]]
    out = a[:, :W - k].copy()
    for y in range(H): out[y, :path[y]] = R[y, :path[y]]                # 切線左邊：尾巴（接著最後一欄自然延續）
    return out, float(e[np.arange(H), path].mean())


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--src", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--axis", choices=("x", "y", "xy"), default="x"); ap.add_argument("--band", type=int, default=24)
    ap.add_argument("--preview", help="接 3×3（或沿一個方向 3 份）的預覽，最近鄰放大 2 倍")
    A = ap.parse_args()
    a = np.asarray(Image.open(A.src).convert("RGBA")).copy()
    for ax in A.axis:
        if ax == "y": a = a.transpose(1, 0, 2)
        a, c = quilt_x(a, min(A.band, a.shape[1] // 4))
        if ax == "y": a = a.transpose(1, 0, 2)
        print(f"{ax}: 切線平均差 {c:.1f}，新尺寸 {a.shape[1]}×{a.shape[0]}")
    Image.fromarray(a).save(A.out)
    if A.preview:
        nx = 3 if "x" in A.axis else 1; ny = 3 if "y" in A.axis else 1
        t = np.tile(a, (ny, nx, 1)); bg = np.zeros_like(t); bg[..., :] = (70, 62, 84, 255)
        im = Image.fromarray(bg); im.alpha_composite(Image.fromarray(t)); im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(A.preview)


if __name__ == "__main__":
    main()
