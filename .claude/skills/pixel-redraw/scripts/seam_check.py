# -*- coding: utf-8 -*-
# 用法：python seam_check.py <x|y|xy> <圖...>
# 接縫檢查：把圖自己頭尾接起來，接縫那一條跟圖內相鄰兩條的差異比。
#   ratio：接縫差異 ÷ 圖內平均差異（≈1 看不出，>2 看得出接縫）
#   alpha：接縫兩邊「一邊有東西、一邊透明」的格數（形狀斷掉）
#   ink：接縫邊上的外框黑格數（加外框時加到邊上的黑線）
import sys, glob, numpy as np
from PIL import Image
INK = np.array([0x11, 0x10, 0x2e])
def edge(a, axis):
    if axis == "y": a = a.transpose(1, 0, 2)
    c = a.astype(int); vis = c[..., 3] > 0
    d_in = np.abs(c[:, 1:, :3] - c[:, :-1, :3]).sum(-1)[vis[:, 1:] & vis[:, :-1]]
    s = np.abs(c[:, 0, :3] - c[:, -1, :3]).sum(-1)[vis[:, 0] & vis[:, -1]]
    alpha = int((vis[:, 0] != vis[:, -1]).sum())
    ink = int(((c[:, 0, :3] == INK).all(-1) & vis[:, 0]).sum() + ((c[:, -1, :3] == INK).all(-1) & vis[:, -1]).sum())
    return round(s.mean() / max(1, d_in.mean()), 2) if len(s) else 0, alpha, ink
for f in sys.argv[2:]:
    a = np.asarray(Image.open(f).convert("RGBA"))
    for ax in sys.argv[1]:
        r, al, ink = edge(a, ax)
        print(f"{f.split('/')[-1]:28s} {ax} {a.shape[1]}x{a.shape[0]}  ratio {r:5}  alpha {al:4}  ink {ink}")
