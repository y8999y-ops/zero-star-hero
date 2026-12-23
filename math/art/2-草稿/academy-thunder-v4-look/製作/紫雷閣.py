from ad0 import *
import skc
P=dict(a='#181a5c',b='#22246f',c='#2e2f86',d='#3d3a9e',s='#231d60',k='#42388f',m='#5648ac',n='#6d5cc6',o='#8a77da',p='#ab9aec',q='#cfc3fa',u='#4b36a0',v='#6b45b8',w='#8d5bcd',x='#b27fe2',A='#5b2c38',B='#8c4a42',C='#bd7050',D='#df9c6c',E='#f7ca98',y='#ffe37a',g='#f5b942',W='#fffbe0')
ST='skmnopq'; BZ='ABCDE'; BG='ABCDEE'; GO='BCgyWW'
c=S3(c='a')
for y in range(0,226):       # 夜空：越靠近地平線越亮，交界用起伏的雲氣
    for x in range(720):
        h=y+5*math.sin(x/47)+3*math.sin(x/19+1); c.p(x,y,'a' if h<62 else 'b' if h<118 else 'c' if h<168 else 'd')
rd=random.Random(3)
for k in range(230): x,y=rd.randint(0,719),int(150*rd.random()**1.2); c.p(x,y,rd.choice('nopq'))
for k in range(34): x,y=rd.randint(0,719),rd.randint(2,130); c.r(x-1,y,3,1,'p'); c.r(x,y-1,1,3,'p'); c.p(x,y,'W')
# ── 圓頂的骨：兩道亮線一道暗線
for ro,so in ((354,286),(226,264),(106,252)):
    for y in range(0,226):
        t=1-((226-y)/so)**2; h=ro*math.sqrt(max(0,t))
        if t<=0: continue
        t2=1-((225-y)/so)**2; h2=ro*math.sqrt(max(0,t2)); W=max(1,round(abs(h2-h)))
        for sg in (-1,1):
            for i in range(-2,3): 
                for z in range(W): c.p(round(X+sg*(h+z))+i,y,'s' if i in (-2,2) else 'n' if i==-1 else 'm' if i==0 else 'k')
for x in range(720):
    u=(x-X)/360
    for y0,k in ((14,46),(96,42),(166,20)):
        y=round(y0+k*(1-u*u)-k*.35)
        for j,q in enumerate('snmks'): c.p(x,y-2+j,q)
STB='''
.....W.....
.....W.....
....WyW....
....yWy....
.WWyWWWyWW.
....yWy....
....WyW....
.....W.....
.....W.....
'''
STS='''
..W..
..y..
WyWyW
..y..
..W..
'''
CON=[[(-135,30),(-108,17),(-126,40),(-132,50)],[(-164,98),(-141,87)],[(126,18),(146,26),(138,45),(116,38),(126,18)],[(135,81),(146,72),(152,86),(165,81)],[(82,154),(102,136),(110,142)],[(-294,45),(-276,27),(-264,51),(-282,66)],[(273,33),(294,51),(309,36)],[(-96,132),(-78,146),(-60,138)],[(196,110),(212,96),(226,108)]]
for L in CON:
    for (x0,y0),(x1,y1) in zip(L,L[1:]):
        n=int(max(abs(x1-x0),abs(y1-y0)))
        for k in range(n+1): c.p(round(X+x0+(x1-x0)*k/n),round(y0+(y1-y0)*k/n),'o' if k%4 else 'q')
    for x,y in L: c.st(STS,X+x-2,y-2)
for x,y in ((-174,80),(-112,135),(-50,9),(78,45),(-159,62),(180,64),(-225,21),(225,90),(45,12),(-309,105),(318,99),(-210,126),(66,120)): c.st(STB,X+x-5,y-4)
# ── 紫色的夜雲：三大朵，手排雲瓣（比大廳那套再大一號）
L2=lambda L:[(a*1.5,b*1.5,r*1.5,q*1.5) for a,b,r,q in L]
T1=skc.cloud(L2([(120,46,30,22),(84,40,30,21),(152,36,26,18),(54,28,30,18),(112,28,40,24),(178,22,26,15),(24,12,26,13),(74,13,36,16),(136,14,42,17),(196,10,24,11),(218,5,14,6)]),354,114,108,skc.WV)
T2=skc.cloud(L2([(40,54,23,20),(112,40,22,17),(24,34,22,17),(56,34,26,19),(92,26,24,16),(126,24,24,16),(12,13,18,11),(44,15,30,16),(82,13,30,13),(120,11,30,13),(148,6,18,8)]),255,120,114,skc.WV)
T3=skc.cloud(L2([(132,52,22,18),(112,42,24,18),(148,38,22,17),(86,28,26,17),(126,26,34,21),(58,17,26,14),(98,14,34,15),(140,12,30,14),(30,9,24,10),(168,7,18,9),(8,4,12,5)]),282,114,108,skc.WV)
def put(T,x,b,m,flip=False):
    T=T[:,::-1] if flip else T; h,w=T.shape
    for yy in range(h):
        for xx in range(w):
            v=T[yy,xx]; X_=(x+xx)%720 if 1 else x+xx
            if v and 0<=b-h+yy<226: c.p(X_,b-h+yy,m[v-1])
put(T2,-120,206,'vuu'); put(T1,190,214,'vuu',True); put(T3,470,222,'wvu'); put(T1,-60,226,'xwv'); put(T2,250,232,'wvu'); put(T1,420,236,'xwv',True)
def bolt(L,w=2):       # 遠方的閃電：白心、黃邊、旁邊的雲被照亮
    for (x0,y0),(x1,y1) in zip(L,L[1:]):
        n=int(max(abs(x1-x0),abs(y1-y0)))
        for k in range(n+1):
            x,y=round(x0+(x1-x0)*k/n),round(y0+(y1-y0)*k/n)
            for i in range(-6,8):
                q=c.at(x+i,y)
                if q in 'wvu': c.p(x+i,y,{'w':'x','v':'w','u':'v'}[q]) if abs(i)<4 else None
    for (x0,y0),(x1,y1) in zip(L,L[1:]): c.line(x0-1,y0,x1-1,y1,'y',3); 
    for (x0,y0),(x1,y1) in zip(L,L[1:]): c.line(x0,y0,x1,y1,'W',1)
for sg,cx in ((-1,X-176),(1,X+188)):
    bolt([(cx-12,133),(cx+14,132)]); bolt([(cx+2,133),(cx-6,143),(cx+3,150),(cx-9,160)]); bolt([(cx+3,150),(cx+8,162),(cx+2,172)])
# ── 遠方的城市：屋頂有月光的邊、窗戶亮著
def lit(x,y,w,h):
    c.r(x-1,y-1,w+2,h+2,'s'); c.r(x,y,w,h,'y'); c.r(x,y+h*2//3,w,h-h*2//3,'g'); c.r(x+w//2,y,1,h,'A'); c.r(x,y+h//2,w,1,'A'); c.p(x,y,'W')
def tower(x,w,y0,y1,win=True):
    for k in range(30):
        h=w*.62*k/30; 
        for i in range(math.floor(x-h),math.ceil(x+h)+1): c.p(i,y0+k,'k' if i<x-h+1.6 else 'b' if i<x else 'a')
    c.r(x,y0-9,1,10,'k'); c.r(x-1,y0-5,3,1,'n'); c.r(x-w//2-1,y0+30,w+3,2,'k')
    for i in range(-w//2+1,w//2): 
        for y in range(y0+32,y1): c.p(x+i,y,'k' if i==-w//2+1 else 'b' if i<1 else 'a')
    if win: lit(x-3,y0+38,7,11)
def domeb(x,w,y0,y1):
    for k in range(20):
        h=w/2*math.sqrt(1-((20-k)/20.5)**2)
        for i in range(math.floor(x-h),math.ceil(x+h)+1): u=(i-x)/max(1,h); c.p(i,y0+k,'n' if -.78<u<-.6 else 'k' if u<-.3 else 'b' if u<.35 else 'a')
    for a in (-.45,0,.45):
        for k in range(20): c.p(round(x+a*w/2*math.sqrt(1-((20-k)/20.5)**2)),y0+k,'s')
    c.r(x-4,y0-7,9,8,'b'); c.r(x-4,y0-7,2,8,'k'); c.r(x-1,y0-5,3,5,'y'); c.r(x-5,y0-8,11,1,'k'); c.r(x,y0-17,1,9,'k'); c.r(x-2,y0-10,5,2,'k'); c.r(x-w//2-2,y0+20,w+5,2,'k'); c.r(x-w//2,y0+22,w+1,y1-y0-22,'b'); c.r(x-w//2,y0+22,2,y1-y0-22,'k'); c.r(x+w//4,y0+22,w//4+1,y1-y0-22,'a')
    for k in range(-w//2+5,w//2-8,12): lit(x+k,y0+26,8,10)
for x in range(720): h=round(4*math.sin(x/23)+3*math.sin(x/9+2)); c.r(x,204+h,1,30,'b'); c.p(x,204+h,'k')
rd=random.Random(6)
for k in range(34):
    x,w,h=k*22+rd.randint(-6,6),rd.randint(14,28),rd.randint(4,18); c.r(x,208-h,w,24,'b'); c.r(x,208-h,w,1,'k'); c.r(x,208-h,1,24,'k'); c.r(x+w-4,209-h,4,24,'a')
    if k%3==0: lit(x+5,212-h,4,6)
for a,w,y in ((-202,22,154),(33,20,158),(154,22,155),(-308,20,156),(310,22,152),(-60,16,166)): tower(X+a,w,y,226)
for a,w,y in ((-151,54,176),(201,54,176),(-24,28,186),(96,24,190),(-262,30,186)): domeb(X+a,w,y,226)
# ── 大星象儀
def rod(y0,y1,w):
    for i in range(w):
        u=i/(w-1)
        for y in range(y0,y1): c.p(X-w//2+i,y,BZ[1 if u in (0,1) else 4 if u<.3 else 3 if u<.55 else 2])
rod(0,152,5)
for y,L in ((8,((3,0),(5,3),(6,4),(6,3),(4,2),(2,1))),(17,((5,0),(8,4),(9,4),(9,3),(7,2),(4,1),(2,1))),(124,((4,1),(7,3),(9,4),(9,3),(7,2),(5,0))),(134,((7,0),(10,4),(11,4),(10,3),(7,2),(4,1),(2,0))),(144,((3,1),(4,3),(4,2),(2,1)))): c.torus(X,y,3,BG,L)
for k in range(6): c.r(X-1+(k//3),150+k,3-(k//2),1,'D')
def ring(cx,cy,rx,ry,rot,w,part,dark=0,star=False):     # 金屬環：有厚度，朝光的那一段亮
    ca,sa=math.cos(rot),math.sin(rot); D_={}
    for k in range(0,3000):
        a=k*math.pi/1500; f=math.sin(a)>=0
        if (part=='前')!=f: continue
        u,v=rx*math.cos(a),ry*math.sin(a); x,y=cx+u*ca-v*sa,cy+u*sa+v*ca; lt=-.5*math.cos(a+rot)-.6*math.sin(a+rot)*.4
        for j in range(w):
            z=j/w; t=4 if z<.18 else 3 if z<.4 else 2 if z<.8 else 1; t+=(1 if lt>.25 else -1 if lt<-.3 else 0)-dark; c.p(round(x),round(y)+j,BZ[0 if j==w-1 else max(0,min(4,t))])
ring(X-12,62,76,17,.05,4,'後',1); ring(X,88,110,25,0,4,'後',1); ring(X+2,84,82,23,-.72,7,'後',1); ring(X,82,58,54,.3,4,'後',1)
for y in range(-20,21):
    for x in range(-20,21):
        d=math.hypot(x,y); v=(-x*.6-y*.8)/20; h=math.hypot(x+7,y+8)
        if d<20: c.p(X+x,81+y,'B' if d>19 else 'W' if h<8 else 'y' if h<19 else 'g' if v>-.7 else 'C')
for a in (-.62,-.2,.25,.66):
    for y in range(-19,20): c.p(round(X+a*20*math.sqrt(1-(y/20.5)**2)),81+y,'B')
for a in (-9,1,10): 
    for x in range(-20,21):
        if math.hypot(x,a)<19: c.p(X+x,81+a+round(1.6*(1-(x/20)**2)),'B')
ring(X,82,58,54,.3,4,'前',0) if 0 else None
ring(X-12,62,76,17,.05,4,'前'); ring(X+2,84,82,23,-.72,7,'前')
for x in range(-111,112):       # 最大的環：寬帶，上下有亮邊，中間刻度和星星
    u=x/111.5; y=round(77+24*math.sqrt(max(0,1-u*u))*.62); t=1 if u<-.35 else 0 if u<.45 else -1
    for j in range(16):
        q=0 if j in (0,15) else 4 if j==1 else 3 if j==2 else 1 if j in (3,12) else 3 if j==13 else 2 if j==14 else 2
        c.p(X+x,y+j,BZ[max(0,min(4,q+(t if j not in (0,15) else 0)))])
    if x%8==0 and abs(x)<104: [c.p(X+x,y+j,'A') for j in range(4,7)]
for k in (-80,-42,0,42,80): u=k/111.5; y=round(77+24*math.sqrt(1-u*u)*.62); c.st(STB if k else ST5.replace('j','g'),X+k-(5 if k else 6),y+(4 if k else 1))
ball(c,X-52,49,9,'smnopq'); ball(c,X+71,70,7,'ABgyyW'); ball(c,X-70,113,7,'ABgyyW'); ball(c,X+40,124,5,'smnopq')
for a,y0,y1 in ((-52,59,72),(71,58,63),(-70,106,99)): c.line(X+a,y0,X+a,y1,'C')
# ── 欄杆
c.r(0,216,720,36,'c'); 
BAL='''
.0000000000.
.0665544330.
..00000000..
...0564430..
...0564430..
..056654430.
.05666554430
056665554430
056665554433
056665554433
.05665554430
.0056654430.
...0564430..
...0564430..
..05664430..
.0566544430.
.0000000000.
.0665544330.
'''
for x in range(3,720,17):
    for j,l in enumerate(BAL.strip('\n').split('\n')):
        for i,q in enumerate(l):
            if q!='.': c.p(x+i,226+j,ST[int(q)])
c.band(0,720,215,BG,(0,4,4,3,3,2,1,0)); c.band(0,720,223,ST,(0,5,3)); c.band(0,720,243,BG,(0,4,3,2,1,0)); c.band(0,720,249,ST,(0,6,5,4,3,2,1,0))
c.wall(0,257,720,324,34,12,'skmnop',lambda x,y:2,joint=0,var=7)
def gpost(x):       # 欄杆上的地球儀
    for y in range(214,250):
        for i in range(-12,13): u=(i+12)/24; c.p(x+i,y,ST[0 if abs(i)==12 else 5 if u<.12 else 6 if u<.34 else 5 if u<.56 else 4 if u<.8 else 3])
    c.r(x-7,220,15,24,'k'); c.r(x-6,221,13,22,'n'); c.r(x-6,221,13,1,'m'); c.r(x-6,242,13,1,'p')
    c.torus(x,210,26,ST,((0,0),(1,5),(1,5),(0,3),(-1,0))); c.torus(x,249,28,BG,((0,0),(1,4),(1,3),(1,2),(0,1),(0,0)))
    for y in range(-15,16):
        for u in range(-15,16):
            d=math.hypot(u,y); h=math.hypot(u+5,y+6)
            if d<14.4: c.p(x+u,193+y,'B' if d>13.4 else 'W' if h<6 else 'y' if h<14 else 'g')
    for a in (-.55,.05,.6):
        for y in range(-13,14): c.p(round(x+a*14*math.sqrt(1-(y/14.5)**2)),193+y,'C')
    for a in (-6,6): 
        for u in range(-13,14):
            if math.hypot(u,a)<13: c.p(x+u,193+a,'C')
    for u in range(-20,21): y=round(193+4.5*math.sqrt(1-(u/20.5)**2)); c.p(x+u,y-1,'E'); c.p(x+u,y,'D'); c.p(x+u,y+1,'C'); c.p(x+u,y+2,'A')
    for k in range(40): a=math.pi*(.12+.76*k/39); c.p(round(x+18*math.cos(a)),round(193+16.5*math.sin(a)),'D'); c.p(round(x+18*math.cos(a)),round(194+16.5*math.sin(a)),'B')
    c.torus(x,207,9,BG,((0,1),(1,4),(2,3),(2,1)))
for a in (-96,96): gpost(X+a)
# ── 大柱：方石、銅圈、閃電紋章、燈籠
def big(x):
    for y in range(0,206):
        for i in range(-19,20):
            u=(i+19)/38; t=0 if abs(i)==19 else 5 if u<.1 else 6 if u<.3 else 5 if u<.5 else 4 if u<.74 else 3 if u<.92 else 2; c.p(x+i,y,ST[t])
    for y in (34,): c.r(x-19,y,39,1,'k')
    c.r(x-13,37,27,24,'s'); c.r(x-12,38,25,22,'o'); c.r(x-12,38,25,2,'m'); c.r(x-12,38,2,22,'m'); c.r(x-11,58,24,2,'q'); c.st('...p...\n..pqp..\n.pqWqp.\npqWWWqp\n.pqWqp.\n..pqp..\n...p...'.replace('W','q'),x-3,45)
    for a,b,h in ((-9,118,9),(8,6,14),(10,130,11)): c.line(x+a,b,x+a+2,b+h//2,'n'); c.line(x+a+2,b+h//2,x+a,b+h,'n')
    c.torus(x,26,44,BG,((0,0),(1,4),(2,5),(2,4),(2,3),(1,2),(0,0))); c.torus(x,62,50,BG,((0,0),(1,4),(2,5),(2,4),(2,3),(1,2),(0,1),(0,0)))
    for yy in range(-19,20):
        for xx in range(-19,20):
            d=math.hypot(xx,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=18.4: c.p(x+xx,96+yy,'A' if d>17.4 else ('W' if v>.7 else 'y' if v>.15 else 'g' if v>-.5 else 'C') if d>14 else 'A' if d>13 else 'a' if d>11.8 and v>0 else 'b')
    c.st('''
.......yyyyy.
......yyyyg..
.....yyWyg...
....yyWyg....
...yyWyg.....
..yyWWWyyyy..
...ggyyWyg...
....yyWyg....
...yyWyg.....
..yyWyg......
..yWyg.......
.yWyg........
.yyg.........
yyg..........
yg...........
'''.strip('\n'),x-6,89)
    for yy in range(118,196):       # 燈籠的暖光
        for xx in range(-18,19):
            d=math.hypot(xx/18,(yy-160)/36); q=c.at(x+xx,yy)
            if d<1 and q in 'mnopq': c.p(x+xx,yy,'E' if d<.52 else 'q' if d<.78 or q in 'pq' else ST[min(6,ST.index(q)+1)])
    c.st('''
........A........
.......ADA.......
.......ACA.......
......ADDCA......
.....AEDCCBA.....
....AEDDCCCBA....
...AEEDDCCCCBA...
..AAAAAAAAAAAAA..
...AyWWAyWyAgA...
...AyWWAyWyAgA...
...AWWWAWWyAyA...
...AWWWAWWyAyA...
...AWWyAWWyAyA...
...AWWyAWyyAyA...
...AWyyAWyyAgA...
...AyyyAyyyAgA...
...AyyyAyygAgA...
...AyygAyggAgA...
..AAAAAAAAAAAAA..
...AEDDCCCCCBA...
....AADCCCBAA....
......ADCBA......
.......ACA.......
........A........
'''.strip('\n'),x-8,146)
    c.torus(x,205,48,BG,((0,0),(1,4),(2,5),(2,4),(2,3),(1,2),(0,1),(0,0)))
    c.torus(x,213,52,ST,((1,0),(2,6),(2,5),(1,4),(0,0)))
    for y in range(218,248):
        for i in range(-23,24): u=(i+23)/46; c.p(x+i,y,ST[0 if abs(i)==23 else 5 if u<.1 else 6 if u<.34 else 5 if u<.6 else 4 if u<.86 else 3])
    c.r(x-15,223,31,20,'k'); c.r(x-14,224,29,18,'n'); c.r(x-14,224,29,2,'m'); c.r(x-14,241,29,1,'p'); c.st(ST3.replace('j','g'),x-3,229)
    c.torus(x,247,48,BG,((0,0),(1,4),(2,5),(2,4),(2,3),(1,2),(0,1),(0,0))); c.shaft(x,255,300,40,'skmnop',5)
for sg in (-1,1): big(X+sg*250)
# ══ 地面：紫石板、閃電毯 ══
G=S3(c='.'); G.r(0,270,720,1,'A'); G.band(0,720,271,GO,(4,3,2,1,0)); G.r(0,276,720,18,'n')
for row,(yy,h) in enumerate(((276,9),(285,9))):
    for n,x in enumerate(range(-60-row*24,740,48)):
        f=lambda q,z:round(q+(q-360)*(z-276)*.02); t=(4,5,4,3,5,4)[(n+row*2)%6]
        for j in range(h):
            a,b=f(x,yy+j),f(x+48,yy+j); G.r(a,yy+j,b-a,1,ST[0 if j==h-1 else min(6,t+1) if j==0 else t]); a2=f(x,yy+j+1); G.r(min(a,a2),yy+j,max(1,abs(a2-a)),1,'s'); G.p(max(a,a2)+1,yy+j,ST[min(6,t+1)])
BLT='''
.............yyyyyyyy
...........yyyWWyyg..
.........yyyWWyyg....
.......yyyWWyyg......
.....yyyWWWWyyyyyyy..
...yyyyyyyWWWWyyyg...
........yyWWWyyg.....
......yyyWWyyg.......
....yyyWWyyg.........
...yyWWyyg...........
..yyWyyg.............
.yyyyg...............
yyyg.................
yg...................
'''
for x in range(40,720,180):
    ed=(0,2,3,1,0,2,4,3,1,0,2,3,1,2,4,2,1,0)
    for j in range(18):
        o=ed[j]; G.r(x-o,276+j,104+2*o,1,'a'); G.r(x-o-3,276+j,3,1,'y' if j%3 else 'g'); G.r(x-o-4,276+j,1,1,'A'); G.r(x+104+o,276+j,3,1,'g' if j%3 else 'y'); G.r(x+107+o,276+j,1,1,'A')
    G.r(x+4,277,96,1,'c'); G.r(x+4,292,96,1,'c'); G.st(BLT,x+42,278); G.st(ST5.replace('j','g'),x+15,278); G.st(ST5.replace('j','g'),x+78,278)
    for a in (6,34,70,96): G.st('.g.\ngyg\n.g.',x+a,284)
G.band(0,720,294,GO,(0,2,4,3,2,1,0)); G.band(0,720,301,BG,(0,4,3,2,2,1,0)); G.r(0,308,720,16,'b')
for x in range(720):
    for y in range(308,323): 
        if (x+y*2)%36<2: G.p(x,y,'c')
G.band(0,720,321,GO,(0,3,1))
for x in range(24,720,72):
    G.r(x,299,24,22,'A'); G.r(x+1,300,22,20,'y'); G.r(x+1,318,22,2,'g'); G.r(x+21,301,2,18,'g'); G.r(x+3,302,18,16,'A'); G.r(x+4,303,16,14,'a'); G.st(ST5.replace('j','g'),x+6,303)
# ══ 教具：雷光塔和齒輪 ══
Q=O3(114,108); P.update({'1':'#7ce0ff','2':'#d8f8ff'})
def gear(cx,cy,R,n,ho,sp):       # 齒輪：齒有亮邊暗邊、輪輻、軸心
    for y in range(int(cy-R-6),int(cy+R+7)):
        for x in range(int(cx-R-6),int(cx+R+7)):
            dx,dy=x+.5-cx,y+.5-cy; d=math.hypot(dx,dy); a=math.atan2(dy,dx); t=(a*n/6.2832)%1; v=(-dx*.6-dy*.8)/max(1,d); tooth=.12<t<.62
            if d<R or (tooth and d<R+4.4):
                rim=d>R*.74; hub=d<R*.32; spoke=abs(math.sin(a*sp/2))<.34
                if rim or hub or spoke:
                    q=4 if v>.55 else 3 if v>0 else 2 if v>-.55 else 1
                    if rim and (d>R+3.2 or d<R*.74+1.2): q=min(4,q+1) if v>0 else max(0,q-1)
                    if spoke and not rim and not hub: q=max(1,q-1)
                    if tooth and d>R and t>.52: q=max(0,q-1)
                    Q.p(x,y,BZ[q])
                elif d<R*.74: Q.p(x,y,'A')
    ball(Q,round(cx),round(cy),ho,'ABgyyW')
gear(84,62,20,14,5,6); gear(55,84,11,9,3,4); gear(100,90,8,8,2,4)
for y in range(78,100):
    for i in range(-6,7): u=(i+6)/12; Q.p(84+i,y,ST[0 if abs(i)==6 else 5 if u<.3 else 4 if u<.6 else 3])
for k,(yy,w) in enumerate(((96,14),(97,15),(98,16),(99,16),(100,16),(101,16),(102,16))): [Q.p(84+i,yy,ST[6 if k==0 else 5 if i<-w*.3 else 4 if i<w*.4 else 2]) for i in range(-w,w+1)]
ball(Q,84,62,5,'ABgyyW')
for y in range(82,102):        # 塔座
    w=23+(4 if y>94 else 0)
    for i in range(-w,w+1): u=(i+w)/(2*w); Q.p(28+i,y,BZ[0 if y in (94,101) else 4 if y in (82,95) else 4 if u<.14 else 3 if u<.42 else 2 if u<.78 else 1])
Q.r(17,85,23,9,'A'); Q.r(18,86,21,8,'b'); Q.st('....yyyy\n...yyyg.\n..yyyg..\n.yyyyyy.\n...yyg..\n..yyg...\n.yyg....\nyg......',24,85)
for y in range(36,82):         # 塔身
    for i in range(-9,10): u=(i+9)/18; Q.p(28+i,y,BZ[0 if abs(i)==9 else 3 if u<.12 else 4 if u<.34 else 3 if u<.54 else 2 if u<.8 else 1])
for y in (44,55,66,77):        # 發光的線圈：一圈一圈一樣遠
    for i in range(-16,17):
        for j,t in enumerate('gyWyg'): Q.p(28+i,y+j+round(1.6*math.sqrt(max(0,1-(i/16.5)**2)))-1,t if abs(i)<15 else 'g')
for k,(yy,w) in enumerate(((30,12),(31,14),(32,15),(33,15),(34,14),(35,12),(36,10))): [Q.p(28+i,yy,BZ[4 if k<2 else 3 if i<-w*.2 else 2 if i<w*.5 else 1]) for i in range(-w,w+1)]
for y in range(-15,16):        # 雷光球
    for x in range(-15,16):
        d=math.hypot(x,y); h=math.hypot(x+5,y+6)
        if d<15: Q.p(28+x,16+y,'n' if d>13.6 else 'W' if h<4.5 else 'q' if h<10 else 'p' if h<17 else 'o')
for L in (((24,24),(28,18),(25,14),(31,8)),((28,18),(35,20),(38,16)),((25,14),(18,16)),((35,20),(36,26))):
    for (x0,y0),(x1,y1) in zip(L,L[1:]): Q.line(x0,y0,x1,y1,'y',2); Q.line(x0,y0,x1,y1,'W')
for L in (((44,12),(50,7),(52,13),(60,5),(62,9)),((12,12),(7,7),(5,11),(1,6)),((44,21),(51,24),(53,20),(61,24)),((12,22),(6,25),(5,21),(0,25)),((36,2),(41,0))):
    for (x0,y0),(x1,y1) in zip(L,L[1:]): Q.line(x0,y0,x1,y1,'y',2)
    for (x0,y0),(x1,y1) in zip(L,L[1:]): Q.line(x0,y0,x1,y1,'W')
Q.out()
if __name__=='__main__': save('adl',c,G,Q,P,(206,198,248),.13)
