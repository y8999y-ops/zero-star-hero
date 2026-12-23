# 磚牆、壁龕、石板、金環。磚的寬度、縫的位置、環的半寬都是手排的表，這裡只展開成列；184 寬一段，三段相接
import os
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W, H = 552, 84
def row(y, r):
    t = []; p = '_'
    for x, c in enumerate(list(r)+['_']):
        if c != p: t.append(f'{c}{x}'); p = c
    return f'{y} '+' '.join(t)+'\n' if t else ''
class Grid:
    def __init__(s): s.g = {}
    def put(s, x, y, c):
        if 0 <= y < H: s.g[x % W, y] = c
    def h(s, y, a, b, c): [s.put(x, y, c) for x in range(a, b)]
    def txt(s, name): return f'== {name}\n'+''.join(row(y, [s.g.get((x, y), '_') for x in range(W)]) for y in range(H) if any((x, y) in s.g for x in range(W)))
def wr(f, head, *t): open(D+f+'.txt', 'w', encoding='utf-8').write(f'# {head}（由 零件原稿/寫層.py 寫出，要改去改那裡）\n'+''.join(t))
# 磚：每排（上緣, 高, 起點, 寬…）；每段 184 都一樣
ROWS = ((20, 11, 0, (27, 22, 31, 25, 19, 33, 27)), (32, 12, -13, (30, 26, 21, 34, 24, 28, 21)), (45, 11, 5, (24, 33, 20, 28, 31, 22, 26)), (57, 12, -8, (32, 21, 29, 25, 34, 20, 23)), (70, 14, 9, (26, 30, 23, 35, 21, 27, 22)))
G = Grid()
for y in range(19, H): G.h(y, 0, W, 'n')
for y0, h, x0, ws in ROWS:
    assert sum(ws) == 184, sum(ws)
    for s in range(3):
        x = x0+184*s
        for w in ws:
            for y in range(y0, min(H, y0+h)):
                i = y-y0; cut = 2 if i == 0 or i == h-1 else 1 if i == 1 or i == h-2 else 0
                for X in range(x+cut, x+w-1-cut):
                    d = X-x; c = 'q' if i == 0 and d < w*.7 else 'o' if i >= h-3 or d > w-6 or y0 > 56 and i > 3 else 'p'
                    if y0 > 56 and c == 'q': c = 'p'
                    G.put(X, y, c)
            x += w
wr('1磚牆', '地板下的大磚', G.txt('磚'))
# 壁龕：外框半寬、裡面半寬
HO = (7, 11, 14, 16, 17, 18, 19, 20, 20, 21, 21, 21); G = Grid()
for s in range(3):
    xc = 92+184*s
    for y in range(26, 66):
        a = HO[min(y-26, 11)]; b = HO[min(y-30, 11)]-4 if y >= 30 else 0; p = HO[min(max(y-27, 0), 11)] if y > 26 else 0
        for x in range(xc-a-1, xc+a+1):
            d = abs(x-xc+.5); G.put(x, y, 'n' if d > a or d > p else 'q' if d > b+1 and x < xc+8 else 'p' if d > b+1 else 'n' if d > b and b else 'o' if b else 'q' if x < xc+8 else 'p')
    for y, c in ((63, 'n'), (64, 'q'), (65, 'p'), (66, 'p'), (67, 'n')): G.h(y, xc-25, xc+25, c); G.put(xc-26, y, 'n'); G.put(xc+25, y, 'n')
wr('2壁龕', '牆上的壁龕', G.txt('壁龕'), ''.join(f'== 龕{s}\n貼 龕菱 {87+184*s} 41\n貼 光晶 {90+184*s} 43\n' for s in range(3)))
# 石板
G = Grid()
for y, c in ((2, 'n'), (3, 'B'), (4, 'B'), (5, 'C'), (6, 'C'), (7, 'C'), (8, 'C'), (9, 'C'), (10, 'C'), (11, 'C'), (12, 'D'), (13, 'B'), (14, 'A'), (15, 'A'), (16, 'A'), (17, 'A'), (18, 'n')): G.h(y, 0, W, c)
for s in range(3):
    for x1, dx in ((18, 9), (62, 5), (122, -5), (166, -9)):
        for y in range(3, 12): G.put(x1+184*s+round(dx*(11-y)/8), y, 'A')
        for y in range(12, 18): G.put(x1+184*s, y, 'n')
        for y in range(5, 12): G.put(x1+184*s+1+round(dx*(11-y)/8), y, 'D' if y > 8 else 'C')
    for x in (30, 104, 140): G.h(4, x+184*s, x+184*s+12, 'C')
    for x in (4, 76, 130): G.h(10, x+184*s, x+184*s+9, 'B')
wr('3石板', '石板地', G.txt('石板'))
# 金線、金環
G = Grid(); EO = (9, 16, 20, 22, 23, 22, 20, 16, 9)
for x in range(W): G.put(x, 7, 'g'); G.put(x, 8, 'j')
for s in range(3):
    for x1, dx in ((18, 9), (62, 5), (122, -5), (166, -9)): G.put(x1+184*s+round(dx*4/8), 7, 'A'); G.put(x1+184*s+round(dx*3/8), 8, 'A')
    xc = 92+184*s
    for i, a in enumerate(EO):
        g = lambda k: EO[k] if 0 <= k < 9 else 0
        for x in range(xc-a, xc+a):
            d = abs(x-xc+.5); e = d > a-3 or d > g(i-1) or d > g(i+1)
            G.put(x, 3+i, ('y' if i < 4 and x < xc else 'j' if i > 6 else 'g') if e else 'B')
o = G.txt('金線')
o += '== 金菱\n排 金菱 4 '+' '.join(str(v+184*s) for s in range(3) for v in (36, 136))+'\n== 環心\n排 環心 4 84 268 452\n'
wr('4金紋', '石板上的金線、金環、金菱', o)
open(D+'5紙.txt', 'w', encoding='utf-8').write('# 掉在地上的紙\n== 紙\n貼 紙 156 3\n貼 紙乙 220 6\n貼 紙乙 372 2\n貼 紙 520 6\n')
