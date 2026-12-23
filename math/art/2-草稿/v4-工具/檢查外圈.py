# 檢查外圈.py 棟 線色 [略過的零件,…]：不加黑框的場景用。每個貼上去的零件、整張圖貼著透明的格子，最外圈是不是都是線色；順便列線色的明度
# 使用者 2026-12-22：輪廓線不要時有時沒有。只回報，不改。左右會接起來的場景，左右兩端不算
import sys
from 手寫 import *
from 色盤 import FILES
n, line = sys.argv[1], set(sys.argv[2]); skip = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else set(); W, H = SIZE[n]; D = B+f'{n}-v4-look/製作/'; bad = 0
def edges(G, name, whole=False):
    global bad; h, w = len(G), len(G[0]); g = lambda x, y: G[y][x] if 0 <= x < w and 0 <= y < h else ('#' if whole and (y >= h or x < 0 or x >= w) else '.')
    e = [(x, y, G[y][x]) for y in range(h) for x in range(w) if G[y][x] not in '._' and any(q in '._' for q in (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1)))]; m = [p for p in e if p[2] not in line]
    if m or whole: print(f'{name}：外圈 {len(e)} 格，不是線的 {len(m)}', m[:8])
    bad += len(m); return len(e)
P = stamps(D+'x.txt'); used = {}
for f in FILES[n]:
    for l in open(D+f+'.txt', encoding='utf-8'):
        if l[0] in '貼排': used.setdefault(l.split()[1], f)
c = [u for u in used if u not in skip]; [edges(P[u], u) for u in c]; print('零件', len(c), '個看過，略過', sorted(skip & set(used)))
edges(compose(sum((read_parts(D+f+'.txt', W, H) for f in FILES[n]), []), W, H), '整張', True)
for q in sorted(line): h = PAL[n][q]; r = [int(h[i:i+2], 16) for i in (1, 3, 5)]; print(q, h, '明度', round(.3*r[0]+.59*r[1]+.11*r[2]), end='　')
print(); sys.exit(1 if bad else 0)
