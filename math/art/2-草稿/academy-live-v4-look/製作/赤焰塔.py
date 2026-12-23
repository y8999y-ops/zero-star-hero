from ad0 import *
P=dict(s='#47202f',a='#6c2d3b',b='#8b3c45',c='#a84d4d',d='#c26657',e='#db8768',S='#5c2839',k='#98504f',m='#bb6d5f',n='#d88f74',o='#eeb18e',p='#fdd6b0',A='#6d3a4c',B='#824858',C='#97575f',D='#ac6b6a',E='#c28376',R='#cc4327',O='#dc6a45',r='#ee6b2c',g='#ffa23c',y='#ffd566',W='#fff3bf',j='#7d4b29',q='#b87a32')
BR='sabcde'; SR='Skmnop'; FR='ABCDE'; FI='RrgyW'; GO='jjqgyW'
CURVE=.42
c=S3(c='B'); flame=lambda *a,**k:None      # 火交給遊戲畫
# ══ 上半部：照原圖 battle/academy-fire/back.png 重畫（2026-12-23 使用者：「赤焰塔的樓梯重畫好了你仔細看原圖」）
#    原圖是站在下面往上看：近的東西（塔、平台、火盆）中間高、兩邊低；遠的圓牆和牆上的樓梯中間低、兩邊高。
#    樓梯是一整條繞著塔轉的坡道：從金色平台右後方出來 → 右邊轉圓弧 → 橫過塔前面往左下降 → 左邊轉圓弧繞到後面 → 從右下繞出來。
#    座標都是把原圖縮到 720×324 的格子量的（原圖 x＝842 → 格子 360，倍率 0.34615）。
import numpy as np
def spl(K,sm=2):       # 手量的點 → 每一欄的高度（自然三次曲線，再稍微抹平，階梯才會順）
    x=np.array([k[0] for k in K],float); y=np.array([k[1] for k in K],float); n=len(x); h=np.diff(x); A=np.eye(n); B=np.zeros(n)
    for q in range(1,n-1): A[q,q-1],A[q,q],A[q,q+1]=h[q-1],2*(h[q-1]+h[q]),h[q]; B[q]=6*((y[q+1]-y[q])/h[q]-(y[q]-y[q-1])/h[q-1])
    M=np.linalg.solve(A,B)
    def f(v):
        v=min(max(v,x[0]),x[-1]); q=min(n-2,max(0,int(np.searchsorted(x,v)-1))); a=x[q+1]-v; b=v-x[q]; H=h[q]
        return M[q]*a**3/(6*H)+M[q+1]*b**3/(6*H)+(y[q]/H-M[q]*H/6)*a+(y[q+1]/H-M[q+1]*H/6)*b
    return lambda v: sum(f(v+d) for d in range(-sm,sm+1))/(2*sm+1)
def rnd(v): return int(math.floor(v+.5))
def hs(a,b=0): return (a*73856093^b*19349663)%997/997
def drum(cx,R,y0,y1,bh,da,sag,ramp,tone,clip,tag=1,auxf=None,var=.30,seed=0):       # 圓的磚牆：越靠邊的磚越窄，每一層跟著彎；sag(y)>0＝中間高（近的塔）、<0＝中間低（遠的圓牆）
    c.tag=tag
    for x in range(int(cx-R),int(cx+R)+1):
        u=(x+.5-cx)/R
        if abs(u)>=1: continue
        ph=math.asin(u); k=1-math.cos(ph); w=max(.25,math.cos(ph))
        for y in range(y0,y1):
            if not clip(x,y): continue
            yy=y-sag(y)*k; yy=y-rnd(sag(yy)*k); q=yy-y0+400; j=q//bh; r=q%bh; s=ph/da+(j%2)*.5+(hs(j,seed)-.5)*.3; i=math.floor(s); L=(s-i)*da*R*w; Rr=(1-(s-i))*da*R*w
            pc=max(-1.45,min(1.45,(i+.5-(j%2)*.5-(hs(j,seed)-.5)*.3)*da)); xc=cx+R*math.sin(pc); yb=yy-r+bh/2; yc=yb+sag(yb)*(1-math.cos(pc)); wide=da*R*w>5.5          # 這塊磚的中心
            h=hs(i*7+j*131,seed+5); t=tone(xc,yc,i,j)+(1 if h<var*.5 else -1 if h>1-var*.5 else 0)
            if not wide: t=max(1,min(len(ramp)-1,tone(xc,yc,i,j)))-(1 if r==bh-1 else 0)
            elif r==bh-1 or L<1: t=0
            else:
                t=max(1,t)
                if r==0 or L<2 and wide: t+=1
                elif r==bh-2 or Rr<1.6 and wide: t-=1
                t=max(1,min(len(ramp)-1,t))
            if auxf: c.av=min(255,round(auxf(xc,yc)*80))
            c.p(x,y,ramp[t])
    c.tag=0; c.av=0
def shade(x,y,n,R='sabcde'):       # 影子：同一塊磚暗 n 階
    q=c.at(x,y)
    if q in R: a=c.m[y][x]; c.tag,c.av,c.grp=a; c.p(x,y,R[max(0,R.index(q)-n) if R.index(q)<2 else max(1,R.index(q)-n)]); c.tag=c.av=c.grp=0
GLOW=lambda x,y: math.hypot((x-X)/190,(y-26)/84)          # 離火多遠
# ── 遠牆：大柱子之間是圓的（中間低、兩邊高），柱子外面是平的側牆
c.tag=1; c.auxf=GLOW
c.wall(0,0,110,168,30,11,FR+'E',lambda x,y:(3 if GLOW(x,y)<1.05 else 2 if GLOW(x,y)<1.6 else 1),joint=0,var=7); c.wall(610,0,720,168,30,11,FR+'E',lambda x,y:(3 if GLOW(x,y)<1.05 else 2 if GLOW(x,y)<1.6 else 1),joint=0,var=7)
c.tag=0; c.auxf=None
def wt(x,y,i,j): g=GLOW(x,y); return 5 if g<.36 else 4 if g<.62 else 3 if g<1.05 else 2 if g<1.6 else 1
drum(X,300,0,168,11,.105,lambda y:-CURVE*(236-y),FR+'Ee',wt,lambda x,y:98<=x<622,1,GLOW,.28,3)
RING=lambda y0: (lambda x: y0-CURVE*(236-y0)*(1-math.sqrt(max(0,1-((x+.5-X)/300)**2))))
def ringband(y0,h=5):          # 牆上一圈凸出來的石條：窗台下面
    f=RING(y0)
    for x in range(98,622):
        y=rnd(f(x)); g=GLOW(x,y); n=1 if g<1.15 else 0
        for j,q in enumerate((3+n,2+n)+(1+n,)*(h-3)+(0,)): c.p(x,y+j,('A','B','C','D','E')[min(4,q)])
        for j in range(2): shade(x,y+h+j,1,FR+'Ee')
ringband(135); ringband(176)
def win(x,y,h=36,w=15,frame=True):      # 火光窗：石框、窗外的夕陽雲；照原圖細長
    c.grp+=1
    for j in range(-3,h+1):
        for i in range(-3,w+3):
            u=(i+.5-w/2)/(w/2); top=(1-math.sqrt(max(0,1-u*u)))*w/2 if abs(u)<1 else 99; u2=(i+.5-w/2)/(w/2+3); t2=(1-math.sqrt(max(0,1-u2*u2)))*(w/2+3)-3 if abs(u2)<1 else 99
            if abs(u)<1 and j>=top and j<h: v=j/h; c.tag=3; c.p(x+i,y+j,'r' if v<.42 else 'g' if v<.72 else 'y'); c.tag=0
            elif j>=max(-2,t2): c.p(x+i,y+j,'A' if j<max(-2,t2)+1 or i in (-3,w+2) or i==-1 or i==w else 'E' if i<0 else 'C')
    c.tag=3
    for k,(a,b,l) in enumerate(((2,.36,6),(8,.44,6),(3,.62,8),(9,.70,5),(1,.84,7),(8,.90,6))):
        for i in range(l): c.p(x+a+i,y+round(h*b),'y' if k<4 else 'W'); 
        for i in range(l-3): c.p(x+a+1+i,y+round(h*b)-1,'g' if k<2 else 'y' if k<4 else 'W')
    c.tag=0; c.r(x+w//2,y,2,h,'A'); [c.r(x,y+round(h*k),w,1,'A') for k in (.27,.52,.77)]; c.r(x-4,y+h,w+8,1,'E'); c.r(x-4,y+h+1,w+8,2,'C'); c.r(x-4,y+h+3,w+8,1,'A')
for x,y,h in ((184,-14,42),(236,11,35),(198,70,40),(245,80,36),(128,100,42),(173,127,34),  (521,-14,42),(470,11,35),(508,70,40),(469,80,36),(577,100,42),(532,127,34)): win(x,y,h)
win(68-9,30,31,18); win(38-9,92,31,18); win(652-9,30,31,18); win(682-9,92,31,18); c.grp=0
# ── 坡道：扶手、小拱、石板。T＝扶手上緣、F＝石板上緣、B＝石板下緣（每一欄）；pil＝柱子 [(左, 寬)]；lit(x)＝亮幾階
def walk(x0,x1,T,F,B,pil,R,lit,hole,joints=(),line='S',cap=True):
    P_={}; 
    for a,w in pil:
        for i in range(w): P_[a+i]=(i,w)
    for x in range(x0,x1):
        t,f,b=rnd(T(x+.5)),rnd(F(x+.5)),rnd(B(x+.5)); L=lit(x); q=lambda n: R[max(1,min(len(R)-1,n+L))]
        c.p(x,t-1,line) if c.at(x,t-1)!=line and line!='-' else None
        c.p(x,t,q(5)); c.p(x,t+1,q(4)); c.p(x,t+2,q(2))
        for y in range(t+3,f):
            r=y-t-3
            if x in P_: i,w=P_[x]; c.p(x,y,q(4 if i==0 and w>1 else 3 if i<w-1 or w==1 else 2) if r or w<3 else q(3))
            else:
                d=min((abs(x-a) for a in P_),default=99); wide=min((a for a in P_ if a>x),default=x+9)-max((a for a in P_ if a<x),default=x-9)-1
                n=2 if wide>=7 else 1 if wide>=3 else 0       # 小拱：上面兩角圓
                c.p(x,y,q(3) if cap and r<n and d<=n-r else hole(x,r,f-t-3))
        c.p(x,f,q(4))
        for y in range(f+1,b): r=b-y; c.p(x,y,q(3) if r>2 else q(2))
        c.p(x,b-1,q(1)); c.p(x,b,line if line!='-' else R[0])
        if x in joints: [c.p(x,y,q(2)) for y in range(f+1,b-2)]
# ── 牆上的樓梯（遠的，淡一點）：左右對稱，繞到平台後面
FARK=[(112,-14),(122,-7),(134,0),(142,4.6),(150,9),(160,14.4),(170,19.4),(180,23.9),(190,28),(200,31.7),(210,35.3),(220,38.8),(230,42.1),(240,45.1),(250,47.9),(260,50.5),(270,53),(280,55.4),(290,57.6),(300,59.4),(310,60.8)]
ft=spl(FARK); fl=lambda v:ft(v)+8.6; fb=lambda v:ft(v)+14.4+max(0,(230-v))*.012
FP=[(118,2),(123,2),(128,2),(133,2),(139,2),(145,2),(151,2),(158,2),(165,2),(172,2),(180,3),(188,3),(196,3),(204,3),(213,3),(222,3),(231,3),(240,3),(249,3),(258,3),(267,3),(276,3),(284,3),(292,2),(299,2),(305,2)]
fh=lambda x,r,n: 'A' if r<2 else 'B'
fj={x for x in range(126,310,17)}
farlit=lambda x: -1 if x<236 else 0
walk(114,311,ft,fl,fb,FP,'ABCDEE',farlit,fh,fj,'A'); walk(720-311,720-114,lambda v:ft(720-v),lambda v:fl(720-v),lambda v:fb(720-v),[(720-a-w,w) for a,w in FP],'ABCDEE',lambda x:farlit(720-x),fh,{719-x for x in fj},'A')
for x in range(114,311):
    for z in (x,719-x):
        for j in range(1,8): shade(z,rnd(fb(x+.5))+j,1 if j>3 else 2,FR+'Ee')
# ── 主塔上半（x 298～422）：圓的紅磚
UT=lambda k: 62+14*(1-math.sqrt(max(0,1-(k/69.5)**2)))        # 平台扶手上緣（中間高）
def ut(x,y,i,j): u=(x-X)/62; return 2 if u<-.80 else 3 if u<-.42 else 4 if u<.12 else 3 if u<.50 else 2 if u<.80 else 1
drum(X,62,70,140,9,.27,lambda y: 13-(y-62)*.08,BR,ut,lambda x,y:True,4,GLOW,.34,11)
for x in range(298,423):       # 平台的影子
    b=rnd(UT(x+.5-X)+13.5)
    for y in range(b,b+11): c.p(x,y,'S' if y<b+3 else 'a' if y<b+6 else 'b') if y<b+8 else None
def slit(x,y,w,h,on=True):     # 塔上的小窗：深色框、火光
    for j in range(-3,h+1):
        for i in range(-2,w+2):
            u=(i+.5-w/2)/(w/2); top=(1-math.sqrt(max(0,1-u*u)))*w/2 if abs(u)<1 else 99; u2=(i+.5-w/2)/(w/2+2); t2=(1-math.sqrt(max(0,1-u2*u2)))*(w/2+2)-2 if abs(u2)<1 else 99
            if abs(u)<1 and top<=j<h: c.tag=3 if on else 0; c.p(x+i,y+j,('r' if j<h*.55 else 'g') if on else 'S'); c.tag=0
            elif j>=max(-1,t2): c.p(x+i,y+j,'s' if j<h else 'd')
    if on: c.r(x+w//2,y,1,h,'s'); c.r(x,y+h*5//11,w,1,'s'); c.r(x-2,y+h,w+4,1,'d')
c.grp=30; slit(344,88,7,13); slit(306,94,5,12,False)
# ── 樓梯右邊的轉彎：內側的扶手、走道的地面（在平台後面）
OUT=spl([(424,77.4),(429,78.4),(432,79.1),(436,80.2),(440,81.3),(444,82.5),(446,83.2),(448,84),(450,85),(451.6,86),(453,87.3)],1); FLR=spl([(424,85.4),(429,86.6),(432,87.3),(436,88.4),(440,89.5),(444,90.8),(448,92)],1)
MT=[(243.6,136.2),(244,135.6),(246,133.3),(248,131.5),(250,129.9),(252,128.5),(254,127.2),(256,126),(258,124.8),(260,123.7),(264,121.7),(268,119.9),(272,118.2),(278,115.9),(284,113.8),(290,111.9),(300,109),(310,106.6),(320,104.5),(330,102.7),(340,101.1),(350,99.6),(360,98.3),(370,97.2),(380,96.4),(390,95.7),(400,95.2),(410,94.7),(420,94.1),(428,93.4),(432,93),(436,92.4),(440,91.8),(444,91),(448,89.9),(450,89.1),(452.6,87.9)]
MF=[(243.6,144.6),(244,144),(246,142),(248,140.4),(250,139),(252,137.8),(254,136.7),(256,135.6),(258,134.5),(260,133.4),(264,131.5),(268,129.8),(272,128.2),(278,125.8),(284,123.6),(290,121.6),(300,118.7),(310,116.3),(320,114.2),(330,112.4),(340,110.9),(350,109.4),(360,108),(370,106.8),(380,105.8),(390,105),(400,104.3),(410,103.7),(420,103),(428,102.3),(432,101.8),(436,101.1),(440,100.4),(444,99.5),(448,98.3),(450,97.5),(453,96)]
MB=[(243.6,152),(244,151.6),(246,149.7),(248,147.9),(250,146.4),(252,145),(254,143.8),(256,142.6),(258,141.5),(260,140.5),(264,138.7),(268,137),(272,135.3),(278,132.9),(284,130.8),(290,128.9),(300,126.1),(310,123.8),(320,121.8),(330,120),(340,118.4),(350,117),(360,115.7),(370,114.5),(380,113.4),(390,112.6),(400,111.9),(410,111.1),(420,110.1),(428,108.8),(432,108.1),(436,107.4),(440,106.6),(444,105.7),(448,104.5),(450,103.7),(453,102.4)]
mt,mf,mb=spl(MT,1),spl(MF,1),spl(MB,1)
for x in range(424,452):
    o,fr,tt=rnd(OUT(x+.5)),rnd(FLR(x+.5)),rnd(mt(x+.5))
    for y in range(o,tt+1):
        r=y-o; pil=x in (433,434,435,441,442,443,447,448)
        q='p' if r==0 else 'n' if r==1 else 'k' if r==2 else ('n' if x in (433,441) else 'm' if x in (434,442,447) else 'k') if pil and y<fr else 'A' if y<fr and r<5 else 'B' if y<fr else 'o' if y==fr else 'm' if x>430 else 'k'
        c.p(x,y,q)
    c.p(x,o-1,'S')
# ── 主塔下半（x 257～440）：比上半寬；右邊是一個大拱洞
def lt(x,y,i,j): u=(x-348.5)/91.5; return 1 if u<-.84 else 2 if u<-.56 else 3 if u<-.30 else 4 if u<.22 else 3
low=lambda x,y: y>rnd(mb(min(452,max(244,x))+.5))-2 and (y>=161 or x>=257)
drum(348.5,91.5,100,166,10,.20,lambda y: 9-(y-120)*.05,BR,lt,lambda x,y: low(x,y),4,GLOW,.34,23)
AR=lambda x,y: 380<=x<440 and (y>=134 or x>=410 and y>=107 or ((x+.5-410)/30.5)**2+((134-y-.5)/27)**2<=1)
for y in range(106,166):
    for x in range(376,441):
        if not low(x,y): continue
        if AR(x,y):
            k=y-rnd(5*(1-math.sqrt(max(0,1-((x-348.5)/91.5)**2)))); j=k//10; e=(x+(j%2)*11)%23==0
            c.p(x,y,'s' if not AR(x-3,y-2) else 'S' if k%10==9 or e and k%10<9 or y<122 else 'a')
        elif AR(x+1,y) or AR(x,y+1): c.p(x,y,'s')
        elif AR(x+3,y) or AR(x+1,y+2): c.p(x,y,'d' if x<392 else 'c')
c.grp=31; slit(396,128,7,14)
for x in range(258,440):       # 樓梯的影子落在塔上
    b=rnd(mb(x+.5))
    for y in range(b,b+9):
        if not AR(x,y): c.p(x,y,'S' if y<b+2 else 'a' if y<b+5 else 'b') if y<b+7 else None
for x in range(440,453):       # 右邊轉彎的底面
    for y in range(rnd(mb(x+.5)),rnd(113.4-(x-440)*.82)): c.p(x,y,'S' if y<mb(x+.5)+2 else 'a')
# 左邊轉彎的底面：由下往上看得到坡道的底
UN=spl([(243.6,153.6),(244.5,155.4),(246,156.9),(248,158.4),(250,159.5),(253,160.6),(257,161.6),(264,163.4),(272,165)],1)
for x in range(244,290):
    a,b=rnd(mb(x+.5)),rnd(UN(x+.5)) if x<257 else 166
    for y in range(a,min(166,b)):
        if x<257 or y<a+5+max(0,(280-x)*.9): c.p(x,y,'S' if y<a+3 else 'a')
    if x<252: c.p(x,b,'A')
    elif x<257: c.r(x,b,1,166-b,'a')
# ── 金色平台：由下往上看，中間高
def deck():
    H=[(0,4,1),(6,10,0),(12,17,1),(19,21,0),(24,28,1),(31,34,0),(36,38,1),(40,41,0),(43,44,1),(47,49,2),(53,54,1),(57,58,1),(61,62,1),(65,66,3)]; J=(8,22,36,49,60)
    for x in range(X-70,X+71):          # 底面：影子
        k=x-X; u=UT(min(69.4,abs(k)))+13; lo=88.5+5*math.sqrt(max(0,1-(k/70)**2))
        for y in range(rnd(u),rnd(lo)):
            if abs(k)>61: c.p(x,y,'S' if y<u+4 else 'a')
    for x in range(X-70,X+71):
        k=abs(x-X); t=rnd(UT(min(69.4,k+.0))); left=x<X; e=next(((a,b,v) for a,b,v in H if a<=k<=b),None)
        if k==70: [c.p(x,y,'s') for y in range(t+1,t+13)]; continue
        c.p(x,t-1,'s'); c.p(x,t,'W' if 4<k<44 and left else 'y' if k<56 else 'g'); c.p(x,t+1,'g' if k<60 else 'q'); c.p(x,t+2,'j')
        for r in range(3,8):
            y=t+r
            if e:
                a,b,v=e; edge=(k in (a,b) and a>0 or k==b) and b-a>=2
                q=('q' if v else 'j') if r==3 and edge else (('y' if r>4 and (a<k or a==0) and k<b else 'g') if v==1 else 'r' if v==2 else 'q' if v==3 else 's' if r<5 else 'a')
            else: near=e; q='q' if (left and (x-1-X)!=0 and any(a<=k+1<=b for a,b,v in H)) else 'd' if not left and any(a<=k-1<=b for a,b,v in H) else 'q'
            c.p(x,y,q)
        c.p(x,t+8,'e' if k<62 else 'd')
        for r in (9,10,11): c.p(x,t+r,'c' if k in J else 'd' if k<58 else 'c')
        c.p(x,t+12,'b'); c.p(x,t+13,'s')
# ── 火盆：石邊、寶石帶、一圈小拱；火在石邊後面
BT=lambda k: 40.7+12.3*(1-math.sqrt(max(0,1-(min(49.4,k)/49.5)**2)))
def bowl():
    for x in range(X-46,X+47):          # 小拱那一圈
        k=abs(x-X); top=rnd(BT(k)+10); v=(x-X)/46
        ed_=rnd(UT(k))+1
        for y in range(top,ed_): c.p(x,y,'s' if k==46 else 'q' if v<.52 else 'j')
        for a,b,t,on in ((0,3,56,1),(7,19,53,0),(22,28,58,1),(31,40,57,0)):
            if a<=k<=b:
                m=0 if a==0 else (a+b)/2; w=(b-a+1)/2 if a else b+.5; d=abs(k-m)/w
                for y in range(t,ed_):
                    e=((t+w*.95-y-.5)/(w*.95)) if y<t+w*.95 else 0
                    if d*d+e*e<=1: c.p(x,y,('y' if d<.5 and y>t+1 else 'g') if on else 's' if (y<t+3 or k==a) else 'a')
                    elif d*d+max(0,e-.18)**2<=1.25 and y>=top: c.p(x,y,'j')
    GEM=((0,4),(11,16),(24,28),(33,36),(40,42),(45,46))
    for x in range(X-50,X+51):
        k=abs(x-X); t=rnd(BT(k)); v=(x-X)/50; g=next(((a,b) for a,b in GEM if a<=k<=b),None)
        if k==50: [c.p(x,y,'s') for y in range(t+1,t+7)]; continue
        c.p(x,t-1,'s') if k>40 else None
        c.p(x,t,'y' if -.96<v<-.30 else 'g' if v<.5 or k>40 else 'q')
        for r in range(1,6): c.p(x,t+r,'a' if k in (5,13,21,29,36,42,46) else 'd' if r==1 and k<44 else 'c' if v<.42 else 'b')
        for r in range(6,11): c.p(x,t+r,('W' if r==6 and k<a_+(b_-a_)*.6 else 'y' if r<9 else 'g') if g and (a_:=g[0],b_:=g[1]) else 'q' if r<9 else 'j')
        c.p(x,t+11,'s')
    for x in range(X-50,X+51):       # 兩端收圓
        k=abs(x-X)
        if k>46: 
            for r in range(8+ (50-k)//2,13): c.p(x,rnd(BT(k))+r,bg(x,rnd(BT(k))+r))
SAVE=[r[:] for r in c.g]; bg=lambda x,y: SAVE[y][x]
c.tag=9; bowl(); deck(); c.tag=0          # 9＝在火前面的東西（火畫好以後再蓋回來）
# ── 樓梯前面那一大段
MP=[(244,2),(247,1),(250,2),(255,2),(260,3),(266,3),(272,3),(280,3),(290,4),(302,4),(315,4),(328,4),(341,4),(354,4),(368,4),(381,4),(394,4),(406,3),(417,3),(426,3),(434,3),(440,3),(445,2),(448,2),(451,1)]
mlit=lambda x: 0 if 286<=x<424 else -1
mh=lambda x,r,n: ('A' if r<2 else 'B') if x<262 or x>436 else ('S' if r<3 else 'a')
walk(244,453,mt,mf,mb,MP,SR,mlit,mh,{x for x in (252,264,279,297,309,322,335,348,361,375,388,400,412,422,431,439)})
# 兩個轉彎收圓：扶手和石板比柱子多凸出一格
for x,a,b,q in ((243,137,140,'n'),(243,145,153,'m')): c.r(x,a,1,b-a,q)
c.r(242,137,1,3,'S'); c.r(242,145,1,8,'S'); c.r(243,140,1,5,'S')
for x,y,q in ((451,86,'p'),(452,86,'p'),(452,87,'p'),(453,87,'o'),(450,87,'o'),(451,87,'p'),(450,88,'p'),(451,88,'o'),(452,88,'o'),(453,88,'o'),(453,89,'n'),(452,89,'n')): c.p(x,y,q)
for y in range(90,96): c.p(452,y,'S')
c.r(453,96,1,7,'m'); c.p(453,96,'n'); c.r(454,96,1,7,'S'); c.p(454,87,'S'); c.p(454,88,'S'); c.p(454,89,'S'); c.p(453,86,'S'); c.p(453,90,'S'); c.p(453,95,'S'); c.p(453,103,'S')
def tidy(x0,y0,x1,y1,mx=2,only='sabcde'):
    seen=set()
    for y in range(y0,y1):
        for x in range(x0,x1):
            q=c.at(x,y)
            if (x,y) in seen or q not in only: continue
            L=[(x,y)]; seen.add((x,y)); nb=[]
            for a,b in L:
                for i,j in ((1,0),(-1,0),(0,1),(0,-1)):
                    w=c.at(a+i,b+j)
                    if w==q:
                        if (a+i,b+j) not in seen: seen.add((a+i,b+j)); L.append((a+i,b+j))
                    elif w in only: nb.append((w,a+i,b+j))
            if len(L)<=mx and len(nb)>=2*len(L):
                w=max({n[0] for n in nb},key=lambda v:sum(n[0]==v for n in nb)); src=next(n for n in nb if n[0]==w)
                for a,b in L: c.tag,c.av,c.grp=c.m[src[2]][src[1]]; c.p(a,b,w)
                c.tag=c.av=c.grp=0
tidy(256,80,442,166)
# ── 樓梯下一圈：從右下繞出來，往左下降到欄杆後面
LT=[(300,165.6),(306,163.3),(312,161.4),(320,158.6),(330,155.7),(340,153),(350,150.5),(360,148.2),(370,146.3),(380,144.8),(390,143.6),(400,142.7),(410,142),(420,141.5),(430,141.2),(440,141.3),(450,142),(456,143),(462,144.4),(466,145.7),(469,147.2)]
lt_=spl(LT,1); lf=lambda v: lt_(v)+9; lb=lambda v: lt_(v)+16
for x in range(400,470):       # 底面的影子
    for y in range(rnd(lb(x+.5)),166): c.p(x,y,'S' if y<lb(x+.5)+3 else 'a')
LP=[(302,3),(315,4),(328,4),(341,4),(354,4),(368,4),(381,4),(393,4),(404,3),(413,3),(423,4),(434,3),(443,3),(451,2),(457,2),(462,2),(466,1),(468,1)]
walk(301,470,lt_,lf,lb,LP,SR,lambda x: 0 if x<440 else -1,lambda x,r,n: 'S' if r<3 else 'a',{309,322,335,348,361,374,387,399,409,418,429,439,448,455})
c.r(470,148,1,3,'m'); c.r(470,157,1,8,'m'); c.r(471,148,1,3,'S'); c.r(471,157,1,8,'S'); c.r(470,151,1,6,'S')
# ── 走廊欄杆：照原圖——兩層石簷、一格一格的小拱、方石柱上一顆金球
def stoneblk(x,y,w,h,b=0,line=True):         # 一塊方石：上緣亮、左邊受光、右邊暗，角磨圓
    for j in range(h):
        for i in range(w):
            if (i in (0,w-1)) and (j in (0,h-1)): continue
            u=i/w; e=line and (i in (0,w-1) or j in (0,h-1)); q=4 if j<=1 else 4 if u<.16 else 3 if u<.74 else 2; c.p(x+i,y+j,'S' if e else SR[max(1,min(5,(5 if j==1 and u<.8 else q)+b))])
def ledge(y,h,rows): c.r(0,y-1,720,1,'S'); c.band(0,720,y,SR,rows); c.r(0,y+h,720,1,'S')
ledge(165,6,(5,4,4,3,3,2)); c.r(0,172,720,15,'n'); c.r(0,172,720,1,'k'); ledge(187,5,(5,4,3,3,2)); ledge(193,5,(5,4,3,3,2))
POST=(-196,-67,67,196,-324,324)
def loggia(x0,x1,n):         # 一段欄杆：n 個小拱
    s=(x1-x0)/n
    for k in range(n):
        a,b=rnd(x0+k*s+2.5),rnd(x0+(k+1)*s-2.5); w=b-a
        for x in range(a,b):
            for y in range(173,187):
                d=abs(x+.5-(a+b)/2)/(w/2); tp=173+(1-math.sqrt(max(0,1-d*d)))*w*.42
                if y>=tp: c.p(x,y,'S' if y<tp+1 or x==a else 'A' if y<tp+4 or x<a+2 else 'B' if y<182 else 'C')
        for y in range(173,187): c.p(b,y,'p'); c.p(b+1,y,'o'); c.p(b+3,y,'m'); c.p(b+4,y,'k')
        c.r(b-1,173,7,1,'o'); c.r(b-1,186,7,1,'m')
for a,b in zip(sorted(POST),sorted(POST)[1:]): loggia(X+a+10,X+b-10,max(3,rnd((b-a-20)/15.2)))
loggia(-4,X-324-10,2); loggia(X+324+10,724,2)
def bpost(x):
    stoneblk(x-9,170,18,24); c.r(x-5,173,10,9,'m'); c.r(x-4,174,9,8,'n'); c.r(x-4,174,9,1,'k'); c.r(x-4,181,9,1,'o'); stoneblk(x-11,163,22,7); stoneblk(x-11,183,22,8); ball(c,x,152,9,'jjqgyW'); c.r(x-4,161,9,2,'j'); c.r(x-3,161,3,1,'g')
for a in POST: bpost(X+a)
# ── 樓下：紅磚牆、紅石拱、拱洞裡一片柔柔的暖光（遊戲裡一明一暗）
c.wall(0,199,720,300,24,10,BR,lambda x,y:2 if y<204 else 3,joint=1,var=5); c.r(0,199,720,2,'s')
GL='sabcdOr'
ARCHES=((0,54,25),(-122,44,25),(122,44,25),(-216,30,18),(216,30,18),(-309,36,22),(309,36,22))
for a,ri,si in ARCHES:
    cx=X+a; ys=237; clip=c.inarch(cx,ys,ri,si,300); c.grp+=1
    for y in range(ys-si,300):
        for x in range(cx-ri-1,cx+ri+2):
            if not clip(x,y): continue
            j=(y-205)//7; r=(y-205)%7; s=(x-cx+400+(j%2)*7); i_=s//14; bx=cx-400-(j%2)*7+i_*14+7; by=205+j*7+3.5; d=math.hypot((bx-cx)/(ri*1.02),(by-264)/52)+(hs(int(i_)*3+j*7,a+400)-.5)*.05
            q=6 if d<.17 else 5 if d<.36 else 4 if d<.56 else 3 if d<.76 else 2 if d<.97 else 1; e=r==6 or s%14==0
            c.tag=2; c.av=min(255,max(0,rnd(d*80))); c.p(x,y,GL[max(1,q-1) if e else q]); c.tag=c.av=0
    for y in range(ys-si,300):       # 拱洞左上的影子
        for x in range(cx-ri,cx+ri+1):
            if clip(x,y) and not clip(x-4,y-4): c.p(x,y,'s' if not clip(x-2,y-2) else 'a')
    n=15 if ri>50 else 13 if ri>40 else 9; ro,so=ri+9,si+9
    for y in range(ys-so-1,ys):         # 拱圈：一塊塊紅石
        for x in range(cx-ro-1,cx+ro+2):
            dx,dy=x+.5-cx,ys-y-.5; o=(dx/ro)**2+(dy/so)**2; k=(dx/ri)**2+(dy/si)**2
            if o>1 or k<=1: continue
            q=math.atan2(dy,dx); f=lambda u,v:1/math.sqrt((math.cos(q)/u)**2+(math.sin(q)/v)**2); R0,R1=f(ri,si),f(ro,so); rr=math.hypot(dx,dy); v=rr-R0; pe=R1-rr; g=math.atan2(dy/((so+si)/2),dx/((ro+ri)/2))/math.pi*n; b_=int(g); u=(g-b_)*math.pi*rr/n
            c.p(x,y,'s' if pe<1 or v<1 else 'a' if u<1 else 'e' if pe<2.2 or u<2.1 else 'b' if v<2.2 else ('d','c','d','e','d')[(b_*3)%5])
c.grp=0
def torch(x,y,k=1.0):         # 深銅的火把碗：寬寬的口、圓底、把手兩邊有小耳
    w=rnd(9*k)
    for j in range(rnd(4*k)): 
        for i in range(-w,w+1): c.p(x+i,y+j,'s' if j in (0,rnd(4*k)-1) or abs(i)==w else 'g' if j==1 and -w*.7<i<w*.1 else 'd' if i<-w*.1 else 'b')
    y1=y+rnd(4*k); h=rnd(6*k)
    for j in range(h):
        z=(w-2)*math.sqrt(max(0,1-(j/(h+.5))**2)); [c.p(x+i,y1+j,'s' if abs(i)>z-1 or j==h-1 else 'd' if -z*.66<i<-z*.36 else 'b' if i<z*.3 else 'a') for i in range(rnd(-z),rnd(z)+1)]
    y2=y1+h; c.r(x-3,y2-1,7,rnd(8*k)+1,'s'); c.r(x-2,y2,5,rnd(8*k)-1,'b'); c.r(x-1,y2,1,rnd(8*k)-1,'d'); c.r(x-4,y2+2,9,2,'s'); c.r(x-3,y2+2,2,1,'d')
def pil(x,w=19):         # 方石柱：大柱頭、拱腳石、柱身、兩層底座
    b=w//2; stoneblk(x-b-5,194,w+10,9); 
    for j in range(8): k=b+3-j//4; stoneblk(x-k,203+j,k*2+1,2,-1,False); c.p(x-k,203+j,'S'); c.p(x+k,203+j,'S')
    for y in range(210,284):
        for i in range(-b,b+1): u=(i+b)/(2*b); c.p(x+i,y,'S' if abs(i)==b else 'o' if u<.14 else 'm' if u<.20 else 'p' if u<.26 else 'o' if u<.62 else 'n' if u<.80 else 'm')
    c.r(x-b,210,w,2,'k'); stoneblk(x-b-4,238,w+8,9); stoneblk(x-b-2,283,w+4,8); stoneblk(x-b-3,290,w+6,15)
    for a_,b_ in ((-3,222),(4,262)): c.line(x+a_,b_,x+a_+2,b_+4,'m')
for a,w in ((-176,13),(176,13),(-66,19),(66,19),(-259,21),(259,21)): pil(X+a,w); torch(X+a,238,.8 if w==13 else 1)
ledge(300,5,(5,4,3,3,2)); c.wall(0,306,720,324,40,9,BR,lambda x,y:3,joint=0)
# ── 近處的大柱：一節一節的粗石柱，深銅大火把
def big(x):
    def drum_(y0,y1,w):
        for y in range(y0,y1):
            for i in range(-w,w+1): u=(i+w)/(2*w); c.p(x+i,y,'S' if abs(i)==w or y==y1-1 else 'p' if y==y0 and u<.8 else 'o' if u<.10 else 'p' if u<.26 else 'o' if u<.54 else 'n' if u<.78 else 'm')
    for y0,y1,w in ((0,10,19),(10,24,23),(24,34,19),(34,48,23),(48,58,18),(58,66,20)): drum_(y0,y1,w)
    for y0 in range(66,150,12):
        for y in range(y0,min(150,y0+12)):
            for i in range(-16,17): u=(i+16)/32; c.p(x+i,y,'S' if abs(i)==16 else 'a' if y==y0 or (i==(-4 if (y0//12)%2 else 6)) else 'd' if y==y0+1 or u<.16 else 'c' if u<.62 else 'b')
    drum_(150,157,19); drum_(157,166,21); torch(x,117,1.45)
for sg in (-1,1): big(X+sg*262)
# ══ 地面 ══
G=S3(c='.'); G.r(0,271,720,1,'S'); G.band(0,720,272,SR,(5,5))
for k,x in enumerate(range(-90,820,46)):
    for y in range(274,293):
        f=lambda q,yy:round(q+(q-360)*(yy-274)*.022); a,b,a2=f(x,y),f(x+46,y),f(x,y+1); t=(3,4,4,3,5,4,3)[k%7]; G.r(a,y,b-a,1,SR[t]); G.r(min(a,a2),y,max(1,abs(a2-a)),1,'k'); G.p(max(a,a2)+1,y,SR[min(5,t+1)])
for x in range(720): G.p(x,283,'k'); G.p(x,284,'p')
for x,y,w in ((66,277,13),(214,287,18),(350,278,12),(500,288,16),(610,277,14)): G.line(x,y,x+w,y+3,'m'); G.line(x+w,y+3,x+w+5,y+1,'m')
G.band(0,720,293,SR,(1,0)); G.band(0,720,295,GO,(4,3,2,0)); G.r(0,299,720,17,'R'); G.r(0,299,720,2,'b'); G.r(0,314,720,2,'b')
FM='''
..................gg......
...............ggyg...gg..
......g......ggyyg..ggyg..
.....gg.....gyyyg.ggyyg...
..g.gyg....gyyyygggyyyg...
.gg.gyyg..gyyyyyyyyyyg....
.gyggyyygggyyyyyyyyygg.gg.
ggyygyyyyyyyyyyyyyyyygyyg.
gyyyyyyyyyyyyyyyyyyyyyyg..
gyyyyqqyyyyqqqyyyyqqyyqg..
.gyqqqqqqyqqqqqqyqqqqqqg..
..gqqqqqqqqqqqqqqqqqqgg...
...gggqqqqqqqqqqqqggg.....
......gggggggggggg........
'''
for x in range(30,720,120): 
    G.st(FM,x,302); G.st(ST3,x+68,304)
    for i in range(26): G.p(x+32+i,309+round(2.4*math.sin(i/4)),'g'); G.p(x+84+i,309+round(2.4*math.sin(i/4+2)),'g')
G.band(0,720,316,GO,(0,2,3,4,2,0)); G.r(0,322,720,2,'s')
# ══ 教具：大算盤 ══
Q=O3(102,94); P.update({'1':'#2f8fe0','2':'#7cc6fa','3':'#1f5aa0','4':'#d8f0ff','5':'#59b04a','6':'#a4dc6a','7':'#2f7440','8':'#e4f7b8'})
WD='jjqgyW'
def bead(x,y,R):       # 珠子：扁圓、左上反光
    for j in range(11):
        for i in range(9):
            u=(i-4)/4.6; v=(j-5)/5.6
            if u*u+v*v<=1: q=-u*.55-v*.8; Q.p(x+i,y+j,R[0] if u*u+v*v>.80 and q<.1 else R[3] if (u+.35)**2+(v+.42)**2<.07 else R[2] if q>.30 else R[1] if q>-.45 else R[0])
for x in (8,80):
    for y in range(16,88):
        for i in range(12): u=i/11; Q.p(x+i,y,WD[3 if u<.08 else 4 if u<.22 else 5 if u<.34 else 4 if u<.5 else 3 if u<.68 else 2 if u<.9 else 1])
    for y in (30,56): Q.torus(x+6,y,12,WD,((1,1),(2,4),(2,3),(2,2),(1,0)))
    for y in range(82,92): Q.r(x-4,y,20,1,'q'); Q.r(x-3,y,5,1,'y'); Q.r(x+2,y,8,1,'g'); Q.r(x+13,y,3,1,'j')
    Q.r(x-4,82,20,1,'W'); ball(Q,x+6,9,8,WD)
for y,h in ((20,6),(76,6)):
    for j in range(h): Q.r(20,y+j,60,1,WD[(4,5,3,3,2,1)[j]])
    for k in range(5): Q.r(26+k*12,y+2,5,2,'q')
CO=[('bRr','p',(0,1,2,4,5)),('qgy','W',(0,1,3,4,5)),('756','8',(0,2,3,4,5)),('312','4',(0,1,2,3,5))]
for k,(m,hi,xs) in enumerate(CO):
    y=27+k*12; Q.r(20,y+5,60,1,'q'); Q.r(20,y+6,60,1,'j')
    # 珠子交給遊戲畫（會滑動）
if __name__=='__main__': save2('fire',c,G,Q,P,(236,178,150),.14)
