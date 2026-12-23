# 一叢攀葉：外面加一圈線，寫成一層蓋在它上面。只換線色，不產生形狀
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
W, H = 562, 122
LINE = set('xkvRza')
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
layer('a葉', 'a葉框', {}, ring='z')
M = dict(q='x', p='x', o='x', y='k', g='k', j='k', w='k', e='k', d='v', c='v', P='R', Q='R', u='a', b='a', i='a')
layer('1書架,3書,4梯,5拱架,6欄杆,7書梯,7梯下書,8桌,9飾,a葉,a葉框', 'b外圈', M)      # 零件互相接起來以後還漏的
