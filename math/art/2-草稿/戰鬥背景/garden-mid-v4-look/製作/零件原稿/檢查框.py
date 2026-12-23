# 每個零件、涼亭、石拱、攀葉的最外圈是不是都是線色；整張圖貼著透明的格子也要是線色；線色的明度
import os, sys, json
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D.split('2-草稿')[0]+'2-草稿/v4-工具')
from 手寫 import *
from 色盤 import FILES
n = 'garden-mid'; W, H = SIZE[n]; LINE = set('zkqaRv'); B0 = look(n)+'製作/'; bad = 0
def edges(G, ok, name, bottom=True):
    global bad; h, w = len(G), len(G[0]); g = lambda x, y: G[y][x] if 0 <= x < w and 0 <= y < h else ('#' if not bottom and y >= h or name == '整張' and (x < 0 or x >= w) else '.')
    e = [(x, y, G[y][x]) for y in range(h) for x in range(w) if G[y][x] not in '._' and any(q in '._' for q in (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1)))]; m = [p for p in e if p[2] not in ok]
    print(f'{name}：外圈 {len(e)} 格，不是線的 {len(m)}', m[:6]); bad += len(m)
P = stamps(B0+'x.txt'); used = set()
for f in FILES[n]:
    for l in open(B0+f+'.txt', encoding='utf-8'):
        if l[0] == '貼': used.add(l.split()[1])
for u in sorted(used):
    if u.startswith('葉') and not u.startswith('葉莖') or u in ('石柱', '拱心石'): continue
    edges(P[u], LINE, u)
C = lambda fs: compose(sum((read_parts(B0+f+'.txt', W, H) for f in fs), []), W, H)
edges(C(['2涼亭', '2涼亭框']), LINE, '涼亭', False); edges(C(['4石拱', '4石拱框']), LINE, '石拱', False); edges(C(['5攀葉', '5攀葉框']), LINE, '攀葉', False); edges(C(FILES[n]), LINE, '整張', False)
for c in sorted(LINE): h = PAL[n][c]; r = [int(h[i:i+2], 16) for i in (1, 3, 5)]; print(c, h, '明度', round(.3*r[0]+.59*r[1]+.11*r[2]))
sys.exit(1 if bad else 0)
