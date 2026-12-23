from ad0 import *
P=dict(s='#7d80c6',d='#a5a6e0',m='#c3c3f1',w='#dbdaf9',l='#eeedfd',h='#fdfdff',S='#7a80cb',A='#959bdd',B='#aaaee9',C='#bcbff2',D='#cdcff8',k='#5a90d3',r='#83b6ee',p='#abd5f8',P='#d2edfd',W='#f4fcff',j='#b0824a',q='#d9a75c',g='#f4cd80',y='#ffecb8',n='#5463b8',N='#404d9c')
ST='sdmwlh'; WA='SABCD'; IC='krpPW'; GO='jqgy'
c=S3(c='B')
c.wall(0,0,720,150,44,15,WA+'D',lambda x,y:3 if y>70 else 2 if y>24 else 1,joint=1,var=8)
FIR='''
........W........
........W........
.......WWP.......
......WWWPP......
.......WPP.......
.....WWWWPPP.....
....WWWWPPPPp....
......WWPPp......
....WWWWWPPPp....
...WWWWWPPPPpp...
..WWWWPPPPPPPpp..
.....WWPPPpp.....
...WWWWWPPPPpp...
..WWWWWPPPPPPpp..
.WWWWWPPPPPPPppp.
WWWWPPPPPPPPPpppp
....WWWPPPPpp....
..WWWWWPPPPPPpp..
.WWWWWPPPPPPPppp.
WWWWWPPPPPPPPpppp
.......prr.......
.......prr.......
'''
def gothic(cx,hw,y0,ys,y1,moon=False,big=False):   # 尖拱窗
    def half(y,H,Y0): 
        if y>=ys: return H
        t=(ys-y)/(ys-Y0); return H*(1-t**1.85) if t<1 else 0
    for y in range(y0-9,y1+1):
        for q,(e,t) in enumerate(((9,0),(8,4),(6,5),(4,3),(2,1))):
            h=half(y,hw+e,y0-e)
            if h>.4:
                for x in range(round(cx-h),round(cx+h)): c.p(x,y,ST[max(0,t-(1 if x>cx and t>1 else 0))])
        h=half(y,hw,y0)
        if h>.4:
            for x in range(round(cx-h),round(cx+h)): v=(y-y0)/(y1-y0); c.p(x,y,'k' if v<.18 else 'r' if v<.62 else 'p')
    inn=lambda x,y: y0<=y<y1 and abs(x+.5-cx)<half(y,hw,y0)-.3
    rd=random.Random(cx)
    for k in range(9 if big else 4):       # 夜空裡淡淡的雲霧
        a,b,w=rd.uniform(-hw,hw*.6),rd.uniform(.2,.75),rd.randint(12,34)
        for j in range(3):
            for i in range(w-abs(j-1)*8): X_,Y_=round(cx+a+i+abs(j-1)*4),round(y0+b*(y1-y0))+j; 
            for i in range(w-abs(j-1)*8):
                X_,Y_=round(cx+a+i+abs(j-1)*4),round(y0+b*(y1-y0))+j
                if inn(X_,Y_): c.p(X_,Y_,{'k':'r','r':'p','p':'P'}[c.at(X_,Y_)] if c.at(X_,Y_) in 'krp' else c.at(X_,Y_))
    if moon:
        for y in range(-30,31):
            for x in range(-30,31):
                d=math.hypot(x,y); a,b=cx+3+x,66+y
                if d<=30 and inn(a,b): c.p(a,b,'p') if d>26 else c.p(a,b,'P' if d>24.6 else 'W')
        for x,y,r in ((-9,-10,6),(8,-3,8),(-4,9,7),(13,12,4),(-15,2,3),(3,-17,3)):
            for v in range(-r,r+1):
                for u in range(-r,r+1):
                    if u*u+v*v<=r*r: c.p(cx+3+x+u,66+y+v,'P' if (u+1)**2+(v+1)**2<(r-.6)**2 else 'p')
    F=[(-.74,0),(-.36,6),(.30,4),(.70,-1)] if big else [(-.5,2),(.45,-1)] if hw>18 else [(.0,2)]
    for a,dy in F:
        for j,l in enumerate(FIR.strip('\n').split('\n')):
            for i,q in enumerate(l):
                X_,Y_=round(cx+a*hw)-8+i,y1-22+dy+j
                if q!='.' and inn(X_,Y_): c.p(X_,Y_,q)
    for x in range(round(cx-hw),round(cx+hw)):
        for j in range(5):
            Y_=y1-1-j
            if j<2.5+1.8*math.sin(x/5.0) and inn(x,Y_): c.p(x,Y_,'W' if j>1 else 'P')
    for a in ((-.5,0,.5) if hw>18 else (0,)):     # 窗格：石條、上面小尖拱
        for y in range(ys-(26 if a==0 else 6),y1):
            for i,q in enumerate('lws'): 
                if inn(round(cx+a*hw)-1+i,y): c.p(round(cx+a*hw)-1+i,y,q)
    for k in range(1,4):
        y=ys+4+(y1-ys)*k//4
        for x in range(round(cx-hw),round(cx+hw)):
            if inn(x,y): c.p(x,y,'w'); c.p(x,y+1,'s')
    if hw>18:
        for sg in (-1,1):       # 上面兩個小尖拱和圓花窗
            for t in range(60): 
                u=t/60; x=cx+sg*hw*.5+(u-.5)*hw*.98; y=ys-2-(1-abs(u*2-1)**1.6)*18
                for j,q in enumerate('lws'): 
                    if inn(round(x),round(y)+j): c.p(round(x),round(y)+j,q)
        r=7 if big else 5
        for t in range(120):
            a=t*math.pi/60; x,y=cx+r*math.cos(a),ys-26+r*math.sin(a)+(6 if not big else 0)
            if inn(round(x),round(y)): c.p(round(x),round(y),'w' if math.sin(a)<0 else 's')
gothic(X,52,10,62,150,True,True)
for sg in (-1,1): gothic(X+sg*174,27,42,78,150); gothic(X+sg*101,15,46,72,150); gothic(X+sg*322,25,46,80,150)
for sg in (-1,1):       # 側窗上的大星光
    x,y=X+sg*174,64
    for k in range(-9,10): c.p(x,y+k,'W'); c.p(x+k,y,'W')
    for k in range(-3,4): c.p(x+k,y+k//1,'W' if abs(k)<2 else 'P'); c.p(x+k,y-k,'W' if abs(k)<2 else 'P')
    c.r(x-2,y-2,5,5,'W')
# ── 拱頂的肋
for cx,ro,so in ((X-157,94,80),(X+157,94,80),(X-333,90,78),(X+333,90,78)): c.arch(cx,52,ro,so,ro-12,so-13,ST,n=23,key=False)
c.arch(X,52,92,84,80,71,ST,n=23,key=False)
# ── 冰柱：一根一根，左亮右暗、中間一道光
def icicle(x,y,w,h):
    for k in range(h):
        u=k/h; r=w/2*(1-u)**.8; 
        for i in range(math.floor(x-r),math.ceil(x+r)+1):
            v=(i+.5-x)/max(.6,r); c.p(i,y+k,'k' if abs(v)>1.0-.25/max(1,r) else 'W' if -.55<v<-.1 else 'P' if v<.25 else 'p' if v<.62 else 'r')
def cluster(cx,L,y=0): [icicle(cx+a,y,w,h) for a,w,h in sorted(L,key=lambda q:q[2])]
for sg in (-1,1): cluster(X+sg*135,[(0,20,50),(-16,12,30),(17,13,32),(-29,9,20),(30,10,22),(-40,7,13),(41,7,15),(9,8,24),(-8,7,38),(24,6,12),(-23,6,11)]); cluster(X+sg*250,[(0,10,20),(-10,7,12),(9,6,14),(17,5,8)]); cluster(X+sg*48,[(0,8,14),(-8,6,9),(8,6,10)])
for sg in (-1,1):       # 吊著的柱托
    x=X+sg*71; c.torus(x,44,26,ST,((1,0),(1,4),(1,5),(1,4),(0,2),(0,0))); c.torus(x,50,20,ST,((0,3),(0,4),(-1,3),(-2,2),(-3,0))); cluster(x,[(0,12,30),(-7,6,13),(7,6,16)],55)
# ── 欄杆
c.r(0,148,720,34,'A'); c.r(0,148,720,4,'S')
BAL='''
.0000000000.
.0554433220.
..00000000..
...0454320..
...0454320..
..045543210.
.04555433210
045554433210
045554433221
045554433221
.04554433210
.0045544320.
...0454320..
...0454320..
..04554320..
.0455443210.
.0000000000.
.0554433220.
'''
def bal(x,y):
    for j,l in enumerate(BAL.strip('\n').split('\n')):
        for i,q in enumerate(l):
            if q!='.': c.p(x+i,y+j,ST[int(q)])
for x in range(2,720,16): bal(x,160)
c.band(0,720,147,ST,(0,5,5,4,4,3)); c.band(0,720,153,GO,(0,2,3,2,1,0)); c.band(0,720,178,ST,(0,5,5,4,4,3,3,2,1,0))
def crystal(cx,base,w,h,lean=0,R=IC):     # 一根水晶：尖頭、五個切面、右邊暗、稜線亮
    for k in range(h):
        u=k/h; y=base-k; r=w/2 if u<.68 else w/2*(1-(u-.68)/.32); r=r*(.86+.14*min(1,u*4)); x=cx+lean*u*h
        for i in range(math.floor(x-r),math.ceil(x+r)+1):
            v=(i+.5-x)/max(.7,r)
            if abs(v)>1.12: continue
            edge=abs(v)>1-.55/max(1,r)
            t=(4 if v<-.42 else 3 if v<.02 else 2 if v<.5 else 1); 
            if u>.68: t=min(4,t+(1 if v<.02 else 0))
            if abs(v+.42)<.6/max(1,r): t=4
            if u<.12: t=max(1,t-1)
            c.p(i,y,R[0] if edge else R[t])
def cgroup(cx,base,L): 
    for a,w,h,l in L: crystal(cx+a,base,w,h,l)
def gempost(x,big):
    w=20 if big else 15; t=130 if big else 143
    c.torus(x,t-8,w+2,ST,((0,0),(1,5),(1,4),(0,2),(0,0))); c.torus(x,t-3,w-2,GO,((0,0),(1,2),(1,2),(0,1),(0,0)))
    for y in range(t+2,182):
        for i in range(-w//2,w//2+1): u=(i+w/2)/w; c.p(x+i,y,ST[0 if i in (-w//2,w//2) else 4 if u<.12 else 5 if u<.34 else 4 if u<.58 else 3 if u<.82 else 2])
    c.r(x-w//2+4,t+8,w-7,180-t-16,'d'); c.r(x-w//2+5,t+9,w-9,180-t-18,'w'); c.r(x-w//2+5,t+9,w-9,1,'m')
    h=26 if big else 19
    for k in range(h):
        u=k/h; r=(w*.44)*(u/.42 if u<.42 else 1-(u-.42)/.58); 
        for i in range(math.floor(x-r),math.ceil(x+r)+1): v=(i+.5-x)/max(.7,r); c.p(i,t-9-h+k+1,'k' if abs(v)>1-.4/max(1,r) else 'W' if v<-.25 else 'P' if v<.12 else 'p' if v<.55 else 'r')
for a,b in ((-134,0),(134,0),(-77,1),(77,1),(-300,0),(300,0)): gempost(X+a,b)
# ── 欄杆下的牆、水晶叢
c.wall(0,188,720,234,40,14,WA+'D',lambda x,y:2 if y<200 else 3,joint=1,var=6)
for sg in (-1,1):
    cgroup(X+sg*165,234,[(-46,9,22,-.25),(-34,12,34,-.30),(38,12,38,.26),(50,9,24,.30),(-20,17,52,-.22),(24,18,56,.18),(-4,26,82,-.04),(12,13,40,.12),(-28,9,20,-.1),(34,9,20,.1),(-11,12,30,-.2),(2,10,22,.05)])
    cgroup(X+sg*330,234,[(-16,10,26,-.2),(14,10,30,.24),(0,15,46,.02),(-8,8,18,-.1),(8,8,18,.1)])
    cgroup(X+sg*216,176,[(sg*6,18,62,sg*.16),(sg*-8,12,38,sg*-.1),(sg*18,10,30,sg*.3)])
for sg in (-1,1):
    x=X+sg*77; c.torus(x,190,28,ST,((0,0),(1,4),(2,5),(2,4),(1,3),(0,1),(0,0))); c.torus(x,197,24,GO,((0,0),(1,2),(1,2),(0,0)))
    c.shaft(x,201,252,22,ST,6)
# ── 中間的天平徽：石框、藍底、月桂、金天平
for y in range(134,200):
    h=54 if y>=150 else 54-(150-y)*0; h=54 if y>=151 else 33*math.sqrt(max(0,1-((151-y)/18)**2)); h=min(h,54-max(0,y-184)*1.5)
    if h>1:
        for x in range(round(X-h),round(X+h)+1):
            e=h-abs(x+.0-X); top=y-134
            c.p(x,y,'s' if e<1 else 'l' if e<4 and x<X else 'm' if e<4 else 'j' if e<5 else 'y' if e<6.5 and x<X else 'g' if e<6.5 else 'q' if e<7.5 else 'N' if e<9 or y<154 and e<11 else 'n')
c.band(X-58,X-32,144,ST,(0,5,5,4,2,0)); c.band(X+33,X+59,144,ST,(0,5,4,3,2,0)); c.band(X-30,X+31,196,ST,(5,4,2,0)); c.band(X-34,X+35,192,'jqgy',(0,2,3,1))
SCL='''
.................y.................
................yyg................
...............yyygg...............
.............yyyyyyggg.............
...............yyygg...............
................yyg................
.......yyyyyyyyyyygggggggggggg.....
......yy........yyg.........ggj....
.....yjy........yyg.........gjg....
.....y.y........yyg.........g.g....
....y...y.......yyg........g...j...
....y...y.......yyg........g...j...
...y.....y......yyg.......g.....j..
...y.....y......yyg.......g.....j..
..y.......y.....yyg......g.......j.
.yyyyyyyyyyy....yyg.....gggggggggjj
.yyyyggggggg....yyg.....gggggggqqqj
..yyygggggg.....yyg......ggggggqqj.
...yyggggg......yyg.......gggggqq..
.....ggg........yyg.........ggq....
................yyg................
................yyg................
...............yyygg...............
..............yyyyggg..............
............yyyyyyggggq............
..........yyyyyyyygggggqq..........
.........jjjjjjjjjjjjjjjjj.........
'''
c.st(SCL,X-17,158)
def laurel(x,y,sg):
    for k in range(9): 
        a=k/9; xx=x+sg*(math.sin(a*2.4)*7); yy=y-k*4
        for dx,dy,t in ((-3,-1,'W'),(3,0,'P')):
            for i in range(5): c.p(round(xx+dx*(i/4)*1.6),round(yy+dy-i),t); c.p(round(xx+dx*(i/4)*1.6)+1,round(yy+dy-i),'p')
        c.p(round(xx),round(yy),'P'); c.p(round(xx),round(yy)-1,'P'); c.p(round(xx),round(yy)-2,'p')
laurel(X-37,186,-1); laurel(X+36,186,1)
c.r(X-38,201,77,34,'s'); c.r(X-37,202,75,32,'w'); c.r(X-37,202,75,2,'d'); c.r(X-31,209,63,19,'d'); c.r(X-30,210,61,17,'m'); c.r(X-30,210,61,1,'s'); c.r(X-30,226,61,1,'h')
# ── 金星帶、地板
c.band(0,720,234,ST,(0,5,5,4,2)); c.band(0,720,239,GO,(0,3,1)); c.r(0,242,720,9,'n'); c.r(0,242,720,1,'N'); c.band(0,720,251,GO,(3,1,0)); c.band(0,720,254,ST,(4,1,0))
for k,x in enumerate(range(8,720,24)):
    if k%2: c.st(ST3.replace('j','q'),x,243) 
    else: c.r(x+1,246,8,1,'g'); c.st('.y.\nyyg\n.g.',x+9,245)
y=256; hs=(7,8,10,12,14,17)
for k,h in enumerate(hs):
    wd=36+k*13
    for n,x in enumerate(range(-380-(k%2)*wd//2,400,wd)):
        t='mwdBpmwCrwmD'[(n*5+k*7)%12]
        for j in range(h):
            f=1+(y+j-256)*.0016; a,b=round(X+x*f),round(X+(x+wd)*f); c.r(a,y+j,b-a,1,t); c.p(a,y+j,'s'); c.p(a+1,y+j,'l' if t in 'mwCD' else 'P')
        if t in 'pr': [c.r(round(X+x*f)+6+j,y+1+j,wd//3,1,'P') for j in range(min(3,h-2))]
    c.r(0,y,720,1,'s'); c.r(0,y+1,720,1,'l') if k else None; y+=h
for a in (-174,-101,0,101,174):       # 窗戶照在地上的光
    for j in range(16): w=(30 if a==0 else 16)-j*(1 if a==0 else .6)+(j*7)%5; c.r(round(X+a-w/2+(j%3)*2),258+j,round(w),1,'P' if j%2 else 'W')
# ── 近處的大柱：八角柱、雪花紋章
FLK='''
...........W...........
.........W.W.W.........
..........WWW..........
.....W.....W.....W.....
....WW.....W.....WW....
...W.W.....W.....W.W...
......W....W....W......
.......W...W...W.......
.W......W..W..W......W.
..W......W.W.W......W..
.W.W......WWW......W.W.
WWWWWWWWWWWWWWWWWWWWWWW
.W.W......WWW......W.W.
..W......W.W.W......W..
.W......W..W..W......W.
.......W...W...W.......
......W....W....W......
...W.W.....W.....W.W...
....WW.....W.....WW....
.....W.....W.....W.....
..........WWW..........
.........W.W.W.........
...........W...........
'''
def big(x):
    c.torus(x,30,58,ST,((0,0),(1,4),(2,5),(2,5),(2,4),(2,4),(2,3),(1,2),(0,1),(0,0))); c.torus(x,40,50,ST,((0,4),(0,4),(-1,3),(-1,3),(-1,0)))
    c.torus(x,45,44,GO,((1,0),(2,2),(2,3),(2,2),(1,1),(0,0)))
    U=((.0,.03,0),(.03,.14,3),(.14,.36,5),(.36,.38,4),(.38,.64,4),(.64,.66,2),(.66,.88,3),(.88,.97,2),(.97,1.01,0))
    for i in range(42):
        u=(i+.5)/42; t=next(q for a,b,q in U if a<=u<b)
        for y in range(51,184): c.p(x-21+i,y,ST[t])
    for a,b,h in ((-12,146,12),(6,58,10),(-4,168,9)): c.line(x+a,b,x+a+3,b+h//2,'d'); c.line(x+a+3,b+h//2,x+a+1,b+h,'m')
    for yy in range(-20,21):
        for xx in range(-20,21):
            d=math.hypot(xx,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=19.4: c.p(x+xx,98+yy,'j' if d>18.4 else ('y' if v>.3 else 'g' if v>-.35 else 'q') if d>15 else 'j' if d>14 else 'N' if d>12.6 and v>0 else 'n')
    c.st('\n'.join(l for l in FLK.strip('\n').split('\n')),x-11,87)
    c.st(ST5.replace('j','q'),x-6,130)
    c.torus(x,184,46,GO,((0,0),(1,2),(1,3),(1,2),(1,1),(0,0))); c.torus(x,190,50,ST,((1,0),(2,5),(2,4),(2,4),(1,3),(1,1),(0,0)))
    for y in range(197,236):
        for i in range(-23,24): u=(i+23)/46; c.p(x+i,y,ST[0 if abs(i)==23 else 4 if u<.1 else 5 if u<.38 else 4 if u<.64 else 3 if u<.88 else 2])
    c.r(x-14,204,29,24,'d'); c.r(x-13,205,27,22,'w'); c.r(x-13,205,27,2,'m'); c.r(x-13,226,27,1,'h')
    for y in range(236,257):
        k=y-236; w=28+(2 if k>3 else 0)
        for i in range(-w,w+1): u=(i+w)/(2*w); c.p(x+i,y,ST[0 if abs(i)==w or k in (0,4,20) else 5 if k in (1,5) else 4 if u<.1 else 5 if u<.36 else 4 if u<.62 else 3 if u<.86 else 2])
for sg in (-1,1): big(X+sg*245)
rd=random.Random(12)
for k in range(70): x,y=rd.randint(0,719),rd.randint(4,236); w=rd.choice((1,2,2,3)); c.r(x,y,w,w,'W')
# ══ 地面：冰雪石板 ══
G=S3(c='.'); G.r(0,271,720,1,'s'); G.r(0,272,720,21,'d')
for k,x in enumerate(range(-6,740,50)):
    R=ST if k%3 else IC
    for j in range(20):
        for i in range(48): G.p(x+i,272+j,R[min(len(R)-1,(4 if j==0 or i==0 else 2 if j>17 or i>45 else 3)+(0 if k%3 else 0))])
    if k%3==0:
        for j in range(18): [G.p(x+8+j+i,273+j,'P') for i in range(9)]; [G.p(x+26+j+i,273+j,'W') for i in range(4) if x+26+j+i<x+47]
    elif k%3==1:
        for i in range(44):
            h=5+round(3*math.sin(i/6.5+k)+1.6*math.sin(i/2.7)); 
            for j in range(h): G.p(x+2+i,270+j,'h' if j<h-2 else 'l' if j<h-1 else 'm')
    else: G.line(x+10,276,x+22,282,'m'); G.line(x+22,282,x+30,280,'m')
G.band(0,720,293,ST,(0,5,5,4,2,0)); G.r(0,299,720,16,'n'); G.r(0,299,720,1,'N')
for x in range(24,720,96):
    G.st('''
.......W.......
.....W.W.W.....
......WWW......
.W.....W.....W.
..W..W.W.W..W..
WWW...WWW...WWW
...WW.WWW.WW...
.....WWWWW.....
...WW.WWW.WW...
WWW...WWW...WWW
..W..W.W.W..W..
.W.....W.....W.
......WWW......
.....W.W.W.....
.......W.......
''',x,299); G.st(ST3.replace('j','q'),x+52,303); G.r(x+28,306,14,1,'P'); G.r(x+68,306,14,1,'P')
G.band(0,720,315,ST,(0,5,5,4,3,2,1,0,1))
# ══ 教具：冰晶天平（兩邊一樣重） ══
Q=O3(126,102); q=63
def fac(x,y,w,h,R=IC):       # 切面冰塊
    for j in range(h):
        for i in range(w): u=i/w; Q.p(x+i,y+j,R[4 if j<2 or u<.16 else 3 if u<.42 else 2 if u<.76 else 1])
for x,y,w,h in ((32,88,56,12),(38,80,44,8),(44,75,32,5)): fac(x+3,y,w,h); Q.r(x+3,y+h-1,w,1,'k')
Q.r(36,92,54,1,'r'); Q.st(ST5.replace('j','q'),57,82)
for k in range(5): Q.r(39+k*11,95,6,3,'P' if k<3 else 'p')
for y in range(26,76):
    w=12 if 32<y<70 else 14
    for i in range(w): u=i/w; Q.p(q-w//2+i,y,IC[4 if u<.2 else 3 if u<.44 else 2 if u<.72 else 1])
for y in (31,69): Q.torus(q,y,15,GO,((0,1),(1,3),(1,2),(0,0)))
for k in range(26):
    u=k/26; r=10*(u/.4 if u<.4 else 1-(u-.4)/.6)
    for i in range(math.floor(q-r),math.ceil(q+r)+1): v=(i+.5-q)/max(.7,r); Q.p(i,26-k-1 if 0 else k,'W' if v<-.25 else 'P' if v<.1 else 'p' if v<.55 else 'r')
for x in range(q-45,q+46):
    u=(x-q)/45; y=round(25+4.6*u*u*1.8-3)
    for j,t in enumerate((4,4,3,2,2,1,0)): Q.p(x,y+j,IC[t])
for sg in (-1,1): ball(Q,q+sg*43,31,5,'jqqgyy')
for y in range(-12,13):
    h=12-abs(y)
    for i in range(-h,h+1): e=h-abs(i); Q.p(q+i,27+y,'j' if e<1 else ('y' if i+y<0 else 'g') if e<3 else 'N' if e<4 else 'n')
Q.st(ST3.replace('j','q'),q-3,24)
for sg in (-1,1):
    cx=q+sg*43
    for k in range(30): 
        for d in (-1,1): x=round(cx+d*(2+k*.52)); Q.p(x,37+k,'y' if k%3 else 'q'); Q.p(x+1,37+k,'g' if k%3 else 'j')
    for j in range(10):
        w=17*math.sqrt(max(0,1-(j/10.5)**2)) if j>1 else 17
        for i in range(round(-w),round(w)+1): u=(i+w)/(2*w); Q.p(cx+i,67+j,'W' if j==0 else 'k' if j==2 else 'P' if u<.3 else 'p' if u<.62 else 'r')
    for x,w,h in ((-13,8,14),(-4,9,19),(6,8,12)):      # 冰砝碼：兩邊一模一樣
        fac(cx+x,67-h,w,h); Q.r(cx+x,67-h//2,w,1,'k'); fac(cx+x+w//2-2,64-h,4,3)
Q.out()
if __name__=='__main__': save('adi',c,G,Q,P,(238,241,255),.12)
