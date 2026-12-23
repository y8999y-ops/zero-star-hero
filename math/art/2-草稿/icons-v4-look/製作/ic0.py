# 小圖示（34×34，外框另外包一圈 → 36×36）。每張手寫：一行「列號或 起-迄 顏色+起始格 …」，跟房間同一套顏色
import sys; sys.path.insert(0,'C:/Users/USER/Desktop/像素小遊戲/math/art/2-草稿/v4-工具')
from rm0 import C
PAL={**C,'k':'#e2566a','h':'#96324a','O':'#ff8a3c','F':'#f2c287','E':'#fbe0b2','G':'#d0905e',
 'I':'#6a59bd','u':'#48387a','V':'#372858','b':'#92deff','n':'#2a1626',
 'S':'#f4f6ff','T':'#b8c2dc','Q':'#6a7494',
 '1':'#4a2232','2':'#8a4438','3':'#b9643f','4':'#b9a8ff','5':'#8372dc','6':'#4c3f9c','0':'#ffdcb8','Z':'#f2a48c',
 '7':'#ffe875','8':'#f8b63e','9':'#cf8423','X':'#7ccf6a','Y':'#3d8a42','U':'#b8ecaa','L':'#ffffff'}
N=34; IC={}
def new(): return [['.']*N for _ in range(N)]
def rows(g,t,dx=0,dy=0,m={}):
    for l in t.strip('\n').split('\n'):
        l=l.split('#')[0].strip()
        if not l: continue
        a,*q=l.split(); a,b=(a.split('-')+[a])[:2]; q=[(c[0],int(c[1:])) for c in q]
        assert q[-1][0]=='_' and all(p[1]<=r[1] for p,r in zip(q,q[1:])),l
        for y in range(int(a),int(b)+1):
            for (c,s),(_,e) in zip(q,q[1:]):
                if c!='_':
                    for x in range(s,e):
                        if 0<=x+dx<N and 0<=y+dy<N: g[y+dy][x+dx]=m.get(c,c)
def st(g,t,x,y,m={}):
    for j,l in enumerate(t.strip('\n').split('\n')):
        for i,c in enumerate(l):
            if c!='.' and 0<=x+i<N and 0<=y+j<N: g[y+j][x+i]=m.get(c,c)
def disc(g,cx,cy,r,b,l=None,d=None,o=2.6):   # 圓：左上亮、右下暗（兩道彎月）
    for y in range(N):
        for x in range(N):
            if (x-cx)**2+(y-cy)**2<=r*r+.3:
                g[y][x]=l if l and (x-cx-o*.7)**2+(y-cy-o*.7)**2>r*r+.3 and (x-cx)+(y-cy)<0 else d if d and (x-cx+o*.7)**2+(y-cy+o*.7)**2>r*r+.3 and (x-cx)+(y-cy)>0 else b
def I(name,*parts):
    g=new()
    for p in parts:
        if isinstance(p,str): rows(g,p)
        elif callable(p): p(g)
        else: st(g,*p)
    IC[name]=g; return g
S9='''
....y....
....y....
...yyg...
..yyygg..
yyyygggjj
..yyggj..
...ygj...
....g....
....j....
'''
S6='''
..y...
..yg..
yyyggj
.yygj.
..gj..
..j...
'''
S15='''
.......y.......
.......y.......
......yyg......
......yyg......
.....yyygg.....
yyyyyyyyggggggj
.yyyyWWyggggjj.
..yyyWyyggggj..
...yyyyygggj...
...yyyygggjj...
..yyyyygggjjj..
..yyyyg.ggjjj..
.yyyg.....jjj..
.yyg........jj.
.y...........j.
'''
diag=lambda y0,x0,n,c:'\n'.join(f'{y0+k} '+' '.join(f'{a}{x0-k+o}' if a!='_' else f'_{x0-k+o}' for a,o in c) for k in range(n))
