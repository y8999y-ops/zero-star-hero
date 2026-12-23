# 零件互相接起來以後，外圈還漏線的格子換成線色。只換線色，不產生形狀
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
W, H = 418, 109
# 左右會接起來，兩端不加線
LINE = set('qkzaR3')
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
M = dict(w='q', e='q', m='q', s='q', y='k', g='k', j='k', v='a', l='z', f='z', r='z', u='a', b='a', i='a', P='R', Q='R', **{'1': '3', '2': '3'})
layer('b葉', 'b葉框', M, 'z')
layer('1後叢,2水欄,3圓頂,4圓亭,5花臺,6白拱,7格拱,8石盆,9右花臺,a端座,b葉框,b葉,c果花', 'd外圈', M)
