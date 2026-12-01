# -*- coding: utf-8 -*-
"""建築（大張、單一物件）讀回之後的整套收尾，一個指令做完：
  1. 裁到有像素的範圍；--drop-ruler 拿掉左下角的尺規物件（跟建築黏在同一張讀回裡的）
  2. blackline：外框統一黑、物件內部的黑線換成所在材質的最暗一階
  3. 剝掉外圍黑 → 本體；分開的小碎塊（< 12 格）拿掉，大塊的分開部分（掛牌）保留
  4. 外框整圈步進修正（contour.fix2_par，有上限：只在原外圍一格內、最多改本體 4%）；--no-contour 跳過
     （很大或很複雜的建築，例如鐘樓、大樹，修外框很久又效果有限，可以跳過）
  5. 重包一層外框黑，包完再修單格凸起／凹陷
  6. 壓到 --colors 色（每次併 OKLab 最接近的一對，外框黑不併）
  7. 輕量修色點：只改「跟周圍 8 格都不同色、而且周圍至少 6 格同一色」的單格（紋理不會被抹平）
  8. 內輪廓雜點：內線裡 1～2 格、不貼外框也不貼長內線的小暗點，換成周圍的材質色（不新增顏色）；--no-inner-dots 跳過
輸出：<work>/<name>.png（完成）、<work>/review-<name>.png（讀回｜完成，放大並排）

用法：python building.py --src L-house-0/house-0.png --name house --colors 28 --work out [--drop-ruler] [--no-contour]
讀回那一步用 props_read.py（不給 --cell，pixel_look 自己判斷格子；格子小於 8 px 會報錯，就加 --x 3）。"""
import sys, os, argparse, shutil, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import contour, outline2
from oklab import oklab

INK = np.array([0x11, 0x10, 0x2e], np.uint8)
F4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)


def ncol(a): return len({tuple(q) for q in a[a[..., 3] > 0][:, :3]})


def crop(a):
    bb = Image.fromarray(a).getbbox()
    return np.asarray(Image.fromarray(a).crop(bb)).copy()


def drop_ruler(a, size=(28, 46, 28, 48)):
    """尺規物件在左下角：找貼著左下角、大小在範圍內的那一塊拿掉"""
    lab, k = ndimage.label(a[..., 3] > 0, np.ones((3, 3))); H = a.shape[0]
    for c in range(1, k + 1):
        ys, xs = np.nonzero(lab == c); w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        if xs.min() < 12 and ys.max() > H - 12 and size[0] <= w <= size[1] and size[2] <= h <= size[3]:
            a[lab == c] = 0; print("  拿掉尺規", w, h); return a
    print("  沒找到尺規（左下角 28～46 × 28～48 的一塊）"); return a


def blackline(a, name, work):
    w = os.path.join(work, f"_bl-{name}"); shutil.rmtree(w, ignore_errors=True); os.makedirs(f"{w}/r")
    Image.fromarray(a).save(f"{w}/r/{name}-0.png")
    subprocess.run([sys.executable, os.path.join(HERE, "blackline.py"), f"{w}/r", f"{w}/bl", f"{name}-0"], check=True, capture_output=True)
    out = np.asarray(Image.open(f"{w}/bl/{name}-0.png").convert("RGBA")).copy(); shutil.rmtree(w)
    return out


def wrap(src, b):
    out = np.zeros_like(src); out[b] = src[b]; out[b, 3] = 255
    outline2._lift(out, b)                                     # 貼外框的暗格調亮
    ol = ndimage.binary_dilation(b, F4) & ~b; out[ol, :3] = INK; out[ol, 3] = 255
    return out


def fill_from(col, src, new, body, nbrs):
    for y, x in zip(*np.nonzero(new & ~body)):
        for dy, dx in nbrs:
            if body[y + dy, x + dx]: col[y, x] = src[y + dy, x + dx]; break


def outline_fix(a, do_contour):
    vis = a[..., 3] > 0; L = oklab(a[..., :3].astype(float))[..., 0]
    body = vis & ~(vis & ~ndimage.binary_erosion(vis, F4) & (L < 0.33))      # 剝掉外圍那一層黑
    lab, k = ndimage.label(body, np.ones((3, 3)))
    if k > 1:
        sz = np.bincount(lab.ravel())
        for c in range(1, k + 1):
            if sz[c] < 12: body[lab == c] = False
    before = contour.score2(body)[1]; nchg = 0; fb = body.copy()
    if do_contour: fb, nchg = contour.fix2_par(body)
    col = a.copy()
    fill_from(col, a, fb, body, ((0, -1), (0, 1), (-1, 0), (1, 0), (-1, -1), (1, 1), (-1, 1), (1, -1)))
    res = wrap(col, fb.copy())
    for _ in range(4):                                                        # 包完外框後的單格凸起／凹陷
        b = (res[..., 3] > 0) & ~(res[..., :3] == INK).all(-1)
        sp, no = contour.spurs_notches(b)
        if not sp and not no: break
        nb2, _ = contour.spot_fix(b); c2 = res.copy()
        fill_from(c2, res, nb2, b, ((0, -1), (0, 1), (-1, 0), (1, 0)))
        res = wrap(c2, nb2)
    b = (res[..., 3] > 0) & ~(res[..., :3] == INK).all(-1)
    print(f"  外框步進問題 {before} → {contour.score2(b)[1]}，改了 {nchg} 格")
    return res


def cap(a, k):
    while ncol(a) > k:
        vis = a[..., 3] > 0; u, cnt = np.unique(a[vis][:, :3], axis=0, return_counts=True); L = oklab(u.astype(float)); best = None
        for i in range(len(u)):
            if (u[i] == INK).all(): continue
            for j in range(len(u)):
                if i == j or (u[j] == INK).all(): continue
                d = np.linalg.norm(L[i] - L[j]) * (1 + cnt[i] / cnt.sum())     # 用得少的顏色先併
                if best is None or d < best[0]: best = (d, i, j)
        _, i, j = best; a[vis & (a[..., :3] == u[i]).all(-1), :3] = u[j]
    return a


def keymap(a):
    return np.where(a[..., 3] > 0, (a[..., 0].astype(np.int64) << 16) | (a[..., 1].astype(np.int64) << 8) | a[..., 2], -1)


def unkey(v): return ((v >> 16) & 255, (v >> 8) & 255, v & 255)


def light_dots(a):
    H, W = a.shape[:2]; n = 0; key = keymap(a)
    body = (a[..., 3] > 0) & ~(a[..., :3] == INK).all(-1); out = a.copy()
    for y, x in zip(*np.nonzero(body)):
        if y == 0 or x == 0 or y == H - 1 or x == W - 1: continue
        nb = np.delete(key[y - 1:y + 2, x - 1:x + 2].ravel(), 4); bm = np.delete(body[y - 1:y + 2, x - 1:x + 2].ravel(), 4)
        if (nb == key[y, x]).any(): continue
        u, c = np.unique(nb[bm], return_counts=True)
        if not len(c) or c.max() < 6: continue
        out[y, x, :3] = unkey(int(u[c.argmax()])); n += 1
    return out, n


def inner_dots(a, dark=0.10, maxn=2):
    H, W = a.shape[:2]
    vis = a[..., 3] > 0; ink = vis & (a[..., :3] == INK).all(-1); body = vis & ~ink
    L = oklab(a[..., :3].astype(float))[..., 0]; L[~body] = np.nan
    P = np.pad(L, 1, constant_values=np.nan)
    nb = np.stack([P[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx], -1)
    with np.errstate(all="ignore"):
        import warnings; warnings.simplefilter("ignore")
        med = np.nanmedian(nb, -1)
        line = body & (med - L >= dark)                                       # 比周圍暗一截＝內線
    lab, k = ndimage.label(line, np.ones((3, 3))); sz = np.bincount(lab.ravel())
    near_ink = ndimage.binary_dilation(ink, np.ones((3, 3)))
    fix = np.zeros((H, W), bool)
    for c in range(1, k + 1):
        if sz[c] > maxn: continue
        m = lab == c
        if not (m & near_ink).any(): fix |= m
    out = a.copy(); key = keymap(a); n = 0
    for y, x in zip(*np.nonzero(fix)):
        cand = [int(key[yy, xx]) for yy in range(max(0, y - 1), min(H, y + 2)) for xx in range(max(0, x - 1), min(W, x + 2))
                if body[yy, xx] and not line[yy, xx] and not fix[yy, xx]]
        if len(cand) < 3: continue
        out[y, x, :3] = unkey(max(set(cand), key=cand.count)); n += 1
    return out, n


def review(read, fin, path, k=4):
    def big(a):
        im = Image.fromarray(a); bg = Image.new("RGBA", im.size, (70, 62, 84, 255)); bg.alpha_composite(im)
        return bg.resize((im.width * k, im.height * k), Image.NEAREST).convert("RGB")
    A, B = big(read), big(fin)
    O = Image.new("RGB", (A.width + B.width + 24, max(A.height, B.height)), (30, 30, 30))
    O.paste(A, (0, 0)); O.paste(B, (A.width + 24, 0)); O.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="讀回的圖（props_read 輸出的 L-<name>-<i>/<name>-<i>.png）")
    ap.add_argument("--name", required=True); ap.add_argument("--work", default=".")
    ap.add_argument("--colors", type=int, default=28, help="色數上限（含外框黑）。建築建議 28：21 以下會開始糊")
    ap.add_argument("--drop-ruler", action="store_true", help="左下角的尺規物件跟建築黏在同一張讀回裡時拿掉")
    ap.add_argument("--no-contour", action="store_true", help="跳過外框步進修正（大又複雜的建築）")
    ap.add_argument("--no-inner-dots", action="store_true", help="跳過內輪廓雜點")
    A = ap.parse_args(); os.makedirs(A.work, exist_ok=True)
    a = np.asarray(Image.open(A.src).convert("RGBA")).copy()
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    if A.drop_ruler: a = drop_ruler(a)
    a = crop(a); read = a.copy(); c0 = ncol(a)
    a = np.pad(a, ((3, 3), (3, 3), (0, 0)))
    a = blackline(a, A.name, A.work)
    a = outline_fix(a, not A.no_contour)
    a = cap(a, A.colors)
    a, nd = light_dots(a)
    ni = 0
    if not A.no_inner_dots: a, ni = inner_dots(a)
    a = crop(a)
    Image.fromarray(a).save(os.path.join(A.work, f"{A.name}.png"))
    review(np.pad(read, ((3, 3), (3, 3), (0, 0))), a, os.path.join(A.work, f"review-{A.name}.png"))
    print(f"{A.name}: {a.shape[1]}×{a.shape[0]}，讀回 {c0} 色 → {ncol(a)} 色，色點 {nd}，內線雜點 {ni}")


if __name__ == "__main__":          # Windows：fix2_par 用多個行程，主程式一定要在這底下
    main()
