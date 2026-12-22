import sys
from 檢查 import *
n = sys.argv[1]; W, H = SIZE[n]; G = compose(load(n), W, H); K = lambda x, y: 0 <= x < W and 0 <= y < H and G[y][x] == 'K'; g = lambda x, y: G[y][x] if 0 <= x < W and 0 <= y < H else '.'
for y in range(H):
    for x in range(W):
        if K(x, y):
            h = [i for i in (1, -1) if K(x+i, y)]; v = [j for j in (1, -1) if K(x, y+j)]
            if len(h) == 1 and len(v) == 1 and not K(x+h[0], y+v[0]): print((x, y), '內側', g(x+h[0], y+v[0]), '外側', g(x-h[0], y), g(x, y-v[0]))
