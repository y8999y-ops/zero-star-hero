# 手寫的雲團：每一列寫「起-迄」（含頭含尾），可以寫幾段；展開成 零件.txt 的格子。只展開，不產生形狀
import os
D=os.path.dirname(os.path.abspath(__file__))+'/'; o=['# 由 零件原稿/ 展開；雲團要改就改 雲團原稿.txt']
for l in open(D+'雲團原稿.txt',encoding='utf-8'):
    l=l.split('#')[0].strip()
    if not l: continue
    if l[0]=='@': n,w=l[1:].split(); w=int(w); o.append('@'+n); continue
    r=['.']*w
    for s in l.split():
        a,b=map(int,s.split('-')); assert a<=b<w,(n,l); r[a:b+1]=['X']*(b-a+1)
    o.append(''.join(r))
open(D+'../零件.txt','w',encoding='utf-8').write('\n'.join(o)+'\n'+open(D+'其他零件.txt',encoding='utf-8').read())
