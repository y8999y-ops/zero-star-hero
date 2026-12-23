# 直接照格子寫的東西（涼亭、石拱）和一叢攀葉：把最外圈照材質換成線色，寫成一層蓋在它上面。只換線色，不產生形狀
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
W, H = 410, 91
def layer(src, out, m, ring=None):
    G = compose(read_parts(D+f'/../{src}.txt', W, H), W, H); g = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'; o = f'# {src} 最外圈的線（由 零件原稿/框線.py 寫出，{src} 改了要重跑）\n== 框\n'; n = 0
    for y in range(H):
        r = []
        for x in range(W):
            c = G[y][x]; nb = (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1) if y < H-1 else c)
            if ring: v = ring if c == '.' and any(q != '.' for q in nb) else '_'
            else: v = m.get(c, c) if c != '.' and '.' in nb else '_'
            r.append(v)
        t = []; p = '_'
        for x, v in enumerate(r+['_']):
            if v != p: t.append(f'{v}{x}'); p = v
        if t: n += sum(v != '_' for v in r); o += f'{y} '+' '.join(t)+'\n'
    open(D+f'/../{out}.txt', 'w', encoding='utf-8').write(o); print(out, n, '格')
ST = dict(s='q', w='q', e='q', m='q', j='k', y='k', g='k', a='v', d='v')
layer('2涼亭', '2涼亭框', ST); layer('4石拱', '4石拱框', ST); layer('5攀葉', '5攀葉框', {}, ring='z')
