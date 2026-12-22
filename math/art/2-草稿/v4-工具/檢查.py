# 只回報，不改圖：檢查.py 棟
import sys
from 手寫 import *
from 色盤 import FILES, LINES
def load(n):
    W, H = SIZE[n]; return sum((read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H) for f in FILES[n]), [])
def report(n, show=True):
    W, H = SIZE[n]; G = compose(load(n), W, H); LINE = LINES[n]
    at = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'
    D4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); D8 = D4+((1, 1), (1, -1), (-1, 1), (-1, -1)); C = [(x, y) for y in range(H) for x in range(W)]
    r = {'色數': len({c for q in G for c in q}-{'.'})}
    r['外框缺口'] = [(x, y, at(x, y)) for x, y in C if at(x, y) not in '.K' and any(at(x+i, y+j) == '.' for i, j in D4)]
    r['框黑跑進內部'] = [(x, y) for x, y in C if at(x, y) == 'K' and not any(at(x+i, y+j) == '.' for i, j in D8)]
    r['外框多餘角'] = [(x, y) for x, y in C if at(x, y) == 'K' and any(at(x+i, y) == 'K' and at(x, y+j) == 'K' and at(x-i, y) != 'K' and at(x, y-j) != 'K' and at(x+i, y+j) != 'K' and at(x+i, y+j) != '.' and (at(x-i, y) == '.' and at(x, y-j) == '.') is False for i in (1, -1) for j in (1, -1))]
    r['外形單格突起'] = [(x, y, at(x, y)) for x, y in C if at(x, y) not in '.K' and sum(at(x+i, y+j) not in '.K' for i, j in D4) <= 1]
    r['外框單格尖點'] = [(x, y) for x, y in C if at(x, y) == 'K' and sum(at(x+i, y+j) == '.' for i, j in D4) == 3 and sum(at(x+i, y+j) != '.' for i, j in D8) <= 2]
    r['孤立格'] = [(x, y, at(x, y)) for x, y in C if at(x, y) != '.' and all(at(x+i, y+j) != at(x, y) for i, j in D8)]
    r['色塊單格突起'] = [(x, y, at(x, y)) for x, y in C if at(x, y) not in LINE | {'.'} and [at(x+i, y+j) for i, j in D4].count(at(x, y)) == 1 and len({at(x+i, y+j) for i, j in D4 if at(x+i, y+j) != at(x, y)}) == 1]
    hole = [(x, y) for x, y in C if at(x, y) == '.']; seen = {p for p in hole if p[0] in (0, W-1) or p[1] in (0, H-1)}; st = list(seen); hs = set(hole)
    while st:
        x, y = st.pop()
        for i, j in D4:
            if (x+i, y+j) in hs and (x+i, y+j) not in seen: seen.add((x+i, y+j)); st.append((x+i, y+j))
    r['內部破洞'] = sorted(hs-seen)
    if show:
        for k, v in r.items(): print(k, v if isinstance(v, int) else (len(v), v[:400]))
    return G, r
if __name__ == '__main__': report(sys.argv[1])
