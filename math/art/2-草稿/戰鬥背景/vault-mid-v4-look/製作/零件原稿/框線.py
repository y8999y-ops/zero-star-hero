# 零件互相接起來以後，外圈還漏線的格子換成線色。只換線色，不產生形狀
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
W, H = 546, 119
# 左右會接起來，兩端不加線
LINE = set('nk3')
def layer(src, out, m, ring=None):
    G = compose(sum((read_parts(D+f'/../{s}.txt', W, H) for s in src.split(',')), []), W, H); g = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.' if 0 <= x < W else '#'; o = f'# {src} 最外圈的線（由 零件原稿/框線.py 寫出，{src} 改了要重跑）\n== 框\n'; n = 0
    for y in range(H):
        r = []
        for x in range(W):
            c = G[y][x]; nb = (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1) if y < H-1 else c)
            if ring: v = ring if c == '.' and any(q not in '.#' for q in nb) else '_'
            else: v = m.get(c, c) if c != '.' and '.' in nb and c not in LINE else '_'
            r.append(v)
        t = []; p = '_'
        for x, v in enumerate(r+['_']):
            if v != p: t.append(f'{v}{x}'); p = v
        if t: n += sum(v != '_' for v in r); o += f'{y} '+' '.join(t)+'\n'
    open(D+f'/../{out}.txt', 'w', encoding='utf-8').write(o); print(out, n, '格')
M = dict(D='n', C='n', B='n', A='n', v='n', a='n', c='n', d='n', P='n', Q='n', R='n', y='k', g='k', j='k', u='k', e='k', **{'1': '3', '2': '3'})
layer('1底,2石階,3三拱,4書櫃,5鏈鎖,6魔法陣,7燭書', '8外圈', M)
