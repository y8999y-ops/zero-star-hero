from ad0 import *
import skc
# 蒼流館室內第三版（2026-12-23 使用者：「開始逐一檢查重畫」）：照原圖 battle/academy-water/back.png 量過再畫（原圖 x＝832 → 格子 360，倍率 0.34615）。
P=dict(s='#8a93b4',d='#b7bdd6',m='#dbdce9',n='#f3e8dd',w='#fcf7ee',W='#ffffff',j='#a8752c',q='#dba446',g='#f7cf72',y='#fff1bd',b='#2a86a2',B='#3ba4bb',D='#4cc1d1',i='#9cebe8',P='#c9f1fc',k='#5fa8bf',r='#7bbdd0',p='#a8d8e1',c='#74c8fb',e='#98e2fd',z='#2c8a76',f='#5db682',L='#97d56b',u='#cfec8e')
D2R=math.pi/180; HP=math.pi/2; GR='zfLu'
def rnd(v): return int(math.floor(v+.5))
def hs(a,b=0): return (a*73856093^b*19349663)%997/997
def cur(K):          # 手量的點 → 平滑曲線 f(x)
    def f(v):
        if v<=K[0][0]: return K[0][1]
        if v>=K[-1][0]: return K[-1][1]
        for q in range(len(K)-1):
            if K[q][0]<=v<=K[q+1][0]:
                x0,y0=K[q]; x1,y1=K[q+1]; u=(v-x0)/(x1-x0); a=K[q-1] if q else (2*x0-x1,2*y0-y1); b=K[q+2] if q+2<len(K) else (2*x1-x0,2*y1-y0)
                m0=(y1-a[1])/(x1-a[0])*(x1-x0); m1=(b[1]-y0)/(b[0]-x0)*(x1-x0); return (2*u**3-3*u*u+1)*y0+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*y1+(u**3-u*u)*m1
    return f
c=S3(c='D')
# ── 天花板的水光：一格一格圓圓扁扁的水，中間深、邊邊淺，縫隙是白色的光
CELL=[(5,8,24,9),(48,4,21,8),(26,24,20,8),(66,20,17,8),(4,38,18,9),(44,41,21,9),(80,40,13,10),(16,57,18,8),(54,60,20,8),(92,18,13,7),(94,64,12,9),(4,74,18,7),(38,76,17,6),(145,5,21,8),(184,3,17,6),(126,18,14,7),(158,18,17,7),(199,15,18,10),(178,33,26,10),(134,41,17,12),(163,48,14,5),(207,31,9,6),(196,48,12,5),(108,5,17,8),(112,34,14,9),(110,58,13,10),(128,64,12,8),(222,4,13,7),(212,44,8,6),(148,63,12,6)]
CELL=CELL+[(720-x,y,a,b_) for x,y,a,b_ in CELL]
c.tag=1
for y in range(0,82):
    for x in range(720):
        q=sorted(math.hypot(min(abs(x+.5-u),720-abs(x+.5-u))/a,(y+.5-v)/h)+.06*math.sin(x*.21+y*.17+u) for u,v,a,h in CELL)[:3]; e=q[1]-q[0]; z=q[2]-q[0]
        c.p(x,y,'W' if e<.085 and z<.95 or z<.24 else 'i' if e<.26 or z<.42 else 'B' if q[0]<.58 else 'D')
c.tag=0
# ── 石頭：暖白的底、淡紫的影子、細細的灰藍線
def rect(x,y,w,h,q,o='s'):
    for j in range(h):
        for i in range(w): c.p(x+i,y+j,o if o and (j in (0,h-1) or i in (0,w-1)) else q(i,j,w,h) if callable(q) else q)
def stone(i,j,w,h): u=i/w; return 'W' if j==1 or u>.80 else 'm' if u<.16 or j==h-2 else 'n' if u<.46 else 'w'
def gold(x,y,w,h):       # 金線腳：上緣亮、下緣暗，右邊一道反光
    for j in range(h):
        for i in range(w): u=i/w; c.p(x+i,y+j,'j' if j in (0,h-1) or i in (0,w-1) else 'y' if j==1 or .82<u<.87 else 'q' if j==h-2 or u>.93 else 'g')
def hbar(y,h,x0=0,x1=720): c.r(x0,y,x1-x0,1,'j'); c.r(x0,y+1,x1-x0,1,'y'); c.r(x0,y+2,x1-x0,h-4,'g'); c.r(x0,y+h-2,x1-x0,1,'q'); c.r(x0,y+h-1,x1-x0,1,'j')
def vault(L,w,q1,q2,joint=9):         # 弧形的石拱帶：兩條色、中間一條線；L＝外緣的點
    import numpy as np
    A=np.array(L,float); t=np.linspace(0,len(L)-1,len(L)*40); X_=np.array([cat(A[:,0],v) for v in t]); Y_=np.array([cat(A[:,1],v) for v in t]); dx,dy=np.gradient(X_),np.gradient(Y_); ll=np.maximum(1e-6,np.hypot(dx,dy)); nx,ny=-dy/ll,dx/ll; s=np.cumsum(ll)
    for y in range(int(max(0,min(Y_.min(),(Y_+ny*w).min())-2)),int(min(324,max(Y_.max(),(Y_+ny*w).max())+3))):
        for x in range(int(max(0,min(X_.min(),(X_+nx*w).min())-2)),int(min(720,max(X_.max(),(X_+nx*w).max())+3))):
            ux,uy=x+.5-X_,y+.5-Y_; v=ux*nx+uy*ny; al=abs(-ux*ny*-1*-1+0) if 0 else abs(ux*dx/ll+uy*dy/ll); ok=(v>=0)&(v<=w)&(al<.8)
            if not ok.any(): continue
            k=int(np.argmin(np.where(ok,al,9))); V=v[k]; J=s[k]%joint
            c.p(x,y,'s' if V<1.1 or V>w-1.1 else 'd' if abs(V-w*.54)<.6 or J<1 and V<w*.54 else q1 if V<w*.54 else q2)
def cat(a,v):
    k=min(len(a)-2,int(v)); u=v-k; p0,p1,p2,p3=a[max(0,k-1)],a[k],a[k+1],a[min(len(a)-1,k+2)]; return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3)
def mirror(L): return [(720-x,y) for x,y in L][::-1]
# 拱和金樑之間透進來的亮水色
for sg in (0,1):
    for y in range(44,74):
        for x in range(132,268):
            z=x if not sg else 719-x; c.p(z,y,'e'); 
    for a,y,l in ((170,56,18),(186,60,24),(160,63,20),(196,66,18),(150,68,16),(176,70,22),(206,58,8),(214,63,18),(228,68,16),(240,65,12)):
        for i in range(l): z=a+i if not sg else 719-a-i; c.p(z,y+(1 if i%7>4 else 0),'W')
SIDE=[(127,79),(130,68),(138,58),(150,49.5),(165,45),(182,43.5),(208,43.5)]; vault(SIDE,9.5,'m','w',99); vault([(720-x,y) for x,y in SIDE],-9.5 if 0 else 9.5,'m','w',99) if 0 else None
def flipx(x0,x1,y0,y1):      # 左半邊鏡射到右半邊（這座是左右對稱的）
    for y in range(y0,y1):
        for x in range(x0,x1): c.g[y][719-x]=c.g[y][x]; c.m[y][719-x]=c.m[y][x]
OUT=[(105,-4),(111,6),(118,19),(123,33),(126,50),(127,71)]; vault(OUT[::-1],26,'w','m',11)
LOW=[(97,79),(94,68),(86,58),(74,49.5),(59,45),(42,43.5),(16,43.5),(-10,43.5)]; vault(LOW[::-1],9.5,'m','w',99)
flipx(0,232,0,82)
# ── 圓頂：天空自己一層（會飄），骨架在前面
TOP=cur([(208,30),(216,35),(224,37.2),(232,40.2),(240,43),(250,45.4),(260,47.2),(270,48.7),(280,49.9),(290,51),(300,51.9),(320,52.8),(340,53.4),(360,53.6)]); ring=lambda x: TOP(x if x<=360 else 720-x)
EDGE=cur([(-8,250),(0,238),(6,231),(13,224),(23,216),(33,211.5),(43,209)])          # 圓頂外緣：y → x
for y in range(0,54):
    a=rnd(EDGE(y))+4
    for x in range(a,720-a):
        if y<ring(x)+1: c.tag=5; c.p(x,y,'c'); c.tag=0
def teal(L,w=3):
    f=cur(L)
    for y in range(L[0][0],L[-1][0]+1):
        x=f(y); 
        for z,s in ((x,1),(719-x,-1)):
            for i,q in enumerate('BiB' if w==3 else 'BB'): c.p(rnd(z)+i*s,y,q)
teal([(0,280),(7,270),(14,263),(21,258),(30,253),(37,250),(45,248)]); teal([(0,303),(6,297),(14,290),(24,284),(33,280),(42,277),(49,275)])
def across(L):
    f=cur(L)
    for x in range(int(L[0][0]),361):
        y=rnd(f(x))
        for z in (x,719-x):
            if c.at(z,y) in 'ce': c.p(z,y,'W')
            for j in (1,2):
                if c.at(z,y+j) in 'ceB': c.p(z,y+j,'B')
across([(240,6),(250,10.8),(260,15.6),(270,19.4),(280,22.4),(290,24.6),(300,26.2),(313,27.8),(330,28.8),(360,29.6)]); across([(282,-3),(300,2.2),(320,6.2),(340,8.2),(360,8.8)])
for y in range(0,54): c.p(358,y,'B'); c.p(359,y,'i'); c.p(360,y,'i'); c.p(361,y,'B')
def rib(fl,fr):        # 白金色的大骨：左半邊的（右邊鏡射）
    a,b=cur(fl),cur(fr)
    for y in range(0,54):
        x0,x1=rnd(a(y)),rnd(b(y)); n=x1-x0
        for x in range(x0,x1+1):
            u=(x-x0)/max(1,n); q='B' if x==x0 else 'j' if x==x1 else 'd' if u<.22 else 'm' if u<.40 else 'W' if u<.52 else 'y' if u<.62 else 'g' if u<.88 else 'q'
            c.p(x,y,q); c.p(719-x,y,q)
rib([(0,324),(8,320),(14,317.5),(24,313.5),(32,311),(40,309),(53,307)],[(0,334),(3,332),(11,328),(20,324),(30,320.5),(40,318.4),(53,317)])
for y in range(0,46):        # 圓頂兩側的厚邊
    x0=rnd(EDGE(y)); 
    for i,q in enumerate('jqggqdmwWWj'): c.p(x0+i,y,q); c.p(719-x0-i,y,q)
# ── 圓頂下面那一圈：金線、小拱窗、金色方柱，中間低兩邊高
for x in range(209,512):
    t=rnd(ring(x+.5)); lip=t+18+ (0 if 262<x<458 else 0)
    for j,q in enumerate('jygggqd'): c.p(x,t+j,q)
    c.p(x,t+6,'d'); c.p(x,t+7,'m')
    for y in range(t+8,min(73,lip+3)): c.p(x,y,'w' if (x//19)%2 else 'n')
    for j,q in enumerate('dWWmd'): 
        if lip+j<73: c.p(x,lip+j,q)
WIN=[(221,3,16,6),(238,4,16,6),(262,5,16,8),(281,5,16,9),(299,5,16,9),(327,6,17,9),(348,6,17,9)]
for x0,hw,_,_ in WIN:
    for z in (x0,719-x0):
        t=rnd(ring(z+.5))+9; bt=min(73,t+13)
        for y in range(t-1,bt):
            for i in range(-hw-1,hw+2):
                e=lambda a,b: (i/(hw+a))**2+(max(0,t+hw*.95-y)/(hw*.95+a))**2<=1
                if e(.2,0): c.p(z+i,y,'B' if i==-hw or not ((i-1)/(hw+.2))**2+(max(0,t+hw*.95-y+1)/(hw*.95+.2))**2<=1 else 'e' if y<t+8 else 'P')
                elif e(1.3,0): c.p(z+i,y,'d')
for x0 in (250,312):
    for z in (x0,719-x0):
        t=rnd(ring(z+.5))+6; bt=min(73,t+13)
        for y in range(t,bt):
            for i in range(-5,6): c.p(z+i,y,'j' if abs(i)==5 or y==t else 'q' if i==4 else 'g' if abs(i)==3 else 'y' if (i/2.6)**2+((y-t-6.5)/4)**2<1 else 'g')
for z in (206,501):      # 兩端的石塊
    rect(z,42,13,13,lambda i,j,w,h:'W' if i>8 else 'n','j')
# ── 金樑、石牆
hbar(72,6); c.r(0,78,720,1,'s'); c.r(0,79,720,4,'d'); c.r(0,83,720,140,'w')
for k,y in enumerate(range(83,205,13)):
    for x in range(-20+(k%2)*17,720,34):
        q='nwmw'[(x//34+k*3)%4]; c.r(x+1,y,33,12,q); c.r(x,y,1,12,'d'); c.r(x,y+12,34,1,'d'); c.r(x+1,y,33,1,'W')
for x in range(720):
    for y in range(83,97):
        if hs(x//7,y//4)>.55 and y<90+hs(x//9,3)*8: c.p(x,y,'m')
# ── 拱裡面：淡藍的廳、窗外的天和樹、噴泉
BAYS=[(360,62,1),(220,56,0),(500,56,0),(49,56,0),(671,56,0)]
def ell(cx,cy,a,b): return lambda x,y: ((x+.5-cx)/a)**2+(max(0,cy-y-.5)/b)**2<=1
def tree(cx,cy,r,IN,sd,gy=183):         # 圓圓的樹：上面黃綠、下面藍綠，一直到矮牆
    rd=random.Random(sd)
    for x in range(int(cx-r*.94),int(cx+r*.94)+1):
        for y in range(int(cy),gy):
            if IN(x,y): c.p(x,y,'z' if y>gy-5-3*hs(x//3,sd) or hs(x//3,y//3)>.86 else 'f')
    for lv,(n,q) in enumerate(((16,'f'),(9,'L'),(5,'u'))):
        for k in range(n):
            a=rd.uniform(0,6.28); d=math.sqrt(rd.random())*r*(.86-.16*lv); x,y=cx+d*math.cos(a)-lv*1.3,cy+d*math.sin(a)*.95-lv*r*.20; z=r*(.36-.06*lv)
            for j in range(-int(z)-1,int(z)+2):
                for i in range(-int(z)-1,int(z)+2):
                    if i*i+j*j<=z*z and IN(rnd(x)+i,rnd(y)+j): c.p(rnd(x)+i,rnd(y)+j,q)
SHELL7=[(-1.0,.60,.30),(-.70,.28,.31),(-.36,.08,.32),(0,0,.34)]          # 扇貝：七瓣，中間最高
def shell(cx,cy,w,h,Q=None,cols='jsdmwW'):         # cx, cy＝貝殼根部；w 半寬、h 高
    o=Q or c; S=set(); B={}
    for y in range(int(cy-h)-2,int(cy)+3):
        for x in range(int(cx-w)-2,int(cx+w)+3):
            dx,dy=(x+.5-cx)/w,(cy-y-.5)/h; r=math.hypot(dx,dy)
            if dy<-.06 or r<.02: continue
            a=math.atan2(dy,dx)/math.pi; T_=(0,.19,.385,.615,.81,1.0001); k=next(i for i in range(5) if a<T_[i+1]) if a>=0 else 0; u=(max(a,0)-T_[k])/(T_[k+1]-T_[k])*2-1; R_=(.80,.86,.80+.02,.86,.80)[k]+(.20,.13,.20,.13,.20)[k]*math.sqrt(max(0,1-u*u))
            if r<=R_*(1 if dy>.05 else .92): S.add((x,y)); B[(x,y)]=(k,u,r/R_)
    for (x,y) in S:
        k,u,r=B[(x,y)]; edge=any((x+i,y+j) not in S for i,j in ((1,0),(-1,0),(0,1),(0,-1)))
        o.p(x,y,cols[0] if edge else cols[1] if (u>.90 if k<2 else u<-.90 if k>2 else False) or k==2 and abs(u)>.93 and r<.86 else cols[2] if (u>.70 if k<3 else u<-.72 and k>2) and r<.80 else cols[3] if u*(1 if k<2 else -1)>.30 and r<.9 else cols[4] if r<.40 else cols[5])
    for j in range(-3,2):       # 根部
        for i in range(-5,6):
            if i*i/26+j*j/8<=1: o.p(rnd(cx)+i,rnd(cy)+j,cols[2] if i>2 or j>0 else cols[5])
def bay(cx,ri,big):
    sp=136; IN=ell(cx,sp,ri,44); clip=lambda x,y: IN(x,y) and y<205
    for y in range(90,205):
        for x in range(int(cx-ri)-1,int(cx+ri)+2):
            if clip(x,y): c.p(x,y,'r')
    ww=41 if big else 25; wt=97 if big else 98; WI=ell(cx,130,ww,130-wt); wc=lambda x,y: WI(x,y) and y<186 and clip(x,y)
    sides=[(cx-ri-6,cx-ri+6),(cx+ri-6,cx+ri+6)] if big else [(cx-ri-2,cx-ri+17),(cx+ri-17,cx+ri+2)]; sc=lambda x,y: clip(x,y) and any(a<=x<b for a,b in sides) and y<182 and y>(128 if big else 118)+abs(x-(sides[0][0]+sides[0][1])/2 if x<cx else x-(sides[1][0]+sides[1][1])/2)**2*.10
    G_=lambda x,y: wc(x,y) or sc(x,y)
    for y in range(92,190):
        for x in range(int(cx-ri),int(cx+ri)+1):
            if G_(x,y): c.tag=5; c.p(x,y,'e'); c.tag=0
    for x,y,r,sd in (((cx-ri+1,170,9,1),(cx+ri-1,170,9,2),(cx-38,176,6,21),(cx+38,176,6,22)) if big else ((cx+17,132,14,3),(cx+20,152,14,4),(cx+8,140,8,5),(cx-ri+8,164,11,6),(cx+ri-9,160,12,7),(cx-22,168,10,8))): tree(x,y,r,G_,sd+int(cx))
    # 窗格
    vs=(-27,-13.5,0,13.5,27) if big else (-13,0,13); hs_=(111,124,137,154,170) if big else (112,126,141,156,171)
    for y in range(92,190):
        for x in range(int(cx-ri),int(cx+ri)+1):
            if wc(x,y):
                if any(0<=x-rnd(cx+v)+1<2 for v in vs) or any(0<=y-h<2 for h in hs_): c.p(x,y,'D')
                elif not WI(x-1,y) or not WI(x+1,y) or not WI(x,y-1): c.p(x,y,'B')
            elif sc(x,y) and (any(0<=y-h<2 for h in (136,151,166)) or (x-int(sides[0][0] if x<cx else sides[1][0]))%12==6): c.p(x,y,'D')
    # 廳裡的柱子、矮牆
    for sg in (-1,1):
        px=cx+sg*(ri-11) if big else cx+sg*(ri-22)
        for y in range(110 if big else 108,184):
            for i in range(-4,5):
                if clip(px+i,y) and (big or y>112): c.p(px+i,y,'k' if i in (-4,4) else 'p' if i in (-2,-1) else 'r')
        for y,w in ((174,6),(175,6),(179,8),(180,8),(181,9)):
            for i in range(-w,w+1):
                if clip(px+i,y): c.p(px+i,y,'k' if abs(i)==w or y in (175,181) else 'p')
    for y in range(182,205):
        for x in range(int(cx-ri),int(cx+ri)+1):
            if clip(x,y): c.p(x,y,'k' if y==182 or y in (190,197) or (x+(y//7)*9)%22==0 else 'p' if y==183 else 'r')
    for x,y,r,sd in (((cx-ri+3,174,8,11),(cx+ri-3,174,8,12)) if big else ()): tree(x,y,r,lambda a,b_: clip(a,b_) and b_<182,sd)
    # 拱邊往裡的影子
    for y in range(90,182):
        for x in range(int(cx-ri),int(cx+ri)+1):
            if clip(x,y) and not IN(x-4,y-5) and c.at(x,y) in 'rp': c.p(x,y,'k')
    fount(cx,big)
    voussoir(cx,sp,ri,big)
def voussoir(cx,sp,ri,big):        # 石拱：一塊塊大拱石、中間拱心石、裡面一圈米色的邊
    ro=ri+14; so=57; n=15 if big else 13
    for y in range(74,sp):
        for x in range(int(cx-ro)-1,int(cx+ro)+2):
            dx,dy=x+.5-cx,sp-y-.5; o=(dx/ro)**2+(dy/so)**2; i=(dx/ri)**2+(dy/44)**2
            if o>1 or i<=1 or y<79: continue
            q=math.atan2(dy,dx); f=lambda a,b: 1/math.sqrt((math.cos(q)/a)**2+(math.sin(q)/b)**2); R0,R1=f(ri,44),f(ro,so); rr=math.hypot(dx,dy); v=rr-R0; pe=R1-rr; a=math.atan2(dy/50,dx/(ri+7))/math.pi*n; k=int(a); u=(a-k); L_=math.pi*rr/n
            key=k==n//2; t='n' if (k*5)%7 in (0,3) else 'w'
            c.p(x,y,'s' if pe<1.1 or v<1.1 else 'n' if v<2.6 else 'd' if v<3.6 else 'd' if u*L_<1.1 else 'W' if u*L_<2.4 or pe<2.4 else 'm' if (1-u)*L_<2.2 and dx>0 or v<4.8 else 'W' if key else t)
def water(cx,y0,y1,w,big):         # 瀑布的底：上面圓肩、直的水紋（遊戲裡會往下流）
    c.grp+=1
    for i in range(w):
        e=max(0,3-min(i,w-1-i)); 
        for y in range(y0+(e*e+1)//2,y1): c.tag=2; c.p(cx-w//2+i,y,'W' if y<y0+3+e else 'D' if hs(i//2,c.grp)>.45 else 'i'); c.tag=0
    c.zone(cx-w//2-9,y1-16,cx+w//2+9,y1+3,8,c.grp,(2,))
def fount(cx,big):
    if big:
        for x,w,y,h in ((cx-34,68,139,19),(cx-37,74,157,17),(cx-40,80,173,15)):          # 一階一階的石台
            for j in range(h):
                for i in range(w): c.p(x+i,y+j,'s' if j==0 or i in (0,w-1) or j==h-1 else 'W' if j==1 or i==1 else 'p' if i%19==7 and j>3 or i>w-5 else 'P' if hs((x+i)//9,(y+j)//6)>.35 else 'p')
        NI=ell(cx,162,28,18)
        for y in range(143,188):
            for x in range(cx-29,cx+29):
                if NI(x,y): c.p(x,y,'s' if not NI(x-1,y) or not NI(x+1,y) or not NI(x,y-1) else 'B' if not NI(x-4,y-3) else 'k')
        AR=ell(cx,139,22.5,20); A2=ell(cx,139,18.5,16)
        for y in range(118,139):
            for x in range(cx-24,cx+24):
                if AR(x,y): c.p(x,y,'j' if not AR(x-1,y) or not AR(x+1,y) or not AR(x,y-1) else 'r' if A2(x,y) else 'j' if any(A2(x+i,y+j) for i,j in ((1,0),(-1,0),(0,1))) else 'y' if x<cx+6 else 'g')
        shell(cx,146,17,20)
        for sg in (-1,1):       # 兩邊的石椅
            x0=cx-51 if sg<0 else cx+19; 
            for j in range(12):
                for i in range(32): c.p(x0+i,187+j,'s' if j==0 or j==5 or i in (0,31) and j<6 else 'W' if j==1 else 'p' if j<5 else 'r' if (i<8 or i>23) else 'k')
        water(cx,148,197,28,1)
    else:
        for x,w,y,h in ((cx-25,50,157,5),(cx-23,46,162,36)):
            for j in range(h):
                for i in range(w): c.p(x+i,y+j,'k' if j==0 or i in (0,w-1) or j==h-1 and h<9 else 'P' if j==1 else 'k' if j%12==11 else 'p')
        NI=ell(cx,176,18,12)
        for y in range(163,198):
            for x in range(cx-19,cx+19):
                if NI(x,y): c.p(x,y,'B' if not NI(x-1,y) or not NI(x+1,y) or not NI(x,y-1) or not NI(x-3,y-2) else 'k')
        AR=ell(cx,157,18,15.5); A2=ell(cx,157,14.6,12)
        for y in range(141,157):
            for x in range(cx-19,cx+19):
                if AR(x,y): c.p(x,y,'j' if not AR(x-1,y) or not AR(x+1,y) or not AR(x,y-1) else 'r' if A2(x,y) else 'q' if any(A2(x+i,y+j) for i,j in ((1,0),(-1,0),(0,1))) else 'y' if x<cx+5 else 'g')
        shell(cx,163,14,15.5); water(cx,165,197,18,0)
for a in BAYS: bay(*a)
# ── 欄杆後面的水、欄杆
c.tag=3; c.r(0,204,720,14,'D'); c.r(0,204,720,2,'B')
for k in range(80): x,y,w=rnd(hs(k,1)*715),206+k%11,5+rnd(hs(k,2)*12); c.r(x,y,w,1,'i' if k%4 else 'B')
c.tag=0
BAL='''
.ssssssssss.
.sWWWwwnnds.
..sWwwnnds..
...sWwnds...
..sWWwnnds..
.sWWWwwnnds.
.sWWWwwnnds.
.ssWWwnndss.
...sWwnds...
..sWWwnnds..
.sWWWwwnnds.
.ssssssssss.
'''
for x0,x1 in ((301,419),(167,271),(449,553),(-5,79),(641,725)):
    n=6 if x1-x0>110 else 5
    for k in range(n): c.st(BAL,rnd(x0+(x1-x0)*(k+.5)/n)-6,205)
hbar(198,7); c.r(0,216,720,1,'s'); c.r(0,217,720,1,'W'); c.r(0,218,720,3,'w'); c.r(0,221,720,1,'n'); c.r(0,222,720,1,'s')
# ── 細柱：金色柱頭、圓柱身、石座上一顆星
ST4='''
......j......
......j......
.....jyj.....
.....jyj.....
....jyyqj....
..jjyyygqjj..
jyyyyyWggggqj
..jjyyggqjj..
....jygqj....
.....jgj.....
.....jgj.....
......j......
......j......
'''
def cols(x):
    gold(x-13,136,26,5)
    for j in range(5):
        w=11-j//2; 
        for i in range(-w,w+1): c.p(x+i,141+j,'j' if abs(i)==w else 'q' if i>w*.5 else 'y' if -w*.6<i<-w*.2 else 'p' if j<3 and i<w*.4 and (i+20)%5==0 else 'g')
    rect(x-11,146,22,5,stone)
    for i in range(18):
        q='s' if i in (0,17) else 'd' if i<4 else 'm' if i<6 else 'W' if i<10 else 'n' if i<12 else 'w' if i<16 else 'm'
        for y in range(151,184): c.p(x-9+i,y,q)
    rect(x-10,184,20,3,'W'); gold(x-12,187,24,6); rect(x-15,192,30,6,stone)
    rect(x-12,197,24,20,lambda i,j,w,h:'W' if i<3 else 'm' if i>w-4 else 'w'); c.r(x-8,199,16,16,'d'); c.r(x-7,200,14,14,'i'); c.r(x-7,200,14,2,'p'); c.r(x-7,200,2,14,'p'); c.st(ST4,x-7,200)
for x in (286,434,152,568,-2,722): cols(x)
# ── 樓下的拱洞：藍綠色的暗處、流下來的水、一圈石拱
c.r(0,223,720,36,'m'); c.r(0,223,720,5,'d')
for k,y in enumerate((228,237)):
    for x in range(-10+(k%2)*13,720,26): c.r(x,y,1,9,'d'); c.r(x+1,y,25,1,'w'); c.r(x+1,y+1,25,7,'n' if (x//26+k)%3 else 'm')
    c.r(0,y+8,720,1,'d')
ARC=[360,280,440,198,522,27,693]
for x in range(720): 
    for j,q in enumerate('jygqj'): c.p(x,245+j,q)
    for y in range(250,258): c.p(x,y,'s' if y==250 or x%31==0 else 'i' if hs(x//31,2)>.5 and y<256 else 'p')
for cx in ARC:
    I_=ell(cx,246,24,20); O_=ell(cx,246,33,29)
    for y in range(217,258):
        for x in range(cx-34,cx+34):
            if I_(x,y): c.p(x,y,'s' if not I_(x-1,y) or not I_(x+1,y) or not I_(x,y-1) else 'b' if y<236 and abs(x-cx)<13 or not I_(x-4,y-3) else 'B')
            elif O_(x,y) and y<246 and y>=223:
                a=math.atan2((246-y-.5)/29,(x+.5-cx)/33)/math.pi*9; u=a-int(a); c.p(x,y,'s' if not O_(x-1,y) or not O_(x+1,y) or not O_(x,y-1) else 'd' if u*11<1.1 else 'W' if u*11<2.4 else 'm' if I_(x+2,y) or I_(x-2,y) or I_(x,y+2) else 'n' if int(a)%2 else 'w')
    water(cx,236,258,21,0)
# ── 前面的水：水平的光條、柱子和瀑布的倒影
c.tag=4; c.r(0,258,720,66,'D'); c.r(0,258,720,1,'W'); c.r(0,259,720,2,'B')
for k in range(150):
    x,y,w=rnd(hs(k,11)*718),261+k%62,8+rnd(hs(k,12)*30); q='B' if k%3==0 else 'i' if k%3==1 else 'W' if k%6==2 else 'i'
    for i in range(w): c.p(x+i,y+(1 if i>w*.6 else 0),q)
for cx in ARC:
    for y in range(260,290):
        if hs(y,cx)>.42: w=5+rnd(hs(y,cx+1)*8); a=rnd((hs(y,cx+2)-.5)*7); c.r(cx-w+a,y,2*w,1,'i' if hs(y,cx+3)>.25 else 'P')
c.tag=0
# ── 近處的大柱：方柱、金環、水滴圓徽、星星嵌板
DROP='''
......W......
......W......
.....WWP.....
.....WPP.....
....WWPPi....
....WPPPi....
...WWPPPii...
...WPPPPii...
..WWPPPPiiD..
..WPPPPiiiD..
.WWPPPPiiiDD.
.WWWPPiiiiDD.
.WWWPPiiiDDD.
..WWPiiiDDD..
...PiiiDDD...
.....DDD.....
'''
def big(x):
    sh=lambda i,j,w,h: 'm' if i<w*.20 else 'n' if i<w*.40 else 'w' if i<w*.80 else 'W'
    gold(x-17,69,34,8); rect(x-31,77,62,12,lambda i,j,w,h:'W' if j==1 else 'm' if j>h-4 else sh(i,j,w,h)); c.r(x-16,78,1,10,'d'); c.r(x+15,78,1,10,'d')
    rect(x-28,88,56,12,lambda i,j,w,h:'d' if j<3 else sh(i,j,w,h)); rect(x-25,99,50,114,sh)
    for a,b,h in ((-14,106,9),(12,150,11),(-9,202,8),(16,118,7)): c.line(x+a,b,x+a+3,b+h//2,'d'); c.line(x+a+3,b+h//2,x+a+1,b+h,'d')
    for yy in range(-21,22):      # 圓徽
        for xx in range(-21,22):
            d=math.hypot(xx,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=20.4: c.p(x+xx,126+yy,'j' if d>19.3 else ('y' if v>.35 else 'g' if v>-.4 else 'q') if d>15.6 else 'j' if d>14.6 else 'b' if d>12.6 and v>0 else 'B')
    c.st(DROP,x-6,114)
    for i in range(-9,10): c.p(x+i,133+rnd(1.3*math.sin(i*.9)),'i'); c.p(x+i,136+rnd(1.3*math.sin(i*.9+1.4)),'i') if abs(i)<7 else None
    for j in range(40):       # 切角的薄荷嵌板
        w=11 if 4<=j<36 else 8; 
        for i in range(-w-1,w+2): c.p(x+i,163+j,'s' if abs(i)==w+1 or j in (0,39) or abs(i)>8 and j in (4,35) else 'd' if j<4 or i<-w+2 else 'p' if j<7 else 'i')
    c.st('''
.......j.......
.......j.......
......jyj......
......jyj......
......jyj......
.....jyyqj.....
.....jyygj.....
....jyyygqj....
..jjyyyWggqjj..
jyyyyyWWgggggqj
..jjyyyWggqjj..
....jyyggqj....
.....jyggj.....
.....jygqj.....
......jgj......
......jgj......
......jqj......
.......j.......
.......j.......
''',x-7,174)
    gold(x-26,212,52,8)
    for j in range(10):
        w=22+j*7//10; [c.p(x+i,220+j,'s' if abs(i)==w else 'm' if i<-w*.55 else 'n' if i<w*.35 else 'W') for i in range(-w,w+1)]
    rect(x-30,229,60,13,lambda i,j,w,h:'W' if j==1 else sh(i,j,w,h)); c.st('....s....\n...sds...\n.s.sds.s.\nsdsdddsds\n.s.sds.s.\n...sds...\n....s....'.replace('s','d').replace('ddddddddd','ddddddddd'),x-4,231)
    gold(x-32,241,64,7); rect(x-32,248,64,10,lambda i,j,w,h:'i' if i>w*.72 else 'p' if j<3 or i>w*.3 else 'r'); c.r(x-36,258,72,1,'W')
for x in (112,608): big(x)
# ── 藤：大片的葉子（深綠描邊）、奶黃的花、一串一串垂下來
def leafo(c,x,y,n,w,ang,b=0):
    ca,sa=math.cos(ang),math.sin(ang); m=int(n)+2; S={}
    for Y_ in range(rnd(y)-m,rnd(y)+m+1):
        for X_ in range(rnd(x)-m,rnd(x)+m+1):
            dx,dy=X_-x,Y_-y; s=(dx*ca+dy*sa)/n; q=-dx*sa+dy*ca
            if 0<=s<=1:
                hw=w/2*math.sin(math.pi*min(1,s**.75))**.8
                if abs(q)<=hw: S[(X_,Y_)]=GR[max(1,min(3,(3 if (q*ca>0 if abs(ca)>.35 else q*(-sa)>0) else 2)-b))] if abs(q)>.5 or s>.8 else GR[max(1,2-b)]
    for (X_,Y_) in S:
        for i,j in ((1,0),(-1,0),(0,1),(0,-1)):
            if (X_+i,Y_+j) not in S: c.p(X_+i,Y_+j,'z')
    for (X_,Y_),q in S.items(): c.p(X_,Y_,q)
BLOS='''
..yyWy..
.yyWWyy.
yyWWWyyy
yWWgWWyy
yyWgyWyy
.yyWyyy.
..yyyy..
'''
LF=S3(c='.'); BK,c=c,LF
def strand(x,y,n,sd):
    c.tag=1; c.grp+=1
    for k in range(n):
        c.av=k*8+4; a=x+math.sin(k*.9+sd)*1.2; [c.p(rnd(a)+i,y+k*8+j,'z' if i else 'f') for j in range(9) for i in (0,1)]
        s=1 if (k+sd)%2 else -1; leafo(c,a+s*1.5,y+k*8+1,8.4,6.4,HP-s*1.12,0 if k%3 else 1); leafo(c,a-s*1.5,y+k*8+5,7.6,6,HP+s*1.12,1 if k%3==1 else 0)
    c.av=n*8+4; leafo(c,x+math.sin(n*.9+sd)*1.2,y+n*8,10.5,7.6,HP)
def garland(x0,x1,sd):
    c.tag=2; c.grp+=1; c.av=0; rd=random.Random(sd); n=rnd((x1-x0)/6.2)
    for lv in (1,0):
        for k in range(n+1):
            x=x0+(x1-x0)*k/n; leafo(c,x+rd.uniform(-1,1),72+rd.uniform(-2,2)+(2 if lv else 0),11 if lv else 10,9,HP+rd.uniform(-.9,.9)+(k/n-.5)*-.7,lv)
    for k in range(rnd((x1-x0)/13)): c.st(BLOS,rnd(x0+3+k*13+rd.uniform(-2,2)),73+rnd(rd.uniform(-2,4)))
for L_,G_ in ((((150,5,1),(173,3,2)),(144,190,3)),(((258,5,4),(283,4,5),(308,2,6)),(246,320,7)),(((411,2,8),(436,4,9),(461,5,10)),(400,474,11)),(((547,3,12),(570,5,13)),(530,576,14)),(((4,4,15),(30,3,16),(690,3,17),(714,4,18)),None)):
    for x,n,sd in L_: strand(x,78,n,sd)
    if G_: garland(*G_)
garland(-4,40,19); garland(682,724,20); c=BK
# ══ 地面：照 ground.png——斜斜反光的大理石、睡蓮水渠、金邊 ══
G=S3(c='.'); G.r(0,271,720,1,'s')
for k,x in enumerate(range(-70,800,58)):
    for y in range(272,292):
        o=(292-y)*.62*(1 if (k%3) else -.12); a,b=rnd(x+o),rnd(x+58+(292-y)*.62*(1 if ((k+1)%3) else -.12))
        for xx in range(a,b):
            v=(xx-x+(y-272)*.62)%40; G.p(xx,y,'s' if xx==a else 'W' if y==272 else 'W' if v<9 or 14<v<18 else 'm' if v>30 else 'P' if v>24 else 'w')
G.r(0,292,720,1,'s'); G.r(0,293,720,4,'W'); G.r(0,297,720,2,'m'); G.r(0,299,720,1,'d'); G.r(0,300,720,1,'s'); G.r(0,301,720,13,'D'); G.r(0,301,720,2,'B')
PAD='''
......zzzzzzzzz......
...zzzfLLLLLLfzzzz...
.zzfLLLuuuLLLLLLffzz.
zfLLLuuuuLLzzLLLLLffz
zfLLLLuuLLLLzzLLLfffz
.zffLLLLLLLLLLLLfffz.
..zzzfffffffffffzzz..
.....zzzzzzzzzzz.....
'''
LOT='''
.........v.........
....v...vhv...v....
...vhv.vhhhv.vhv...
..vhhhvhhhhhvhhRv..
v.vhhhhvhhhvhhhRv.v
hvvhhhhhvhvhhhRRvvh
vhhvhhhhhvhhhRRvRRv
.vhhvhhhhyhhRRvRRv.
..vhhhvhyyyhRvRRv..
...vvRRRRRRRRRvv...
.....vvvvvvvvv.....
'''
P.update(v='#d886a6',R='#f7b7cf',h='#ffeef5')
for x,f in ((36,0),(66,1),(132,0),(206,0),(246,1),(316,0),(396,0),(428,1),(500,0),(566,0),(604,1),(676,0)): (G.st(PAD,x-1,304),G.st(LOT,x,297)) if f else G.st(PAD,x,303)
G.r(0,314,720,1,'s'); G.r(0,315,720,1,'W'); G.r(0,316,720,1,'m'); G.r(0,317,720,1,'j'); G.r(0,318,720,1,'y'); G.r(0,319,720,2,'g'); G.r(0,321,720,1,'q'); G.r(0,322,720,1,'j'); G.r(0,323,720,1,'s')
for x in range(20,720,86): G.r(x,317,1,6,'j')
# ══ 教具：照 mid.png 的分數水盤——六等分的大圓盤、高腳小盤、貝殼 ══
Q=O3(122,97); q=61
def cy(x,rx,b=0): u=(x+.5-q)/rx; return 'mnwWwnmd'[max(0,min(7,(1 if u<-.86 else 2 if u<-.5 else 3 if u<-.14 else 4 if u<.30 else 5 if u<.62 else 6 if u<.86 else 7)+b))]
for k in range(13): Q.el(q,57+k,59,24.5,lambda x,y: cy(x,59,0))
for x in range(2,121):
    yb=57+24.5*math.sqrt(max(0,1-((x+.5-q)/59)**2))
    for j,t in ((1,'d'),(2,'W'),(9,'j'),(10,'y'),(11,'g'),(12,'q')): Q.p(x,rnd(yb+j),t)
    if (x-4)%15==0: [Q.p(x,rnd(yb+j),'d') for j in (3,4,5,6,7,8)]
Q.el(q,57,59,24.5,'d'); Q.el(q,56.6,58,23.7,lambda x,y:'W' if x<q+6 else 'w'); Q.el(q,57,52.6,20,'s'); Q.el(q,57.6,51.8,19.2,'b'); Q.tag=1; Q.el(q,59,50.8,17.6,lambda x,y:'B' if y<46 else 'D'); Q.tag=0
def bar(an):          # 隔板：上面亮、前面有厚度
    ca,sa=math.cos(an*D2R),math.sin(an*D2R)
    for s in range(-700,701):
        t=s/700; x,y=q+51.6*t*ca,57.6+19*t*sa
        if an==90:
            for i in range(-3,4): Q.p(rnd(x)+i,rnd(y)-2,'s' if abs(i)==3 else 'W' if i<1 else 'm')
        else:
            for j,t_ in enumerate('sWwwnds'): Q.p(rnd(x),rnd(y)-4+j,t_)
for an in (30,150,90): bar(an)
for w,y,h in ((9,51,5),(7,47,4)):          # 高腳
    for j in range(h):
        for i in range(-w,w+1): Q.p(q+i,y+j,'s' if abs(i)==w or j==h-1 else 'W' if i<-w*.2 else 'w' if i<w*.4 else 'm')
for y in range(27,47):
    w=3+(1 if y<30 or y>43 else 0)
    for i in range(-w,w+1): Q.p(q+i,y,'s' if abs(i)==w else 'W' if i<0 else 'w' if i<2 else 'd')
for j,(w,t) in enumerate(((5,'j'),(6,'y'),(6,'g'),(6,'q'),(5,'j'))): [Q.p(q+i,23+j,'j' if abs(i)==w else 'y' if t=='g' and i<-2 else t) for i in range(-w,w+1)]
for y in range(8,24):          # 上面的小盤
    h=20*math.sqrt(max(0,1-((y-8)/17)**2)); 
    for x in range(rnd(q-h),rnd(q+h)+1): u=(x-q)/max(1,h); Q.p(x,y,'s' if x in (rnd(q-h),rnd(q+h)) else 'W' if -.6<u<-.2 else 'w' if u<.25 else 'n' if u<.6 else 'm')
Q.el(q,8,21,5.4,'s'); Q.el(q,7.7,20,4.7,'W'); Q.el(q,8,16.6,3.5,'b'); Q.tag=2; Q.el(q,8.6,15.6,2.7,'D'); Q.tag=0
for i,(dx,dy,r) in enumerate(((-15,3,3.2),(-19,0,2.2),(15,3,3.2),(19,0,2.2),(-11,8,2.4),(11,8,2.4))):      # 貝殼旁邊的金色捲花
    for yy in range(-4,5):
        for xx in range(-4,5):
            d=math.hypot(xx,yy)
            if d<=r+.4: Q.p(q+dx+xx,84+dy+yy,'j' if d>r-.5 else 'y' if xx+yy<0 else 'g')
shell(q,93,16,19,Q,'jqdnwW')
if __name__=='__main__':
    # ── 天空自己一層：雲慢慢飄過圓頂和窗外（左右接得起來）
    SK=S3(720,190,'c'); SK.r(0,34,720,26,'e'); SK.r(0,88,720,102,'e')
    for x in range(720):
        for y in range(28,40): SK.p(x,y,'c' if y<33+3*math.sin(x/360*math.pi*6)+2*math.sin(x/360*math.pi*14) else 'e')
    # 積雲：一球一球手排，上半白、下半淡藍（(x, 往上幾格, 半寬, 半高)）
    CU=dict(大=([(14,5,12,6),(30,10,13,10),(46,17,14,12),(62,13,14,12),(78,8,13,8),(92,4,10,5)],104,34),長=([(10,4,10,5),(24,8,11,8),(38,12,12,9),(52,9,11,8),(66,14,12,10),(82,10,12,8),(96,6,11,6),(110,3,9,4)],122,28),中=([(10,4,9,5),(22,9,11,9),(36,13,12,10),(50,8,11,8),(62,4,9,5)],74,26),小=([(8,3,8,4),(18,7,9,7),(29,5,9,6),(39,3,7,4)],48,17),薄=([(10,2,11,3),(26,4,12,4),(42,3,12,3),(56,2,9,2)],68,9))
    for n,x,b,hi in (('中',206,34,0),('大',286,31,0),('長',352,56,0),('小',480,18,0),('中',470,40,0),('薄',392,14,0),('大',560,52,0),('小',664,30,0),('中',18,48,0),('小',96,26,0),('薄',150,18,0),('長',90,58,0),  ('小',20,122,1),('中',84,146,1),('小',176,118,1),('小',214,138,1),('中',330,130,1),('小',402,124,1),('小',470,144,1),('中',520,124,1),('小',606,138,1),('薄',640,112,1),('薄',270,112,1)):
        L_,W_,H_=CU[n]; T=skc.cloud([(a,b_,c_,d_) for a,b_,c_,d_ in L_],W_,H_+8,H_+2,())
        for yy in range(T.shape[0]):
            for xx in range(T.shape[1]):
                v=T[yy,xx]; y=b-T.shape[0]+yy+4
                if v and (0<=y<62 if not hi else 88<=y<160): SK.p((x+xx)%720,y,'W' if v==1 or v==2 and yy<T.shape[0]*.52 else 'P')
    save2('water',c,G,Q,P,(255,255,255),.05,SK,LF)
