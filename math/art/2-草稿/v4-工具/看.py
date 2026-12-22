# 看稿：看.py 棟 檔.txt[,檔2] 輸出.png 倍率 [x0 y0 x1 y1]　左原圖讀回、右手寫稿
import sys
from 手寫 import *
n, fs, out, k = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4]); W, H = SIZE[n]; box = tuple(map(int, sys.argv[5:9])) if len(sys.argv) > 8 else (0, 0, W, H)
d = B+f'{n}-v4-look/製作/'; P = sum((read_parts(d+f, W, H) for f in fs), []); i = to_png(compose(P, W, H), STUDY if '二分' in fs[0] else PAL[n]); s = source(n)
a, b = on(s, k, box), on(i, k, box); wide = a.width > a.height*1.6
o = Image.new('RGB', (a.width, a.height*2+8) if wide else (a.width*2+8, a.height), (20, 24, 40)); o.paste(a, (0, 0)); o.paste(b, (0, a.height+8) if wide else (a.width+8, 0)); o.save(out)
