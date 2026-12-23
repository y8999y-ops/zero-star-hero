# 把 雲鼓原稿.txt、大雲原稿.txt 展開成一格一格的零件，接在島零件後面，寫進 ../零件.txt；每個多寫一份左右相反的「…翻」
import os
D=os.path.dirname(os.path.abspath(__file__)); out=[]
def read(f):
    P=[]; W=0
    for ln in open(D+f,encoding='utf-8'):
        ln=ln.rstrip()
        if not ln or ln[0]=='#': continue
        if ln[0]=='@': n,W=ln[1:].split(); W=int(W); P.append((n,[])); continue
        r=['.']*W; c='.'; at=0
        for t in ln.split()+['_%d'%W]:
            a=int(t[1:]); assert at<=a<=W,(n,ln,t); r[at:a]=[c]*(a-at) if c!='_' else ['.']*(a-at); c=t[0]; at=a
        assert len(r)==W,(n,ln); P[-1][1].append(''.join(r))
    return P
for n,R in read('/雲鼓原稿.txt')+read('/大雲原稿.txt'): out+=['@'+n]+R+['@'+n+'翻']+[r[::-1] for r in R]
t=open(D+'/島零件.txt',encoding='utf-8').read().rstrip()
open(D+'/../零件.txt','w',encoding='utf-8').write(t+'\n# 雲（由 零件原稿/展開.py 寫出，不要直接改這裡）\n'+'\n'.join(out)+'\n')
