# 禁書庫遠景各層。位置、拱的半寬（照橢圓、圓算）、書的寬高都是表，這裡只把表寫成列；左右對稱的擺兩邊（和＝479），光都從左上
import os
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W, H = 480, 216
def wr(f, head, *t): open(D+f+'.txt', 'w', encoding='utf-8').write(f'# {head}（由 零件原稿/寫層.py 寫出，要改去改那裡）\n'+''.join(t))
def both(p, xs, y, w, m=''): return ''.join(f'貼 {p} {x} {y} {m}\n貼 {p} {480-w-x} {y} {m}\n' for x in xs)
def row(y, r):
    t = []; p = '_'
    for x, c in enumerate(list(r)+['_']):
        if c != p: t.append(f'{c}{x}'); p = c
    return f'{y} '+' '.join(t)+'\n' if t else ''
class Grid:
    def __init__(s): s.g = {}
    def put(s, x, y, c):
        if 0 <= x < W and 0 <= y < H: s.g[x, y] = c
    def h(s, y, a, b, c): [s.put(x, y, c) for x in range(a, b)]
    def v(s, x, a, b, cs): [s.put(x+i, y, c) for y in range(a, b) for i, c in enumerate(cs) if c != '_']
    def txt(s, name): return f'== {name}\n'+''.join(row(y, [s.g.get((x, y), '_') for x in range(W)]) for y in range(H) if any((x, y) in s.g for x in range(W)))
def el(A, B, cy, y): u = (cy-y-.5)/B; return A if y >= cy else A*(1-u*u)**.5 if u < 1 else -1
BAYS = (0, 120, 360, 480)      # 四個書櫃拱的中心；正中間那個拱是 240
# 1 後牆：磚、書櫃裡面、層板
G = Grid()
for y in range(0, 164): G.h(y, 0, W, '2')
BR = ((8, ((12, 34), (96, 118), (208, 236), (250, 268), (352, 372), (440, 462))), (16, ((80, 100), (134, 156), (222, 248), (330, 350), (384, 402))), (24, ((92, 124), (204, 226), (258, 282), (346, 366))))
for y, L in BR:
    for a, b in L: G.h(y, a, b, '3'); G.v(b, y, y+7, '1'); G.h(y+7, a, b+1, '1')
SH = (71, 88, 105, 122, 139)
for xc in BAYS:
    for y in range(47, 156):
        for sx in (-25, 25):
            h = el(20, 14, 62, y)
            for x in range(xc+sx-20, xc+sx+20):
                if abs(x-xc-sx+.5) < h: G.put(x, y, '1')
    for y in SH:
        for sx in (-25, 25): G.h(y, xc+sx-20, xc+sx+20, '5'); G.h(y+1, xc+sx-20, xc+sx+20, '4'); G.h(y+2, xc+sx-20, xc+sx+20, '3')
    G.h(38, xc-46, xc+46, '3'); G.h(39, xc-46, xc+46, '4'); G.h(40, xc-46, xc+46, '3'); G.h(45, xc-46, xc+46, '1')
    for i, c in enumerate(('5', '4', '4', '4', '3', '1')): G.h(156+i, xc-46, xc+46, c)
    for x in (-21, 0, 20): G.v(xc+x, 157, 161, '1')
wr('1後牆', '後牆、書櫃裡面、層板', G.txt('牆'))
# 2 書：寬、高、色；每層擺法不同
K = {'N': 'N', 'O': 'O', 'P': 'P'}
PT = ('O4.10 N5.11 O3.9 N4.10 P4.8 N3.11 O5.10 N4.9', 'N5.10 P3.8 O4.11 O4.9 N4.11 P5.10 N3.8 O4.10', 'N4.9 O5.11 P4.10 N3.10 O4.8 N5.11 O3.9 P4.10', 'P5.11 N4.9 O4.10 N4.11 N3.9 O5.10 P4.8 N4.11', 'O3.10 O5.9 N4.11 P4.9 N5.10 O4.11 N3.8 O4.10', 'N4.11 N4.9 P5.10 O4.11 O3.8 N4.10 P4.11 N5.9')
def shelf(G, x, b, s):
    for t in s.split():
        w = int(t[1]); h = int(t[3:]); c = t[0]
        for y in range(b-h+1, b+1): G.h(y, x, x+w, c)
        if h > 8: G.h(b-h+3, x, x+w, 'P' if c != 'P' else 'N')
        G.h(b-1, x, x+w, 'P' if c == 'O' else c); x += w+1
    return x
G = Grid()
for i, xc in enumerate(BAYS):
    for j, b in enumerate((70, 87, 104, 121, 138, 155)):
        for k, sx in enumerate((-44, 6)):
            e = shelf(G, xc+sx, b, PT[(i*2+j*3+k*4) % 6]); assert e <= xc+sx+41, e-xc-sx
wr('2書', '書櫃裡的書', G.txt('書'))
# 3 拱：上面的大拱（五個）、書櫃的雙拱、中柱
G = Grid()
def ringset(G, xc, A1, B1, A0, B0, cy, y0, y1, cs, seams=()):
    for y in range(y0, y1):
        a, b = el(A1, B1, cy, y), el(A0, B0, cy, y)
        for x in range(int(xc-A1)-1, int(xc+A1)+2):
            d = abs(x-xc+.5)
            if d < a and d > b: G.put(x, y, cs[1] if d > a-1.2 or el(A1, B1, cy, y-1) <= d else cs[2] if d < b+1.2 or el(A0, B0, cy, y+1) >= d else cs[0])
    for x0, yy0, x1, yy1 in seams:
        for y in range(yy0, yy1+1):
            x = round(x0+(x1-x0)*(y-yy0)/max(1, yy1-yy0))
            for X in (xc+x, xc-1-x):
                if G.g.get((X, y)) in cs: G.put(X, y, cs[2])
for xc in BAYS:
    for sx in (-25, 25): ringset(G, xc+sx, 25, 19, 19, 13, 62, 43, 66, ('4', '5', '3'), ((8, 43, 6, 49), (17, 47, 13, 53)))
    G.v(xc-50, 60, 162, '54433'); G.v(xc+45, 60, 162, '54433')
    G.v(xc-4, 47, 156, '35554433'); [G.h(y, xc-6, xc+6, c) for y, c in ((64, 'M'), (65, 'L'), (66, 'L'), (67, 'M'))]
for xc in BAYS+(240,): ringset(G, xc, 56, 33, 46, 22, 30, 0, 32, ('4', '5', '3'), ((8, 0, 7, 9), (24, 0, 20, 11), (38, 3, 31, 14), (49, 11, 40, 19), (55, 21, 45, 25)))
for xc in BAYS+(240,):
    for a in (xc-57, xc+45): [G.h(y, a, a+12, c) for y, c in ((31, 'M'), (32, 'L'), (33, 'L'), (34, 'M'))]
wr('3拱', '大拱、書櫃的雙拱', G.txt('拱'))
# 4 鏈、鎖、吊燈
o = ''
for i, xc in enumerate((120, 360, 0, 480)):
    o += f'== 鏈{i}\n'
    for a, b in ((0, 0), (6, 4), (12, 9), (18, 13), (24, 17), (30, 21)): o += f'貼 鏈下 {xc-46+a} {84+b}\n貼 鏈上 {xc+38-a} {84+b}\n貼 鏈上 {xc-46+a} {139-b}\n貼 鏈下 {xc+38-a} {139-b}\n'
G = Grid()
for xc in BAYS:
    for y in range(108, 121):
        for x in range(xc-8, xc+8):
            e = y in (108, 120) or x in (xc-8, xc+7); G.put(x, y, 'M' if e else 'Y' if y == 109 or x == xc-7 else 'L')
    for x, y in ((xc-8, 108), (xc+7, 108), (xc-8, 120), (xc+7, 120)): G.g.pop((x, y), None)
    for i, w in enumerate((1, 2, 3, 4, 3, 2, 1)):
        for x in range(xc-w, xc+w): G.put(x, 111+i, 'S' if abs(x-xc+.5) < w-1.5 else 'O')
o += G.txt('鎖')+'== 吊燈\n貼 吊燈 97 -8\n貼 吊燈 337 -8\n貼 吊燈 -23 -8\n貼 吊燈 457 -8\n'
wr('4鏈燈', '鎖鏈、鎖、吊燈', o)
# 5 中間發光的牆和魔法陣
G = Grid()
for y in range(26, 142):
    for x in range(192, 288):
        d = (((x-239.5)/1.0)**2+((y-92)*.95)**2)**.5
        if d < 44+2*((x//11+y//9) % 2) and abs(x-239.5) < el(46, 22, 30, y): G.put(x, y, '6' if d > 37+(x//9+y//7) % 2 else '7')
for y, L in ((48, ((200, 222), (252, 276))), (58, ((196, 208), (264, 284))), (70, ((193, 200), (278, 286))), (112, ((194, 204), (274, 286))), (124, ((198, 218), (258, 280))), (134, ((220, 240), (244, 262)))):
    for a, b in L: [G.put(x, y, '2' if G.g.get((x, y)) == '6' else '6') for x in range(a, b) if (x, y) in G.g]
M = Grid(); cx, cy = 239.5, 90
for y in range(46, 134):
    for x in range(190, 290):
        dx, dy = abs(x-cx), abs(y-cy); d = (dx*dx+dy*dy)**.5; m = dx+dy
        if 31.4 < d < 33.2 or 23 < d < 24.6 or 15.2 < m < 17.9: M.put(x, y, '8')
        if m < 5: M.put(x, y, '9' if m < 2.2 else '8')
        for tx, ty in ((0, 1), (1, 0)):
            q = min(abs(dx-32.5*tx)+abs(dy-32.5*ty), 99)
            if q < 6.6: M.put(x, y, '8' if q > 3.2 else '9')
        if abs(dx-14) < 1.2 and abs(dy-14) < 1.2: M.put(x, y, '8')
for x, y in ((204, 66), (276, 60), (198, 100), (282, 108), (210, 118), (268, 122)): M.h(y, x, x+2, '8'); M.h(y+1, x, x+2, '8')
wr('5魔法陣', '發光的牆、魔法陣', G.txt('光'), M.txt('陣'))
# 6 柱、晶座
G = Grid()
for X in (168, 295):
    G.v(X, 0, 164, 'EABBBBBCCCCCDDDE'[:17]); G.v(X+16, 0, 164, 'E')
    G.v(X+5, 36, 104, 'C'); G.v(X+11, 36, 104, 'D')
    for y in range(27, 34):
        for i in range(-4, 21): G.put(X+i, y, 'M' if y in (27, 33) or i in (-4, 20) else 'Y' if y == 28 or i < 2 else 'L')
    for y in range(20, 23): G.h(y, X+1, X+16, 'M' if y != 21 else 'L')
    for y in range(96, 138):                     # 晶的光照在柱上
        for i in range(1, 16):
            if ((i-8)/8.5)**2+((y-119)/20)**2 < 1: G.put(X+i, y, '7')
    for y in range(138, 164):
        w0, w1 = (-4, 21) if y < 144 or y > 157 else (-2, 19)
        for i in range(w0, w1): G.put(X+i, y, 'E' if y in (138, 143, 158, 163) or i in (w0, w1-1) else 'A' if i < w0+4 or y in (139, 159) else 'B' if i < 13 else 'C')
    for y in range(147, 155):
        for i in range(4, 13): G.put(X+i, y, 'D' if y in (147, 154) or i in (4, 12) else 'C')
wr('6柱', '兩根柱、晶座', G.txt('柱'), '== 碗\n'+both('金碗', (168,), 130, 17)+'== 晶\n'+both('晶', (171,), 111, 11))
# 7 中間的長桌、書
G = Grid()
for i, c in enumerate('EABCE'): G.h(139+i, 190, 290, c)
for y in range(144, 164): G.h(y, 190, 290, 'C' if y < 158 else 'B' if y == 159 else 'E' if y in (158, 163) else 'C')
for a, b in ((193, 218), (222, 258), (262, 287)):
    for y in range(145, 157):
        for x in range(a, b): G.put(x, y, 'E' if y in (145, 156) or x in (a, b-1) else 'D')
wr('7桌', '長桌、書、金菱', G.txt('桌'), '== 金菱\n貼 菱實 201 147\n貼 菱實 235 147\n貼 菱實 270 147\n== 書\n貼 書疊 194 127\n貼 書疊 261 127\n')
# 8 地板：石板、金線、壓扁的魔法陣
G = Grid(); LY = (164, 172, 181, 192, 204, 216)
for k, (a, b) in enumerate(zip(LY, LY[1:])):
    for y in range(a, b):
        s = 1+(y-164)*.013; w = 44
        for x in range(W):
            u = (x-239.5)/s+(w/2 if k % 2 else 0); q = u % w; n = int(u//w)
            G.put(x, y, 'D' if y == a or q < (1+abs(x-239.5)*.013)/s else 'B' if (y == a+1 and q < 30) or (n*5+k*4) % 11 == 0 else 'C')
for x in range(W): G.put(x, 185, 'L'); G.put(x, 186, 'M')
E = Grid(); cx, cy = 239.5, 187
for y in range(168, 207):
    for x in range(160, 320):
        dx, dy = abs(x-cx), abs(y-cy)
        def edge(A, B, t=1.7):
            f = lambda X, Y: (X/A)**2+(Y/B)**2 < 1
            return f(dx, dy) and not (f(dx+t, dy) and f(dx, dy+.9))
        di = lambda A, B, X, Y: X/A+Y/B < 1
        if edge(68, 17) or edge(52, 12.5) or (di(34, 8.5, dx, dy) and not (di(34, 8.5, dx+2.2, dy) and di(34, 8.5, dx, dy+.9))): E.put(x, y, 'A')
        elif (dx/68)**2+(dy/17)**2 < 1: E.put(x, y, 'D' if y in (181, 192, 204) else '5')
        for tx, ty in ((1, 0), (0, 1)):
            if abs(dx-60*tx)/7+abs(dy-15*ty)/2.6 < 1: E.put(x, y, '9')
        if dx/8+dy/2.4 < 1: E.put(x, y, '9')
wr('8地板', '石板地、金線、地上的魔法陣', G.txt('地'), '== 金菱\n'+both('菱實', (30, 118), 181, 9), E.txt('陣'))
# 9 近的大柱
G = Grid()
for X in (46, 413):
    G.v(X, 0, 166, 'EAABBBBBBBCCCCCCDDDDE'[:21])
    for i in (3, 17): G.v(X+i, 34, 138, 'L')
    G.v(X+10, 38, 134, 'L')
    for y0, y1, a, b in ((14, 22, -4, 25), (22, 29, -2, 23), (140, 148, -3, 24)):
        for y in range(y0, y1):
            for i in range(a, b): G.put(X+i, y, 'M' if y in (y0, y1-1) or i in (a, b-1) else 'Y' if y == y0+1 or i < a+6 else 'L')
    for y in range(148, 168):
        a, b = (-2, 23) if y < 157 else (-4, 25)
        for i in range(a, b): G.put(X+i, y, 'E' if y in (156, 167) or i in (a, b-1) else 'A' if i < a+5 or y in (148, 157) else 'B' if i < 14 else 'C')
wr('9大柱', '兩根近的大柱', G.txt('柱'), '== 金菱\n'+''.join(f'貼 菱實 {X+6} 54\n貼 菱實 {X+6} 92\n貼 菱實 {X+6} 118\n' for X in (46, 413)))
