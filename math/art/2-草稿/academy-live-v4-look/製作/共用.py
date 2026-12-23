# 學院室內第二版（720×324，1 格＝舞台 2/3 格，跟主角的像素差不多細）。材質都用「色階」：由暗到亮的一串代號，[0] 是線
class Cv:
    def __init__(s,W,H,c): s.W,s.H=W,H; s.g=[[c]*W for _ in range(H)]
from PIL import Image
import math, random
X=360
class S3(Cv):
    def __init__(s,W=720,H=324,c='.'): super().__init__(W,H,c); s.tag=s.grp=s.av=0; s.auxf=None; s.m=[[(0,0,0)]*W for _ in range(H)]
    # 每畫一格，順便記下這格是什麼材質（tag）、哪一組（grp）、一個數值（av）→ 遊戲裡的動畫只動該動的格子
    def p(s,x,y,c):
        if 0<=x<s.W and 0<=y<s.H: s.g[y][x]=c; s.m[y][x]=(s.tag,s.av,s.grp)
    def r(s,x,y,w,h,c):
        for j in range(max(0,y),min(s.H,y+h)):
            for i in range(max(0,x),min(s.W,x+w)): s.p(i,j,c)
    def st(s,t,x,y,m={}):
        for j,l in enumerate(t.strip('\n').split('\n')):
            for i,c in enumerate(l):
                if c!='.': s.p(x+i,y+j,m.get(c,c))
    def zone(s,x0,y0,x1,y1,tag,grp=0,keep=()):
        for y in range(max(0,y0),min(s.H,y1)):
            for x in range(max(0,x0),min(s.W,x1)):
                if s.m[y][x][0] not in keep: s.m[y][x]=(tag,0,grp)
    def at(s,x,y): return s.g[y][x] if 0<=x<s.W and 0<=y<s.H else '.'
    def rgb(s,pal):
        im=Image.new('RGBA',(s.W,s.H)); px=im.load(); C={k:tuple(int(v[i:i+2],16) for i in (1,3,5))+(255,) for k,v in pal.items()}
        for y in range(s.H):
            for x in range(s.W):
                c=s.g[y][x]
                if c!='.': px[x,y]=C[c]
        return im
    def line(Q,x0,y0,x1,y1,c,w=1,h=1):
        n=int(max(abs(x1-x0),abs(y1-y0),1))
        for k in range(n+1): Q.r(round(x0+(x1-x0)*k/n),round(y0+(y1-y0)*k/n),w,h,c)
    def el(Q,cx,cy,rx,ry,f,y0=None,y1=None):
        for y in range(int(cy-ry)-1,int(cy+ry)+2):
            for x in range(int(cx-rx)-1,int(cx+rx)+2):
                if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1 and (y0 is None or y>=y0) and (y1 is None or y<y1): Q.p(x,y,f(x,y) if callable(f) else f)
    # 一塊石頭：左上亮邊、右下暗邊、角缺一格
    def block(s,x,y,w,h,R,b=3,clip=None):
        for j in range(h):
            for i in range(w):
                t=b
                if j==0 or i==0: t=b+1
                if j==h-1 or i==w-1: t=b-1
                if (i,j) in ((0,h-1),(w-1,0)): t=b
                if clip and not clip(x+i,y+j): continue
                s.p(x+i,y+j,R[max(1,min(len(R)-1,t))])
    # 砌牆：一排一排錯開；tone(x,y) 決定亮暗，每塊再有一點差別
    def wall(s,x0,y0,x1,y1,bw,bh,R,tone=lambda x,y:3,clip=None,joint=0,var=5):
        j=0; y=y0
        while y<y1:
            x=x0-(j%2)*(bw//2)-((j*3)%4); i=0
            while x<x1:
                w=bw-1+((i*5+j*3)%3-1)*(bw//8); v=((i*7+j*11)%var); s.av=min(255,round(s.auxf(x+w/2,y+bh/2)*80)) if s.auxf else 0; t=tone(x+w/2,y+bh/2)+(1 if v==0 else -1 if v==3 else 0)
                a=max(x,x0); W=min(x+w,x1)-a; H=min(bh-1,y1-y)
                for q in range(H+1): 
                    for u in range(max(x0,x),min(x1,x+w+1)):
                        if (q==H or u==x+w) and (not clip or clip(u,y+q)): s.p(u,y+q,R[joint])
                if W>1 and H>1: s.block(a,y,W,H,R,t,clip)
                x+=w+1; i+=1
            y+=bh; j+=1
    # 石拱：一塊一塊拱石，外緣有一道線腳；key＝中間的拱心石
    def arch(s,cx,ys,ro,so,ri,si,R,n=13,b=3,key=True,mould=True,trim=None,tone=None):
        for y in range(int(ys-so)-2,ys):
            for x in range(int(cx-ro)-2,int(cx+ro)+3):
                dx,dy=x+.5-cx,ys-y-.5; o=(dx/ro)**2+(dy/so)**2; i=(dx/ri)**2+(dy/si)**2
                if o>1 or i<=1: continue
                a=math.atan2(dy/((so+si)/2),dx/((ro+ri)/2))/math.pi*n; k=int(a); u=a-k; rr=(math.sqrt(dx*dx+dy*dy)); q=math.atan2(dy,dx); c1=1/math.sqrt((math.cos(q)/ro)**2+(math.sin(q)/so)**2); c0=1/math.sqrt((math.cos(q)/ri)**2+(math.sin(q)/si)**2); v=(rr-c0)/(c1-c0)
                px=c1-rr; pi_=rr-c0; seg=math.pi*rr/n
                t=b+(1 if (k*5)%7==0 else -1 if (k*5)%7==3 else 0)+(tone(x,y) if tone else 0)
                left=dx<0
                if px<1.1: c=R[0]
                elif mould and px<4.2: c=R[min(len(R)-1,b+2 if px<2.2 and (dy>so*.25) and dx<ro*.45 else b+1 if px<3.2 else b-1)] if not trim else trim[3 if px<2.2 else 2 if px<3.2 else 1]
                elif mould and px<5.2: c=R[1]
                elif u*seg<1.05: c=R[0]
                elif u*seg<2.1: c=R[max(1,t-1)] if not left or 1 else R[t]
                elif (1-u)*seg<1.05: c=R[min(len(R)-1,t+1)]
                elif pi_<1.1: c=R[1]
                elif pi_<2.2: c=R[max(1,t-1)]
                else: c=R[max(1,min(len(R)-1,t))]
                s.p(x,y,c)
        if key:
            top=round(ys-so)-2; h=round(so-si)+5
            for j in range(h):
                w=9-j*4//h
                for i in range(-w,w+1): s.p(cx+i,top+j,R[0] if abs(i)==w or j in (0,h-1) else R[min(len(R)-1,b+2)] if i<-w+3 or j==1 else R[b-1] if i>w-4 else R[b+1])
    def inarch(s,cx,ys,r,h,y1): return lambda x,y: y<y1 and ((x+.5-cx)/r)**2+(max(0,ys-y-.5)/h)**2<=1
    def fill(s,cx,ys,r,h,y1,f):
        q=s.inarch(cx,ys,r,h,y1)
        for y in range(max(0,int(ys-h)),y1):
            for x in range(int(cx-r)-1,int(cx+r)+2):
                if q(x,y): s.p(x,y,f(x,y) if callable(f) else f)
    # 橫的線腳：每一列一個色階
    def band(s,x0,x1,y,R,rows): 
        for j,t in enumerate(rows): s.r(x0,y+j,x1-x0,1,R[t])
    # 圓柱身：左邊受光、右邊暗；fl＝直溝
    def shaft(s,x,y0,y1,w,R,fl=0):
        U=[(0,.05,0),(.05,.13,3),(.13,.24,4),(.24,.40,5),(.40,.56,4),(.56,.72,3),(.72,.86,2),(.86,.95,1),(.95,1.01,0)]
        for i in range(w):
            u=(i+.5)/w; t=next(q for a,b,q in U if a<=u<b)
            if i in (0,w-1): t=0
            elif fl and i%fl==fl-1 and 0<i<w-2: t=max(1,t-2)
            for y in range(y0,y1): s.p(x-w//2+i,y,R[min(len(R)-1,t)])
    # 圓的線腳（柱頭、柱腳）：寬 w、每一列一個亮度偏移
    def torus(s,x,y,w,R,rows):
        for j,(dw,t) in enumerate(rows):
            W=w+dw*2
            for i in range(W):
                u=(i+.5)/W; k=t+(1 if .12<u<.42 else 0 if u<.62 else -1 if u<.86 else -2); s.p(x-W//2+i,y+j,R[0] if i in (0,W-1) else R[max(0,min(len(R)-1,k))])
def leafcloud(c,cx,cy,rx,ry,R,seed,n=60,clip=None,size=1):       # 樹叢：葉子一片一片從後往前疊，越前面越亮
    rd=random.Random(seed); L=[]
    for k in range(n):
        a=rd.uniform(0,6.283); d=math.sqrt(rd.random()); L.append((cx+rx*d*math.cos(a),cy+ry*d*math.sin(a)))
    L.sort(key=lambda q:q[1]*.6+q[0]*.25,reverse=True)
    for k,(x,y) in enumerate(L):
        v=((cx-x)/rx*.5+(cy-y)/ry*.8); t=3 if v>.42 else 2 if v>-.12 else 1
        F=(('.12.','1222','.22.') if k%3==0 else ('.22.','1221','.12.') if k%3==1 else ('12..','1222','..21')) if size==1 else (('..22..','.12222','122221','.2221.') if k%2 else ('.222..','122221','.12222','..221.'))
        for j,l in enumerate(F):
            for i,q in enumerate(l):
                X_,Y_=round(x)+i,round(y)+j
                if q!='.' and (not clip or clip(X_,Y_)): c.p(X_,Y_,R[max(0,min(len(R)-1,t+int(q)-2))])
VL=['''
....33....
..233332..
.23333222.
2333222221
.222222211
..2222111.
...22111..
....11....
''','''
...333..
.233332.
23332221
.2222211
..22211.
...211..
''','''
..33...
.3332..
233222.
332221.
.32221.
.22211.
..211..
...1...
''','''
.33..
3322.
32221
.2211
..11.
''']
def vleaf(c,k,x,y,R,flip=False):      # 一片藤葉（外圈一條暗線）
    L=VL[k].strip('\n').split('\n'); L=[l[::-1] for l in L] if flip else L
    for j,l in enumerate(L):
        for i,q in enumerate(l):
            if q!='.':
                for a,b in ((1,0),(-1,0),(0,1),(0,-1)):
                    if not (0<=j+b<len(L) and 0<=i+a<len(L[j+b]) and L[j+b][i+a]!='.'): c.p(x+i+a,y+j+b,R[0])
    for j,l in enumerate(L):
        for i,q in enumerate(l):
            if q!='.': c.p(x+i,y+j,R[int(q)])
def flower(c,x,y,W='W',w='w',y1='y',ln='z'):
    c.st('''
...LLL...
..LWWWL..
.LWWWWWL.
LWWWyyWWL
LWWyyjWWL
LwWWyyWWL
.LwWWWwL.
..LwwwL..
...LLL...
'''.replace('L',ln).replace('W',W).replace('w',w).replace('y',y1).replace('j',y1),x,y)
ST5='''
......y......
......y......
.....yyg.....
.....yyg.....
....yyygg....
..yyyyyggjj..
yyyyyyygggjjj
..yyyyyggjj..
....yyggj....
.....ygj.....
.....ygj.....
......g......
......j......
'''
ST3='''
...y...
...y...
..yyg..
yyyyggj
..ygj..
...g...
...j...
'''
def ball(c,cx,cy,r,R):
    for y in range(-r,r+1):
        for x in range(-r,r+1):
            d=math.hypot(x,y)
            if d<=r+.3: v=(-x*.6-y*.8)/r; h=math.hypot(x+r*.38,y+r*.42)/r; c.p(cx+x,cy+y,R[0] if d>r-.7 else R[5] if h<.26 else R[4] if h<.62 else R[3] if v>-.12 else R[2] if v>-.55 else R[1])
def flame(c,x,y,w,h,F,seed=0,L=None):       # 火：一撮一撮火舌，外紅→橘→黃→白，每一撮高低不同
    rd=random.Random(seed); L=L or [(-.72,.42),(-.46,.70),(-.22,.55),(.02,1.0),(.26,.74),(.48,.60),(.74,.38)]
    for col,k,ww in ((0,1,.34),(1,.84,.29),(2,.62,.25),(3,.42,.21),(4,.24,.15)):
        for n,(a,q) in enumerate(L):
            H=h*q*k; ph=n*1.7+seed
            for j in range(int(H)+1):
                u=j/max(1,H); W=w*ww*((1-u)**.75)*(1 if u>.12 else .8+u*1.6); xx=x+a*w*.5*(1 if col<2 else .82 if col<4 else .6)+math.sin(u*4.2+ph)*min(w*.055,2.4)*u*2
                c.r(round(xx-W/2),round(y-j),max(1,round(W)),1,F[col])
def fan(n,seed,lo,hi): rd=random.Random(seed); return [(rd.uniform(lo,hi)) for _ in range(n)]
class O3(S3):
    def out(Q,K='K'):
        A=[r[:] for r in Q.g]
        for y in range(Q.H):
            for x in range(Q.W):
                if A[y][x]=='.' and any(0<=x+i<Q.W and 0<=y+j<Q.H and A[y+j][x+i]!='.' for i,j in ((1,0),(-1,0),(0,1),(0,-1))): Q.g[y][x]=K
def tint(P,to,k,keep=''): return {a:v if a in keep else '#%02x%02x%02x'%tuple(round(int(v[i:i+2],16)*(1-k)+q*k) for i,q in zip((1,3,5),to)) for a,v in P.items()}
import json,os
OUT='out/'
def save2(name,c,G,Q,P,to,k,sky=None,leaf=None):
    o=OUT+name+'/'; os.makedirs(o,exist_ok=True); T=tint(P,to,k); im=c.rgb(T); im.save(o+'back.png'); g=G.rgb(P); g.save(o+'ground.png'); q=Q.rgb(P); q.save(o+'prop.png')
    m=Image.new('RGB',(720,324+Q.H+(324 if leaf else 0))); px=m.load()
    for y in range(324):
        for x in range(720): px[x,y]=c.m[y][x]
    for y in range(Q.H):
        for x in range(Q.W): px[x,324+y]=Q.m[y][x] if Q.g[y][x]!='.' else (0,0,0)
    if leaf:
        for y in range(324):
            for x in range(720): px[x,324+Q.H+y]=leaf.m[y][x] if leaf.g[y][x]!='.' else (0,0,0)
    m.save(o+'mask.png')
    if sky: sky.rgb(T).save(o+'sky.png')
    if leaf: leaf.rgb(T).save(o+'leaf.png')
    n=[len({p for p in i.get_flattened_data() if p[3]}) for i in (im,g,q)]
    json.dump(dict(back=T,front=P),open(o+'pal.json','w'))
    im=im.copy(); 
    if leaf: im.alpha_composite(leaf.rgb(T))
    im.alpha_composite(g); im.alpha_composite(q,(360-q.width//2-45,291-q.height)); im.resize((1440,648),0).save(name+'-base.png'); print(name,'色數',n,[f'{f}:{os.path.getsize(o+f)}' for f in os.listdir(o)])
