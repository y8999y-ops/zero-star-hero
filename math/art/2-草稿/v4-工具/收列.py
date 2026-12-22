# 收列.py 棟：刪掉長度 0 的段（「.13 K13」這種後面馬上同起點的），只整理寫法，不動畫面。
import re, sys, glob
from 手寫 import B
for f in glob.glob(B+f'{sys.argv[1]}-v4-look/製作/[1-8]*.txt'):
    t = open(f, encoding='utf-8').read(); n = t
    while True:
        m = re.sub(r' [^\s\d](\d+)(?= [^\s\d]\1(?:\s|$))', '', n)
        if m == n: break
        n = m
    if n != t: open(f, 'w', encoding='utf-8').write(n)
