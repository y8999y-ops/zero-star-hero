# 補線.py 棟：照宿舍那次手動收線的規則，把「線」的顏色放對，寫進 製作/9外框.txt（圖層最後一層）。只換線色，不畫形狀。
# 1 內線色（v x z s）直接碰到透明 → K　2 K 沒碰到透明 → 旁邊最多的內線色　3 K 的多餘轉角：外凸的拿掉、內凹的換成旁邊的內線色或面色。4 線斷掉的地方（面色碰到透明）→ 把那格透明補成 K，讓線接起來。碰到畫布邊的補不了，會列出來，回去改稿。
import json, sys
from collections import Counter
from 手寫 import *
from 色盤 import FILES, LINES
n = sys.argv[1]; W, H = SIZE[n]; F = B+f'{n}-v4-look/製作/9外框.txt'
P = sum((read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H) for f in FILES[n] if f != '9外框'), []); G = compose(P, W, H); O = [r[:] for r in G]
LN = (LINES[n]|{'s'})-{'K'}; D4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); D8 = D4+((1, 1), (1, -1), (-1, 1), (-1, -1)); at = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'
SMALL = H < 100  # 只有小物件用材質選備用色；房子（高 100 以上）照原本的規則，重跑結果不變
FAM = {**dict.fromkeys('wemuQ', 's'), **dict.fromkeys('ILV', 'T'), **dict.fromkeys('lfrt', 'z')}
FAM = json.load(open(B+f'{n}-v4-look/製作/棟.json', encoding='utf-8')).get('fam', FAM)  # 人物的顏色代號不同：棟.json 的 fam 自己寫「面色 → 內線色」
def line(x, y):
    c = Counter(at(x+i, y+j) for i, j in D8 if at(x+i, y+j) in LINES[n]-{'K'})
    if not c and SMALL: c = Counter(FAM[k] for i, j in D8 for k in at(x+i, y+j) if FAM.get(k) in LINES[n])  # 旁邊沒有內線：照旁邊的材質選（石→s、墨水→T、葉→z）
    return c.most_common(1)[0][0] if c else next((k for k in 'vxzTVa' if k in LINES[n]), 'x')
for rnd in range(12):
    ch = 0
    for y in range(H):
        for x in range(W):
            c = at(x, y)
            if c in LN and any(at(x+i, y+j) == '.' for i, j in D4): G[y][x] = 'K'; ch += 1
    for y in range(H):
        for x in range(W):
            if at(x, y) == 'K' and not any(at(x+i, y+j) == '.' for i, j in D8): G[y][x] = line(x, y); ch += 1
    for y in range(H):
        for x in range(W):
            if at(x, y) != 'K': continue
            h = [i for i in (1, -1) if at(x+i, y) == 'K']; v = [j for j in (1, -1) if at(x, y+j) == 'K']
            if len(h) != 1 or len(v) != 1 or at(x+h[0], y+v[0]) == 'K': continue
            o = [at(x-h[0], y), at(x, y-v[0])]; inn = at(x+h[0], y+v[0])
            if o == ['.', '.'] and inn != '.': G[y][x] = '.'; ch += 1
            elif inn == '.' and '.' not in o: G[y][x] = next((c for c in o if c in LINES[n]), o[0]); ch += 1
    for y in range(H):
        for x in range(W):
            if at(x, y) == '.' and any(at(x+i, y+j) not in '.K' and 0 <= x+i < W and 0 <= y+j < H for i, j in D4): G[y][x] = 'K'; ch += 1
    if not ch: break
R = ['# 補線.py 產生：線色更正（規則寫在 補線.py）', '== 外框更正']
for y in range(H):
    q = []; last = '_'
    for x in range(W):
        c = G[y][x] if G[y][x] != O[y][x] else '_'
        if c != last: q.append(f'{c}{x}'); last = c
    if q: R.append(f'{y} '+' '.join(q)+('' if q[-1][0] == '_' else f' _{W}'))
open(F, 'w', encoding='utf-8').write('\n'.join(R)+'\n')
bad = [(x, y, at(x, y)) for y in range(H) for x in range(W) if at(x, y) not in '.K' and any(at(x+i, y+j) == '.' for i, j in D4)]
print('更正', sum(G[y][x] != O[y][x] for y in range(H) for x in range(W)), '格；面色碰到透明', len(bad), bad)
