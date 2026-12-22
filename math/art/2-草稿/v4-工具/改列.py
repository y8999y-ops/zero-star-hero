# 把我重寫的整列換進去：改列.py 棟 檔 構件 < 「列號 …」。列不存在就新增。不產生像素。
import sys, re
from 色盤 import B
n, f, sec = sys.argv[1:4]; p = B+f'{n}-v4-look/製作/{f}.txt'; t = open(p, encoding='utf-8').read(); i = t.index('== '+sec+'\n'); j = t.find('\n== ', i+3); j = len(t) if j < 0 else j+1; L = t[i:j].rstrip('\n').split('\n')
def rng(l): a, b = (l.split()[0].split('-')*2)[:2]; return int(a), int(b)
for new in sys.stdin.buffer.read().decode('utf-8').strip().split('\n'):
    a, b = rng(new); out = []
    for l in L:
        if l[:2] == '==' or l[0] == '#': out.append(l); continue
        c, d = rng(l)
        if d < a or c > b: out.append(l); continue
        body = l.split(' ', 1)[1]
        if c < a: out.append((f'{c}-{a-1}' if a-1 > c else f'{c}')+' '+body)
        if d > b: out.append((f'{b+1}-{d}' if d > b+1 else f'{d}')+' '+body)
    if len(new.split()) > 1: out.append(new)
    L = out[:1]+sorted(out[1:], key=lambda l: rng(l)[0])
open(p, 'w', encoding='utf-8').write(t[:i]+'\n'.join(L)+'\n'+t[j:])
