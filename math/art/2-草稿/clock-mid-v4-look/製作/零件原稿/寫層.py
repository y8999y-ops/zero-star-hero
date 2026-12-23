# 石拱開口、大金環：每列的半寬是手排的表，這裡只展開成列
import os
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W = 410
def row(y, r):
    t = []; p = '_'
    for x, c in enumerate(r+['_']):
        if c != p: t.append(f'{c}{x}'); p = c
    return f'{y} '+' '.join(t)+'\n' if t else ''
def arch(y0, y1, wall, xc, top, hw):      # wall：整片牆由左到右的色與起點；從 top 列開始挖開口，開口邊一圈線
    o = ''
    for y in range(y0, y1+1):
        r = ['_']*W
        for (c, x), (_, e) in zip(wall, wall[1:]): r[x:e] = [c]*(e-x)
        if y >= top:
            h = hw[min(y-top, len(hw)-1)]; a, b = xc-h, xc+h
            if y == top: r[a:b] = ['n']*(b-a)
            else: r[a:b] = ['_']*(b-a); r[a-1] = r[b] = 'n'; p = hw[min(y-1-top, len(hw)-1)]; [r.__setitem__(x, 'n') for x in list(range(a, xc-p))+list(range(xc+p, b)) if h-p > 1 and not (a+1 <= x < b-1 and x in (a, b-1))]
        o += row(y, r)
    return o
H1 = (5, 7, 8, 9, 10, 11, 11, 12, 12, 13, 13, 13); H2 = (4, 7, 8, 10, 11, 12, 13, 13, 14, 14, 15, 15, 15, 16); H3 = (3, 6, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11)
o = '# 三個石拱的牆（由 零件原稿/寫層.py 寫出，開口半寬的表在那裡）\n== 左門\n'+arch(54, 101, [('n', 34), ('D', 35), ('C', 36), ('B', 41), ('A', 43), ('B', 45), ('D', 72), ('C', 73), ('B', 78), ('A', 80), ('n', 82), ('_', 83)], 58, 60, H1)
o += '== 鐘座下\n'+arch(72, 101, [('n', 223), ('C', 224), ('B', 225), ('A', 258), ('n', 259), ('_', 260)], 241, 75, H2)
o += '== 右門\n'+arch(55, 101, [('n', 335), ('C', 336), ('B', 337), ('A', 359), ('n', 360), ('_', 361)], 348, 58, H3)
open(D+'3石拱.txt', 'w', encoding='utf-8').write(o)
OU = (5, 9, 12, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 24, 25, 26, 26, 27, 27, 27, 28, 28, 28, 29, 29, 29, 29, 29, 30, 30); IN = (0, 0, 0, 0, 0, 4, 8, 10, 12, 14, 15, 16, 17, 18, 19, 19, 20, 21, 21, 22, 22, 23, 23, 23, 24, 24, 24, 24, 24, 24)
G = {}
for i, (a, b) in enumerate(zip(OU, IN)):
    for x in range(241-a, 241+a):
        d = x-240.5
        if abs(d) > b: G[x, 16+i] = 1
o = '# 鐘座的大金環（由 零件原稿/寫層.py 寫出）\n== 金環\n'
for y in range(16, 46):
    r = ['_']*W
    for x in range(200, 290):
        if (x, y) not in G: continue
        n = lambda dx, dy: (x+dx, y+dy) in G or y+dy > 45
        r[x] = 'k' if not (n(1, 0) and n(-1, 0) and n(0, 1) and n(0, -1)) else 'y' if not (n(-1, -1) and n(-2, 0) and n(0, -2)) and x < 256 else 'j' if not (n(2, 0) and n(0, 2) and n(1, 1)) else 'g'
    o += row(y, r)
open(D+'6金環.txt', 'w', encoding='utf-8').write(o)
