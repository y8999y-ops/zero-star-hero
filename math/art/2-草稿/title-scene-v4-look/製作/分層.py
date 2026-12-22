# 分層.py：把手寫稿照「離鏡頭多遠」分成幾層 PNG（一格只屬於最上面那個構件；三層疊回去＝原圖），另外做「亮燈」圖（只有玻璃和燈籠，換成燈光色）。
# 空氣感（往天空色退）由程式照當下時段的天空色做，這裡不上色。
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v4-工具'))
from 手寫 import *; from 色盤 import FILES
O = B+'title-scene-v4-look/層/'
DEEP = {  # 島的構件：後＝最淡，中＝次之，沒寫的＝前
 '後': '左後樹 右後樹 小塔 拱橋 右小塔'.split(),
 '中': '左塔星 左塔頂 左塔身 左塔窗 右塔星 右塔頂 右塔身 右塔窗 左翼 右屋 右脊星 塔頂星 尖頂 左小尖 右小尖 山窗 金簷 塔身 鐘影 鐘面 塔窗 塔的石縫與玻璃反光'.split()}
LIT = {'v': 'o', 'a': 'g', 'c': 'y', 'd': 'w'}; LP = dict(o='#b86a2c', g='#f8b63e', y='#ffe075', w='#fff6d2')
GLASS = {'title-island': {'左塔窗': None, '右塔窗': None, '塔窗': None, '塔的石縫與玻璃反光': None, '左屋窗': None, '三扇窗': None, '門館的石縫與玻璃反光': None, '門': None, '小塔': (50, 53), '左翼': (62, 70), '右屋': (62, 66), '右小塔': (58, 60)},
 'title-tower-l': {'圓窗': None, '大拱窗': None, '雙窗': None}, 'title-tower-r': {'上段窗': None, '樓身窗': None, '尖頂小窗': None, '吊燈': None}}
def layers(n):
    W, H = SIZE[n]; P = sum((read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H) for f in FILES[n]), []); G = compose(P, W, H); T = [['']*W for _ in range(H)]
    for nm, R in P:
        for y, r in R.items():
            for x, c in enumerate(r):
                if c != '_': T[y][x] = nm.rstrip('*') if c != '.' else ''
    return W, H, G, T
for n in GLASS:
    W, H, G, T = layers(n); L = [['.']*W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            t, c = T[y][x], G[y][x]
            if t in GLASS[n] and (GLASS[n][t] is None or GLASS[n][t][0] <= y < GLASS[n][t][1]) and (c in LIT or (t == '吊燈' and c in 'wy')): L[y][x] = LIT.get(c, c)
    to_png(L, LP, O+n[6:]+'-lit.png')
    if n == 'title-island':
        K = {'後': 'back', '中': 'mid', '前': 'front'}; D = {p: k for k, v in DEEP.items() for p in v}
        for k, f in K.items(): to_png([[G[y][x] if T[y][x] and D.get(T[y][x], '前') == k else '.' for x in range(W)] for y in range(H)], PAL[n], O+f'island-{f}.png')
    else: to_png(G, PAL[n], O+n[6:]+'.png')
for n in ('title-far', 'title-clouds', 'title-isles'): W, H, G, T = layers(n); to_png(G, PAL[n], O+n[6:]+'.png')
# 雲海：寫的時候畫布 480 寬，超過 384 的部分接回左邊 → 左右接得起來；分四層，各自用不同速度飄
def sea(fs, y0, y1, f):
    n = 'title-sea'; W, H = SIZE[n]; G = [['.']*384 for _ in range(H)]
    for _, R in sum((read_parts(B+f'{n}-v4-look/製作/{q}.txt', W, H) for q in fs), []):
        for y, r in R.items():
            for x, c in enumerate(r):
                if c != '_': G[y][x % 384] = c
    to_png(G[y0:y1], PAL[n], O+f)
sea(['1近後排', '2近扁雲'], 0, 76, 'sea-near.png'); sea(['3近前排'], 52, 76, 'sea-front.png'); sea(['4中層'], 80, 112, 'sea-mid.png'); sea(['5遠層'], 118, 146, 'sea-far.png')
print(sorted(os.listdir(O)))
