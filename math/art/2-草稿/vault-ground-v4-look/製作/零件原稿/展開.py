# 把 零件原稿/*.txt 展開成一格一格的零件，寫進 ../零件.txt。只轉檔，不產生形狀。
#   @名字 寬          之後每列「色+起點 … _終點」；@名字 圖：之後每列直接一格一個字（. ＝不寫）
#   翻 新名 舊名 [a=b,…]   左右相反（可換色）
#   倒 新名 舊名 [a=b,…]   上下相反（可換色）；拼 新名 左上 右上 左下 右下：四塊拼成一個
#   框 名字 a=b,…          最外面那一圈照材質換成線色（一圈都要有線，不會時有時沒有）
#   外框 新名 舊名 線色      在外面加一圈線（上下左右各大 1 格）
import os, glob
D = os.path.dirname(os.path.abspath(__file__)); P = {}; bad = 0
for f in sorted(glob.glob(D+'/*.txt'), key=lambda f: ('框' in os.path.basename(f), f)):
    n = None; W = 0
    for k, ln in enumerate(open(f, encoding='utf-8'), 1):
        ln = ln.rstrip()
        if not ln or ln[0] == '#': continue
        if ln[0] == '@': n, w = ln[1:].split(); W = 0 if w == '圖' else int(w); P[n] = []; continue
        if ln[0] == '翻':
            _, a, b, *m = ln.split(); m = dict(x.split('=') for x in m[0].split(',')) if m else {}; P[a] = [''.join(m.get(c, c) for c in r[::-1]) for r in P[b]]; continue
        if ln[0] == '倒':
            _, a, b, *m = ln.split(); m = dict(x.split('=') for x in m[0].split(',')) if m else {}; P[a] = [''.join(m.get(c, c) for c in r) for r in P[b][::-1]]; continue
        if ln[0] == '拼': _, a, b, c, d, e = ln.split(); P[a] = [x+y for x, y in zip(P[b], P[c])]+[x+y for x, y in zip(P[d], P[e])]; continue
        if ln[0] == '框':
            _, a, m = ln.split(); m = dict(x.split('=') for x in m.split(',')); R = P[a]; H = len(R); w = len(R[0]); g = lambda x, y: R[y][x] if 0 <= x < w and 0 <= y < H else '.'
            P[a] = [''.join(m.get(c, c) if c != '.' and '.' in (g(x-1, y), g(x+1, y), g(x, y-1), g(x, y+1)) else c for x, c in enumerate(r)) for y, r in enumerate(R)]; continue
        if ln[:2] == '外框':
            _, a, b, c1 = ln.split(); w = len(P[b][0])+2; R = ['.'*w]+['.'+r+'.' for r in P[b]]+['.'*w]; H = len(R); g = lambda x, y: R[y][x] if 0 <= x < w and 0 <= y < H else '.'
            P[a] = [''.join(c1 if c == '.' and (g(x-1, y)+g(x+1, y)+g(x, y-1)+g(x, y+1)).strip('.') else c for x, c in enumerate(r)) for y, r in enumerate(R)]; continue
        if not W: P[n].append(ln); continue
        r = ['.']*W; c = '_'; at = 0
        for t in ln.split()+['_%d' % W]:
            a = int(t[1:])
            if not at <= a <= W or (a == at and at and t != '_%d' % W): print('寫錯', os.path.basename(f), k, n, ln); bad = 1; break
            r[at:a] = ['.' if c == '_' else c]*(a-at); c = t[0]; at = a
        P[n].append(''.join(r))
for n, R in P.items():
    if len({len(r) for r in R}) != 1: print('不一樣寬', n, [len(r) for r in R]); bad = 1
open(D+'/../零件.txt', 'w', encoding='utf-8').write('# 由 零件原稿/展開.py 寫出，不要直接改這裡\n'+'\n'.join('@'+n+'\n'+'\n'.join(R) for n, R in P.items())+'\n'); raise SystemExit(bad)
