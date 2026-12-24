# 外圈.py 件：最外圈的格子換成線色，寫進 製作/9外圈.txt。只換線色，不產生形狀；最下面一列埋在雲裡，不收線
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)).split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
from 色盤 import FILES
n = sys.argv[1]; W, H = SIZE[n]; D = look(n)+'製作/'; G = compose(sum((read_parts(D+f+'.txt', W, H) for f in FILES[n] if f != '9外圈'), []), W, H)
g = lambda x, y: G[min(y, H-1)][x] if 0 <= x < W and y >= 0 else '.'
o = '# 最外圈的線（外圈.py 寫出，前面的檔改了要重跑）\n== 外圈\n'; k = 0
for y in range(H):
    t = []; p = '_'
    for x in range(W+1):
        v = 'n' if x < W and G[y][x] != '.' and '.' in (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1)) else '_'
        k += v == 'n'
        if v != p: t.append(f'{v}{x}'); p = v
    if t: o += f'{y} '+' '.join(t)+'\n'
open(D+'9外圈.txt', 'w', encoding='utf-8').write(o); print(n, '外圈', k, '格')
