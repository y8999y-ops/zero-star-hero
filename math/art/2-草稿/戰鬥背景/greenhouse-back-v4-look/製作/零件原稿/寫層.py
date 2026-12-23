# 遠景各層。位置、邊界、雲都是手排的表，這裡只把表寫成列；左右對稱的擺兩邊（和＝479），柱子不翻面（光都從左上）
import os, sys
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W, H = 480, 216
def wr(f, t): open(D+f, 'w', encoding='utf-8').write(t)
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
# 1 天：上面深、下面亮，交界是起伏的雲，不是直線
G = Grid()
for y in range(0, 172): G.h(y, 0, W, 'Q' if y < 62 else 'R')
EDGE = ((0, 58), (14, 54), (30, 51), (52, 53), (70, 59), (88, 63), (110, 60), (126, 55), (150, 52), (172, 56), (190, 62), (208, 66), (226, 62), (244, 57), (262, 53), (286, 55), (302, 61), (322, 65), (340, 60), (356, 54), (380, 50), (402, 53), (420, 60), (440, 64), (462, 59), (480, 58))
for (a, p), (b, q) in zip(EDGE, EDGE[1:]):
    for x in range(a, b):
        e = round(p+(q-p)*(x-a)/(b-a))
        for y in range(48, 70): G.put(x, y, 'Q' if y < e else 'R')
o = '# 天空、雲、遠堡（由 零件原稿/寫層.py 寫出）\n'+G.txt('天')+'== 雲\n貼 雲甲 60 14\n貼 雲乙 138 28\n貼 雲丙 216 38\n貼 雲乙 292 8\n貼 雲甲 318 24\n貼 雲丙 440 16\n貼 雲丙 -14 26\n== 遠\n貼 遠堡 352 6\n貼 浮石 112 26\n貼 浮石 20 12 S=1,3=1,2=1\n'
wr('1天.txt', o)
# 2 棕櫚：遠的（淡）、近一點的、最下面一排樹叢
def palm(x, y, c): return f'貼 棕冠 {x} {y} X={c}\n貼 棕幹 {x} {y+18} X={c}\n貼 棕幹 {x-1} {y+46} X={c}\n'
o = '# 窗外的棕櫚和蕨，只有剪影（由 零件原稿/寫層.py 寫出）\n== 遠\n'
for x, y in ((-14, 66), (60, 26), (122, 80), (196, 84), (262, 74), (318, 78), (386, 28), (444, 70)): o += palm(x, y, '1')
for x, y in ((40, 92), (150, 94), (232, 96), (300, 98), (356, 92)): o += f'貼 蕨 {x} {y} X=1\n'
o += '== 近\n'
for x, y in ((56, 72), (100, 84), (4, 88), (172, 86), (282, 88), (334, 84), (380, 74), (432, 90)): o += palm(x, y, '2')
for x, y in ((24, 104), (86, 106), (134, 108), (206, 104), (246, 108), (318, 106), (364, 108), (408, 106), (450, 108)): o += f'貼 蕨 {x} {y} X=2\n'
B = ((0, 124), (10, 120), (22, 118), (34, 122), (46, 126), (58, 121), (72, 117), (86, 120), (98, 125), (112, 122), (126, 118), (140, 121), (154, 126), (168, 122), (182, 119), (198, 123), (212, 127), (226, 124), (240, 121), (256, 124), (270, 127), (284, 122), (300, 118), (314, 121), (328, 126), (342, 122), (356, 118), (372, 121), (386, 126), (400, 122), (414, 118), (430, 121), (446, 125), (460, 120), (480, 124))
G = Grid()
for (a, p), (b, q) in zip(B, B[1:]):
    for x in range(a, b):
        t = (x-a)/(b-a); e = round(p+(q-p)*t-2.2*(1-(2*t-1)**2))
        for y in range(e, 172): G.put(x, y, '2')
o += G.txt('叢'); o += '== 光晶\n'
for x, y in ((84, 96), (118, 100), (170, 84), (212, 110), (304, 86), (346, 100), (392, 94), (26, 98), (446, 104)): o += f'貼 光晶 {x} {y}\n'
wr('2棕櫚.txt', o)
# 3 屋頂的骨架：斜條在後、彎肋在前。OFF＝從橫梁（y＝43）往上，肋往中間彎多少
OFF = [0]*7+[1]*5+[2]*4+[3]*3+[4]*3+[5]*2+[6]*2+[7]*2+[8]*2+[9]*2+[10, 11, 11, 12, 13, 13, 14, 15, 16, 17, 18, 19]
G = Grid()
for x in range(0, 206):
    for y in ((13+(x-64)//9), (x-108)//8):
        if y > -2 and not (y > 26):
            for X in (x, 479-x):
                G.put(X, y, 'T'); G.put(X, y+1, 'T' if X < 240 else 'U'); G.put(X, y+2, 'V')
for k in range(44):
    y = 43-k
    for bx, L, Rr in ((8, 'VTUV', 1), (30, 'VTTUV', 1), (72, 'VTUV', 1), (103, 'VTTUV', 1), (137, 'VTUV', 1), (167, 'VTTUV', 1)):
        for i, c in enumerate(L): G.put(bx+OFF[k]+i, y, c); G.put(480-len(L)-bx-OFF[k]+i, y, c)
wr('3骨架.txt', '# 玻璃屋頂的骨架（由 零件原稿/寫層.py 寫出，彎度的表在那裡）\n'+G.txt('骨架'))
# 4 窗：拱、分成兩半的細肋、橫條、直柱、橫梁
HW = (4, 7, 9, 10, 11, 12, 13, 14, 14, 15, 15, 16, 16, 17, 17, 17, 17)
YT = (0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12)      # 細肋從中間往上分開
G = Grid(); BAY = ((11, 47), (65, 100), (108, 142), (150, 184))
for a0, b0 in BAY:
    for a, b in ((a0, b0), (480-b0, 480-a0)):
        m = (a+b)//2
        for x in (y for y in range(a, b)):
            for y in range(51, 68):
                h = HW[y-51]; d = m-x if x < m else x-m+1
                if d > h: G.put(x, y, 'T' if d > h+2 else 'U' if d == h+2 else 'V')
        for y in (90, 129): G.h(y, a, b, 'T'); G.h(y+1, a, b, 'V')
        G.v(m-1, 67, 141, 'TV')
        for i, d in enumerate(YT):
            y = 66-i
            if d <= HW[y-51]+1:
                for j, c in enumerate('TV'): G.put(m-1-d+j, y, c); G.put(m-1+d+j, y, c)
        G.h(66, a, b, 'T'); G.h(67, a, b, 'V')
for x in (4, 100, 142):
    for X in (x, 480-8-x): G.v(X, 51, 141, 'VTTTTUUV')
for a, b in ((0, 186), (294, 480)):
    G.h(43, a, b, 'V'); [G.h(y, a, b, 'T') for y in (44, 45, 46)]; [G.h(y, a, b, 'U') for y in (47, 48)]; G.h(49, a, b, 'V'); G.h(50, a, b, 'T')
for x in (100, 142):
    for X in (x, 480-8-x):
        for y in range(41, 53):
            for i in range(-1, 9): G.put(X+i, y, 'V' if y in (41, 52) or i in (-1, 8) else 'T' if i < 5 else 'U')
o = '# 兩邊的拱窗、直柱、橫梁（由 零件原稿/寫層.py 寫出，拱的半寬表在那裡）\n'+G.txt('窗')+'== 柱星\n'+both('小星', (99,), 43, 9)
wr('4窗.txt', o)
# 5 中間的大拱：兩圈，半寬照圓算
G = Grid()
def ring(R1, R0, cy, y1, col):
    for y in range(0, y1):
        dy = max(0, cy-y-.5)
        for x in range(150, 330):
            d = ((x-239.5)**2+dy**2)**.5
            if R0 <= d < R1: G.put(x, y, col(d, x))
SP = (((228, 29), (222, 2)), ((214, 37), (203, 17)), ((206, 50), (194, 34)))
for (x0, y0), (x1, y1) in SP:
    n = max(abs(x1-x0), abs(y1-y0))
    for i in range(n+1):
        x, y = round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n)
        for j, c in enumerate('TTV'): G.put(x+j-1, y, c); G.put(479-x+j-1, y, c)
for y in (65, 90): G.h(y, 194, 286, 'T'); G.h(y+1, 194, 286, 'V')
G.v(239, 26, 128, 'TV')
ring(37, 32.5, 62, 128, lambda d, x: 'V' if d >= 36 or d < 33.5 else 'T' if x < 240 else 'U')
ring(56, 47, 50, 50, lambda d, x: 'V' if d >= 55 or d < 48 or 51 <= d < 52 else 'T' if d >= 52 or x < 240 else 'U')
o = '# 中間的大拱、放射的細條、四葉金飾、兩根拱柱（由 零件原稿/寫層.py 寫出）\n'+G.txt('大拱')
G = Grid()
for y in range(0, 31):
    for x in range(222, 258):
        d = ((x-239.5)**2+(y-14)**2)**.5
        if d < 16.2: G.put(x, y, 'V' if d >= 15.2 else 'T' if x+y < 254 else 'U')
o += G.txt('圓座')+'貼 四葉 227 2\n== 花心\n貼 花心 236 11\n'
G = Grid()
for X in (184, 285):
    G.v(X, 54, 168, 'VTTTTTUUUUV')
    for a, b in ((41, 54), (62, 67)):
        for y in range(a, b):
            for i in range(-2, 13): G.put(X+i, y, 'V' if y in (a, b-1) or i in (-2, 12) else 'T' if i < 7 else 'U')
o += G.txt('拱柱')+'== 柱星\n'+both('小星', (185,), 44, 9)
wr('5大拱.txt', o)
# 6 欄杆、星座、階梯
G = Grid()
def slab(a, b, y, cs): [G.h(y+i, a, b, c) for i, c in enumerate(cs)]
slab(194, 286, 127, 'EABDE'); slab(194, 286, 139, 'EABCE')
for i, (a, b, y) in enumerate(((197, 283, 144), (195, 285, 151), (189, 291, 158))): slab(a, b, y, 'EAABDDE'[:7]); G.v(a, y, y+7, 'E'); G.v(b-1, y, y+7, 'E')
G.h(165, 187, 293, 'E'); G.h(166, 187, 293, 'D')
for a, b in ((0, 160), (320, 480)): slab(a, b, 140, 'EABBCE'); slab(a, b, 159, 'EABBCCDE')
for x in (156, 296):
    for y in range(138, 167):
        w0, w1 = (-1, 29) if y in range(138, 143) or y > 160 else (1, 27)
        for i in range(w0, w1): G.put(x+i, y, 'E' if y in (138, 142, 161, 166) or i in (w0, w1-1) else 'A' if i < 6 or y in (139, 162) else 'B' if i < 22 else 'C')
o = '# 前面的白欄杆、星座、階梯（由 零件原稿/寫層.py 寫出）\n== 欄柱\n'+both('白欄柱', (4, 20, 34, 72, 88, 104, 120, 136), 145, 10)+''.join(f'貼 小欄柱 {x} 132\n' for x in range(198, 280, 11))+G.txt('橫')+'== 星座\n'+both('方框', (161,), 145, 17)+both('小星', (165,), 148, 9)
wr('6欄階.txt', o)
# 7 地板：大石板中間嵌星，石板之間是淡紫的窄磚；近的寬、遠的窄
G = Grid()
for y in range(167, 199):
    s = 1+(y-167)*.0125
    for x in range(W):
        u = (x-239.5)/s; k = round(u/74); d = u-k*74; e = abs(d)
        if y < 171 or y > 190:
            q = (u+(18.5 if y > 190 else 0)) % 37; c = 'D' if q < 1/s else 'B' if int((u+(18.5 if y > 190 else 0))//37) % 2 else 'C'
        elif e > 29: c = 'D' if e < 30.2 or (y == 180) else 'C'
        else: c = 'A' if d < -26 or (y < 173 and d < 20) else 'B'
        G.put(x, y, 'D' if y in (170, 190) else c)
    if y == 167: G.h(y, 0, W, 'D')
o = '# 地磚和下面的金邊藍帶（由 零件原稿/寫層.py 寫出）\n'+G.txt('地磚')+'== 星\n'
for k in range(-3, 4): o += f'貼 地星 {round(239.5+k*74*1.16)-13} 176\n'
o += '== 帶\n199 E0 _480\n200 Y0 _480\n201 L0 _480\n202 M0 _480\n203 O0 _480\n204-210 N0 _480\n211 O0 _480\n212 Y0 _480\n213 L0 _480\n214 M0 _480\n215 E0 _480\n== 帶星\n排 小星 204 '+' '.join(str(15+40*i) for i in range(12))+'\n'
wr('7地板.txt', o)
# 8 近的白柱
G = Grid()
for X in (44, 412):
    G.v(X+2, 0, 150, 'EAAAAABBBBBBBBBCCCDE'[:20])
    for a, b in ((0, 5), (88, 94), (136, 142)):
        for y in range(a, b):
            for i in range(0, 24): G.put(X+i, y, 'M' if y in (a, b-1) or i in (0, 23) else 'Y' if (i < 9 or y == a+1) and i < 20 else 'L')
    for y in range(37, 54):
        for i in range(-1, 25): G.put(X+i, y, 'E' if y in (37, 53) or i in (-1, 24) else 'A' if i < 5 or y == 38 else 'B' if i < 19 else 'C')
    for y in range(150, 171):
        a, b = (0, 24) if y < 160 else (-3, 27)
        for i in range(a, b):
            if y < 160: c = 'E' if y in (150, 159) or i in (a, b-1) else 'A' if i < 5 or y == 151 else 'B' if i < 18 else 'C'
            else: c = 'M' if y in (160, 170) or i in (a, b-1) else 'Y' if y == 161 or i < 5 else 'L'
            G.put(X+i, y, c)
wr('8柱.txt', '# 兩根近的白柱（由 零件原稿/寫層.py 寫出）\n'+G.txt('柱')+'== 柱星\n'+''.join(f'貼 柱星 {x} 39\n' for x in (50, 418)))
