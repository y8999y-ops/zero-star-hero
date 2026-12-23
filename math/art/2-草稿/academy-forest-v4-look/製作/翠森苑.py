from ad0 import *
import numpy as np
P=dict(s='#2c1e19',a='#3d2a22',b='#573b29',c='#744d2f',d='#936437',e='#b07b42',f='#cb9550',t='#e5b56b',T='#f8d894',z='#2e5630',h='#4c8038',l='#75ae40',L='#a7d04c',u='#d6ec80',i='#a8d9b4',I='#cfeed0',w='#fff4d2',W='#fffef4',y='#ffe07c',g='#f6b044',j='#b8782c',G='#3f7a4a',H='#5a9a58')
WD='sbcdeftT'; GR='zhlLu'
c=S3(c='a')
# ── 樹洞內壁：直的木紋，深淺不一、有木節
rd=random.Random(2)
for k in range(150):
    x,y,h,w=rd.randint(0,719),rd.randint(-20,190),rd.randint(20,90),rd.choice((1,2,3,5)); t='b' if k%3 else 's'
    for j in range(h): 
        if 0<=y+j<238: c.r(x+round(1.6*math.sin((y+j)/17+k)),y+j,w if .15<j/h<.85 else max(1,w-1),1,t)
for x,y in ((52,96),(150,176),(566,120),(676,150),(632,60),(96,206)):
    for r_,q in ((9,'b'),(7,'a'),(5,'b'),(3,'s')): c.el(x,y,r_*.7,r_,q)
def limb(pts,ws,R=WD,b=0,seed=0,groove=6):          # 粗樹根：順著彎的木紋、樹皮溝、木節；亮暗看它朝哪一邊
    n=len(pts); P2=[pts[0]]+list(pts)+[pts[-1]]; S=[]
    for k in range(n-1):
        p0,p1,p2,p3=P2[k:k+4]
        for q in range(40):
            u=q/40; f=lambda a,b_,c_,d: .5*((2*b_)+(-a+c_)*u+(2*a-5*b_+4*c_-d)*u*u+(-a+3*b_-3*c_+d)*u**3); S.append((f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1]),ws[k]+(ws[k+1]-ws[k])*u))
    A=np.array(S); M=max(ws)+4; x0,x1=int(max(0,A[:,0].min()-M)),int(min(720,A[:,0].max()+M)); y0,y1=int(max(0,A[:,1].min()-M)),int(min(324,A[:,1].max()+M)); d=np.gradient(A[:,:2],axis=0); d/=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]))[:,None]; nx,ny=-d[:,1],d[:,0]; li=nx*-.6+ny*-.8
    rd=random.Random(seed); gv=[(rd.uniform(-.8,.8),rd.uniform(0,6),rd.uniform(.05,.12),rd.uniform(20,46)) for _ in range(groove)]
    for y in range(y0,y1):
        for x in range(x0,x1):
            q=(A[:,0]-x-.5)**2+(A[:,1]-y-.5)**2; k=int(np.argmin(q/A[:,2]**2)); w=A[k,2]
            if q[k]>w*w: continue
            v=((x+.5-A[k,0])*nx[k]+(y+.5-A[k,1])*ny[k])/w; e=(1-abs(v))*w; B=v*li[k]
            t=6 if B>.62 else 5 if B>.34 else 4 if B>.02 else 3 if B>-.32 else 2 if B>-.62 else 1
            for o,ph,am,ln in gv:
                dv=(v-(o+am*math.sin(k/ln*6.28+ph)))*w
                if 0<=dv<1.1 and math.sin(k/ln*2.1+ph*2)>-.35: t=max(1,t-2)
                elif -1.1<=dv<0 and math.sin(k/ln*2.1+ph*2)>-.35: t=min(6,t+1)
            if e<1.1: t=0 if B<.25 else 2
            c.p(x,y,R[max(0,min(len(R)-1,t+b if t else 0))])
def knot(x,y,r):
    for q,R_ in ((1.0,'s'),(.82,'c'),(.6,'e'),(.44,'c'),(.28,'a')): c.el(x,y,r*q*.8,r*q,R_)
for sg in (-1,1):       # 後面一層：暗兩階
    m=lambda L:[(X+sg*(x-X),y) for x,y in L]
    limb(m([(264,-9),(225,45),(250,105),(225,165),(180,240)]),[11,11,12,12,18],b=-2,seed=3); limb(m([(86,20),(124,120),(112,180),(84,243)]),[12,12,14,19],b=-2,seed=4); limb(m([(30,60),(14,130),(34,190),(20,240)]),[10,11,13,18],b=-2,seed=5)
for sg in (-1,1):       # 前面的大根
    m=lambda L:[(X+sg*(x-X),y) for x,y in L]
    limb(m([(321,12),(273,51),(254,108),(276,168),(252,210),(208,245)]),[15,17,15,16,18,23],seed=6,groove=8); limb(m([(150,18),(174,105),(186,156),(156,198),(112,245)]),[11,14,15,18,24],seed=7,groove=7); limb(m([(279,166),(309,204),(352,246)]),[10,12,17],seed=8); limb(m([(180,160),(219,207),(262,246)]),[8,10,15],seed=9); limb(m([(262,196),(244,222),(226,246)]),[7,9,12],seed=10)
    knot(X+sg*(262-X) if 0 else X+sg*-98,140,7); knot(X+sg*-172,132,6)
limb([(60,-6),(99,51)],[15,21],seed=11); limb([(660,-6),(621,51)],[15,21],seed=11)
limb([(99,52),(165,22),(255,30),(360,15),(465,30),(555,22),(621,52)],[21,16,14,15,14,16,21],seed=12,groove=10)
# ── 圓窗：木圈有年輪接縫；窗外有陽光、遠樹、近葉
def window(cx,cy,R,rr,n):
    for y in range(int(cy-R-rr)-1,int(cy+R+rr)+2):
        for x in range(int(cx-R-rr)-1,int(cx+R+rr)+2):
            dx,dy=x+.5-cx,y+.5-cy; d=math.hypot(dx,dy); v=(dx*-.6+dy*-.8)/max(1,d)
            if d<=R: c.p(x,y,'I')
            elif d<=R+1.3: c.p(x,y,'s')
            elif d<=R+rr:
                k=(d-R)/rr; a=math.atan2(dy,dx)/6.2832*n; seg=int(a+50); u=(a+50)-seg; t=(5 if v>.45 else 4 if v>-.1 else 3 if v>-.6 else 2)
                if k<.16: q=t+1
                elif k<.46: q=t+(1 if seg%3==0 else 0)
                elif k<.52: q=0
                elif k<.62: q=t+1
                elif k<.93: q=t-1+(1 if seg%4==1 else 0)
                else: q=0
                if u*6.2832*d/n<1.1 and .16<k<.93: q=0 if k<.5 else 1
                if abs(math.sin(d*2.4+seg))<.16 and .18<k<.9: q=max(1,q-1)
                c.p(x,y,WD[max(0,min(6,q))])
def view(cx,cy,R,sd):
    IN=lambda x,y: math.hypot(x+.5-cx,y+.5-cy)<=R
    for y in range(int(cy-R)-1,int(cy+R)+2):
        for x in range(int(cx-R)-1,int(cx+R)+2):
            if IN(x,y): c.p(x,y,'W' if math.hypot(x-cx+R*.2,y-cy+R*.25)<R*.34 else 'w' if math.hypot(x-cx+R*.2,y-cy+R*.25)<R*.52 else 'I' if y<cy+R*.45 else 'i')
    rd=random.Random(sd)
    for a,b,rx,ry in ((-.7,.62,.42,.30),(.1,.80,.5,.24),(.74,.56,.40,.34)): leafcloud(c,cx+a*R,cy+b*R,rx*R,ry*R,'iHiI' if 0 else 'HiiI',sd+int(a*9),int(R*1.6),IN,2)
    for a,b,rx,ry in ((-.86,-.62,.46,.34),(-.3,-.92,.5,.24),(.5,-.88,.42,.24),(.92,-.42,.34,.40),(-.92,.42,.30,.30),(.86,.72,.42,.34),(-.52,.92,.46,.26),(.24,.98,.40,.2)): leafcloud(c,cx+a*R,cy+b*R,rx*R,ry*R,GR,sd+int(b*11)+int(a*5),int(R*2.2),IN,2)
window(X,102,54,20,26); view(X,102,53,3)
def bar(x0,y0,w,h,vert):
    for j in range(h):
        for i in range(w): k=(i if vert else j); n=(w if vert else h); c.p(x0+i,y0+j,WD[0 if k in (0,n-1) else 5 if k==1 else 4 if k<n*.5 else 2])
bar(X-4,48,8,108,True); bar(X-54,98,108,8,False)
for y in range(-20,21):
    for x in range(-20,21):
        d=math.hypot(x+.5,y+.5); v=(-x*.6-y*.8)/max(1,d)
        if d<19: c.p(X+x,102+y,'s' if d>18 else WD[6 if v>.5 and d>15 else 5 if v>0 else 3 if v>-.6 else 2] if d>11.6 else 's' if d>10.6 else 'W' if math.hypot(x+3,y+4)<5 else 'I')
for sg in (-1,1):
    cx=X+sg*143; window(cx,90,24,12,16); view(cx,90,23,9+sg); bar(cx-3,66,6,48,True); bar(cx-24,87,48,6,False); ball(c,cx,90,5,'scdeft')
# ── 地板：一條一條木板，前面的比較寬；木紋、釘子、陽光
y=240
for k,h in enumerate((8,10,12,14,17,23)):
    xs=((-20,120,260,400,540,680),(-60,70,214,350,496,630),(-10,150,300,470,590),(-80,60,230,390,520,660),(-30,130,280,440,600),(-90,80,240,400,560,690))[k]
    for n,x in enumerate(xs):
        x1=xs[n+1] if n+1<len(xs) else 740; t=(4,5,3,5,4,4,5)[(n*3+k*2)%7]
        for j in range(h):
            for xx in range(max(0,x),min(720,x1)): c.p(xx,y+j,WD[0 if j==h-1 or xx==x else min(7,t+1) if j==0 or xx==x+1 else max(1,t-1) if j==h-2 else t])
        rd=random.Random(k*31+n)
        for q in range((x1-x)//22): a,b,w=rd.randint(x+4,x1-20),rd.randint(2,max(2,h-4)),rd.randint(8,26); [c.p(a+i,y+b+(1 if 6<i<w-5 and q%3==0 else 0),WD[t-1]) for i in range(w) if a+i<x1-2]
        for a in (x+4,x1-5): c.p(a,y+h//2,'s')
    y+=h
for a,yy,w in ((-150,248,96),(-58,246,74),(30,250,92),(118,247,70),(-104,259,84),(64,262,96),(190,257,60),(-214,262,60)):      # 圓窗照進來的光
    for j in range(8):
        W=w-abs(j-3)*9-(j*7)%5; 
        for i in range(W):
            xx,yy2=X+a+abs(j-3)*5+i,yy+j
            if c.at(xx,yy2) in 'defc': c.p(xx,yy2,'T' if c.at(xx,yy2)=='f' or j in (2,3,4) and c.at(xx,yy2)=='e' else 't')
# ── 花燈：垂下來的鈴蘭燈
LAMP='''
.......hzh.......
......hlLhz......
.....ggyyygg.....
...ggyWWWWWygg...
..gyWWWWWWWWWyg..
.gyWWWyWWWyWWWyg.
.gyWWyyWWWyyWWyg.
gyWWWyWWWWWyWWWyg
gyWWyyWWWWWyyWWyg
gyWyygWWWWWgyyWyj
gyyygyWWWWWygyyyj
gyyggyWWWWyygggyj
.gyg.gyWWWyg.ggj.
..g..gyyWyyg..j..
......gyyyg......
.......ggg.......
'''
def lamp(x,y,cord):
    for j in range(cord): c.p(x+8+round(math.sin(j/5)),y-cord+j,'z'); c.p(x+9+round(math.sin(j/5)),y-cord+j,'h') if j%6<2 else None
    for v in range(-13,24):         # 暖光
        for u in range(-13,30):
            d=math.hypot((u-8)/19,(v-9)/16)
            if d<1 and c.at(x+u,y+v) in 'abcde': q=c.at(x+u,y+v); c.p(x+u,y+v,'abcdef'[min(5,'abcde'.index(q)+(2 if d<.6 else 1))])
    c.st(LAMP,x,y)
# ── 兩根木柱
for sg in (-1,1):
    x=X+sg*258
    for i in range(37):
        u=i/36; t=0 if i in (0,36) else 5 if u<.08 else 6 if u<.3 else 5 if u<.52 else 4 if u<.74 else 3 if u<.9 else 2
        for y in range(44,226): c.p(x-18+i,y,WD[max(0,t-(0 if sg<0 else 1) if t else 0)])
    rd=random.Random(20+sg)
    for k in range(16): 
        a,b,h=rd.randint(-15,14),rd.randint(50,190),rd.randint(14,50)
        for j in range(h): 
            xx=x+a+round(math.sin((b+j)/13+k)*1.2); q=c.at(xx,b+j)
            if q in WD: c.p(xx,b+j,WD[max(1,WD.index(q)-2)])
    knot(x-4,120,6); knot(x+7,172,5)
    for y,w,h in ((220,46,13),(232,56,17)): 
        for j in range(h):
            for i in range(w): u=i/w; c.p(x-w//2+i,y+j,WD[0 if j in (0,h-1) or i in (0,w-1) else 6 if j==1 else (5 if u<.4 else 4 if u<.75 else 3)-(1 if j>h*.6 else 0)])
    for k in range(18): a=k/18; xx=x+sg*-1*(18+round(16*a)); yy=98-round(10*math.sin(a*3.1)); c.r(xx,yy,2,2,'z' if k%4 else 'h')
    lamp(x+sg*-34-8,98,0)
for x,y,co in ((178,42,24),(216,18,14),(486,38,26),(524,22,16)): lamp(x,y,co)
# ── 葉子：上面的樹冠、垂藤、根上的草叢和白花
rd=random.Random(7)
for x,y,rx,ry in ((14,2,34,16),(60,-2,30,14),(104,4,28,13),(150,-4,24,11),(236,-4,30,12),(276,-3,22,10),(356,-6,26,10),(440,-4,28,12),(482,-3,24,11),(570,-3,28,12),(618,4,28,14),(662,-2,30,14),(708,2,30,17)): leafcloud(c,x,y,rx,ry,GR,int(x),int(rx*3.4),None,2)
def vine(x,y,n,seed):
    for k in range(n): vleaf(c,2 if k<n-2 else 3,x+round(math.sin(k*.9+seed)*3)-4+(3 if k%2 else -3),y+k*6,GR,k%2==0)
for x,y,n in ((40,14,10),(98,14,5),(148,6,4),(200,4,7),(258,6,3),(312,2,3),(404,2,3),(462,6,3),(520,4,7),(574,8,4),(620,14,5),(680,14,10),(136,40,4),(584,40,4),(22,12,6),(700,12,6)): vine(x,y,n,x)
def tuft(x,y,w,sd,fl=0):       # 一叢草＋小白花
    leafcloud(c,x,y,w,w*.42,GR,sd,int(w*3.2),None,2)
    for k in range(fl): flower(c,round(x-w*.6+k*w*.75)-4,round(y-5+(k%2)*4),'W','w','g','h')
for a in ((262,150,20,1,2),(286,166,18,2,1),(222,222,15,3,1),(86,184,16,4,1),(436,150,20,5,1),(452,130,15,6,1),(496,186,17,7,1),(100,232,20,8,1),(180,236,22,9,0),(314,236,24,10,1),(404,238,22,11,0),(566,232,20,12,1),(606,228,20,13,2),(54,238,18,14,0),(672,238,20,15,1)): tuft(*a)
for x,y,s in ((206,240,1),(540,241,1)):       # 小蘑菇
    c.st('''
....ggggg....
..ggrrrrrgg..
.grrWWrrrrrg.
grrrWWrrWWrrg
grrrrrrrWWrrg
.gjjjjjjjjjg.
....jwwtj....
....jwwtj....
....jwwtj....
...jwwwttj...
'''.replace('r','j').replace('g','s'),x,y)
# ══ 地面：木台階、綠地毯、草 ══
G=S3(c='.'); G.r(0,271,720,1,'s')
for k,(yy,h) in enumerate(((272,10),(282,11))):
    for n,x in enumerate(range(-40-k*50,740,106)):
        t=(5,4,5,6,4)[(n+k*2)%5]
        for j in range(h):
            for xx in range(max(0,x),min(720,x+106)): G.p(xx,yy+j,WD[0 if xx==x or j==h-1 else 7 if j==0 else min(7,t+1) if xx==x+1 else t-1 if j==h-2 else t])
        rd=random.Random(n*7+k)
        for q in range(6): a,b,w=x+rd.randint(5,80),rd.randint(2,h-3),rd.randint(8,22); [G.p(a+i,yy+b,WD[t-1]) for i in range(w) if a+i<x+104]
def rug(x):
    for k in range(20):
        o=round((19-k)*.55); y=272+k; L=x+o; Rr=x+150-o
        G.r(L,y,Rr-L,1,'G'); G.r(L-6,y,6,1,'w' if k%3 else 'f'); G.r(Rr,y,6,1,'w' if k%3 else 'f')
        if k in (2,17): G.r(L+4,y,Rr-L-8,1,'T')
        elif 2<k<17: G.r(L+4,y,2,1,'T'); G.r(Rr-6,y,2,1,'T'); 
        if 4<k<16: 
            for a in range(L+10,Rr-10,9): G.p(a+(k%2)*4,y,'H')
    for k in range(-26,27):
        a=round((26-abs(k))*.27); G.p(x+75+k,281-a,'T'); G.p(x+75+k,281+a,'T'); 
        if abs(k)<19: b=round((19-abs(k))*.24); G.p(x+75+k,281-b,'y'); G.p(x+75+k,281+b,'y')
    G.st('..T..\n.TyT.\nTyyyT\n.TyT.\n..T..',x+73,279)
for x in (50,410): rug(x)
def gt(x,y,w,sd,fl=0):
    leafcloud(G,x,y,w,w*.36,GR,sd,int(w*3.2),None,2)
    for k in range(fl): flower(G,round(x-w*.5+k*w*.8)-4,round(y-6+(k%2)*4),'W','w','g','h')
for a in ((250,284,26,1,2),(290,288,16,2,0),(610,284,26,3,2),(652,288,16,4,1),(14,286,22,5,1),(374,289,14,6,0)): gt(*a)
G.band(0,720,293,WD,(0,7,6,5,4,2,0)); G.r(0,300,720,24,'c')
for x in range(720):
    for y in range(300,324): G.p(x,y,WD[2 if (y+round(2*math.sin(x/19)))%7 else 1])
G.r(0,300,720,3,'b'); G.r(0,323,720,1,'s')
for x in range(40,720,90):
    for j in range(13):
        for i in range(28): G.p(x+i,294+j,WD[0 if j in (0,12) or i in (0,27) else 7 if j==1 else (6 if i<9 else 5 if i<19 else 4)-(1 if j>8 else 0)])
for k,x in enumerate(range(0,720,45)): gt(x+22,312+(k%2)*4,13+(k*5)%6,30+k)
# ══ 教具：樹樁日晷 ══
Q=O3(112,96); q=56
for y in range(52,92):
    h=34+(3 if y>84 else 0)+round(1.6*math.sin(y/5)); 
    for x in range(q-h,q+h+1): u=(x-q+h)/(2*h); t=5 if u<.12 else 6 if u<.26 else 5 if u<.44 else 4 if u<.66 else 3 if u<.86 else 2; Q.p(x,y,WD[t])
rd=random.Random(9)
for k in range(26):
    a,b,h=rd.randint(-31,31),rd.randint(54,72),rd.randint(12,34)
    for j in range(h):
        x=q+a+round(math.sin((b+j)/8+k)*1.4); y=b+j
        if y<92 and Q.at(x,y) in WD: Q.p(x,y,WD[max(1,WD.index(Q.at(x,y))-2)]); 
        if y<92 and Q.at(x+1,y) in WD and k%2: Q.p(x+1,y,WD[min(6,WD.index(Q.at(x+1,y))+1)])
Q.el(q,51,46,13,'c'); Q.el(q,48,46,13,'d'); Q.el(q,47,45,12,'f'); Q.el(q,46.6,43,11,'t')
for r_ in (.92,.80,.66): 
    for a in range(0,360,2): Q.p(round(q+43*r_*math.cos(math.radians(a))),round(46.6+11*r_*math.sin(math.radians(a))),'e')
for k in range(7): Q.el(q,43-k*.9,37,12.5,'j' if k<2 else 'e' if k<4 else 'f')
Q.el(q,36,38,13,'j'); Q.el(q,35.6,37,12.4,lambda x,y:'W' if x<q-10 else 'w'); Q.el(q,35.8,33.5,10.8,'e'); Q.el(q,35.8,32.5,10.2,lambda x,y:'W' if x+y*2<q+66 else 'w')
for k in range(12):
    a=k*math.pi/6; x,y=q+28*math.cos(a),35.6+8.6*math.sin(a)
    if k%3==0: Q.r(round(x)-2,round(y)-1,5,3,'s'); Q.r(round(x)-1,round(y),3,1,'g')
    else: Q.r(round(x)-1,round(y),3,1,'c')
for k in range(60): a=k*math.pi/30; Q.p(round(q+32*math.cos(a)),round(35.7+10*math.sin(a)),'c')
for a in range(0,360,3): Q.p(round(q+19*math.cos(math.radians(a))),round(35.6+5.8*math.sin(math.radians(a))),'f')
for k in range(24): Q.r(q-6-k,37+k//6,3,2,'e' if k<22 else 'f')          # 晷針的影子
for k in range(29):        # 晷針：金色三角片
    y=36-k; a=q-4+k*.78; b=q+11+k*.36; 
    for x in range(round(a),round(b)+1): u=(x-a)/max(1,b-a); Q.p(x,y,'j' if x==round(a) else 'W' if u<.18 else 'y' if u<.62 else 'g' if u<.9 else 'j')
Q.r(q-5,36,18,2,'j')
def qt(x,y,w,sd,fl=0):
    leafcloud(Q,x,y,w,w*.5,GR,sd,int(w*4),None,2)
    for k in range(fl): flower(Q,round(x-4+k*8),round(y-5),'W','w','g','h')
qt(14,48,11,1); qt(98,50,11,2,1); qt(30,88,14,3); qt(86,89,14,4,1); qt(56,62,8,5)
for k in range(5): vleaf(Q,2 if k<4 else 3,50+(k%2)*6,62+k*5,GR,k%2==0)
for x,y in ((14,14),(94,10),(36,4)): Q.st(ST3.replace('j','g'),x,y)
Q.out()
if __name__=='__main__': save('adt',c,G,Q,P,(226,230,188),.12)
