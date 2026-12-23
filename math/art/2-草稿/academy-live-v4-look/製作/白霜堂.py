from ad0 import *
# 白霜堂室內第三版（2026-12-23 使用者：「開始逐一檢查重畫」）：照原圖 battle/academy-ice/back.png 量過再畫（原圖 x＝832 → 格子 360，倍率 0.34615）。左右對稱。
P=dict(s='#828dd3',A='#8894db',B='#99a3e5',C='#a9afec',D='#bdc1f4',m='#cfd1f8',w='#e6e8fc',W='#ffffff',k='#6ba0f0',r='#8dbbf8',p='#a7cefc',P='#cde6fe',f='#a6b8fa',j='#c88f47',g='#f3c678',y='#ffe9b8',n='#7385d9',N='#5d6ec7')
IC='krpPW'
def rnd(v): return int(math.floor(v+.5))
def hs(a,b=0): return (a*73856093^b*19349663)%997/997
def cat(a,v):
    k=min(len(a)-2,max(0,int(v))); u=v-k; p0,p1,p2,p3=a[max(0,k-1)],a[k],a[k+1],a[min(len(a)-1,k+2)]; return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3)
def curve(L,n=24): xs=[q[0] for q in L]; ys=[q[1] for q in L]; return [(cat(xs,i/n),cat(ys,i/n)) for i in range((len(L)-1)*n+1)]
c=S3(c='B')
def tri(poly,q):           # 填一個多邊形
    y0,y1=int(min(p[1] for p in poly)),int(max(p[1] for p in poly))+1
    for y in range(max(0,y0),min(c.H,y1+1)):
        X_=[]
        for (xa,ya),(xb,yb) in zip(poly,poly[1:]+poly[:1]):
            if (ya<=y+.5)!=(yb<=y+.5): X_.append(xa+(y+.5-ya)*(xb-xa)/(yb-ya))
        X_.sort()
        for a,b in zip(X_[::2],X_[1::2]):
            for x in range(rnd(a),rnd(b)): c.p(x,y,q(x,y) if callable(q) else q)
def stroke(L,w,q,n=24):          # 一條有寬度的線（順著點走）
    for x,y in curve(L,n):
        for j in range(-w,w+1):
            for i in range(-w,w+1):
                if i*i+j*j<=w*w*.8+.3: c.p(rnd(x-.5)+i,rnd(y-.5)+j,q)
# ── 牆：上面深、下面淺，分三階，交界是柔柔的起伏
for y in range(0,240):
    for x in range(720):
        h=y+7*math.sin(x/41)+4*math.sin(x/17+1)+2*math.sin(x/6); c.p(x,y,'A' if h<62 else 'B' if h<128 else 'C')
# ── 拱頂：從柱頭、掛著的柱托往上張開的肋，肋的下緣亮
RIBS=[ # (下緣的點, 肋的寬)
    ([(100,29),(97,24),(92,18.5),(85,13),(76,8),(66,4),(52,0),(40,-3)],9),([(138,30),(141,24),(146,19),(152,14),(160,9),(169,5),(181,1.5),(196,-1)],9),
    ([(283,41),(281,33),(277,25.5),(271,17.5),(263,9.5),(255,4),(247,-1)],9),([(300,41),(301,33),(304,24),(309,15.5),(315,8),(322,1.5),(328,-3)],8)]
def vault(x0,x1,xc,yb):        # 肋和肋中間的拱面
    for y in range(0,yb):
        for x in range(x0,x1): c.p(x,y,'B')
for L,w in RIBS:
    A=curve(L); up=1
    for (x,y) in A:
        d=1 if L[0][0]<L[-1][0] else -1
        for j in range(0,16):          # 往上、往柱子那邊填拱面
            for i in range(0,2): 
                X_,Y_=rnd(x-.5)-d*i,rnd(y-.5)-j
                if Y_>=0: c.p(X_,Y_,'B' if j<13 else 'C')
for (xa,xb,yb) in ((96,132,29),(284,300,41)):
    for y in range(0,yb):
        t=(yb-y)/yb; a,b=rnd(xa-30*t**2.2),rnd(xb+30*t**2.2)
        for x in range(a,b): c.p(x,y,'C' if (x-a)*(b-x)>0 and abs((x-(xa+xb)/2)/(b-a))<.42 else 'B')
for L,w in RIBS:
    A=curve(L,40); d=1 if L[0][0]<L[-1][0] else -1
    for k,(x,y) in enumerate(A):
        x2,y2=A[min(len(A)-1,k+1)]; x1,y1=A[max(0,k-1)]; l=max(.01,math.hypot(x2-x1,y2-y1)); nx,ny=(y2-y1)/l*d,-(x2-x1)/l*d
        for v in range(w*2):
            u=v/2; c.p(rnd(x+nx*u-.5),rnd(y+ny*u-.5),'w' if u<1.4 else 'm' if u<w*.62 else 'D' if u<w-1.2 else 'A')
for xa,xb,y0 in ((106,119,28),(289,298,41)):        # 中間直的一條
    for y in range(0,y0): 
        for x in range(xa,xb): c.p(x,y,'W' if x==xa+1 else 'm' if x<xa+(xb-xa)*.6 else 'D' if x<xb-1 else 'A')
for L in ([(120,28),(123,20),(129,11),(138,3),(144,-2)],[(105,28),(101,20),(95,11),(87,3),(82,-2)]):
    A=curve(L,40)
    for x,y in A:
        for i in range(4): c.p(rnd(x)+i-2,rnd(y),'m' if i<2 else 'D')
for y in range(0,60):          # 右半邊鏡射
    for x in range(0,360): c.p(719-x,y,c.at(x,y))
# ── 尖拱窗：淡紫的石框、藍紫的窗格、玻璃裡的夜空
def arch(L):          # 左半邊外緣（y 由上到下）→ f(y)＝半寬
    def f(y):
        if y>=L[-1][1]: return L[-1][0]
        if y<L[0][1]: return -1
        for (a,b),(d,e) in zip(L,L[1:]):
            if b<=y<=e: u=(y-b)/max(.01,e-b); return a+(d-a)*u
    return f
def dense(L): A=curve(L,12); return [(x,y) for x,y in A]
def snowtree():
    q=[['.']*21 for _ in range(33)]
    def put(x,y,v):
        if 0<=x<21 and 0<=y<33: q[y][x]=v
    for y in range(0,33):
        for i in range(-1 if y>3 else 0,1+(y>9)): put(10+i,y,'W' if i<1 else 'P')
    for k,(y,n) in enumerate(((6,3),(10,4),(14,6),(18,7),(23,9),(28,10))):
        for s in (-1,1):
            o=1 if s>0 else 0
            for i in range(n+1):
                yy=y+o-rnd(i*.62); put(10+s*(i+1),yy,'W'); put(10+s*(i+1),yy+1,'W' if i<n-1 else 'P'); put(10+s*(i+1),yy+2,'P') if i<n-2 else None
                if i in (n//2,n-1) and n>4: put(10+s*(i+1),yy-1,'W'); put(10+s*(i+1),yy-2,'P')
    return [''.join(r) for r in q]
TREE=snowtree()
def window(cx,out,inn,y1,mull,trees,moon=None):
    fo,fi=arch(dense(out)),arch(dense(inn)); jam=inn[-1][0]; G_=lambda x,y: 0<=y<y1 and abs(x+.5-cx)<fi(y)-2.4
    for y in range(0,y1+1):
        h=fo(y); g_=fi(y)
        if h<=0: continue
        for x in range(rnd(cx-h),rnd(cx+h)):
            d=abs(x+.5-cx); e=h-d
            c.p(x,y,'s' if e<1 else 'w' if e<2 and x<cx else 'm' if e<3.4 else 'D') if d>=g_ else c.p(x,y,'s' if g_-d<1 else 'A')
        for x in range(rnd(cx-g_),rnd(cx+g_)):
            if G_(x,y): v=(y-inn[0][1])/(y1-inn[0][1]); c.tag=1; c.p(x,y,'r' if v<.52+.02*math.sin(x/5) else 'p'); c.tag=0
    if moon:
        mx,my,R=moon
        for y in range(my-R-3,my+R+4):
            for x in range(mx-R-3,mx+R+4):
                d=math.hypot(x+.5-mx,y+.5-my)
                if d<=R+2.5 and G_(x,y): c.tag=2; c.av=min(255,rnd(d*6)); c.p(x,y,'P' if d>R else 'W'); c.tag=c.av=0
        for x,y,rx,ry in ((-9,-13,5,3),(-13,-5,3,5),(-12,8,6,5),(-4,12,4,3),(9,-15,4,3),(6,-6,6,4),(14,-3,3,4),(12,8,5,3),(2,3,4,3),(17,6,3,4),(-18,1,2,4)):
            for j in range(-ry,ry+1):
                w=rnd(rx*math.sqrt(max(0,1-(j/ry)**2))+(j%2)*.8)
                for i in range(-w,w+1):
                    a,b=mx+x+i,my+y+j
                    if math.hypot(a-mx,b-my)<R-1.5 and G_(a,b): c.tag=2; c.av=30; c.p(a,b,'P'); c.tag=c.av=0
    c.tag=3
    for tx,k in trees:
        T=TREE if k==1 else TREE[7:]; 
        for j,l in enumerate(T):
            for i,q in enumerate(l):
                a,b=tx-10+i,y1-len(T)+j
                if q!='.' and G_(a,b): c.p(a,b,q if k==1 else 'P' if q=='W' else 'p')
    for x in range(rnd(cx-jam),rnd(cx+jam)):       # 窗台上的積雪
        for j in range(4):
            if G_(x,y1-1-j) and j<2+1.6*math.sin(x/4.3+cx): c.p(x,y1-1-j,'W' if j else 'P')
    c.tag=0
    for kind,*a in mull:          # 窗格
        if kind=='v': x,ya,yb,w=a; [c.p(x+i,y,'s' if i==w-1 else 'A') for y in range(ya,yb) for i in range(w) if G_(x+i,y)]
        elif kind=='h': y,xa,xb,w=a; [c.p(x,y+j,'s' if j==w-1 else 'A') for x in range(xa,xb) for j in range(w) if G_(x,y+j)]
        elif kind=='hl': y,xa,xb=a; [c.p(x,y,'W') for x in range(xa,xb) if G_(x,y)]
        elif kind=='vl': x,ya,yb=a; [c.p(x,y,'P') for y in range(ya,yb) if G_(x,y)]
        elif kind=='a':          # 弧形的花格
            for x,y in curve(a[0],30):
                for j in range(3):
                    for i in range(2):
                        if G_(rnd(x)+i,rnd(y)+j-1): c.p(rnd(x)+i,rnd(y)+j-1,'s' if j==2 else 'A')
def both(L,cx=0): return [q for l in L for q in (l,[(2*cx-x,y) for x,y in l])]
# 中間的大窗（月亮）
window(360,[(.6,2.5),(6,5.5),(16,10),(26,15.5),(35,22.5),(42,30),(48,39),(52,47),(54.5,55),(56.5,62),(57,68)],[(.6,10.5),(8,14.5),(19,20.5),(29,28),(37,37),(42.5,45.5),(46,52),(48.5,58),(50.4,64),(50.5,70)],146,
    [('h',61,300,420,4),('h',92,300,420,3),('v',331,26,146,3),('v',387,26,146,3),('v',358,8,146,3),('h',37,331,390,3),('vl',334,41,144),('vl',386,41,144)]+[('a',L) for L in both([[(332,38),(334,31),(338,25.5),(344,21.5),(349,20.5),(354,23),(358,29)],[(312,62),(314,54),(317,47.5),(321,44),(326,46.5),(330,53),(332,60)],[(312,76),(314,69),(318,65.5),(322,64.5),(326,65.5),(330,69),(331,75)],[(346,20),(351,16.5),(358,13)]],360)],
    [(321,1),(399,1),(343,2),(378,2)],(361,65,24))
# 兩邊的窄窗、寬窗（各一扇，再鏡射）；最外面再各一扇
for cx in (259,461):
    window(cx,[(.6,39),(5,41),(11,45.5),(16,51.5),(19,58),(20.5,64),(21,70)],[(.6,46),(4.5,49),(9,54),(12.5,60),(14.6,66),(15,71)],147,[('v',cx-1,48,147,3),('h',79,cx-20,cx+20,3),('h',63,cx-20,cx+20,3),('a',[(cx-10,56),(cx-6,57.5),(cx-3,61),(cx,66)]),('a',[(cx+10,56),(cx+6,57.5),(cx+3,61),(cx,66)])],[(cx-6,2),(cx+5,1)])
for cx in (187,533,37,683):
    window(cx,[(.6,34.5),(7,37.5),(15,43),(22,50.5),(27,59),(30.4,67),(31.6,73),(32,78)],[(.6,41),(7,44.5),(14,50.5),(19.5,57.5),(23.4,65),(25.4,72),(25.6,78)],147,[('v',cx-1,42,147,3),('h',81,cx-30,cx+30,4)]+[('a',L) for L in both([[(cx-24,80),(cx-22,73),(cx-18,68.5),(cx-13,67),(cx-8,68.5),(cx-4,73),(cx-1,80)],[(cx-11,66),(cx-12,58),(cx-9,51.5),(cx-4,47),(cx,45)],[(cx-20,66),(cx-15,64.5),(cx-11,62)]],cx)],[(cx-14,1),(cx+12,1),(cx-2,2)])
# ── 掛在上面的大冰晶：一根一根有切面
def ice(tip,L,R,top,kl=.42,sh=0):          # 往下的冰柱：左面白、右面藍、中間一道亮線
    tx,ty=tip; c.tag=4
    for y in range(top,ty+1):
        u=(y-top)/(ty-top); a,b=L+(tx-L)*u**1.12,R+(tx-R)*u**1.12; m=a+(b-a)*kl
        for x in range(rnd(a),rnd(b)+1): c.p(x,y,'k' if x==rnd(b) or x==rnd(a) and u>.05 else 'W' if x<m-1 and (y-top)%23<14 else 'P' if x<m else 'W' if x==rnd(m) else 'p' if x<m+(b-m)*.55 else 'r')
    if sh:          # 上面折一個切面
        for k in range(sh):
            y=top+sh-k; u=(y-top)/(ty-top); a,b=L+(tx-L)*u**1.12,R+(tx-R)*u**1.12; m=a+(b-a)*kl
            for x in range(rnd(a)+1,rnd(b)):
                e=(m-x)/(m-a) if x<m else (x-m)/(b-m)
                if e*sh*.55<k: c.p(x,y,'p' if x<m else 'P')
                elif e*sh*.55<k+1.6: c.p(x,y,'W')
    c.tag=0
for q in (lambda x:x,lambda x:720-x):
    S_=lambda tip,L,R,top,kl=.42,sh=0: ice((q(tip[0]),tip[1]),min(q(L),q(R)),max(q(L),q(R)),top,kl,sh)
    S_((198,29),190,206,-2,.45,9); S_((180,9),174,187,-2); S_((172,19),167,178,2); S_((247,10),241,254,-2); S_((256,22),250,261,3); S_((190,12),186,196,-2); S_((223,50),208,239,-4,.44,20); S_((160,13),156,164,6); S_((268,15),264,272,8)
    for tip,L,R,top,sh in (((26,34),14,38,-3,12),((8,22),2,15,-2,6),((44,18),38,51,-2,0),((60,12),55,65,0,0)): S_(tip,L,R,top,.44,sh)
def flat(x,y,w,h,rows):       # 石頭的一段：由左到右五個面（八角柱）
    F=[(0,'s'),(.03,'w'),(.17,'m'),(.24,'W'),(.27,'w'),(.68,'w'),(.70,'D'),(.93,'m'),(.97,'s')]
    for j in range(h):
        for i in range(w): u=i/(w-1); q=[b for a,b in F if a<=u][-1]; q='s' if i in (0,w-1) or rows and j in (0,h-1) else 'W' if rows and j==1 and u<.70 else q; c.p(x+i,y+j,q)
def goldring(x,y,w,h=5): 
    for j in range(h):
        for i in range(w): u=i/(w-1); c.p(x+i,y+j,'j' if j==h-1 or i in (0,w-1) else 'y' if j==0 or .26<u<.32 else 'g' if u<.72 else 'j' if j>h-3 else 'g')
def corbel(x):          # 掛著的柱托，下面一根冰柱
    ice((x,87),x-5,x+6,58,.42,7); flat(x-11,41,23,10,True); c.r(x-8,51,17,1,'s'); flat(x-8,52,17,4,False); goldring(x-8,55,17,4)
for x in (291,428): corbel(x)
# ── 欄杆：白扶手、金線、花瓶形的小柱
BAL='''
.sssssssss.
.sWWwwwmDs.
.sWWwwwmDs.
..sssssss..
...sWwDs...
...sWwDs...
..sWWwmDs..
..sWWwmDs..
.sWWWwwmDs.
.sWWWwwmDs.
.sWWWwwmDs.
.sWWWwwmDs.
.sWWwwwmDs.
..sWwwmDs..
..sWwwmDs..
...sWwDs...
...sWwDs...
..sWwwmDs..
.sWWwwwmDs.
.sWWwwwmDs.
.sWWwwwmDs.
.sssssssss.
'''
c.r(0,155,720,26,'C'); c.r(0,155,720,2,'A')
for x in list(range(6,720,16)): 
    if not 306<x<414: c.st(BAL,x-4,157) if 0 else None
def rail(y,h): c.r(0,y,720,1,'s'); c.r(0,y+1,720,1,'W'); c.r(0,y+2,720,h-4,'w'); c.r(0,y+h-2,720,2,'g'); c.r(0,y+h,720,1,'j'); c.r(0,y+h+1,720,1,'s')
for a,b,n in ((142,217,5),(236,272,2),(294,308,1),(412,426,1),(448,484,2),(503,578,5),(0,82,5),(638,720,5)):
    for k in range(n): c.st(BAL,rnd(a+(b-a)*(k+.5)/n)-5,158)
for x in range(720):
    for y in range(157,180): 
        if c.at(x,y)=='C' and c.at(x-1,y)=='s': c.p(x,y,'B')
rail(147,7); c.r(0,180,720,1,'s'); c.r(0,181,720,1,'s'); c.r(0,182,720,1,'W'); c.r(0,183,720,2,'w'); c.r(0,185,720,4,'m'); c.r(0,189,720,1,'s')
c.r(0,173,720,8,'C') if 0 else None
# ── 欄杆上的水晶柱
def gem(cx,y0,y1,w):         # 切面寶石：上半尖、下半收
    c.tag=7; c.grp+=1; ym=y0+(y1-y0)*.42; yl=y0+(y1-y0)*.72
    for y in range(y0,y1+1):
        h=w/2*((y-y0)/(ym-y0)) if y<ym else w/2 if y<yl else w/2*(1-(y-yl)/(y1-yl)*.62)
        for x in range(rnd(cx-h),rnd(cx+h)+1):
            u=(x-cx)/max(1,h); e=abs(x-cx)>h-1
            q='k' if e else ('W' if u<.05 else 'P') if y<ym-1 else 'W' if abs(y-ym-abs(u)*-2)<1 else ('p' if u<-.35 else 'f' if u<.02 else 'P' if u<.5 else 'p') if y<yl+2 else ('P' if u<-.1 else 'W' if u<.35 else 'p')
            c.p(x,y,q)
    c.tag=0
def post(x,big):
    if big: gem(x,102,127,17); flat(x-11,128,22,4,True); goldring(x-10,131,20,3); c.r(x-8,134,16,2,'s'); goldring(x-8,136,16,4); flat(x-8,140,16,36,False); y0=146
    else: gem(x,120,140,16); flat(x-10,141,20,5,True); goldring(x-10,145,20,3); flat(x-8,148,16,28,False); y0=153
    for y in range(y0,170):      # 凹下去的嵌板
        for i in range(-4,4):
            e=y==y0 or i==-4; c.p(x+i,y,'D' if e or i==3 else 'm') if not (y==y0 and i in (-4,3)) else None
    flat(x-10,174,20,8,True)
for x in (282,437): post(x,True)
for x in (226,493): post(x,False)
for x in (46,674): post(x,False)
# ── 樓下的牆、壁柱、中間的嵌板
c.r(0,190,720,43,'C'); c.r(0,190,720,3,'B')
def pil(x):
    flat(x-15,190,30,5,True); goldring(x-14,195,28,4); flat(x-12,199,24,30,False); 
    for y in range(204,226): c.p(x-6,y,'D'); c.p(x+5,y,'W')
    c.r(x-6,204,12,1,'D'); c.r(x-6,225,12,1,'W'); flat(x-13,227,26,6,True)
for x in (283,436): pil(x)
c.r(320,190,80,43,'B'); c.r(326,199,68,8,'m'); c.r(326,199,68,1,'W'); c.r(326,206,68,1,'s'); c.r(330,207,60,26,'D'); c.r(330,207,60,2,'B'); c.r(333,211,54,20,'m'); c.r(333,211,54,1,'D'); c.r(333,211,1,20,'D'); c.r(386,211,1,20,'w'); c.r(333,230,54,1,'w')
# ── 大水晶：切面一片一片手排（白＝受光、藍紫＝背光）
def crystal(fl,F,edge=True):           # F＝[(多邊形, 色)]；fl＝鏡射
    M=(lambda p:[(720-x,y) for x,y in p]) if fl else (lambda p:list(p)); c.tag=6
    B={(x,y):c.at(x,y) for y in range(80,236) for x in range(0,0)}; S=[r[:] for r in c.g]
    for poly,q in F: tri(M(poly),q)
    if edge:
        new={(x,y) for y in range(max(0,int(min(p[1] for q in F for p in q[0]))-2),min(323,int(max(p[1] for q in F for p in q[0]))+2)) for x in range(max(1,int(min(p[0] for q in F for p in M(q[0])))-2),min(719,int(max(p[0] for q in F for p in M(q[0])))+3)) if c.m[y][x][0]==6 and c.g[y][x]!=S[y][x] or c.m[y][x][0]==6}
        for x,y in new:
            if any(c.m[y+j][x+i][0]!=6 for i,j in ((1,0),(-1,0),(0,-1)) if 0<=y+j<324 and 0<=x+i<720): c.p(x,y,'k')
    c.tag=0
BIG=[([(196,164),(175,188),(172,232),(204,232),(207,193)],'P'),([(196,164),(175,188),(190,201),(194,178)],'W'),([(175,188),(190,201),(187,232),(172,232)],'P'),([(175,188),(181,193),(179,232),(172,232)],'p'),([(196,166),(194,178),(190,201),(206,193),(203,182)],'f'),([(196,164),(207,193),(203,190),(198,176)],'P'),([(190,201),(206,193),(203,232),(193,232)],'p'),([(190,201),(195,199),(192,232),(186,232)],'f'),([(203,196),(207,193),(204,232),(199,232)],'P'),([(190,200),(207,192.4),(207,194),(190,202)],'W')]
SIDE=[([(228,200),(212,209),(203,232),(222,232),(230,216)],'p'),([(228,200),(212,209),(221,216),(226,206)],'W'),([(228,200),(221,216),(230,216)],'P'),([(212,209),(221,216),(212,232),(203,232)],'P'),([(221,216),(230,216),(222,232),(212,232)],'f'),([(226,216),(230,216),(222,232),(219,232)],'p')]
LEFT=[([(157,204),(153,217),(162,232),(180,232),(170,212)],'p'),([(157,204),(153,217),(159,216),(168,211)],'W'),([(153,217),(159,216),(170,232),(162,232)],'P'),([(159,216),(168,211),(180,232),(170,232)],'f'),([(168,211),(171,214),(182,232),(177,232)],'P')]
S1=[([(247,214),(238,222),(234,232),(248,232),(249,222)],'p'),([(247,214),(238,222),(243,225),(246,219)],'W'),([(238,222),(243,225),(240,232),(234,232)],'P'),([(243,225),(249,221),(248,232),(241,232)],'P')]
S2=[([(146,222),(143,229),(144,232),(158,232),(155,226)],'p'),([(146,222),(143,229),(149,228),(153,225)],'W')]
S3_=[([(233,223),(226,228),(224,232),(236,232)],'P'),([(233,223),(226,228),(231,229)],'W'),([(254,226),(248,229),(247,232),(258,232)],'P'),([(254,226),(249,229),(253,230)],'W')]
UP=[([(140,89),(134,108),(141,148),(168,148),(161,108)],'P'),([(140,89),(134,108),(148,148),(141,148)],'r'),([(140,89),(139,108),(158,148),(148,148),(136,112)],'f'),([(140,89),(161,108),(150,115)],'W'),([(140,89),(150,115),(144,112)],'W'),([(150,115),(161,108),(168,148),(158,148)],'P'),([(156,111),(161,108),(168,148),(163,148)],'p')]
UP2=[([(175,127),(164,135),(166,148),(178,148),(178,134)],'P'),([(175,127),(164,135),(171,139),(174,133)],'W'),([(171,139),(178,134),(178,148),(171,148)],'p')]
for fl in (0,1):
    for F in (UP,UP2): c.grp+=1; crystal(fl,F)
    for y in range(148,156): pass
rail(147,7) if 0 else None
for fl in (0,1):
    c.grp+=1; 
    for F in (BIG,SIDE,LEFT,S1,S2,S3_): crystal(fl,F)
    for x,y,r in ((200,226,9),(214,230,5),(186,231,6)):       # 腳邊的雪堆
        for j in range(-r,2):
            w=rnd(r*1.5*math.sqrt(max(0,1-(j/r)**2)))
            for i in range(-w,w+1): z=x+i if not fl else 720-x-i; c.p(z,y+j,'W' if j<-r*.35 and i<w*.4 else 'P' if i<w*.6 else 'p') if y+j<232 else None
for fl in (0,1):          # 最旁邊的一叢小水晶
    M=[([(20,196),(8,212),(6,232),(26,232),(29,214)],'P'),([(20,196),(8,212),(16,219),(19,206)],'W'),([(16,219),(29,213),(26,232),(15,232)],'f'),([(24,215),(29,213),(26,232),(22,232)],'p')]; N_=[([(44,208),(33,216),(30,232),(44,232),(46,219)],'p'),([(44,208),(33,216),(39,221),(43,213)],'W'),([(39,221),(46,218),(44,232),(38,232)],'P')]
    c.grp+=1; crystal(fl,M); crystal(fl,N_)
# ── 天平徽匾：山形的白石簷、金邊、藍底、月桂、金天平
def ped(x): d=abs(x+.5-360); return 146 if d>29.5 else 146-16.5*(math.cos(d/29.5*math.pi/2)**.86)          # 白簷上緣
def side(y): return 50 if y<181 else 50-(y-181)*.62 if y<187 else 46.3-(y-187)*1.05
for y in range(150,199):
    h=side(y)
    for x in range(rnd(360-h),rnd(360+h)): 
        e=h-abs(x+.5-360); c.p(x,y,'j' if e<1 or y==198 else 'y' if e<2 and x<360 else 'g' if e<3 or y>195 else 'N' if e<4.4 else 'n')
for x in range(296,424):
    t=rnd(ped(x)); b=t+(7 if abs(x+.5-360)<30 else 6)
    for y in range(b,152): c.p(x,y,'n') if abs(x+.5-360)<30 else None
    for y in range(t-1,b+2): c.p(x,y,'s' if y==t-1 else 'W' if y<t+2 else 'w' if y<b-2 else 'm' if y<b else 'y' if y==b and x<372 else 'g' if y==b else 'j')
for x in range(312,408):
    t=rnd(ped(x))+9; c.p(x,t,'N') if c.at(x,t)=='n' else None
for i in range(-4,5):
    for j in range(5-abs(i)): c.p(360+i,199+j,'g' if j<4-abs(i) else 'j')
c.st('''
.......y.......
.......y.......
......yWy......
......yWg......
......yWg......
.....yyWgg.....
...yyyWPggg....
yyyyyWPPPgggggj
...yyyPPggg....
.....yyPgg.....
......yPg......
......ygg......
......ygj......
.......g.......
.......j.......
''',353,140)
SCL='''
....................yyy....................
..................jyyWggj..................
...j..............jyWPPgj..............j...
..jgyyyyyyyyyyyyyyyyWPPggggggggggggggggyj..
...jgggggggggggggggyyWggggggggggggggggggj..
.....jgj...........jyggj...........jgj.....
....jgygj...........ygj...........jgygj....
....yg.yg...........ygj...........yg.yg....
...jy...gj..........ygj..........jy...gj...
...y..y..g..........ygj..........y..y..g...
..jy..g..gj.........ygj.........jy..g..gj..
..y...g...g.........ygj.........y...g...g..
.jy...g...gj........ygj........jy...g...gj.
.y....g....g........ygj........y....g....g.
jy....g....gj.......ygj.......jy....g....gj
y.....g.....g.......ygj.......y.....g.....g
yyyyyyyyyyyyyj......ygj......yyyyyyyyyyyyyj
jyggggggggggjj......ygj......jyggggggggggjj
.jggggggggggj.......ygj.......jggggggggggj.
..jjggggggjj........ygj........jjggggggjj..
....jjjjjj..........ygj..........jjjjjj....
....................ygj....................
....................ygj....................
....................ygj....................
...................yyggj...................
.................yyyggggjj.................
...............jyyyggggggjjj...............
...............jyyygggggggjj...............
...............jjjjjjjjjjjjj...............
'''
c.st(SCL,339,158)
def lf(x,y,a,n,w,q1,q2):
    ca,sa=math.cos(a),math.sin(a)
    for Y_ in range(rnd(y)-9,rnd(y)+10):
        for X_ in range(rnd(x)-9,rnd(x)+10):
            dx,dy=X_-x,Y_-y; s=(dx*ca+dy*sa)/n; v=-dx*sa+dy*ca
            if 0<=s<=1 and abs(v)<=w/2*math.sin(math.pi*min(1,s**.8))**.8+.2: c.p(X_,Y_,q1 if v*ca<=0 else q2)
def laurel(x,sg):
    S=[(12,0),(8,6),(6,12),(5,18),(6,24),(9,29),(13,33),(18,36)]
    for (a,b),(d,e) in zip(S,S[1:]): c.line(x+sg*a,157+b,x+sg*d,157+e,'P')
    for k,(a,b) in enumerate(S[:-1]):
        t=-1.25+k*.13; lf(x+sg*a,157+b+3,math.pi/2-sg*(math.pi/2-0)+(-sg)*(t+1.6)*.0+(-.95 if sg>0 else .95+math.pi)*0+(math.atan2(-.8,-1*sg)),6.6,3.6,'W','P'); lf(x+sg*a,157+b+4,math.atan2(-.95,.8*sg),6,3.4,'W','p')
laurel(320,1)
for y in range(152,197):         # 右邊的月桂＝左邊照鏡子
    for x in range(306,344):
        if c.at(x,y) in 'WPp': c.p(720-x,y,c.at(x,y))
# ── 地板前的一道：白簷、金線、藍底金星帶
def belt(x,big):
    S='''
.....y.....
.....y.....
....yyg....
...yyygg...
yyyyyWgggjj
...yyygj...
....ygj....
.....g.....
.....j.....
''' if big else '''
...y...
..yyg..
yyyWggj
..ygj..
...j...
'''
    w=11 if big else 7; c.st(S,x-w//2,245-(4 if big else 2))
c.r(0,232,720,1,'s'); c.r(0,233,720,1,'W'); c.r(0,234,720,2,'w'); c.r(0,236,720,2,'m'); c.r(0,238,720,1,'y'); c.r(0,239,720,1,'g'); c.r(0,240,720,1,'s'); c.r(0,241,720,8,'n'); c.r(0,241,720,1,'N'); c.r(0,249,720,1,'g'); c.r(0,250,720,1,'j'); c.r(0,251,720,1,'W'); c.r(0,252,720,2,'m'); c.r(0,254,720,1,'s')
for d,b in ((0,1),(-43,0),(-57,0),(-98,0),(-112,0),(-154,1),(-182,0),(-196,0),(43,0),(57,0),(98,0),(112,0),(154,1),(182,0),(196,0),(-318,1),(-290,0),(-340,0),(318,1),(290,0),(340,0)): belt(360+d,b)
for d in (-29,-128,-168,29,128,168,-304,304): c.r(360+d-4,245,9,1,'g'); c.p(360+d-4,245,'y')
for x in (283,436): flat(x-13,232,26,23,True); belt(x,1)
# ── 地板：一格一格有透視的石板，窗光落在上面
y=255; hs_=(6,7,9,11,14,20)
for k,h in enumerate(hs_):
    wd=40+k*13
    for n,x in enumerate(range(-420-(k%2)*wd//2,440,wd)):
        t='mDpmCwDmpDmC'[(n*5+k*7)%12]
        for j in range(h):
            f=1+(y+j-255)*.0022; a,b=rnd(360+x*f+j*.0),rnd(360+(x+wd)*f)
            for xx in range(max(0,a),min(720,b)): c.p(xx,y+j,'C' if xx==a else 'w' if j==0 and t in 'mw' or xx==a+1 else t)
    c.r(0,y+h-1,720,1,'B'); y+=h
c.tag=5
for a,w0 in ((360,30),(187,22),(533,22),(113,18),(607,18),(259,12),(461,12)):
    for j in range(15):
        w=rnd(w0*(.55+.45*math.sin((j+1)/16*math.pi))+(hs(j,a)-.5)*9); o=rnd((hs(j,a+1)-.5)*6); c.r(a-w//2+o,256+j,w,1,'W' if hs(j,a+2)>.45 else 'P')
c.tag=0
# ── 近處的大柱：八角柱、金環、雪花圓徽
FLK='''
...........W...........
..........WWW..........
.....W....WWW....W.....
....WPW...WPW...WPW....
.....WPW..WPW..WPW.....
......WPW.WPW.WPW......
.......WPWWPWWPW.......
........WPWPWPW........
.........WPPPW.........
.WWWWWWWWPPWPPWWWWWWWW.
WWPPPPPPPPWWWPPPPPPPPWW
.WWWWWWWWPPWPPWWWWWWWW.
.........WPPPW.........
........WPWPWPW........
.......WPWWPWWPW.......
......WPW.WPW.WPW......
.....WPW..WPW..WPW.....
....WPW...WPW...WPW....
.....W....WWW....W.....
..........WWW..........
...........W...........
'''
def big(x):
    flat(x-24,29,49,13,True); c.r(x-20,42,41,2,'s'); flat(x-19,43,39,2,False); goldring(x-21,45,43,6); flat(x-19,51,39,130,False); c.r(x-19,51,39,3,'D')
    for a,b,h in ((-9,70,10),(8,146,12),(-4,162,8)): c.line(x+a,b,x+a+2,b+h//2,'m'); c.line(x+a+2,b+h//2,x+a,b+h,'m')
    for yy in range(-21,22):
        for xx in range(-21,22):
            d=math.hypot(xx,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=20.4: c.p(x+xx,102+yy,'j' if d>19.3 else ('y' if v>.3 else 'g' if v>-.4 else 'j') if d>16 else 'j' if d>15 else 'N' if d>13.4 and v>0 else 'n')
    c.st('\n'.join(l[1:-1] for l in FLK.strip('\n').split('\n')[1:-1]),x-10,93)
    belt(x,1) if 0 else None; c.st('...y...\n...y...\n..yWg..\nyyyWggj\n..ygj..\n...g...\n...j...',x-3,131)
    flat(x-22,179,45,10,True); goldring(x-22,184,45,4); flat(x-18,189,37,5,False); flat(x-25,194,51,9,True); flat(x-22,203,45,30,False); flat(x-25,232,51,12,True); flat(x-29,243,59,12,True)
for x in (112,607): big(x)
# ══ 地面：照 ground.png——雪堆、冰磚、淡紫的雪花帶、下面一層雪 ══
G=S3(c='.'); G.r(0,271,720,1,'s')
for k,x in enumerate(range(-20,740,44)):
    ic=k%4==2; sl=lambda y: rnd((292-y)*.34)
    for y in range(272,292):
        a,b=x+sl(y),x+44+sl(y)
        for xx in range(a,b):
            u=xx-a; G.p(xx,y,'s' if u==0 else 'W' if y==272 or u==1 else 'D' if y>289 else ('W' if 12<u-(292-y)*.6<15 or 20<u-(292-y)*.6<26 else 'p' if y<284 else 'r') if ic else 'w' if u<30 else 'm')
    if k%4 in (0,3):         # 雪堆
        for j in range(9 if k%4==0 else 6):
            w=rnd((19 if k%4==0 else 9)*math.sqrt(max(0,1-(j/(9 if k%4==0 else 6))**2)))
            for i in range(-w,w+1): G.p(x+26+i,(281 if k%4==0 else 282)-j+rnd(abs(i)*.06),'W' if j>1 else 'P')
G.r(0,292,720,1,'s'); G.r(0,293,720,2,'W'); G.r(0,295,720,2,'w'); G.r(0,297,720,1,'D'); G.r(0,298,720,1,'s'); G.r(0,299,720,15,'B'); G.r(0,299,720,2,'A'); G.r(0,313,720,1,'C')
FLS='''
......W......
.....WWW.....
..W...W...W..
..WW.WWW.WW..
...WW.W.WW...
.W..WWWWW..W.
WWWWWWPWWWWWW
.W..WWWWW..W.
...WW.W.WW...
..WW.WWW.WW..
..W...W...W..
.....WWW.....
......W......
'''
for x in range(24,720,96): G.st(FLS,x,300); G.st('...W...\n..WPW..\n.W.W.W.\nWPWWWPW\n.W.W.W.\n..WPW..\n...W...',x+51,303)
G.r(0,314,720,1,'s'); G.r(0,315,720,2,'W'); G.r(0,317,720,1,'D')
for x in range(720):
    h=rnd(2.2*math.sin(x/17)+1.4*math.sin(x/7+1)); 
    for y in range(318,324): G.p(x,y,'m' if y<320+h else 'W')
# ══ 教具：照 mid.png 的冰晶天平——兩層石座、切面冰柱、頂上的水晶；S 形橫桿、金環、鍊子、秤盤交給遊戲畫（會晃） ══
Q=O3(134,97); q=67
def slab(x,y,w,h,top=True):        # 冰藍的石塊，上緣積一層薄雪
    for j in range(h):
        for i in range(w): u=i/w; Q.p(x+i,y+j,'W' if top and j<2 else 'P' if u<.14 or j==2 else 'p' if u<.52 else 'r' if u<.86 else 'k' if j==h-1 else 'f')
    for i in range(3,w-6,11): Q.p(x+i,y+2,'W'); Q.p(x+i+1,y+2,'W'); Q.p(x+i+1,y+3,'W')
slab(q-28,83,56,14); slab(q-18,75,37,8); c_=Q
Q.st('''
.......y.......
......yWg......
......yWg......
.....yyWgg.....
..yyyyyWgggg...
yyyyyyWWWgggggj
..yyyygggggj...
.....yyggj.....
......ygj......
......ygj......
.......j.......
''',q-7,84)
for y in range(36,76):          # 冰柱：中間細、上下寬，一面一面的
    w=7.5-1.4*math.sin(math.pi*(y-36)/34) if y<70 else 7.5+(y-70)*.5; w+=2.2*max(0,1-abs(y-66)/7)
    for x in range(rnd(q-w),rnd(q+w)+1):
        u=(x-q)/w; z=(y-36)//13; Q.p(x,y,'W' if -.62<u<-.42 or abs((y-36)%13-u*3)<.7 else 'P' if u<-.1 else 'p' if u<.38 else 'f' if u<.72 else 'r')
def qtri(poly,t):
    global c; k=c; c=Q; tri(poly,t); c=k
qtri([(q+.5,0),(q-9,12),(q-6,20),(q+7,20),(q+10,12)],'p'); qtri([(q+.5,0),(q-9,12),(q-1,14)],'W'); qtri([(q+.5,0),(q-1,14),(q+4,13)],'P'); qtri([(q+.5,0),(q+4,13),(q+10,12)],'p'); qtri([(q-9,12),(q-1,14),(q-1,20),(q-6,20)],'P'); qtri([(q+4,13),(q+10,12),(q+7,20),(q+4,20)],'r'); qtri([(q-1,14),(q+4,13),(q+4,20),(q-1,20)],'f')
if __name__=='__main__': save2('ice',c,G,Q,P,(250,250,255),.06)
