# 換零件.py 棟 < 「@名稱 + 各列」：把我重寫的零件換進零件.txt（沒有就新增）；列寬不一會擋下來。不產生像素。
import sys
import os; from 色盤 import look
p=look(sys.argv[1])+'製作/零件.txt'; t=open(p,encoding='utf-8').read() if os.path.exists(p) else ''
for b in sys.stdin.buffer.read().decode('utf-8').replace('\r','').strip().split('@')[1:]:
    n,*R=b.strip('\n').split('\n'); assert len({len(r) for r in R})==1,(n,[(i,len(r)) for i,r in enumerate(R)])
    i=('\n'+t).find('\n@'+n+'\n'); new='@'+n+'\n'+'\n'.join(R)+'\n'
    if i<0: t+=new; continue
    j=min([k for k in (t.find('\n@',i+1),t.find('\n#',i+1)) if k>=0] or [len(t)-1])+1; t=t[:i]+new+t[j:]
open(p,'w',encoding='utf-8').write(t)
