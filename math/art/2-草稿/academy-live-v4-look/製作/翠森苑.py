from ad0 import *
import numpy as np
# 翠森苑室內第三版（2026-12-23 使用者：「開始逐一檢查重畫」）：照原圖 battle/academy-forest/back.png 量過再畫。
#   原圖 x＝845 → 格子 360（大圓窗的中心），倍率 0.34615。光從圓窗照出來：每條樹根靠窗的那一側亮。
P=dict(s='#3b2719',a='#563c28',b='#6f4628',c='#8c5730',d='#a86a39',e='#c27e43',f='#da964a',t='#eeae60',T='#fbcf88',z='#2f4b2e',h='#4f7535',l='#7f9c38',L='#aabd3e',u='#cfdd58',i='#a4cc9e',I='#c9e2b4',w='#fbe4b6',W='#fff7e0',y='#ffd45e',g='#f7a122',j='#c9741e',G='#557d3a',H='#86a550',m='#94796a',M='#6d5650')
WD='sabcdeftT'; GR='zhlLu'; D=math.pi/2
c=S3(c='a')
def hs(a,b=0): return (a*73856093^b*19349663)%997/997
def rnd(v): return int(math.floor(v+.5))
def path(pts,n=26):          # 手量的中心線（x, y, 半寬）→ 平滑曲線
    P2=[pts[0]]+list(pts)+[pts[-1]]; S=[]
    for k in range(len(pts)-1):
        p0,p1,p2,p3=P2[k:k+4]
        for q in range(n):
            u=q/n; f=lambda a,b_,c_,d:.5*((2*b_)+(-a+c_)*u+(2*a-5*b_+4*c_-d)*u*u+(-a+3*b_-3*c_+d)*u**3); S.append([f(p0[m],p1[m],p2[m],p3[m]) for m in (0,1,2)])
    S.append(list(pts[-1])); A=np.array(S); A[:,2]=np.maximum(.8,A[:,2]); return A
def root(pts,dim=0,light=(360,100),grain=3,seed=0,ramp=WD,hi=7,out=True):       # 樹根：圓的、順著彎，靠光那側亮；幾條順著走的木紋
    A=path(pts); M=A[:,2].max()+2; x0,x1=int(max(0,A[:,0].min()-M)),int(min(720,A[:,0].max()+M)); y0,y1=int(max(0,A[:,1].min()-M)),int(min(324,A[:,1].max()+M))
    if x1<=x0 or y1<=y0: return
    X_,Y_=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); D=((X_[...,None]-A[:,0])**2+(Y_[...,None]-A[:,1])**2)/A[:,2]**2; K=D.argmin(-1); Q=np.take_along_axis(D,K[...,None],-1)[...,0]
    d=np.gradient(A[:,:2],axis=0); d/=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]))[:,None]; nx,ny=d[:,1],-d[:,0]; w=A[K,2]; v=((X_-A[K,0])*nx[K]+(Y_-A[K,1])*ny[K])/w
    lx,ly=light[0]-X_,light[1]-Y_; ll=np.maximum(1,np.hypot(lx,ly)); nl=(nx[K]*lx+ny[K]*ly)/ll
    I=v*nl*.82+np.sqrt(np.maximum(0,1-v*v))*.60+.05*np.sin(K*.11+seed)+.04*np.sin(K*.27+v*4+seed*2); rd=random.Random(seed*7+1); gv=[(rd.uniform(-.72,.72),rd.uniform(0,6),rd.uniform(.04,.10),rd.uniform(30,70),rd.uniform(-.1,.35)) for _ in range(grain)]
    for yy in range(y1-y0):
        for xx in range(x1-x0):
            if Q[yy,xx]>1: continue
            i=I[yy,xx]; k=int(K[yy,xx]); V=float(v[yy,xx]); W_=float(w[yy,xx]); t=7 if i>.95 else 6 if i>.80 else 5 if i>.57 else 4 if i>.29 else 3 if i>-.04 else 2; t=min(hi,t)
            for o,ph,am,ln,th in gv:
                dv=(V-(o+am*math.sin(k/ln*6.28+ph)))*W_; on=math.sin(k/ln*2.4+ph*2)>th
                if on and 0<=dv<1 and W_>4: t=max(2,t-1)
            t=max(1,t-dim)
            if out and (1-abs(V))*W_<1.15: t=0 if i<.35 else max(1,t-2)
            c.p(x0+xx,y0+yy,ramp[t])
DK=(0,1,1,0); MD=(0,2,3,1); LT=(2,3,4,3)
def leaf(c,x,y,n,w,ang,R=(1,3,4,2),rib=True,IN=None):         # 一片尖尖的葉子：葉柄在 (x,y)、朝 ang 長 n 格；上半亮、下半暗、中間一條葉脈
    ca,sa=math.cos(ang),math.sin(ang); m=int(n)+2
    for Y_ in range(rnd(y)-m,rnd(y)+m+1):
        for X_ in range(rnd(x)-m,rnd(x)+m+1):
            dx,dy=X_-x,Y_-y; s=(dx*ca+dy*sa)/n; q=-dx*sa+dy*ca
            if not 0<=s<=1 or IN and not IN(X_,Y_): continue
            hw=w/2*math.sin(math.pi*min(1,s**.72))**.9*(1-.10*(int(s*n)%3==0))
            if abs(q)>hw+.15: continue
            up=(q*ca>0) if abs(ca)>.35 else (q*(-sa)>0); e=hw-abs(q)
            c.p(X_,Y_,GR[R[0] if e<.7 and (up or s>.8) else R[3] if rib and abs(q)<.5 and .12<s<.86 else R[1] if up else R[2]])
def bark(L,q='b',q2='c'):       # 樹洞內壁的木片：一大片、上下參差、直的木紋
    for x,y,w,h in L:
        a=b=0
        for i in range(w):
            if i%3==0: a=rnd(hs(x+i,1)*h*.28)+(6 if i<3 or i>w-4 else 0); b=rnd(hs(x+i,2)*h*.34)+(8 if i<3 or i>w-4 else 0)
            for yy in range(y+a,y+h-b): c.p(x+i,yy,q2 if i%6 in (2,3) and y+a+3<yy<y+h-b-3 and hs(x+i//6,yy//13)>.25 else q)
bark([(131,106,20,76),(122,158,34,30),(116,178,20,14),(466,160,14,40),(480,146,20,48),(498,142,20,52),(554,130,20,50),(640,56,20,76),(660,92,18,92),(684,64,20,100),(700,120,18,70),(2,80,18,90),(20,108,20,84),(40,64,18,100),(642,176,26,44),(48,182,28,40),(278,166,16,20),(306,196,26,22),(296,6,20,34),(420,4,24,18),(120,84,14,30),(588,88,8,40)])
# ── 後面一層樹根（暗兩階）
for r in ([(143,112,6),(147,135,10),(148,155,12),(141,171,12),(129,183,8),(119,189,3)],[(509,140,6),(510,160,9),(511,176,10),(518,188,10),(530,198,10),(543,206,7),(558,211,2)],[(246,190,7),(234,207,8),(217,219,7),(204,231,6),(196,238,4)],[(664,-6,9),(676,40,10),(668,90,11),(678,140,12),(664,190,13),(648,240,15)],[(56,-6,9),(44,40,10),(52,90,11),(42,140,12),(56,190,13),(72,240,15)],[(700,60,7),(712,110,9),(704,160,10),(716,205,12),(708,242,14)],[(20,60,7),(8,110,9),(16,160,10),(4,205,12),(12,242,14)],
    [(200,55,3),(186,61,5),(176,73,6),(172,90,6),(178,106,6),(189,118,4)],[(514,55,3),(528,61,5),(541,74,7),(546,90,8),(541,105,6),(531,117,4)],[(194,40,4),(212,45,5),(230,49,5),(248,52,3)],[(150,-5,5),(147,10,6),(140,24,7)],[(486,211,4),(500,217,6),(514,223,6),(526,231,5),(536,238,4)]): root(r,dim=2,seed=int(r[0][0]),grain=2)
# ── 兩邊的 S 形大根
root([(158,46,5),(154,60,9),(152,74,11),(155,88,12),(163,102,12),(172,115,13),(180,128,14),(186,142,16),(186,156,16),(184,168,16),(177,180,16),(166,191,14),(151,200,12),(137,207,11),(124,214,9),(114,226,7),(110,238,6)],dim=0,seed=3,grain=4)
root([(140,208,6),(131,217,7),(129,227,7),(134,238,6)],dim=1,seed=4,grain=1)
root([(571,72,3),(568,84,8),(564,94,11),(557,105,12),(549,116,11),(541,127,11),(535,140,12),(533,152,12),(536,163,12),(543,174,13),(554,184,13),(568,193,12),(584,202,11),(602,212,11),(616,226,10),(622,238,9)],dim=0,seed=5,grain=4)
# ── 柱子之間的拱：從柱頭往兩邊長出去
for r,q in (([(532,-6,8),(546,5,9),(560,16,9),(574,27,9),(590,41,9),(602,58,8),(610,76,6)],1),([(196,-6,7),(182,1,8),(166,9,8),(152,18,9),(138,30,9),(124,46,8),(114,64,6)],1)): root(r,dim=q,seed=int(r[0][0])%19,grain=3,light=(r[len(r)//2][0],160))
# ── 大圓窗左邊：上面繞過來、貼著窗往下、分成兩隻腳
root([(322,-6,7),(314,12,8),(305,28,9),(298,44,9),(290,60,8)],dim=1,seed=11)
root([(256,176,6),(269,189,8),(285,199,8),(301,209,8),(317,218,8),(331,228,7),(346,239,6)],seed=12,grain=3)
root([(284,104,5),(277,118,7),(271,132,8),(268,146,8),(271,160,6)],dim=1,seed=13,grain=1)
root([(224,137,2),(222,154,6),(225,170,10),(224,183,12),(215,196,12),(202,204,11),(188,208,10),(176,213,9),(168,222,9),(167,232,8),(172,240,7)],seed=14,grain=3)
root([(420,-8,8),(403,4,9),(387,13,9),(368,20,8),(350,24,8),(333,33,10),(316,48,11),(301,64,11),(287,80,11),(273,96,12),(261,111,12),(250,125,13),(244,139,14),(244,153,14),(248,167,13),(255,181,12),(264,194,11),(274,207,10),(279,218,10),(272,229,9),(258,240,8)],seed=15,grain=6)
# ── 大圓窗右邊：上面垂下來的 U 形、Y 形的樹幹、往左下掃的大根
root([(378,26,6),(394,38,8),(409,51,9),(420,63,10),(428,77,11),(434,92,13),(438,107,14),(438,122,13),(432,138,10)],dim=0,seed=23,grain=4)
root([(376,19,5),(391,24,8),(405,30,9),(418,34,10),(431,33,10),(443,28,9),(456,21,8),(471,15,7),(490,8,6),(508,2,5)],seed=21,light=(410,90),grain=3)
root([(494,34,3),(486,45,6),(477,56,8),(467,68,9),(458,80,10),(449,93,11),(442,107,12),(438,122,12)],seed=22,grain=3)
root([(458,150,5),(450,163,9),(446,177,10),(447,190,10),(447,202,10),(441,213,9),(429,223,8),(416,232,7),(402,240,6)],seed=24,grain=3)
root([(451,194,8),(463,204,9),(476,213,9),(487,222,8),(496,232,7),(508,241,5)],seed=25,grain=2)
root([(540,118,4),(524,123,7),(508,126,9),(492,129,11),(476,134,12),(460,141,13),(447,150,13),(437,162,12),(431,175,10),(426,188,10),(416,199,10),(403,208,10),(391,217,10),(384,227,11),(381,240,11)],seed=26,grain=6)
# ── 圓窗：窗台一樣的大樹根托著它，木圈平滑、內緣有一圈光
def disc(cx,cy,r0,r1,f):
    for y in range(int(cy-r1)-1,int(cy+r1)+2):
        for x in range(int(cx-r1)-1,int(cx+r1)+2):
            dx,dy=x+.5-cx,y+.5-cy; d=math.hypot(dx,dy)
            if r0<=d<r1: q=f(dx,dy,d); c.p(x,y,q) if q else None
def cradle(cx,cy,R,B):         # 托著窗的大根：下面最厚，往兩邊上去變細
    def f(dx,dy,d):
        a=math.atan2(dy,dx); th=R+3+B*max(0,math.sin(a)*.92+.30)**1.25*(1 if dx>0 else .94)
        if a<-.25 and a>-2.9 or d>th: return None
        v=(d-R)/(th-R); q=0 if th-d<1.1 else 7 if v<.10 and dy>20 else 6 if v<.34 else 5 if v<.56 else 4 if v<.80 else 3
        if abs(math.sin(d*.9+a*3))<.10 and .3<v<.9: q-=1
        return WD[max(0,q)]
    disc(cx,cy,R,R+B*1.6+6,f)
cradle(360,103,62,16)
def ring(cx,cy,G,R,w):       # 木圈：外圈暗線、上下受光不同、內緣亮
    def f(dx,dy,d):
        v=(dx*-.35+dy*-.85)/max(1,d); k=(d-G)/(R-G)
        if d>=R-1.4 or d<G+w*.22: return 's'
        if d<G+w*.36: return 'T' if v<.25 else 't' if v<.7 else 'f'          # 內緣：從窗外照進來的光
        q=5 if v<.35 else 4
        if k<.52: q+=1
        if k>.88: q-=1
        if abs(math.sin(math.atan2(dy,dx)*5+d*.55))<.09 and .5<k<.92: q-=1
        return WD[q]
    disc(cx,cy,G,R,f)
def view(cx,cy,R,L,C):          # 窗外：薄荷綠的天、奶油色的光、一叢一叢的葉子
    IN=lambda x,y: math.hypot(x+.5-cx,y+.5-cy)<=R
    for y in range(int(cy-R)-1,int(cy+R)+2):
        for x in range(int(cx-R)-1,int(cx+R)+2):
            if IN(x,y): c.tag=1; c.p(x,y,'I' if (y-cy)<R*.30+3*math.sin(x/7) else 'i')
    for x,y,rx,ry in C:
        for v in range(-ry,ry+1):
            w=rnd(rx*math.sqrt(max(0,1-(v/ry)**2))*(1+.18*math.sin(v*1.7+x))); [c.p(x+i+cx,y+v+cy,'w') for i in range(-w,w+1) if IN(x+i+cx,y+v+cy)]
    c.tag=2; c.grp+=1
    for x,y,rx,ry,sd in L: foliage(cx+x,cy+y,rx,ry,sd,IN)
    c.tag=0; c.grp=0
FD=(0,1,1,1); FM=(1,2,2,1); FL=(2,3,3,2)
def foliage(cx,cy,rx,ry,sd,IN=None):         # 窗外的樹叢：大葉子從後往前疊，後面深、受光那邊黃綠
    rd=random.Random(sd)
    for lv,(Q,n,z) in enumerate(((FD,int(rx*ry/16)+6,11),(FM,int(rx*ry/26)+4,10),(FL,int(rx*ry/46)+2,8.5))):
        for k in range(n):
            a=rd.uniform(0,6.283); q=math.sqrt(rd.random())*(1 if lv==0 else .86); x,y=cx+rx*q*math.cos(a)*.92-(lv*1.2),cy+ry*q*math.sin(a)*.92-(lv*2.2)
            leaf(c,x,y-z*.4,z,z*.72,D+rd.uniform(-.9,.9),Q,lv<2,IN)
ring(360,103,51,63,12); view(360,103,51.5,[(-24,-26,20,17,3),(-36,-8,9,10,4),(32,-26,16,16,5),(42,-10,10,16,6),(-32,30,20,18,7),(-14,42,18,9,8),(30,34,20,16,9),(16,44,14,8,10)],[(-8,-34,7,9),(-2,-12,9,6),(16,-32,11,12),(24,-16,9,7),(36,14,7,7),(-34,8,7,4),(-20,16,11,5),(24,18,11,9),(-6,26,7,6),(10,30,7,8)])
def bars(cx,cy,R,w,hub,k):           # 十字窗格和中間的小圓窗
    IN=lambda x,y: math.hypot(x+.5-cx,y+.5-cy)<=R+1
    for v in range(-int(R)-1,int(R)+2):
        for i in range(-w,w+1):
            q='s' if abs(i)==w else 'c' if i<w*.3 else 'b'
            if IN(cx+i,cy+v): c.p(cx+i,cy+v,q)
        for i in range(-w,w+1):
            q='s' if abs(i)==w else 'c' if i<w*.3 else 'b'
            if IN(cx+v,cy+i): c.p(cx+v,cy+i,q)
    if hub:
        disc(cx+.5,cy+.5,0,hub+7,lambda dx,dy,d: 's' if d>hub+5.6 else 'd' if d>hub+1.2 and dy<0 else 'c' if d>hub+1.2 else 's' if d>hub else None)
        for y in range(-12,13):
            for x in range(-12,13):
                if math.hypot(x,y)<=hub: c.tag=1; c.p(cx+x,cy+y,'w' if x<-2 and 1<y<6 else 'I' if y<4 else 'i'); c.tag=0
    else: c.r(cx-4,cy-4,9,9,'s'); c.r(cx-3,cy-3,7,7,'d'); c.r(cx-2,cy-2,5,5,'t'); c.r(cx-2,cy+2,5,1,'f'); c.r(cx+2,cy-2,1,5,'f')
bars(360,103,51,3,10,1)
for cx in (212,505):
    ring(cx,92,23,34,10); s=1 if cx<360 else -1
    view(cx,92,23.5,[(-10,-12,9,8,20+s),(9,-12,8,8,22+s),(-11,11,9,9,24+s),(12,12,8,8,26+s)],[(-2,-6,4,5),(5,-3,5,4),(6,6,6,4),(-3,14,4,4)]); bars(cx,92,23,2,0,1)
# ── 地板：前面一條橫樑、長長的木板；窗戶照下來的光斑一大片一大片
c.r(0,238,720,1,'s'); c.r(0,239,720,1,'t'); c.r(0,240,720,3,'e'); c.r(0,243,720,1,'d'); c.r(0,244,720,2,'s')
for k,(y,h,sh) in enumerate(((246,9,0),(255,8,1),(263,9,0),(272,9,1),(281,11,0),(292,12,1),(304,20,0))):
    xs=((-30,96,236,330,452,590),(-70,40,176,318,420,540,668),(-20,140,262,392,500,640),(-60,80,210,350,470,610),(-10,150,300,440,580),(-80,70,220,380,520,660),(0,180,360,540))[k]
    for n,x in enumerate(xs):
        x1=xs[n+1] if n+1<len(xs) else 760; t=(5,4,5,5,4,5,4)[(n*2+k*3)%7]
        for j in range(h):
            for xx in range(max(0,x),min(720,x1)): c.p(xx,y+j,WD[0 if j==h-1 or xx==x and j>1 else t+1 if j==0 else t-1 if j==h-2 else t])
        rd=random.Random(k*17+n)
        for q in range((x1-x)//30):
            a,b,w=rd.randint(x+5,max(x+6,x1-34)),rd.randint(2,h-4),rd.randint(12,34); [c.p(a+i,y+b+(1 if i>w*.6 else 0),WD[t-1]) for i in range(w) if a+i<x1-2]
PATCH=[(125,262,70,1),(150,256,58,1),(168,250,30,1),(156,268,96,1),(208,274,40,1),(238,257,62,0),(252,263,30,0),(368,250,34,1),(352,256,74,1),(346,262,66,1),(366,268,26,1),(420,256,40,1),(452,263,60,1),(470,269,34,1),(560,255,40,0),(20,258,50,0),(664,262,46,0)]
c.tag=5
for x,y,w,b in PATCH:
    for j in range(7):
        a=x+rnd(abs(j-3)*(3+hs(x,j)*5)); e=x+w-rnd(abs(j-3)*(4+hs(x,j+9)*6))
        for xx in range(a,e):
            if c.at(xx,y+j) in 'defc': c.p(xx,y+j,'T' if b or 1<j<5 else 't')
c.tag=0
# ── 木柱：左暗、中間亮、一條溝、右邊一道最亮的邊；上面接拱、下面兩層底座
def column(x):
    A=[(0,'s'),(1,'c'),(3,'d'),(8,'e'),(13,'f'),(25,'e'),(26,'c'),(28,'d'),(30,'t'),(34,'f'),(35,'s')]
    for i in range(36):
        q=[b for a,b in A if a<=i][-1]
        for y in range(18,224):
            k=q
            if q=='f' and i<13+(0 if y<190 else (y-186)//8): k='e'
            if q=='f' and y<96 and i<13+(96-y)//3: k='e'
            if y<58 and k not in 's': k=WD[max(1,WD.index(k)-(2 if y<44 else 1))]
            if q in 'ef' and abs(math.sin(i*1.9+y*.035+x))<.05 and i not in (13,25): k='d' if q=='e' else 'e'
            c.p(x-18+i,y,k)
    for y,w,h in ((222,44,12),(234,54,13)):
        for j in range(h):
            for i in range(w): u=i/w; c.p(x-w//2+i,y+j,'s' if j in (0,h-1) or i in (0,w-1) else ('T' if u>.3 else 't') if j<4 else 'd' if u<.28 or j>h-4 else 'e')
for x in (98,622): column(x)
for r in ([(478,27,3),(496,25,6),(518,26,8),(540,26,9),(558,29,10),(574,38,12),(588,51,12),(599,67,10),(605,84,7),(607,104,3)],[(238,28,3),(222,26,5),(206,25,7),(186,24,8),(166,25,9),(148,29,12),(133,39,14),(122,53,12),(115,69,10),(112,86,7),(111,104,3)],[(724,6,9),(700,12,9),(680,22,10),(662,36,12),(649,51,12),(641,67,10),(637,84,7),(636,104,3)],[(-4,6,9),(20,12,9),(40,22,10),(58,36,12),(71,51,12),(79,67,10),(83,84,7),(84,104,3)]): root(r,seed=int(abs(r[0][0]))%19,grain=3,light=(r[len(r)//2][0]+(-40 if r[0][0] in (478,) else 40 if r[0][0]==238 else 0),170))
# ══ 葉子、花、花燈 ══
def ivy(c,x,y,n,R=(1,3,4,2),turn=0):        # 三裂的常春藤葉：中間一片大、兩邊各一片小
    for a,k in ((math.pi/2+turn+1.05,.72),(math.pi/2+turn-1.05,.72),(math.pi/2+turn,1.0)): leaf(c,x,y,n*k,n*.74*k,a,R)
FLW="""
......WWWWW......
.....WWWWWWW.....
.....WWWWWWw.....
..ww..WWwWw..ww..
.WWWWwWWwWwWWWWw.
WWWWWWwgggwWWWWWw
WWWWWwgyyggwWWWWw
WWWWwwgyyggwwWWWw
.WWWWwggggjwWWWw.
..wwwwwgjjwwwww..
...WWWWwwwWWWw...
..WWWWWw.WWWWWw..
..WWWWw...WWWWw..
...www.....www...
"""
FLS="""
...WWW...
...WWw...
WWwWwwWWw
WWWgggWWw
WWwgyjwWw
.wwgjjww.
.WWWwWWw.
.WWw.WWw.
..w...w..
"""
def flw(c,x,y,big=True):
    S=(FLW if big else FLS).strip('\n').split('\n')
    for j,l in enumerate(S):
        for i,q in enumerate(l):
            if q!='.':
                if c.at(x+i,y+j+1) in 'zhlLu' and (j+1>=len(S) or i>=len(S[j+1]) or S[j+1][i]=='.'): c.p(x+i,y+j+1,'z')
    for j,l in enumerate(S):
        for i,q in enumerate(l):
            if q!='.': c.p(x+i,y+j,q)
def spray(c,x0,y0,x1,y1,n,sz,sd=0,bend=6,R=(DK,MD,LT)):        # 一枝葉：沿著一條彎線，兩邊一片一片往外長，後面暗、前面亮
    rd=random.Random(sd); a0=math.atan2(y1-y0,x1-x0)
    for lv,Q in enumerate(R):
        for k in range(n):
            u=(k+.5*(lv==1))/n; x=x0+(x1-x0)*u-math.sin(a0)*bend*math.sin(math.pi*u); y=y0+(y1-y0)*u+math.cos(a0)*bend*math.sin(math.pi*u); s=1 if (k+lv)%2 else -1; z=sz*(1.05-.45*u)*(1.12 if lv==0 else 1 if lv==1 else .84)
            leaf(c,x,y+(2-lv),z,z*.56,a0+s*(1.0-.35*u)+rd.uniform(-.16,.16),Q)
    leaf(c,x1,y1,sz*.7,sz*.4,a0,R[-1])
def bush(x,w,n,sz,sd):          # 貼著地板往上張開的一叢
    c.tag=7; c.grp+=1; rd=random.Random(sd); S=[r[:] for r in c.g[238:252]]; M=[r[:] for r in c.m[238:252]]
    for lv,Q in enumerate((DK,DK,MD,LT)):
        m=n if lv<3 else n-1
        for k in range(m):
            u=(k+.5)/m*2-1; leaf(c,x+u*w*.30,242-(lv>2)*1.5,sz*(1.16-.14*lv-.10*abs(u))*(1 if (k+lv)%2 else .84),sz*(.50-.02*lv),-D+u*(1.32-.14*lv)+rd.uniform(-.16,.16),Q)
    c.g[238:252]=S; c.m[238:252]=M; c.tag=0
def tuft(x0,y0,x1,y1,n,sz,sd,bend=6): c.tag=7; c.grp+=1; spray(c,x0,y0,x1,y1,n,sz,sd,bend); c.tag=0
tuft(262,152,298,172,6,17,1,-4); tuft(268,166,300,184,5,16,2,2); tuft(288,178,326,198,8,13,3,-3)      # 大圓窗左下那一大叢
tuft(412,178,384,204,7,14,4,3); tuft(466,192,506,212,8,13,5,-3); tuft(436,136,462,118,5,14,6,3)
for x,w,n,sz,sd in ((236,30,5,20,7),(256,22,4,17,71),(300,28,5,17,8),(404,24,4,16,9),(424,26,5,22,91),(452,30,5,16,10),(150,28,5,21,12),(546,30,5,22,13),(570,24,4,19,14),(36,28,5,18,15),(58,26,5,21,16),(656,28,5,20,17),(680,24,4,17,18),(712,20,4,17,19),(8,22,4,17,20)): bush(x,w,n,sz,sd)
tuft(160,190,126,202,7,13,11,2)
c.tag=7
for x,y,b in ((271,149,1),(285,163,1),(404,172,1),(446,113,1),(233,217,1),(136,180,1),(546,215,1),(314,127,0),(538,224,0),(568,226,0),(476,194,0),(50,218,1),(654,218,1)): c.grp+=1; flw(c,x,y,bool(b))
for x,y,n,t in ((214,196,13,.3),(276,97,13,-.2),(418,49,12,.1),(176,155,13,.5),(544,158,13,-.5),(425,152,11,.4),(422,168,11,.2)): c.grp+=1; ivy(c,x,y,n,LT if x not in (418,) else MD,t)
c.tag=0
# ── 會搖的一層：樹冠、垂藤、花燈
BK=c; c=LF=S3(c='.')
def bunch(x,y,L):      # 樹冠一叢：後面深色、前面黃綠的大葉往下垂
    c.tag=2; c.grp+=1; c.av=0
    for dx,dy,n,a,q in L: leaf(c,x+dx,y+dy,n,n*.72,a,(DK,MD,LT)[q])
D=math.pi/2
CAN=[(-15,-7,15,D+.62,0),(-5,-8,16,D+.16,0),(6,-8,16,D-.16,0),(16,-7,15,D-.62,0),(-19,-5,13,D+.95,0),(20,-5,13,D-.95,0),(-10,-5,15,D+.34,1),(11,-5,15,D-.34,1),(0,-6,16,D+.02,1),(-16,-4,13,D+.72,2),(-5,-4,15,D+.16,2),(7,-4,15,D-.18,2),(17,-4,13,D-.7,2)]
def can(x,y,k,seed=0): bunch(x,y,[(dx*k,dy,n*k*(.94+.14*hs(i,seed)),a+.22*(hs(i,seed+3)-.5),q) for i,(dx,dy,n,a,q) in enumerate(CAN)])
for x,y,k,s in ((80,5,1.05,1),(112,3,1,17),(150,-2,.8,2),(196,1,1,3),(222,-4,.8,18),(254,6,1.1,4),(286,2,1,5),(326,4,1.05,6),(360,-2,.9,7),(438,6,1.1,8),(464,1,.9,19),(488,6,1.05,9),(514,1,.9,10),(548,-3,.8,20),(604,5,1.05,12),(638,3,1,21),(674,-1,.95,13),(704,4,1,14),(12,2,1,15),(46,4,.95,16)): can(x,y,k,s)
def vine(x,y,n,sd,lamp=0,step=7,tag=1):         # 垂藤：一節一對葉；下面可以吊一盞花燈
    c.tag=tag; c.grp+=1; sw=lambda k: math.sin(k*.8+sd)*1.6
    for k in range(n):
        a=x+sw(k); b=x+sw(k+1); y0=y+k*step; c.av=min(255,k*step)
        for j in range(step): c.p(rnd(a+(b-a)*j/step),y0+j,'L'); c.p(rnd(a+(b-a)*j/step)+1,y0+j,'l') if j%3==0 else None
        s=1 if (k+sd)%2 else -1; leaf(c,a+(1 if s>0 else 0),y0+3,9,6.2,0.45 if s>0 else math.pi-.45,LT); 
        if k%2==0: leaf(c,a+(0 if s>0 else 1),y0+5,8,5.6,math.pi-.6 if s>0 else .6,MD if k%4==2 else LT)
    c.av=min(255,n*step)
    if not lamp: leaf(c,x+sw(n),y+n*step,11,8,D,LT); leaf(c,x+sw(n),y+n*step,8,5.5,D+.95,MD); leaf(c,x+sw(n),y+n*step,8,5.5,D-.95,MD)
    else: LAMPS.append((rnd(x+sw(n))-12,y+n*step-1,n*step,c.grp)); lampat(c,rnd(x+sw(n))-12,y+n*step-1)
LAMPS=[]
HALF="""
..........zzh
.........zhll
.......jggggg
.....jgggyyyy
....jggyyyyyy
...jggwwggyyy
...jgwWWwggyy
..jggWWWWwggg
..jgwWWWWwggw
.jggWWWWWwgwW
.jgwWWWWwggWW
jggWWWWWwgwWW
jgwWWWWWggWWW
jgwWWWWwggWWW
jggwWWWwgwWWW
.jggwWwggwWWW
..jgggggjgWWW
...jjjj.jgwWW
.........gwWW
.........jgww
..........jgg
"""
def lampat(c,x,y):
    for j,l in enumerate(HALF.strip('\n').split('\n')):
        r=l+l[-2::-1]
        for i,q in enumerate(r):
            if q!='.': c.p(x+i,y+j,q if i<13 or q!='g' else 'g')
vine(258,12,6,1,1,tag=3); vine(286,12,2,2,1,tag=3); vine(456,12,4,3,1,tag=3); vine(556,30,5,4); vine(492,16,4,5); vine(178,28,3,6); vine(168,30,2,3); vine(188,29,2,8)
vine(104,20,8,7); vine(616,20,8,2); vine(330,12,1,4); vine(380,10,2,5); vine(434,10,2,9); vine(516,12,2,1); vine(678,14,6,3,1,tag=3); vine(700,12,4,6); vine(32,12,5,2,1,tag=3); vine(56,14,3,5); vine(20,12,3,8)
vine(222,10,0,3,1,tag=3)
# 柱子上捲捲的掛燈架
def hook(x,y,s):
    L=[(0,0),(0,-6),(-2,-10),(0,-13),(4,-14),(8,-12),(9,-7),(11,-2),(13,3),(16,6),(19,5),(20,1),(17,-1),(15,1)]; A=path([(x+s*a,y+b,1) for a,b in L],8)
    for q,w in (('s',2.4),('f',1.2)):
        for a,b,_ in A:
            for j in range(-3,4):
                for i in range(-3,4):
                    if i*i+j*j<=w*w: BK.p(rnd(a)+i,rnd(b)+j,q)
    for a,b,_ in A: BK.p(rnd(a)-1,rnd(b)-1,'T')
for x,s in ((86,1),(634,-1)): hook(x,112,s); c.tag=3; c.grp+=1; c.av=6; LAMPS.append((x-12,112,6,c.grp)); lampat(c,x-12,112); leaf(c,x-s*2,108,9,6,math.pi if s>0 else 0,LT)
print('LAMPS',LAMPS)
def sprite(n,w,a,R):
    q=S3(26,26,'.'); 
    for i in range(26):
        for j in range(26): q.g[j][i]='.'
    leaf(q,13-math.cos(a)*n/2,13-math.sin(a)*n/2,n,w,a,R); rows=[''.join(r) for r in q.g if any(v!='.' for v in r)]; x0=min(r.index(next(v for v in r if v!='.')) for r in rows); x1=max(max(i for i,v in enumerate(r) if v!='.') for r in rows); return [r[x0:x1+1] for r in rows]
import json; json.dump([sprite(9,6.4,a,LT) for a in (D+.7,.35,D-.9,math.pi-.2)],open('leaf-sprites.json','w'))
c=BK
# ══ 地面：照 ground.png——木板、綠地毯、苔蘚上的大雛菊；樑下面看得到樹根、石頭、常春藤 ══
G=S3(c='.'); G.r(0,271,720,1,'s')
for k,(yy,h) in enumerate(((272,9),(281,12))):
    for n,x in enumerate(range(-40-k*50,740,104)):
        q=(6,5,6,6,5)[(n+k*2)%5]
        for j in range(h):
            for xx in range(max(0,x),min(720,x+104)): G.p(xx,yy+j,WD[0 if xx==x or j==h-1 else 7 if j==0 or xx==x+1 else q-1 if j>=h-3 else q])
        rd=random.Random(n*7+k)
        for z in range(4): a,b,w=x+rd.randint(6,70),rd.randint(2,h-4),rd.randint(12,30); [G.p(a+i,yy+b+(1 if i>w*.6 else 0),WD[q-1]) for i in range(w) if a+i<x+101]
def rug(x):          # 綠地毯：深綠邊、淺綠底、奶油色的框和菱形、兩邊流蘇
    for k in range(20):
        o=rnd((19-k)*.55); y=272+k; L_=x+o; R_=x+150-o
        for i in range(7): G.p(L_-1-i,y,'s' if k%4==3 else 'W' if i<5 else 'w'); G.p(R_+i,y,'s' if k%4==3 else 'W' if i<5 else 'w')
        G.r(L_,y,R_-L_,1,'G')
        if 2<=k<=17: G.r(L_+5,y,R_-L_-10,1,'w' if k in (2,17) else 'H'); G.r(L_+5,y,2,1,'w'); G.r(R_-7,y,2,1,'w')
    for k in range(-30,31):
        for a in (rnd((30-abs(k))*.22),): 
            for d in (0,1): G.p(x+75+k,281-a+d,'w'); G.p(x+75+k,281+a+d,'w')
    for a,b in ((26,276),(121,276),(22,286),(125,286)): G.st('.w.\nwww\n.w.',x+a,b)
for x in (50,410): rug(x)
def moss(x,w,h,sd,fl=()):        # 苔蘚小丘：一層一層小葉子堆起來，上面亮、下面暗
    rd=random.Random(sd); top=lambda u: h*(1-abs(u)**2.2)*(1+.10*math.sin(u*9+sd))
    for lv,(Q,z) in enumerate(((DK,9),(DK,8),(MD,8),(LT,7))):
        for k in range(int(w*(.62 if lv<2 else .5))):
            u=rd.uniform(-1,1)*(1 if lv<2 else .90); H_=top(u); y=rd.uniform(.04,(1,.9,.95,1)[lv])*H_ if lv<3 else rd.uniform(.45,1)*H_; leaf(G,x+u*w/2,293-y,z,z*.62,-D+u*1.1+rd.uniform(-.5,.5),Q,False,lambda X_,Y_: Y_<294)
    for a,b,big in fl: flw(G,x+a,b,big)
moss(252,50,15,1,((-14,272,1),(8,280,0))); moss(612,50,15,2,((-14,272,1),(8,280,0))); moss(382,30,9,3); moss(16,44,13,4,((-10,274,1),)); moss(680,26,8,5)
G.r(0,293,720,1,'s'); G.r(0,294,720,1,'T'); G.r(0,295,720,2,'f'); G.r(0,297,720,2,'e'); G.r(0,299,720,2,'d'); G.r(0,301,720,1,'s')
G.r(0,302,720,22,'b'); BK=c; c=G        # 樑下面：泥土、樹根、石頭
for x in range(0,720,13):          # 泥土：幾條長短不一的土紋
    y=305+rnd(hs(x,3)*15); c.r(x,y,6+rnd(hs(x,4)*9),1,'a'); c.r(x+5,y+3,5+rnd(hs(x,5)*6),1,'c' if hs(x,6)>.6 else 'a')
c.r(0,302,720,2,'a'); BEAM=[r[:] for r in c.g[293:302]]
for x in range(-60,760,180):
    root([(x+20,300,5),(x+34,308,5),(x+42,316,6),(x+30,326,6)],seed=x%13,grain=1,light=(x+60,290)); root([(x+66,300,5),(x+54,309,5),(x+42,316,5),(x+58,327,6)],seed=x%11,grain=1,light=(x+60,290)); root([(x+112,300,5),(x+122,309,6),(x+110,318,7),(x+94,327,7)],seed=x%7,grain=1,light=(x+60,290)); root([(x+146,300,6),(x+138,311,7),(x+142,326,8)],seed=x%5+1,grain=1,light=(x+60,290))
    for a,b,r in ((78,314,4),(88,318,5),(166,316,5),(8,317,4)):
        for yy in range(-r,r+1):
            for xx in range(-r-1,r+2):
                d=math.hypot(xx*.86,yy)
                if d<=r+.2: c.p(x+a+xx,b+yy,'s' if d>r-.8 else 'm' if xx+yy*1.4<0 else 'M')
    for a,n,q in ((4,9,.2),(14,8,-.3),(92,9,.1),(102,8,-.4),(172,8,.3)): ivy(c,x+a,302+(a%5),n,LT if a%2==0 else MD,q)
c.g[293:302]=BEAM
for x in range(30,720,90):         # 樑上的木墩
    for j in range(11):
        for i in range(34): c.p(x+i,292+j,WD[0 if j in (0,10) or i in (0,33) else 8 if j==1 else (7 if i<12 else 6 if i<25 else 5)-(0 if j<5 else 1 if j<8 else 2)])
    for j in range(21):
        for i in range(24): c.p(x+5+i,303+j,WD[0 if i in (0,23) else (5 if i<9 else 4 if i<17 else 3)-(1 if j<3 else 0)])
    ivy(c,x+17,305,11,LT,0)
for k,x in enumerate(range(6,720,60)):
    for lv,Q in enumerate((DK,MD,LT)):
        for q in range(5): u=(q-2)/2; leaf(c,x+u*8,327,(12-lv*1.5)*(1-.15*abs(u)),6.5,-D+u*1.15+.1*lv,Q)
c=BK
# ══ 教具：照 mid.png 的樹樁日晷——厚木桌面、放射狀金線、常春藤雕飾 ══
Q=O3(120,98); q=60
def ct(u,b=0): return WD[max(1,min(8,(6 if u<-.86 else 7 if u<-.52 else 6 if u<-.14 else 5 if u<.34 else 4 if u<.72 else 3)+b))]
for y in range(60,97):         # 樹樁：中間收、下面張開成樹根
    h=39-3.2*math.sin(math.pi*min(1,(y-60)/26))+(max(0,y-80)**1.55)*.17
    for x in range(int(q-h),int(q+h)+1): Q.p(x,y,ct((x+.5-q)/h,-1 if y<64 else 0))
rd=random.Random(9)
for k in range(24):
    a,b,h=rd.uniform(-.92,.92),rd.randint(62,78),rd.randint(12,30)
    for j in range(h):
        y=b+j; H_=39-3.2*math.sin(math.pi*min(1,(y-60)/26))+(max(0,y-80)**1.55)*.17; x=rnd(q+a*H_+math.sin(j/7+k)*1.1)
        if y<97 and Q.at(x,y) in WD: Q.p(x,y,WD[max(2,WD.index(Q.at(x,y))-2)]); Q.p(x+1,y,WD[min(7,WD.index(Q.at(x+1,y))+1)]) if k%3==0 and Q.at(x+1,y) in WD else None
for a in (-30,-9,14,33):       # 樹根之間的凹處
    for j in range(8):
        for i in range(-j//2,j//2+1): Q.p(q+a+i,89+j,'b')
for k in range(11): Q.el(q,61-k*.9,56-(k==0)-(k>8)*1.2,8.6,lambda x,y: ct((x+.5-q)/56,-2 if k<3 else -1 if k<5 else 0))       # 厚木桌面
Q.el(q,51,54.5,7.8,'d'); Q.el(q,50.6,53,7.2,'f'); Q.el(q,50.4,48,6.2,'e')
for k in range(7): Q.el(q,46-k,38.5,13.2,lambda x,y: WD[2] if k==0 else ct((x+.5-q)/38.5,-1 if k<3 else 0))      # 石盤的厚度
Q.el(q,39.5,38.5,13.2,'c'); Q.el(q,39.2,37.4,12.5,lambda x,y:'W' if x<q+4 else 'w'); Q.tag=1; Q.el(q,39.2,34,11.2,lambda x,y:'W' if x+y*2<q+62 else 'w')
for k in range(16):          # 放射狀的刻線
    an=k*math.pi/8+.0001; ca,sa=math.cos(an),math.sin(an)
    for s in range(30 if k%2==0 else 44,93,2):
        x,y=q+34*s/100*ca,39.2+11.2*s/100*sa; Q.p(rnd(x-.5),rnd(y-.5),'g' if k%2==0 else 'f')
        if k%4==0: Q.p(rnd(x-.5)+(0 if abs(ca)>.5 else 1),rnd(y-.5)+(1 if abs(ca)>.5 else 0),'j')
Q.tag=0
for a in range(0,360,2): x,y=q+34*math.cos(math.radians(a)),39.2+11.2*math.sin(math.radians(a)); Q.p(rnd(x-.5),rnd(y-.5),'t')
def qleaf(x,y,n,w,a,R): leaf(Q,x,y,n,w,a,R)
for x,y,n,w,a,R in ((14,49,13,8,2.7,DK),(20,48,13,8,2.2,MD),(13,51,12,8,3.3,MD),(20,51,12,7,1.9,LT),(10,50,10,7,2.6,LT),(106,49,13,8,.44,DK),(100,48,13,8,.94,MD),(107,51,12,8,-.16,MD),(100,51,12,7,1.24,LT),(110,50,10,7,.54,LT)): qleaf(x,y,n,w,a,R)      # 桌面兩端垂下來的葉子
for x,s in ((26,1),(95,-1)):       # 樹樁兩邊的常春藤
    for k,(a,b,n,R) in enumerate(((-6,95,14,DK),(4,96,13,DK),(-10,96,12,MD),(0,97,14,MD),(8,97,11,MD),(-5,97,11,LT),(5,98,11,LT),(-12,98,10,LT))): qleaf(x+s*a,b,n,n*.62,-D+s*(a*.09),R)
    for k in range(4): qleaf(x+s*(10-k*3),88-k*7,8,5.4,-D+s*(.9 if k%2 else -.9),MD if k%2 else LT)
ivy(Q,q,66,21,(0,2,3,1),0); ivy(Q,q,67,18,LT,0)          # 正面的常春藤雕飾
if __name__=='__main__': save2('forest',c,G,Q,P,(250,228,176),.07,None,LF)
