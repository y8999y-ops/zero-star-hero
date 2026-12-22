# 列檢.py 棟：一次列出所有寫錯的列（格號沒遞增、超出畫布、同構件重複列）。只回報，不改。
import sys, glob; bad = 0
from 手寫 import *
n = sys.argv[1]; W, H = SIZE[n]
for f in sorted(glob.glob(B+f'{n}-v4-look/製作/[!零二]*.txt')):
    seen = set(); nm = ''; ox = oy = 0
    for ln, t in enumerate(open(f, encoding='utf-8'), 1):
        if t[:2] == '==': nm = t[2:].strip(); seen = set(); continue
        if t[0] == '移': ox, oy = map(int, t.split()[1:3]); continue
        if not t.strip() or t[0] in '#貼借排鏡': continue
        ys, *q = t.split(); q = [int(k[1:]) for k in q]; a, b = (ys.split('-')+[ys])[:2]; R = set(range(int(a), int(b)+1))
        if any(x >= y for x, y in zip(q, q[1:])) or q[-1]+ox > W or int(b)+oy >= H or (ox and t.split()[-1][0] not in '_.'): bad = 1; print('格號', os.path.basename(f), ln, t.strip())
        if R & seen and '*' not in nm: bad = 1; print('重複', os.path.basename(f), ln, nm, t.strip())
        seen |= R
sys.exit(bad)
