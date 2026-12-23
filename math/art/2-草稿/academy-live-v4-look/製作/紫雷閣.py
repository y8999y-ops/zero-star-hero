from ad0 import *
import skc
# 紫雷閣室內第三版（2026-12-23 使用者：「開始逐一檢查重畫」）：照原圖 battle/academy-thunder/back.png 量過再畫（原圖 x＝832 → 格子 360，倍率 0.34615）。
#   環、金球、小行星、星星、閃電、欄杆上的地球儀由遊戲畫（會動），所以這裡只有軸心。
P=dict(s='#171a5e',a='#1c2779',b='#272f8b',c='#33389c',d='#433fab',k='#4b40a6',m='#6250b8',n='#7b62c6',o='#9074d2',p='#ab90e0',q='#cfb9f3',u='#5a42b2',v='#7347c2',w='#8d53d3',x='#b57ce5',A='#59303f',B='#93504c',C='#c97565',D='#e39b69',E='#f9cf93',y='#ffe389',g='#f3b84a',W='#fffbe0')
ST='skmnopq'; BZ='ABCDE'
def rnd(v): return int(math.floor(v+.5))
def hs(a,b=0): return (a*73856093^b*19349663)%997/997
def cat(a,v):
    k=min(len(a)-2,max(0,int(v))); u=v-k; p0,p1,p2,p3=a[max(0,k-1)],a[k],a[k+1],a[min(len(a)-1,k+2)]; return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3)
def curve(L,n=30): xs=[q[0] for q in L]; ys=[q[1] for q in L]; return [(cat(xs,i/n),cat(ys,i/n)) for i in range((len(L)-1)*n+1)]
c=S3(c='a')
# ── 夜空：越靠近地平線越亮，四階，交界慢慢起伏
c.tag=1
for y in range(0,220):
    for x in range(720):
        h=y+6*math.sin(x*math.pi*2/240)+3*math.sin(x*math.pi*2/90+1); c.p(x,y,'a' if h<64 else 'b' if h<116 else 'c' if h<166 else 'd')
for k in range(150): x,y=rnd(hs(k,1)*719),rnd(hs(k,2)**1.2*150); c.p(x,y,'W' if k%5==0 else 'q' if k%2 else 'p')
c.tag=0
# ── 紫色的夜雲：扁扁的一片一片，上緣亮
CL=dict(大=([(16,6,16,7),(38,14,18,12),(60,24,18,14),(80,18,16,12),(98,10,16,9),(116,5,14,6),(48,8,22,9),(78,7,22,8)],134,44),長=([(12,4,13,5),(30,9,14,8),(48,14,15,10),(66,10,14,8),(84,16,15,10),(102,9,14,7),(120,5,13,6),(136,3,10,4)],150,30),中=([(12,5,13,6),(28,12,14,10),(44,17,14,11),(60,10,14,8),(74,5,12,6)],90,32),條=([(16,2,18,3),(40,3,18,4),(64,2,18,3)],84,8))
def cloud(n,x,b,m,flip=False):
    L_,W_,H_=CL[n]; T=skc.cloud([(a,q,r,t) for a,q,r,t in L_],W_,H_+8,H_+2,()); T=T[:,::-1] if flip else T; c.tag=2
    for yy in range(T.shape[0]):
        for xx in range(T.shape[1]):
            v=T[yy,xx]; y=b-T.shape[0]+yy+4
            if v and 0<=y<218: c.p((x+xx)%720,y,m[0] if v==1 or v==2 and yy<T.shape[0]*.36 else m[1] if v==2 else m[2])
    c.tag=0
for n,x,b,m,f in (('長',100,186,'vuu',0),('長',300,190,'vuu',1),('長',470,186,'vuu',0),('長',640,188,'vuu',1),('大',118,160,'wvu',0),('中',330,182,'wvu',0),('大',430,176,'wvu',1),('大',520,138,'wvu',0),('中',246,196,'wvu',1),('大',640,166,'wvu',1),('中',36,176,'wvu',0),('條',205,166,'wvv',0),('條',396,188,'wvv',0),('長',150,206,'wvu',1),('長',330,212,'wvu',0),('長',500,206,'wvu',0),('大',20,214,'vuu',0),('大',610,214,'vuu',1),('長',220,218,'vuu',0),('長',400,220,'vuu',1)): cloud(n,x,b,m,bool(f))
# ── 圓頂的骨：寬寬的帶子，下緣一條暗線；上半顏色深、下半亮
def along(L,v):          # 沿著手量的點內插：L＝[(自變數, 值)]
    if v<=L[0][0]: return L[0][1]
    for (a,p0),(b_,p1) in zip(L,L[1:]):
        if a<=v<=b_:
            k=L.index((a,p0)); q=L[k-1] if k else (2*a-b_,2*p0-p1); r=L[k+2] if k+2<len(L) else (2*b_-a,2*p1-p0); u=(v-a)/(b_-a); m0=(p1-q[1])/(b_-q[0])*(b_-a); m1=(r[1]-p0)/(r[0]-a)*(b_-a)
            return (2*u**3-3*u*u+1)*p0+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*p1+(u**3-u*u)*m1
    return L[-1][1]
def rib(L,w,vert):
    if vert:
        M=[(y,x) for x,y in L]
        for y in range(max(0,int(M[0][0])),216):
            x0=rnd(along(M,y+.5)-w/2); W_=rnd(w)
            for j in range(W_+1):
                e=j in (0,W_); q=('a' if y<130 else 's') if e else 'k' if y<96 else 'm'; c.p(x0+j,y,q); c.p(719-x0-j,y,q)
    else:
        for x in range(max(0,int(L[0][0])),min(361,int(L[-1][0])+1)):
            y0=rnd(along(L,x+.5)); W_=rnd(w)
            for j in range(W_+1):
                Y_=y0+j; q=('a' if Y_<130 else 's') if j==W_ else ('m' if Y_<96 else 'n') if j==0 else 'k' if Y_<96 else 'm'; c.p(x,Y_,q); c.p(719-x,Y_,q)
rib([(217,-2),(208,8),(198,19),(187,30),(178,41),(170,52),(163,64),(157,77),(151.5,92),(147,105),(142,120),(137,136),(133,152),(130,168),(128,190),(127,216)],6,True)
rib([(297,-2),(287,8),(279,17),(271,29),(265,42),(259,55),(253,68),(247.5,82),(243,95),(238,112),(233,130),(229,150),(226,170),(224.5,190),(224,216)],6,True); rib([(317,118),(315,130),(313,150),(311.5,170),(310.5,190),(310,216)],6,True)
rib([(250,-3),(262,4),(272,9),(285,14.5),(300,19),(320,23.5),(340,26.4),(360,27.5)],4.6,False); rib([(160,14),(168,21),(180,30),(192,38),(205,45.5),(220,52.5),(232,57.5),(245,62.5),(260,67.5),(280,73),(300,77),(330,81),(360,82.5)],5,False)
rib([(118,80),(133,86),(150,92.5),(165,97.5),(185,103.5),(205,109),(230,116),(260,122.5),(290,127),(320,129.6),(360,131)],5,False); rib([(118,158),(133,161),(160,165.5),(190,169.6),(230,174),(260,176.6),(300,178.8),(330,179.6),(360,180)],5,False)
# 最外面往兩邊的骨（大柱後面那一區）
rib([(-6,30),(12,46),(30,58),(50,67),(72,74),(92,78)],5,False); rib([(-6,112),(20,118),(50,121),(80,120),(100,117)],5,False); rib([(-6,172),(30,175),(70,174),(100,171)],5,False)
rib([(22,-2),(30,20),(36,46),(40,80),(42,120),(43,170),(43,216)],6,True)
for y in range(0,216):          # 兩個圓頂相接的地方：一根直的寬骨
    for i,q in enumerate('smnnmmkkks'): c.p((715+i)%720,y,q)
# ── 遠方的城市：深藍的剪影，屋頂有細細的亮邊，窗戶亮著
def lit(x,y,w,h,arch=True):        # 一扇亮著的窗
    c.grp+=1; c.tag=3
    for j in range(h):
        for i in range(w):
            u=(i+.5-w/2)/(w/2); t=(1-math.sqrt(max(0,1-u*u)))*w/2 if arch else 0
            if j>=t-.3: c.p(x+i,y+j,'W' if j<h*.3 and i<w*.6 else 'y' if j<h*.75 else 'g')
    c.tag=0
    if w>4: c.r(x+w//2,y,1,h,'B')
    if h>7: c.r(x,y+h//2,w,1,'B')
def spire(x,y0,y1,w):       # 尖屋頂
    for y in range(y0,y1):
        u=(y-y0)/(y1-y0); h=w/2*u**1.15
        for i in range(rnd(x-h),rnd(x+h)+1): c.p(i,y,'s' if i in (rnd(x-h),rnd(x+h)) else 'k' if i<x-h*.45 else 'b' if i<x+h*.3 else 'a')
    c.r(x,y0-9,1,10,'s'); c.r(x-2,y0-5,5,1,'s'); c.r(x-1,y0-6,3,3,'s'); c.p(x,y0-5,'k')
def body(x0,x1,y0,y1):
    for y in range(y0,y1):
        for x in range(x0,x1): c.p(x,y,'s' if x in (x0,x1-1) else 'k' if x==x0+1 else 'c' if x<x0+(x1-x0)*.4 else 'b')
def eave(x0,x1,y,h=3):
    for j in range(h):
        for x in range(x0,x1): c.p(x,y+j,'s' if j==h-1 or x in (x0,x1-1) else 'k' if j==0 else 'b')
def tower(x,apex,ye,wr,wb,y1=218):
    body(x-wb//2,x+wb//2+1,ye+2,y1); spire(x,apex+9,ye,wr); eave(x-wr//2-2,x+wr//2+3,ye,4); lit(x-4,ye+7,3,11); lit(x+2,ye+7,3,11)
def cupola(x,yt,ye,R,H):         # 圓頂：一條條的骨、左邊亮
    for y in range(ye-H,ye):
        h=R*math.sqrt(max(0,1-((ye-y)/(H+.6))**2))
        for i in range(rnd(x-h),rnd(x+h)+1):
            u=(i-x)/max(1,h); e=i in (rnd(x-h),rnd(x+h)); c.p(i,y,'s' if e else 'a' if any(abs(u-v)*h<.6 for v in (-.62,-.22,.22,.62)) else 'k' if u<-.62 else 'c' if u<-.1 else 'b')
def bigdome(x):
    body(x-26,x+27,204,218); body(x-25,x+26,192,206); cupola(x,0,191,24,15); eave(x-28,x+29,189,4); eave(x-27,x+28,204,3)
    for a,w in ((-21,2),(-16,7),(-4,9),(9,7),(19,2)): lit(x+a,194,w,10)
    body(x-6,x+7,163,177); lit(x-2,166,5,8); cupola(x,0,163,7,6); eave(x-8,x+9,161,3); eave(x-8,x+9,175,3); c.r(x,148,1,9,'s'); c.r(x-1,151,3,3,'s'); c.p(x,152,'k')
def smalldome(x):
    body(x-11,x+12,203,218); cupola(x,0,202,10,10); eave(x-13,x+14,201,4); lit(x-4,207,3,10); lit(x+2,207,3,10); c.r(x-2,187,5,6,'s'); c.r(x-1,188,3,4,'b'); c.r(x,178,1,9,'s'); c.r(x-1,182,3,2,'s')
def roofs(L):             # 近處的一排屋頂：斜屋頂（平脊）、平頂加煙囪
    for x,w,h,t in L:
        for i in range(w):
            d=min(i,w-1-i); a=218-h-(min(6,rnd(d*1.5)) if t else 0)
            for y in range(a,218): c.p(x+i,y,'s' if y==a or i in (0,w-1) or t and y==218-h+1 else 'k' if t and y==a+1 and d>4 else 'c' if t and y<218-h+1 and i%4==1 else 'b' if t or i<w*.5 else 'a')
        if not t: c.r(x+w//3,218-h-4,4,5,'s'); c.r(x+w//3+1,218-h-3,2,4,'b')
for x0,x1 in ((-10,720),):
    for x in range(720):
        h=rnd(7+3*math.sin(x/19)+2*math.sin(x/7+2)); c.r(x,218-h,1,h,'b'); c.p(x,218-h,'s')
roofs([(130,20,12,1),(168,14,14,0),(232,12,14,0),(243,16,8,1),(272,14,12,0),(292,20,11,1),(338,16,10,0),(352,22,12,1),(372,12,15,0),(402,14,14,0),(414,34,15,1),(446,18,9,0),(470,24,10,1),(494,12,16,0),(526,12,13,0),(590,22,12,1),(640,20,14,1),(664,16,10,0),(684,24,13,1),(8,20,12,1),(30,14,16,0),(46,22,11,1),(68,18,14,0)])
lit(426,211,3,6,False); lit(431,211,3,6,False); lit(300,212,3,5,False)
tower(157,151,188,20,19); bigdome(207); smalldome(324); tower(392,158,193,18,19); tower(514,152,189,20,19); bigdome(561); smalldome(664); tower(26,154,190,18,17); smalldome(60); lit(690,211,3,6,False); lit(478,212,3,5,False)
# ── 星象儀的軸：上下兩個銅的尖頂飾（環和球由遊戲畫）
def turn(rows):         # 車床件：每一列的半寬
    for y,h in rows:
        for i in range(-h,h+1): u=(i+h)/(2*h) if h else .3; c.p(360+i,y,'A' if abs(i)==h and h>1 else 'E' if .18<u<.36 else 'D' if u<.55 else 'C' if u<.82 else 'B')
turn([(y,2) for y in range(0,136)]); turn([(3,2),(4,3),(5,3),(6,4),(7,4),(8,3),(9,3),(10,2),(11,4),(12,5),(13,6),(14,7),(15,9),(16,9),(17,8),(18,5),(19,6),(20,6),(21,4),(22,3),(23,5),(24,5),(25,4),(34,4),(35,4),(36,4),(37,3)])
turn([(128,3),(129,3),(130,4),(131,4),(132,5),(133,6),(134,7),(135,9),(136,11),(137,11),(138,11),(139,10),(140,8),(141,7),(142,6),(143,5),(144,4),(145,3),(146,3),(147,4),(148,4),(149,5),(150,4),(151,4),(152,3),(153,2),(154,1),(155,0),(156,0)])
# ── 欄杆：粉銅色的扶手、花瓶小柱
def bar(y,h,top=True):
    c.r(0,y-1,720,1,'s'); c.r(0,y,720,1,'E' if top else 'D'); c.r(0,y+1,720,h-2,'C'); c.r(0,y+h-1,720,1,'B'); c.r(0,y+h,720,1,'s')
c.r(0,217,720,44,'b'); bar(218,6); bar(245,4,False)
BAL='''
snoppoonms
snoppoonms
.snopoms..
..snoms...
..snoms...
..snooms..
.snoppoms.
.snopponms
snoppponms
snopppoms.
snopppoms.
snoppponms
.snopponms
..snooms..
...snms...
..snooms..
.snoppoms.
snoppppoms
snoppppoms
ssssssssss
'''
for a,b,n in ((134,250,6),(277,444,9),(471,588,6),(-8,82,5),(638,728,5)):
    for k in range(n): c.st(BAL,rnd(a+(b-a)*(k+.5)/n)-5,225)
c.r(0,250,720,1,'n'); c.r(0,251,720,6,'m'); c.r(0,256,720,1,'k'); c.r(0,257,720,1,'s')
# ── 樓下的牆：花瓣形的盲拱、金色四瓣花
c.r(0,258,720,66,'c'); c.r(0,258,720,3,'b')
def blind(cx,hw,top):
    for y in range(top-8,312):
        for x in range(cx-hw-7,cx+hw+8):
            d=abs(x+.5-cx); f=lambda w,t: (d<=w and y>=t+w*.62) or ((d/w)**2+(max(0,t+w*.62-y)/(w*.62))**2<=1 and y<t+w*.62)
            if f(hw,top): c.p(x,y,'s' if not ((abs(x+1.5-cx)<=hw and abs(x-.5-cx)<=hw) and (y>=top+hw*.62 or (d/hw)**2+(max(0,top+hw*.62-y+1)/(hw*.62))**2<=1)) else 'b' if y<top+6 else 'c')
            elif f(hw+6,top-6): c.p(x,y,'m' if d>hw+3 or y<top-3 else 'k')
for cx,hw in ((146,17),(200,17),(310,20),(410,20),(520,17),(574,17),(24,17),(696,17),(66,14),(654,14)): blind(cx,hw,266)
FL='''
.......yyy.......
......yyyyg......
......yyyyg......
......yyygg......
.......ygg.......
.yyy...ygg...yyy.
yyyyyyyssggyyyygg
yyyyyyysssgggyygg
yyyygggsssgggggg.
.ggg...ygg...ggg.
.......ygg.......
......yyygg......
......yygggg.....
......yggggg.....
.......ggg.......
'''
for x in (173,360,547,44,676): c.st(FL,x-8,276)          # 地面會蓋住，只留在底圖裡
def cap(x0,x1,y,h,kind=0):         # 一段石塊或銅塊：上緣一條金線
    R=('E','D','C','B') if kind==1 else ('E','C','C','B') if kind==2 else ('q','p','o','n')
    for j in range(h):
        for x in range(x0,x1): u=(x-x0)/(x1-x0); c.p(x,y+j,'s' if j==h-1 or x in (x0,x1-1) else R[0] if j==0 else R[1] if u<.22 else R[2] if u<.80 else R[3])
def panel(x0,x1,y0,y1,q='o',i1='n',e='k'):         # 凹下去的方格
    for y in range(y0,y1):
        for x in range(x0,x1): c.p(x,y,e if y==y0 or x==x0 else 'p' if y==y1-1 or x==x1-1 else q if y<(y0+y1)//2 else i1)
def shaftbox(x0,x1,y0,y1):
    for y in range(y0,y1):
        for x in range(x0,x1): u=(x-x0)/(x1-x0); c.p(x,y,'s' if x in (x0,x1-1) else 'p' if x==x0+1 else 'o' if u<.24 else 'n' if u<.78 else 'm')
def post(x):         # 欄杆的方柱（上面的地球儀由遊戲畫）
    shaftbox(x-10,x+11,221,246); panel(x-6,x+7,226,241,'n','m','k'); cap(x-12,x+13,216,6,2); cap(x-12,x+13,245,5,2); cap(x-15,x+16,250,7,1); cap(x-12,x+13,257,9); shaftbox(x-10,x+11,266,324)
    for a in (-5,0,5): [c.p(x+a,y,'k') or c.p(x+a+1,y,'p') for y in range(269,324)]
for x in (264,457): post(x)
# ── 大柱：方柱＋兩邊的側柱，銅塊一層一層；嵌板裡金環閃電徽、星星，下面是燈籠
def bigarch(sg,cx):         # 從柱子長出去的大拱：銅邊、紫帶、深藍的寬帶
    q=lambda x: cx+sg*x
    for L,w0,t in (([(27,66),(32,52),(40,38),(51,25),(64,12.5),(84,0),(92,-4)],17,'dark'),([(27,38),(33,25),(42,13),(54,2),(60,-3)],11,'mid'),([(16,30),(21,18),(30,7),(39,-2)],6,'cop')):
        for x,y in curve(L,60):
            for j in range(w0):
                Y_=rnd(y); X_=rnd(x)-j
                if 0<=Y_<72: z=rnd(q(X_)); c.p(z,Y_,('s' if j in (0,w0-1) else 'd' if j<3 else 'c' if j<w0-4 else 'b') if t=='dark' else ('s' if j==0 else 'n' if j<4 else 'm' if j<w0-1 else 'k') if t=='mid' else ('D' if j<1 else 'C' if j<3 else 'B' if j<5 else 'A'))
BOLT='''
....yyW..
...yyW...
..yyg....
.yyyyyyW.
.ggyyyg..
...yyg...
..yyg....
..yg.....
.yg......
.g.......
'''
STAR='''
.......y.......
.......y.......
.......y.......
......yyg......
......yyg......
.....yyWgg.....
...yyyWWWggg...
yyyyyWWWWWggggg
...yyyWWWggg...
.....yyWgg.....
......yyg......
......yyg......
.......g.......
.......g.......
.......g.......
'''
def lantern(x,y):         # 銅燈籠：尖頂、六片玻璃、底座
    H=[1,2,2,1,1,3,2,1,2,3,3,2]
    for j,h in enumerate(H): [c.p(x+i,y+j,'A' if abs(i)==h else 'D' if i<0 else 'B') for i in range(-h,h+1)]
    for j in range(6):
        h=4+j; [c.p(x+i,y+12+j,'A' if abs(i)==h else 'C' if i<-h*.3 else 'B' if i<h*.4 else 'A') for i in range(-h,h+1)]
    for j,h in enumerate((10,10,9)): [c.p(x+i,y+18+j,'A' if abs(i)==h or j==2 else 'D' if i<-2 else 'C' if i<4 else 'B') for i in range(-h,h+1)]
    for j in range(15):
        for i in range(-8,9): c.p(x+i,y+21+j,'A' if abs(i)==8 or abs(i)==3 or j==7 and abs(i)>3 else 'W' if (abs(i)<2 and 2<j<12) or j<3 else 'y' if j<11 else 'g')
    for j,h in enumerate((9,9,8,6,5,4,3,3,2,1,2,2,1)): [c.p(x+i,y+36+j,'A' if abs(i)==h or j==1 else 'D' if i<-h*.3 else 'C' if i<h*.3 else 'B') for i in range(-h,h+1)]
def big(x):
    for sg in (-1,1): bigarch(sg,x)
    for sg in (-1,1):          # 側柱
        a,b=(x-23,x-14) if sg<0 else (x+15,x+24); shaftbox(a,b,79,206); c.r(a+1,90,b-a-2,2,'q'); c.r(a,92,b-a,1,'s'); c.r(a+1,138,b-a-2,1,'k'); c.r(a,72,b-a,8,'s'); cap(a-3 if sg<0 else a,b if sg<0 else b+3,65,9,1); cap(a-1 if sg<0 else a,b if sg<0 else b+1,74,6,2)
    shaftbox(x-15,x+16,0,30); c.r(x-11,0,23,29,'c'); c.r(x-11,0,1,29,'s'); c.r(x-15,0,2,29,'C'); c.r(x-14,0,1,29,'E'); c.r(x+13,0,2,29,'C'); c.r(x+12,0,1,29,'s')
    for j in range(17):          # 上面嵌板裡的菱形
        h=min(j,16-j)*5//8; [c.p(x+i,6+j,'k' if abs(i)==h else 'm') for i in range(-h,h+1)]
    cap(x-17,x+18,28,8,2); shaftbox(x-15,x+16,35,65); panel(x-9,x+10,39,60,'o','n'); cap(x-18,x+19,63,7,1)
    shaftbox(x-15,x+16,70,206); c.r(x-13,72,27,60,'E'); c.r(x-12,73,25,58,'C'); c.r(x-11,74,23,56,'s'); c.r(x-10,75,21,54,'b'); c.r(x-10,75,21,3,'a'); c.r(x-13,131,27,1,'A')
    for yy in range(-12,13):          # 圓徽
        for xx in range(-12,13):
            d=math.hypot(xx,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=11.4: c.p(x+xx,90+yy,'A' if d>10.4 else ('W' if v>.8 else 'y' if v>.1 else 'g' if v>-.5 else 'D') if d>7.9 else 'a')
    c.st(BOLT,x-4,86)
    c.st(STAR,x-7,107)
    for yy in range(134,204):          # 燈籠的暖光照在柱子上
        for xx in range(-14,15):
            d=math.hypot(xx/17,(yy-164)/36); q=c.at(x+xx,yy)
            if d<1 and q in 'mnop': c.tag=4; c.av=rnd(d*100); c.p(x+xx,yy,'E' if d<.64 else 'q' if d<.86 or q=='p' else ST[min(6,ST.index(q)+1)])
    c.tag=8; c.av=0; lantern(x,135); c.tag=0
    cap(x-26,x+27,204,7,1); cap(x-29,x+30,211,7); shaftbox(x-18,x+19,218,247); panel(x-13,x+14,223,241,'o','n'); cap(x-20,x+21,246,10,1); cap(x-16,x+17,256,10); shaftbox(x-13,x+14,266,324)
    for a in (-7,0,7): [c.p(x+a,y,'k') or c.p(x+a+1,y,'p') for y in range(269,324)]
for x in (109,611): big(x)
# ══ 地面：照 ground.png——閃電毯、紫石板、金線；下面銅管、鉚釘鐵板 ══
G=S3(c='.'); G.r(0,270,720,1,'s'); G.r(0,271,720,1,'W'); G.r(0,272,720,2,'y'); G.r(0,274,720,1,'g'); G.r(0,275,720,1,'s'); G.r(0,276,720,17,'k')
for row,(yy,h) in enumerate(((276,8),(284,9))):
    for n,x in enumerate(range(-60-row*24,740,46)):
        f=lambda q,z:rnd(q+(q-360)*(z-276)*.022); t=(4,5,4,3,5,4)[(n+row*2)%6]
        for j in range(h):
            a,b=f(x,yy+j),f(x+46,yy+j)
            for xx in range(a,b): u=xx-a; G.p(xx,yy+j,'s' if u==0 or j==h-1 else ST[min(6,t+1)] if j==0 or u==1 else ST[t+1] if 8<u-j<13 or 15<u-j<17 else ST[t] if j<h-3 else ST[t-1])
BLT='''
.........yyyyyyyyyW.
.......yyyyyyyyyW...
......yyyyyyyg......
....yyyyyyyg........
...yyyyyyyyyyyyyW...
..gggyyyyyyyyyy.....
......yyyyyyg.......
.....yyyyyg.........
....yyyyg...........
...yyyg.............
..yyg...............
.gg.................
'''
STT='''
......y......
......y......
.....yyg.....
.....yyg.....
...yyyWggg...
yyyyyWWWggggg
...yyyWggg...
.....yyg.....
.....yyg.....
......g......
......g......
'''
for x in range(40,720,180):
    ed=(0,3,3,1,0,2,5,5,2,0,1,4,4,1,0,2,2)
    for j in range(17):
        o=ed[j]+(j-8)//4; a,b=x-o,x+104+o; G.r(a,276+j,b-a,1,'a')
        for i in range(4): G.p(a-1-i,276+j,'s' if i==3 else 'y' if i<2 else 'g'); G.p(b+i,276+j,'s' if i==3 else 'g' if i>1 else 'y')
    G.r(x,277,104,1,'g'); G.r(x,291,104,1,'g'); G.st(BLT,x+42,279); G.st(STT,x+16,279); G.st(STT,x+76,279)
G.r(0,293,720,1,'s'); G.r(0,294,720,1,'W'); G.r(0,295,720,2,'y'); G.r(0,297,720,2,'g'); G.r(0,299,720,1,'s'); G.r(0,300,720,1,'D'); G.r(0,301,720,2,'C'); G.r(0,303,720,1,'B'); G.r(0,304,720,1,'s'); G.r(0,305,720,19,'c')
for k,y in enumerate((305,315)):        # 石磚
    for x in range(-14+k*18,740,36):
        for j in range(9):
            for i in range(35): G.p(x+i,y+j,'k' if j==0 or i==0 else 'b' if j==8 or i==34 else 'c')
        G.r(x+35,y,1,10,'s')
    G.r(0,y+9,720,1,'s')
for x in range(12,720,48):         # 銅架
    for j in range(5): w=5-j; [G.p(x+i,304+j,'A' if abs(i)==w else 'C' if i<0 else 'B') for i in range(-w,w+1)]
for x in range(-20,720,180):
    for j,q in enumerate('sEDCBs'): G.r(x+38,312+j,96,1,q)          # 銅管
    for a in (56,96): 
        for j in range(8): G.r(x+a,311+j,7,1,'s' if j in (0,7) else 'E' if j==1 else 'D' if j<4 else 'B')
    for j in range(12):
        for i,q in enumerate('sEDCBs'): G.p(x+134+i,306+j,q) if j<9 else None
    for j in range(6): G.p(x+134+j,312+j,'s') if j==5 else None
    for j in range(17):         # 鉚釘鐵板
        for i in range(34): G.p(x+4+i,306+j,'s' if j in (0,16) or i in (0,33) else 'n' if j==1 or i==1 else 'k' if j==15 or i==32 else 'm')
    for a,b in ((8,309),(32,309),(8,318),(32,318)): G.r(x+a,b,2,2,'q'); G.p(x+a+1,b+1,'k')
    G.st('...y...\n...y...\n..yWg..\nyyWWWgg\n..yWg..\n...g...\n...g...',x+148,310); G.st('.y.\nyWg\n.g.',x+160,317)
# ══ 教具：照 mid.png 的雷光塔——銅的塔座、閃電牌、線圈；齒輪架在深藍的鐵座上（齒輪、線圈的光、電弧由遊戲畫） ══
Q=O3(118,109); q=28
def qr(x,y,w,h,t): Q.r(x,y,w,h,t)
def copper(x,y,w,h,r=0):         # 銅塊：圓角、上亮下暗
    for j in range(h):
        z=max(0,r-min(j,h-1-j)); 
        for i in range(z,w-z): u=i/w; Q.p(x+i,y+j,'E' if j==1 and u<.7 else 'D' if j<h*.35 or u<.10 else 'C' if j<h*.7 and u<.82 else 'B' if j<h-1 else 'A')
def iron(x0,x1,y0,y1,a0,a1):         # 深藍鐵座：上窄下寬
    for y in range(y0,y1):
        u=(y-y0)/(y1-y0); a,b=x0+(a0-x0)*u,x1+(a1-x1)*u
        for x in range(rnd(a),rnd(b)): v=(x-a)/(b-a); Q.p(x,y,'n' if v<.12 else 'm' if v<.36 else 'k' if v<.72 else 'c')
iron(74,95,66,98,70,99); iron(62,108,98,109,60,110)
for x in (70,99): Q.r(x,102,3,3,'g'); Q.p(x,102,'y'); Q.p(x+2,104,'D')
iron(44,57,90,109,40,62)
iron(10,46,84,103,5,51); copper(3,100,50,9,2)
for x in (8,45): Q.r(x,103,3,3,'g'); Q.p(x,103,'y'); Q.p(x+2,105,'B')
copper(9,78,38,8,3); copper(15,86,27,17,1); Q.r(18,88,21,13,'s'); Q.r(19,89,19,11,'a')
Q.st('....yyyyW\n...yyyyg.\n..yyyg...\n.yyyyyyW.\n....yyg..\n...yyg...\n..yyg....\n..yg.....\n.gg......',24,90)
for y in range(38,78):         # 塔身
    for i in range(-8,9): u=(i+8)/16; Q.p(q+i,y,'B' if abs(i)==8 else 'C' if u<.14 else 'E' if u<.26 else 'D' if u<.48 else 'C' if u<.76 else 'B')
copper(10,30,37,9,4)
for j,h in enumerate((5,6,6,5)): [Q.p(q+i,27+j-1,'g' if i>1 else 'W' if i==-2 else 'y') for i in range(-h,h+1)]
Q.tag=1
for y in range(-14,15):        # 雷光球
    for x in range(-14,15):
        d=math.hypot(x,y); h=math.hypot(x+5,y+6)
        if d<14: Q.p(q+x,14+y,'n' if d>12.7 else 'W' if h<4.2 else 'q' if h<9.6 else 'p' if h<16 else 'o')
Q.tag=0
if __name__=='__main__': save2('thunder',c,G,Q,P,(170,160,240),.05)
