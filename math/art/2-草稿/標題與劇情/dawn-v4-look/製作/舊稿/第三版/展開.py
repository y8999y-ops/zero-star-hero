# 把 雲鼓原稿.txt 展開成一格一格的零件，接在島零件後面，寫進 ../零件.txt
import os,re
D=os.path.dirname(os.path.abspath(__file__)); out=[]; W=0
for ln in open(D+'/雲鼓原稿.txt',encoding='utf-8'):
    ln=ln.rstrip()
    if not ln or ln[0]=='#': continue
    if ln[0]=='@': n,W=ln[1:].split(); W=int(W); out.append('@'+n); continue
    r=['.']*W; c='.'; at=0; last=-1
    for t in ln.split()+['_%d'%W]:
        a=int(t[1:]); assert a>=last,(n,ln); r[at:a]=[c]*(a-at) if c!='_' else ['.']*(a-at); c=t[0]; at=a; last=a
    assert len(r)==W,(n,ln); out.append(''.join(r))
t=open(D+'/島零件.txt',encoding='utf-8').read().rstrip()
open(D+'/../零件.txt','w',encoding='utf-8').write(t+'\n# 雲鼓（由 零件原稿/雲鼓原稿.txt 展開，不要直接改這裡）\n'+'\n'.join(out)+'\n')
