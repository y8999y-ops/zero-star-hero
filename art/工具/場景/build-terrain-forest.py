# 森林地形九宮格（暫代版，2026-12-15）：用 2026-11-17 通過的森林地面 ground.png 拼出 terrain-forest.png＋.json
#   格式跟 terrain-cave／junk／abyss 一樣（game/src/terrain-art.js paintTerrainArt 讀）：
#   fill（土，上下左右循環）、top（地表：上面 surf 列是長出去的草，下面 T 列是苔蘚）、bottom（天花板：B 列土＋垂下來的根）、
#   left／right（牆邊 L、R 欄）、四個角。外框只用最深的 #0d0a24，內部不用黑。
# 用法：python art/工具/場景/build-terrain-forest.py
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SRC = os.path.join(ROOT, 'art/2-草稿/封存/關卡場景/forest-look/通過-2026-11-17/ground.png')
OUT = os.path.join(ROOT, 'art/3-已通過/themes/terrain-forest')

g = Image.open(SRC).convert('RGBA'); GW, GH = g.size; gp = g.load()
def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
INK, DIRT, LUMP, ROOT_C, MOSS_D, MOSS, MOSS_L = (hx(c) for c in ('#0d0a24', '#1c1828', '#4f2c31', '#804e35', '#17302d', '#355737', '#5c783b'))
EMPTY = (0, 0, 0, 0)

SURF = 12          # 第 12 列是地表（第一列整列都有像素）
T = 17             # 地表往下 17 列是苔蘚帶（12～28）
FILL0 = SURF + T   # 第 29 列以下是土＋樹根
W = 196            # 中段寬（跟其他主題一樣）
L = R = 6          # 牆邊幾欄
B = 6              # 天花板：最下面幾列算「底面」
HANG = 12          # 天花板往下垂的根最長幾列

def H(a, b, s=0):
    v = (a * 374761393 + b * 668265263 + s * 2147483647) & 0xffffffff
    v = ((v ^ (v >> 13)) * 1274126177) & 0xffffffff
    return ((v ^ (v >> 16)) & 0xffff) / 65536

def src(x, y): return gp[x % GW, y]

# ---- fill：土（第 29～56 列）
fillH = GH - FILL0
fill = [[src(x, FILL0 + y) for x in range(W)] for y in range(fillH)]
# ---- top：第 0～28 列（草、地表、苔蘚）
topH = SURF + T
top = [[src(x, y) for x in range(W)] for y in range(topH)]
# ---- bottom：B 列土（越下面越暗，最後一列是外框）＋垂下來的根和苔蘚
botH = B + HANG
bottom = [[EMPTY] * W for _ in range(botH)]
for y in range(B):
    for x in range(W):
        c = src(x, FILL0 + 8 + y)
        if y == B - 1: c = INK
        elif y >= B - 3 and c in (LUMP, ROOT_C): c = DIRT        # 底面附近只留暗土，根從底下冒出來
        bottom[y][x] = c
x = 2
while x < W - 2:
    if H(x, 7) < 0.22:
        n = 2 + int(H(x, 8) ** 2 * (HANG - 2)); moss = H(x, 9) < 0.35
        core = MOSS if moss else ROOT_C
        for j in range(n):
            y = B + j; dx = int(round((H(x, 10) - 0.5) * 2 * j / max(1, n)))   # 根稍微歪一點
            cx = x + dx
            if not (1 <= cx < W - 1): break
            bottom[y][cx] = (MOSS_L if moss and j < 2 else core) if j < n - 1 else INK
            for s in (-1, 1):
                if bottom[y][cx + s] == EMPTY: bottom[y][cx + s] = INK
        x += 4 + int(H(x, 11) * 6)
    else:
        x += 1

# ---- 牆邊：最外一欄外框，往內兩欄是褐色土邊（左上受光：左牆亮一點、右牆暗一點）
def wall(col, side):
    # col＝離邊界第幾欄（0＝最外面）
    def f(c, y):
        if col == 0: return INK
        if col == 1: return LUMP if side == 'l' else DIRT
        if col == 2 and c == DIRT and side == 'l' and H(y, 3) < 0.5: return LUMP
        return c
    return f

def edge_cols(rows, side, n, keep_top_air=0):
    # 從 rows（二維、第 0 欄起）取 n 欄，套牆邊
    out = []
    for y, row in enumerate(rows):
        r = []
        for i in range(n):
            col = i if side == 'l' else n - 1 - i
            c = row[i if side == 'l' else len(row) - n + i]
            if c == EMPTY or y < keep_top_air: r.append(c); continue
            r.append(wall(col, side)(c, y))
        out.append(r)
    return out

left = edge_cols(fill, 'l', L); right = edge_cols(fill, 'r', R)

# 角：上面兩個角——草長出去的那幾列在最外兩欄拿掉；苔蘚帶照牆邊；地表那一列最外欄缺一格（圓角）
def top_corner(side):
    rows = [row[:] for row in top]
    out = []
    for y, row in enumerate(rows):
        r = []
        for i in range(L):
            col = i if side == 'l' else L - 1 - i
            c = row[i if side == 'l' else W - L + i]
            if y < SURF:
                c = EMPTY if col < 2 else c
            elif y == SURF and col == 0:
                c = EMPTY
            elif y == SURF + 1 and col == 0:
                c = INK
            elif c != EMPTY and y > SURF + 1:
                c = INK if col == 0 else (MOSS_D if col == 1 and side == 'r' and c in (MOSS, MOSS_L) else c)
            r.append(c)
        out.append(r)
    # 地表第一列的外框：最外第二欄是苔蘚亮色的頭，補外框在上面
    return out

def bot_corner(side):
    out = []
    for y in range(botH):
        r = []
        for i in range(L):
            col = i if side == 'l' else L - 1 - i
            c = bottom[y][i if side == 'l' else W - L + i]
            if y < B:
                if y == B - 1 and col == 0: c = EMPTY          # 圓角
                elif col == 0 or (y == B - 2 and col == 0): c = INK
                elif col == 1 and y < B - 1: c = LUMP if side == 'l' else DIRT
            else:
                c = EMPTY if col < 2 else c
            r.append(c)
        out.append(r)
    return out

tl, tr, bl, br = top_corner('l'), top_corner('r'), bot_corner('l'), bot_corner('r')

parts = [('fill', fill), ('top', top), ('bottom', bottom), ('left', left), ('right', right), ('tl', tl), ('tr', tr), ('bl', bl), ('br', br)]
AW = sum(len(p[0]) for _, p in parts); AH = max(len(p) for _, p in parts)
atlas = Image.new('RGBA', (AW, AH)); ap = atlas.load(); rects = {}; x0 = 0
for name, p in parts:
    for y, row in enumerate(p):
        for x, c in enumerate(row): ap[x0 + x, y] = c
    rects[name] = [x0, 0, len(p[0]), len(p)]; x0 += len(p[0])
atlas.save(OUT + '.png')
meta = {'surf': SURF, 'T': T, 'B': B, 'L': L, 'R': R, 'left': 0, 'rightPad': 0, 'botPad': HANG, 'rects': rects}
json.dump(meta, open(OUT + '.json', 'w'), indent=1)
print(OUT + '.png', atlas.size, len({c for c in atlas.getdata() if c[3]}), 'colours')
