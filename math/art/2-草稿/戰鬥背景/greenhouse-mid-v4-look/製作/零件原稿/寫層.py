# 圓頂、兩座拱、圓亭的拱窗：每列的半寬是手排的表，這裡只展開成列
import os
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W, H = 418, 109
def row(y, r):
    t = []; p = '_'
    for x, c in enumerate(r+['_']):
        if c != p: t.append(f'{c}{x}'); p = c
    return f'{y} '+' '.join(t)+'\n' if t else ''
def dump(f, head, secs):
    open(D+f+'.txt', 'w', encoding='utf-8').write(f'# {head}（由 零件原稿/寫層.py 寫出，半寬的表在那裡）\n'+''.join(f'== {n}\n'+''.join(row(y, r) for y, r in sorted(R.items())) for n, R in secs))
def tube(xc, y0, OU, y1, IN, end, line='q'):    # 一條彎的石管：外緣半寬 OU（從 y0）、內緣半寬 IN（從 y1）；左上亮、右下暗
    G = set()
    for y in range(y0, end):
        a = OU[y-y0]; b = IN[y-y1] if y >= y1 else 0
        G |= {(x, y) for x in range(xc-a, xc+a) if abs(x-xc+.5) > b}
    R = {}
    for y in range(y0, end):
        r = ['_']*W
        for x in range(W):
            if (x, y) not in G: continue
            n = lambda dx, dy: (x+dx, y+dy) in G or y+dy >= end
            L = x < xc
            if not (n(1, 0) and n(-1, 0) and n(0, 1) and n(0, -1)): c = line
            elif L: c = 'w' if not (n(-2, 0) and n(0, -2) and n(-1, -1)) else 'm' if not n(2, 0) and y > y1+6 else 'e'
            else: c = 'm' if not (n(2, 0) and n(1, 1) and n(0, 2)) and y > y1+3 else 'w' if not (n(0, -2) and n(1, -1)) else 'e'
            r[x] = c
        R[y] = r
    return R
def arch(y0, y1, wall, holes, top):      # 牆挖拱洞，洞邊一圈線
    R = {}
    for y in range(y0, y1+1):
        r = ['_']*W
        for (c, x), (_, e) in zip(wall, wall[1:]): r[x:e] = [c]*(e-x)
        for xc, hw in holes:
            if y < top: continue
            g = lambda k: hw[min(max(k, 0), len(hw)-1)]; h = g(y-top); a, b = xc-h, xc+h
            if y == top: r[a:b] = ['q']*(b-a); continue
            p = g(y-1-top); r[a-1] = r[b] = 'q'
            for x in range(a, b): r[x] = 'q' if (x < xc-p or x >= xc+p) else '_'
        R[y] = r
    return R
# 圓頂
OU = (10, 16, 21, 24, 27, 30, 32, 34, 36, 37, 39, 40, 41, 42, 43, 43, 44, 45, 45, 45, 46, 46, 46)
IN = (10, 16, 21, 24, 27, 30, 32, 33, 35, 36, 38, 39, 39, 40, 41, 41, 42, 42, 42)
R1 = (10, 12, 14, 16, 18, 19, 20, 21, 22, 23, 23, 24, 25, 25, 26, 26, 26, 26, 27, 27, 27, 27)          # 外側肋，y＝15 起
R2 = (2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 12, 13, 13)                        # 內側肋
CLOUD = {31: ((52, 57), (81, 85)), 32: ((49, 60), (78, 88)), 33: ((47, 62), (76, 90)), 34: ((38, 41), (45, 64), (73, 92)), 35: ((35, 43), (44, 67), (71, 97)), 36: ((33, 104),)}    # 玻璃上映的雲：每列的起迄
glass = {}
for y in range(15, 37):
    r = ['_']*W; a = OU[y-14]-2
    for x in range(71-a, 71+a):
        d = x-70.5; m = 28 if abs(d) < 12 else 27 if abs(d) < 24 else 26 if abs(d) < 33 else 25    # 橫框是弧的，中間低
        r[x] = 'u' if y == m else 'i' if y == m+1 or y < 21+max(0, d-6)*.3 else 'b'
    for x0, x1 in CLOUD.get(y, ()): r[x0:x1] = ['u' if c != '_' else c for c in r[x0:x1]]
    for T in (R1, R2):
        k = T[y-15]
        for q, cs in ((71-k-2, 'swes'), (71+k-2, 'swes')):
            for j, c in enumerate(cs):
                if 0 <= q+j < W: r[q+j] = c
    glass[y] = r
dump('3圓頂', '圓頂的玻璃、肋和外框', [('玻璃', glass), ('外框', tube(71, 14, OU, 18, IN, 37))])
W1 = (4, 6, 7, 8, 9, 9, 10); W2 = (5, 8, 9, 10, 11, 12, 12, 13)
win = arch(42, 52, [('q', 32), ('e', 33), ('q', 109), ('_', 110)], [(43, W1), (71, W2), (99, W1)], 44); win[42] = ['q' if 32 <= x < 110 else '_' for x in range(W)]
# 白拱（中心 199）
A1 = (8, 13, 17, 20, 22, 24, 26, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 39, 40, 40, 41, 41, 42, 42, 42, 42, 43, 43, 43, 43)
B1 = (7, 13, 16, 19, 21, 23, 25, 27, 28, 29, 31, 32, 32, 33, 34, 35, 35, 36, 36, 37, 37, 37, 38, 38, 38, 38)
dump('6白拱', '白色大拱', [('拱', tube(199, 27, A1, 32, B1, 58))])
open(D+'6白拱.txt', 'a', encoding='utf-8').write(open(D+'零件原稿/白拱柱.層', encoding='utf-8').read())
# 花格拱（中心 355）
A2 = (8, 13, 17, 20, 22, 24, 26, 27, 28, 30, 31, 32, 32, 33, 34, 34, 35, 35, 36, 36, 36, 36)
B2 = (7, 12, 16, 18, 21, 22, 24, 25, 26, 27, 28, 29, 30, 30, 30, 31, 31, 31)
C2 = (6, 10, 13, 15, 17, 18, 19, 20, 20, 21, 21, 22, 22, 22, 23)
lat = {}; PAT = ('eezzzzmm', 'zeezzmmz', 'zzeemmzz', 'zzzeezzz', 'zzmmeezz', 'zmmzzeez', 'mmzzzzee', 'mzzzzzze')
for y in range(34, 84):
    r = ['_']*W; b = B2[min(y-31, 17)]+1; c = C2[min(max(y-33, 0), 14)]
    for x in range(355-b, 355+b):
        d = abs(x-354.5)
        if d > c: r[x] = PAT[(y+3) % 8][(x-323) % 8 if x < 355 else (x-379) % 8]
    lat[y] = r
D2 = (5, 9, 12, 14, 15, 16, 17, 18, 18, 19, 19, 20, 20, 20)+(20,)*40
hoop = tube(355, 33, C2+(23,)*40, 36, D2, 84)
dump('7格拱', '花格拱', [('花格', lat), ('內圈', hoop), ('外圈', tube(355, 27, A2, 31, B2, 49))])
open(D+'7格拱.txt', 'a', encoding='utf-8').write(open(D+'零件原稿/格拱柱.層', encoding='utf-8').read())
dump('4圓亭', '圓亭的拱窗、柱、樑', [('拱窗', win)])
open(D+'4圓亭.txt', 'a', encoding='utf-8').write(open(D+'零件原稿/圓亭柱.層', encoding='utf-8').read())
