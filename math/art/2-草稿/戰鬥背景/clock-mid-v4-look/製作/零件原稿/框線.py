# 零件互相接起來以後，外圈還漏線的格子換成線色。只換線色，不產生形狀
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
W, H = 410, 119
LINE = set('nkvh')
def layer(src, out, m, ring=None):
    G = compose(sum((read_parts(D+f'/../{s}.txt', W, H) for s in src.split(',')), []), W, H); g = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'; o = f'# {src} 最外圈的線（由 零件原稿/框線.py 寫出，{src} 改了要重跑）\n== 框\n'; n = 0
    for y in range(H):
        r = []
        for x in range(W):
            c = G[y][x]; nb = (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1) if y < H-1 else c)
            if ring: v = ring if c == '.' and any(q != '.' for q in nb) else '_'
            else: v = m.get(c, c) if c != '.' and '.' in nb and c not in LINE else '_'
            r.append(v)
        t = []; p = '_'
        for x, v in enumerate(r+['_']):
            if v != p: t.append(f'{v}{x}'); p = v
        if t: n += sum(v != '_' for v in r); o += f'{y} '+' '.join(t)+'\n'
    open(D+f'/../{out}.txt', 'w', encoding='utf-8').write(o); print(out, n, '格')
M = dict(A='n', B='n', C='n', D='n', y='k', g='k', j='k', J='k', w='k', a='v', u='h', b='h', i='h')
layer('1底座,2後齒輪,3石拱,4左門,5橋,7鐘座,6金環,8鐘座前,9右橋,a螺旋梯,b右門', 'c外圈', M)
