# 雲疊好以後，把雲裡落單的小點（1～2 格）換成四周最多的顏色，寫進 6收點.txt（蓋在最上面，不碰島）
import os,sys,json
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D.split('2-草稿')[0]+'2-草稿/v4-工具')
from collections import Counter
from 手寫 import *
W,H=480,216; F=[f for f in json.load(open(D+'/../棟.json',encoding='utf-8'))['files'] if f!='6收點']
G=compose(sum((read_parts(D+f'/../{f}.txt',W,H) for f in F),[]),W,H); out={}
for n in range(3):
    seen=set(); hit=0
    for y in range(0,H):
        for x in range(W):
            if (x,y) in seen or (188<=x<=314 and y<=120): continue
            P=[(x,y)]; seen.add((x,y)); N=[]
            for i,j in P:
                for u,v in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
                    if 0<=u<W and 0<=v<H:
                        if G[v][u]!=G[y][x]: N.append(G[v][u])
                        elif (u,v) not in seen: seen.add((u,v)); P.append((u,v))
            if len(P)<=2:
                c=Counter(N).most_common(1)[0][0]; hit+=1
                for i,j in P: G[j][i]=c; out.setdefault(j,{})[i]=c
    if not hit: break
o='# 雲裡落單的小點換成四周的顏色（由 零件原稿/收點.py 寫出，雲動過要重跑）\n== 收點\n'
for y in sorted(out):
    r=out[y]; t=[]; e=None
    for x in sorted(r):
        if e is not None and e!=x: t.append(f'_{e}')
        t.append(f'{r[x]}{x}') if not(e==x and t[-1][0]==r[x]) else None; e=x+1
    o+=f'{y} '+' '.join(t)+f' _{e}\n'
open(D+'/../6收點.txt','w',encoding='utf-8').write(o); print('收點',sum(map(len,out.values())),'格')
