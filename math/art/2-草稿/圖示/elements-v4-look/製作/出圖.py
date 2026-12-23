# 把手寫稿轉成圖：只轉檔、包一圈外框，不產生形狀。出圖.py → ../<元素>.png（36×36）、../<元素>-小.png（18×18）、../總覽.png
import os, sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/'; OUT='#11102e'
def read(f):
    S={}; n=None
    for k,l in enumerate(open(D+f,encoding='utf-8'),1):
        l=l.rstrip()
        if not l or l[0]=='#': continue
        if l[0]=='@': n,*p=l[1:].split(); S[n]=(dict(q.split('=') for q in p),{}); continue
        y,*t=l.split(); y=int(y); q=[(c[0],int(c[1:])) for c in t]; assert all(a[1]<b[1] for a,b in zip(q,q[1:])) and q[-1][0]=='_' and y not in S[n][1],(f,k,n,l)
        assert all(c=='_' or c in S[n][0] for c,_ in q),(f,k,n,l); S[n][1][y]=q
    return S
def draw(S,N,out=OUT):
    pal,R=S; g={}
    for y,q in R.items():
        for (c,a),(_,b) in zip(q,q[1:]):
            if c!='_': [g.__setitem__((x,y),pal[c]) for x in range(a,b)]
    assert all(0<=x<N and 0<=y<N for x,y in g)
    i=Image.new('RGBA',(N+2,N+2)); rgb=lambda h: tuple(int(h[k:k+2],16) for k in (1,3,5))+(255,)
    for (x,y),c in g.items():
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            if (x+dx,y+dy) not in g: i.putpixel((x+dx+1,y+dy+1),rgb(out))
    for (x,y),c in g.items(): i.putpixel((x+1,y+1),rgb(c))
    return i
if __name__=='__main__':
    A=read('原稿-34.txt'); NM=list(A); o=Image.new('RGB',(5*400,400+(230 if os.path.exists(D+'原稿-16.txt') else 0)),(112,120,152))
    for k,n in enumerate(NM):
        i=draw(A[n],34); i.save(D+f'../{n}.png'); j=i.resize((396,396),0); o.paste(j,(k*400,2),j); print(n,'色數',len(i.getcolors())-1, end='　')
    if os.path.exists(D+'原稿-16.txt'):
        B=read('原稿-16.txt')
        for k,n in enumerate(NM):
            if n in B: i=draw(B[n],16); i.save(D+f'../{n}-小.png'); j=i.resize((216,216),0); o.paste(j,(k*400+90,406),j)
    o.save(D+'../總覽.png'); print()
