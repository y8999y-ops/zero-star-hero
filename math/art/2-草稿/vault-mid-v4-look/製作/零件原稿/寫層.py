# 石階、三連拱、書櫃擺書、鏈子的走法、魔法陣。位置和半寬都是手排的表（圓照圓算），這裡只展開成列
import os
D = os.path.dirname(os.path.abspath(__file__))+'/../'; W, H = 546, 119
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
def wr(f, head, *t): open(D+f+'.txt', 'w', encoding='utf-8').write(f'# {head}（由 零件原稿/寫層.py 寫出，要改去改那裡）\n'+''.join(t))
# 1 底：中間的地板、整條底座、兩端矮座
G = Grid()
for y, c in ((96, 'n'), (97, 'A'), (98, 'A'), (99, 'B'), (100, 'B'), (101, 'B'), (102, 'B'), (103, 'B'), (104, 'B')): G.h(y, 186, 362, c)
G.h(104, 36, 186, 'n'); G.h(104, 362, 511, 'n')
for y, c in ((105, 'B'), (106, 'B'), (107, 'C'), (108, 'C'), (109, 'C'), (110, 'D'), (111, 'C')): G.h(y, 36, 511, c)
for x0, x1, y0 in ((62, 58, 105), (86, 83, 105), (113, 111, 105), (190, 189, 105), (218, 215, 97), (236, 235, 97), (249, 248, 97), (296, 297, 97), (311, 312, 97), (330, 332, 97), (357, 359, 97), (376, 378, 105), (434, 435, 105), (461, 462, 105)):
    for y in range(y0, 112): G.put(round(x0+(x1-x0)*(y-y0)/(111-y0)), y, 'A')
G.h(112, 0, W, 'n'); G.h(113, 0, W, 'B')
for y in (114, 115, 116): G.h(y, 0, W, 'A')
G.h(117, 0, W, 'v'); G.h(118, 0, W, 'n')
for x in (36, 63, 88, 114, 141, 170, 190, 216, 235, 262, 290, 312, 330, 357, 378, 405, 434, 461, 486, 510): G.v(x, 113, 118, 'n')
E1 = Grid()
for X in (0, 510):
    E1.h(91, X+1, X+35, 'n')
    for y, c in ((92, 'D'), (93, 'C'), (94, 'C'), (95, 'B'), (96, 'B')): E1.h(y, X+1, X+35, c); E1.put(X, y, 'n'); E1.put(X+35, y, 'n')
    [E1.put(X+x, y, 'B') for y in (93, 94) for x in range(24, 35)]; [E1.put(X+x, y, 'A') for y in (95, 96) for x in range(27, 35)]
    E1.h(97, X, X+36, 'n')
    for y in range(98, 112):
        E1.h(y, X+2, X+34, 'A'); E1.put(X+1, y, 'n'); E1.put(X+34, y, 'n')
        for x in range(2, 9): E1.put(X+x, y, 'C' if x < 4 or y == 98 else 'B')
        E1.put(X+9, y, 'n'); E1.put(X+26, y, 'n')
        for x in range(27, 34): E1.put(X+x, y, 'B' if x < 31 else 'A')
for y in range(98, 112): E1.put(34, y, 'A'); E1.put(35, y, 'n')
wr('1底', '地板、底座、兩端的矮座', G.txt('底'), E1.txt('矮座'), '== 金菱\n貼 菱大 12 99\n貼 菱大 522 99\n', ''.join(f'== 地上的金紋{i}\n貼 地菱 {x} 105\n' for i, x in enumerate((92, 198, 332, 440))))
# 2 石階：後面的牆、斜扶手、一階一階的石塊、柱
def block(G, a, b, y, h=7):
    G.h(y, a, b, 'n'); G.h(y+h, a, b, 'n')
    for yy in range(y+1, y+h):
        G.put(a, yy, 'n'); G.put(b-1, yy, 'n')
        for x in range(a+1, b-1): G.put(x, yy, 'D' if yy == y+1 else 'C' if yy < y+h-2 or x < a+4 else 'B')
        if yy > y+1:
            for x in range(b-4, b-1): G.put(x, yy, 'B')
def post(G, x, y0, y1): G.v(x, y0, y1, 'nCDCCCCBBBAAn')
def hole(G, xc, top, hw, y1):
    for y in range(top, y1):
        h = hw[min(y-top, len(hw)-1)]; p = hw[min(max(y-1-top, 0), len(hw)-1)] if y > top else 0
        for x in range(xc-h-1, xc+h+1): G.put(x, y, 'n')
        for x in range(xc-p, xc+p): G.put(x, y, '.') if y > top else None
def wall(G, x, y0, y1): [G.put(x, y, 'A') for y in range(y0, y1)]
def bricks(G, L):
    for y, a, b in L: [G.put(x, y, 'v') for x in range(a, b) if G.g.get((x, y)) == 'A']
G = Grid()
for x in range(46, 119):
    t = 61-(x-49) if x < 80 else 30
    for i, c in enumerate('nDDCCCBBn'): G.put(x, t+i, c)
    wall(G, x, t+9, 104)
for x in (57, 67, 77, 90, 100): [G.put(x, y, 'n' if G.g.get((x, y)) != 'A' else 'A') for y in range((61-(x-49) if x < 80 else 30)+1, (61-(x-49) if x < 80 else 30)+8)]
bricks(G, ((86, 74, 92), (93, 86, 106), (79, 82, 90), (100, 72, 78), (79, 104, 107), (67, 92, 100), (60, 98, 106)))
for a, b, y in ((88, 108, 41), (81, 104, 48), (73, 97, 55), (65, 89, 62), (57, 81, 69), (49, 74, 76), (48, 72, 83), (48, 70, 90), (48, 72, 97)): block(G, a, b, y)
hole(G, 82, 88, (3, 5, 5, 6), 104); hole(G, 97, 86, (3, 5, 6, 7, 7), 104)
G.h(104, 36, 119, 'n'); post(G, 36, 68, 112); G.h(103, 36, 49, 'n'); G.h(104, 37, 48, 'D'); post(G, 106, 17, 104)
R = Grid()
for x in range(429, 467):
    for i, c in enumerate('nDCCBBn'): R.put(x, 40+i, c)
    wall(R, x, 47, 104)
for x in range(466, 502):
    t = 55+max(0, x-478)
    for i, c in enumerate('nDDCCCBBn'): R.put(x, t+i, c)
    wall(R, x, t+9, 104)
for x in (442, 455): [R.put(x, y, 'n') for y in range(41, 46)]
[R.put(488, y, 'n') for y in range(66, 73)]
bricks(R, ((58, 430, 440), (84, 430, 462), (91, 456, 474), (98, 430, 436), (92, 430, 438), (77, 446, 462)))
for a, b, y in ((441, 462, 48), (447, 470, 55), (453, 477, 62)): block(R, a, b, y)
post(R, 465, 38, 70)
for a, b, y in ((459, 482, 69), (465, 488, 76), (471, 494, 83), (477, 500, 90), (483, 501, 97)): block(R, a, b, y)
hole(R, 448, 88, (4, 6, 7, 8, 8), 104); hole(R, 467, 95, (2, 4, 4), 104)
R.h(104, 429, 511, 'n'); post(R, 498, 78, 112); R.h(103, 498, 511, 'n'); R.h(104, 499, 510, 'D')
wr('2石階', '左右石階、扶手、柱', G.txt('左階'), R.txt('右階'), '== 金頂\n貼 金頂 35 56\n貼 金頂 105 5\n貼 金頂 464 26\n貼 金頂 497 66\n== 牆上的金菱\n貼 菱大 92 71\n貼 菱大 434 64\n')
# 3 三連拱：外緣、內緣的半寬
OC = (8, 13, 17, 20, 22, 24, 26, 28, 29, 30, 32, 33, 34, 35, 35, 36, 37, 37, 37, 38, 38, 38, 38, 38, 38, 38, 38); IC = (7, 13, 16, 19, 21, 22, 24, 25, 26, 27, 28, 28, 29, 29, 29)
OS = (8, 13, 16, 19, 21, 23, 25, 27, 28, 29, 30, 31, 32, 32, 33, 33, 33, 34, 34, 34); IS = (7, 12, 15, 17, 19, 20, 21, 21, 21)
S = {}
for xc, y0, O, y1, I in ((207, 8, OS, 19, IS), (338, 8, OS, 19, IS), (272, 1, OC, 13, IC)):
    for y in range(y0, 28):
        a = O[min(y-y0, len(O)-1)]; b = I[min(y-y1, len(I)-1)] if y >= y1 else 0
        for x in range(xc-a, xc+a):
            if abs(x-xc+.5) > b: S[x, y] = 1
        for x in range(xc-b, xc+b): S.pop((x, y), None)
G = Grid()
for (x, y) in S:
    n = lambda dx, dy: (x+dx, y+dy) in S or y+dy > 27
    if not (n(1, 0) and n(-1, 0) and n(0, 1) and n(0, -1)): c = 'n'
    elif not n(0, -2): c = 'C'
    elif not (n(0, 2) and n(0, 3) and n(0, 4)): c = 'A'
    else: c = 'B'
    G.put(x, y, c)
SEAM = ((199, 9, 200, 18), (214, 9, 213, 18), (187, 15, 190, 21), (226, 15, 223, 21), (330, 9, 331, 18), (345, 9, 344, 18), (319, 15, 322, 21), (357, 15, 354, 21), (265, 2, 266, 12), (279, 2, 278, 12), (253, 7, 257, 15), (291, 7, 287, 15), (244, 14, 249, 20), (300, 14, 295, 20))
for x0, y0, x1, y1 in SEAM:
    for y in range(y0, y1+1):
        x = round(x0+(x1-x0)*(y-y0)/(y1-y0)); G.put(x, y, 'n') if (x, y) in S else None
C = Grid()
for X in (227, 302):
    C.v(X, 39, 74, 'nCDCCCCCBBBBBAAn'); C.v(X, 79, 92, 'nCDCCCCCBBBBBAAn')
    for y0, y1 in ((73, 79), (91, 100)):
        for y in range(y0, y1):
            for i in range(-2, 18): C.put(X+i, y, 'n' if y in (y0, y1-1) or i in (-2, 17) else 'D' if y == y0+1 else 'C' if i < 9 else 'B' if i < 14 else 'A')
wr('3三拱', '三連拱、兩根拱柱', C.txt('柱'), G.txt('拱'), '== 柱頭\n貼 柱頭 225 28\n貼 柱頭 300 28\n== 金菱\n貼 菱長 233 50\n貼 菱長 308 50\n貼 菱小 232 82\n貼 菱小 307 82\n')
# 4 書櫃：兩座一樣的櫃子，書擺得不一樣
CO = {'藍': '1=d,2=c,3=a', '紅': '1=P,2=Q,3=R', '紫': '1=C,2=B,3=A'}; SZ = {'高': ('書高', 5, 12), '中': ('書中', 5, 10), '矮': ('書矮', 5, 8), '寬': ('書寬', 6, 11), '薄': ('書薄', 3, 10)}
BK = {118: ('紫中 藍高 藍中 藍寬 紅高 紅中 紫中 藍矮', '藍中 紫矮 藍寬 紅中 紅寬 藍薄 紫中 藍中', '紫中 藍矮 紅寬 藍中 紫中 紅中 藍薄 紅矮', '藍寬 紅高 藍中 紫中 紅寬 紅薄 藍高 藍中'),
      361: ('藍中 藍寬 紫中 藍高 藍薄 紅中 紅寬 紫中', '紅中 藍中 紫矮 藍寬 紅薄 紅中 藍中 紫中', '藍中 紅矮 藍寬 紫中 紅中 紅寬 藍薄 藍中', '紅寬 藍高 紫中 藍中 紅薄 藍寬 紅高 紅中')}
o = ''
for X, L in BK.items():
    o += f'== 櫃{X}\n貼 書櫃頂 {X} 19\n'+''.join(f'貼 書櫃列 {X} {y}\n' for y in range(28, 101) if not (44 <= y < 48 or 81 <= y < 85 or 62 <= y < 70))+f'貼 書櫃層 {X} 44\n貼 書櫃層 {X} 81\n貼 書櫃底 {X} 101\n== 書{X}\n'
    for b, l in zip((43, 61, 80, 100), L):
        x = X+11
        for t in l.split(): p, w, k = SZ[t[1]]; o += f'貼 {p} {x} {b-k+1} {CO[t[0]]}\n'; x += w+1
        assert x <= X+60, (X, l, x-X)
    o += f'== 鐵條{X}\n貼 鐵條 {X} 62\n== 角板{X}\n貼 角板 {X} 19\n貼 角板 {X+58} 19\n貼 角板 {X} 99\n貼 角板 {X+58} 99\n'
o += '== 櫃頂的書\n貼 頂書 131 8\n貼 頂書 378 8\n'
wr('4書櫃', '兩座上鎖的書櫃', o)
# 5 鏈和鎖：鏈環一個接一個，亮的暗的輪流
def chain(P): return ''.join(f'貼 {p} {x} {y}'+'\n' for i, (p, x, y) in enumerate(P))
o = ''; ST = ((4, 28), (9, 33), (13, 39), (18, 44), (22, 50))      # 從櫃角走到鎖，每一環的位置
for X in (118, 361):
    o += f'== 鏈{X}\n'+chain([('環下', X+a, b) for a, b in ST])+chain([('環上', X+62-a, b) for a, b in ST])+chain([('環上', X+a, 121-b) for a, b in ST])+chain([('環下', X+62-a, 121-b) for a, b in ST])
    o += f'== 鎖{X}\n貼 鎖 {X+24} 55\n'
for i, xc in enumerate((207, 338)):
    o += f'== 拱鏈{i}\n'+chain([('環下', xc-18, 18), ('環下', xc-13, 23), ('環平', xc-7, 27), ('環平', xc, 27), ('環上', xc+6, 23), ('環上', xc+11, 18)])
o += '== 中拱鏈\n'+chain([('環下', 246, 16), ('環下', 250, 21), ('環平', 255, 26), ('環上', 260, 21), ('環上', 264, 16), ('環平', 268, 12), ('環下', 273, 16), ('環下', 277, 21), ('環平', 282, 26), ('環上', 287, 21), ('環上', 291, 16)])
wr('5鏈鎖', '書櫃的鎖鏈、拱下的吊鏈', o)
# 6 魔法陣：圓照圓算，四個尖角是小菱形；地上那個的半寬是手排的表
def sigil(cx, cy, R, R2, dia, tip):
    G = {}
    for y in range(cy-R-9, cy+R+10):
        for x in range(cx-R-9, cx+R+10):
            dx, dy = x-cx, y-cy; d = (dx*dx+dy*dy)**.5; m = abs(dx)+abs(dy); c = None
            if d < R+1.2: c = '4' if d > (R2 or dia+1.5) else '2'
            if abs(d-R+.6) < .9 or (R2 and abs(d-R2) < .62): c = '1'
            if m <= dia: c = '1' if m > dia-2 else '4' if m > dia-4 else '1' if m < 2 else '2'
            for tx, ty in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                q = abs(dx-tx*(R+tip-1))+abs(dy-ty*(R+tip-1))
                if q < tip+.6: c = '1' if q > tip-.6 else '2'
            if c: G[x, y] = c
    E = {(x+a, y+b) for x, y in G for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))}-set(G)
    for p in E: G[p] = '3'
    return G
o = ''
for n, a in (('左陣', (207, 46, 9, 0, 5, 2)), ('右陣', (338, 46, 9, 0, 5, 2)), ('中陣', (272, 55, 17, 11, 8, 3))):
    G = Grid(); [G.put(x, y, c) for (x, y), c in sigil(*a).items()]; o += G.txt(n)
E1 = (12, 21, 27, 31, 33, 34, 34, 34, 33, 31, 27, 21, 12); E2 = (0, 0, 0, 12, 18, 21, 22, 21, 18, 12, 0, 0, 0); E3 = (0, 0, 0, 0, 0, 5, 10, 5, 0, 0, 0, 0, 0)     # 地上：外圈、內圈、中間的菱
G = Grid()
for i, a in enumerate(E1):
    g = lambda E, k: E[k] if 0 <= k < 13 else 0
    for x in range(272-a-1, 272+a+1):
        d = abs(x-271.5); c = '4'
        if E2[i] and d < E2[i]: c = '2'
        for E in (E1, E2):
            if E[i] and d < E[i] and (d > E[i]-2 or d > g(E, i-1) or d > g(E, i+1)): c = '1'
        if E3[i] and d < E3[i]: c = '1'
        if d > a: c = '3'
        G.put(x, 98+i, c)
for x in range(272-12, 272+12): G.put(x, 97, '3'); G.put(x, 111, '3')
o += G.txt('地陣')
wr('6魔法陣', '三個浮著的魔法陣、地上一個', o)
wr('7燭書', '燭台、書疊', '== 燭台\n貼 燭台 194 63\n貼 燭台 325 63\n== 書疊\n貼 書疊 214 88\n貼 書疊乙 309 92\n')
