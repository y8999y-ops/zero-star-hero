# 共用：把手寫的 txt 轉成圖。只轉檔，不產生形狀、不改像素。
# 寫法：== 構件名；之後每列「列號 顏色+起始格 …」。列號可寫 85-90（這幾列完全相同）。_＝不寫（露出後面）、.＝透明。
import os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from 色盤 import PAL, SIZE, SRC, OFF, B
def stamps(f, D={}):  # 零件：跟這個 txt 同資料夾的 零件.txt
    p = os.path.join(os.path.dirname(f), '零件.txt')
    if p not in D:
        q = D[p] = {}; nm = None
        for l in open(p, encoding='utf-8'):
            l = l.rstrip()
            if l[:1] == '@': nm = l[1:]; q[nm] = []
            elif l and l[0] != '#': q[nm].append(l)
    return D[p]
def read_parts(f, W, H):
    P = []; cur = None; ox = oy = 0
    for ln, t in enumerate(open(f, encoding='utf-8'), 1):
        if t[:1] == '#' or not t.strip(): continue
        if t[:2] == '==': cur = {}; P.append((t[2:].strip(), cur)); continue
        if t[0] == '移': ox, oy = map(int, t.split()[1:3]); continue  # 移 dx dy：這行以後的列與零件都平移（一張放很多小物件用）
        if t[0] == '排':  # 排 零件 y x1 x2 …：同一個零件在同一列擺幾次
            _, nm, y0, *xs = t.split(); y0 = int(y0)+oy; xs = [int(v)+ox for v in xs]
            for x0 in xs:
                for j, l in enumerate(stamps(f)[nm]):
                    for i, c in enumerate(l):
                        if c != '.' and 0 <= int(x0)+i < W and 0 <= int(y0)+j < H: cur.setdefault(int(y0)+j, ['_']*W)[int(x0)+i] = c
            continue
        if t[0] == '貼':  # 貼 零件 x y：把手寫零件擺到這個位置；零件裡的 . 不寫
            _, nm, x0, y0, *mp = t.split(); x0 = int(x0)+ox; y0 = int(y0)+oy; mp = dict(m.split('=') for m in mp[0].split(',')) if mp else {}
            for j, l in enumerate(stamps(f)[nm]):
                for i, c in enumerate(l):
                    if c != '.' and 0 <= int(x0)+i < W and 0 <= int(y0)+j < H: cur.setdefault(int(y0)+j, ['_']*W)[int(x0)+i] = mp.get(c, c)
            continue
        if t[0] == '鏡':  # 鏡 構件 和 [a=b,…]：把這個檔前面手寫好的構件左右對稱搬過來（新 x = 和 − x），並換成另一側的明暗色
            _, nm, tot, *mp = t.split(); mp = dict(m.split('=') for m in mp[0].split(',')) if mp else {}
            for y, r in next(R for q, R in P[:-1] if q.rstrip('*') == nm).items():
                for x, c in enumerate(r):
                    X = int(tot)-x
                    if c != '_' and 0 <= X < W: cur.setdefault(y, ['_']*W)[X] = mp.get(c, c)
            continue
        if t[0] == '借':  # 借 棟/檔/構件 dx dy [換色 a=b,…]：把另一棟手寫好的構件搬過來，換成這棟的色
            _, src, dx, dy, *mp = t.split(); mp = dict(m.split('=') for m in mp[0].split(',')) if mp else {}; s, fl, sec = src.split('/')
            for nm, R in read_parts(B+f'{s}-v4-look/製作/{fl}.txt', *SIZE[s]):
                if nm.rstrip('*') != sec: continue
                for y, r in R.items():
                    for x, c in enumerate(r):
                        X, Y = x+int(dx), y+int(dy)
                        if c != '_' and 0 <= X < W and 0 <= Y < H: cur.setdefault(Y, ['_']*W)[X] = mp.get(c, c)
            continue
        ys, *q = t.split(); assert not ox or q[-1][0] in '_.', (f, ln, t); q = [(k[0], int(k[1:])+ox) for k in q]
        if q[0][1] > 0: q = [('_', 0)]+q
        assert all(a[1] < b[1] for a, b in zip(q, q[1:])) and q[-1][1] <= W, (f, ln, t)
        row = []
        for (c, s), nx in zip(q, q[1:]+[('', W)]): row += [c]*(nx[1]-s)
        a, b = (ys.split('-')+[ys])[:2]
        for y in range(int(a)+oy, int(b)+1+oy):
            assert y < H, (f, ln, P[-1][0], y)
            if y in cur:  # 同構件同列重寫：只有名字帶 * 的構件可以（分兩塊寫），其他當成筆誤
                assert '*' in P[-1][0], (f, ln, P[-1][0], y); cur[y] = [n if n != '_' else o for o, n in zip(cur[y], row)]
            else: cur[y] = list(row)
    return P
def compose(P, W, H):
    G = [['.']*W for _ in range(H)]
    for _, R in P:
        for y, r in R.items():
            for x, c in enumerate(r):
                if c != '_': G[y][x] = c
    return G
def to_png(G, pal, f=None):
    a = np.zeros((len(G), len(G[0]), 4), np.uint8)
    for y, r in enumerate(G):
        for x, c in enumerate(r):
            if c not in '._': a[y, x] = [int(pal[c][i:i+2], 16) for i in (1, 3, 5)]+[255]
    i = Image.fromarray(a)
    if f: i.save(f)
    return i
STUDY = dict(L='#d5d5d5', D='#393939')
def on(i, k, box=None, bg=(78, 88, 112, 255)):
    i = i.convert('RGBA'); i = i.crop(box) if box else i; o = Image.new('RGBA', i.size, bg); o.alpha_composite(i); return o.resize((i.width*k, i.height*k), 0).convert('RGB')
def source(n):
    r = Image.open(SRC[n]).convert('RGBA'); o = Image.new('RGBA', SIZE[n]); o.alpha_composite(r, OFF[n]); return o
