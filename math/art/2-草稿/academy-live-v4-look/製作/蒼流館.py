from ad0 import *
P=dict(s='#8f8abb',d='#b3add4',m='#cdc8e3',w='#e7e2ee',l='#f6f1f3',h='#fffdf8',j='#a56f2e',q='#d3963c',g='#f3c057',y='#ffe596',b='#2585a2',B='#37adc3',D='#5bd0d7',i='#9beae6',W='#eafffb',k='#5b9dbb',r='#79b7d1',p='#9ed2e6',P='#c6e9f4',z='#2e7a56',f='#5aae5a',L='#93d068',u='#cdeb92',n='#2c62a0',c='#84c6f4')
P['P']=P['W']='#dff7fa'; ST='sdmwlh'; GO='jqgy'; AQ='bBDiW'; FR='krpP'; GR='zfLu'
c=S3(c='D')
# ── 天花板的水光：每一格水的中心手擺；交界是亮線，粗細不一，格子裡再有一圈淡的
def net(y0,y1,seeds,sx,sy,a,b,c1='W',c2='i',c3=None):
    for y in range(y0,y1):
        for x in range(720):
            d=sorted((math.hypot(((x-u+360)%720-360)/sx,(y-v)/sy),k) for k,(u,v) in enumerate(seeds)); e=d[1][0]-d[0][0]; th=a*(1+.7*math.sin(d[0][1]*2.1+d[1][1])) 
            if e<th: c.p(x,y,c1)
            elif e<th+b: c.p(x,y,c2)
            elif c3 and d[0][0]<.5 and (d[0][1]*7)%5<2: c.p(x,y,c3)
SD=[(18,9),(60,3),(104,15),(150,5),(32,34),(78,30),(128,42),(176,30),(14,62),(58,58),(100,68),(152,66),(196,10),(214,48),(250,26),(262,2),(290,60),(318,14),(344,44),(384,6),(402,56),(430,26),(470,8),(462,58),(506,38),(524,6),(548,64),(566,24),(604,50),(620,4),(646,30),(660,66),(690,12),(700,46)]
c.zone(0,0,720,80,1); c.tag=1
net(0,80,SD,26,17,.075,.10)
S2=[(u+9+(k*7)%13,v+6-(k*5)%11) for k,(u,v) in enumerate(SD)]+[(u-12,v+13) for u,v in SD[::2]]
for y in range(0,80):          # 第二層更細的水光，只畫淡的、斷斷續續
    for x in range(720):
        if c.at(x,y)!='D': continue
        d=sorted((math.hypot(((x-u+360)%720-360)/20,(y-v)/12),k) for k,(u,v) in enumerate(S2)); e=d[1][0]-d[0][0]
        if e<.075 and (d[0][1]+d[1][1])%4: c.p(x,y,'i')
# 天花板下緣暗一階（被牆擋住的光）
for x in range(720):
    for y in range(72,80):
        if c.at(x,y)=='D': c.p(x,y,'B')
c.tag=0
# ── 往外的大拱、往內接圓頂的細拱
for sg in (-1,1):
    c.arch(X+sg*376,76,140,128,112,102,ST,n=26,key=False); c.arch(X+sg*150,82,102,36,90,25,ST,n=17,key=False,mould=False)
# ── 圓頂：天空、雲、骨架
def dome(y): return 151*math.sqrt(max(0,1-((58-y)/94)**2))
for y in range(0,58): h=dome(y); c.tag=5; c.r(int(X-h),y,int(2*h),1,'c'); c.tag=0
import skc
def cl(n,x,b,m={1:'h',2:'P',3:'p'},lim=lambda x,y:c.at(x,y) in 'chPp'):
    T=skc.C[n]; H=T.shape[0]
    for yy in range(H):
        for xx in range(T.shape[1]):
            v=T[yy,xx]
            if v and lim(x+xx,b-H+yy): c.tag=5; c.p(x+xx,b-H+yy,m[v]); c.tag=0
for n,x,b in (('團',206,60),('斜',300,84),('團',436,58),('團',330,18)): cl(n,x,b)
for a in (-.86,-.70,-.52,0,.52,.70,.86):
    for y in range(0,58): h=a*dome(y); c.r(round(X+h),y,2,1,'b'); c.p(round(X+h)+2,y,'r')
for y0 in (10,33):
    for x in range(X-150,X+151):
        u=(x-X)/151; y=round(y0+11*(1-u*u)); 
        if c.at(x,y) in 'chPp': c.p(x,y,'b'); c.p(x,y+1,'r')
def rib(a,w=9):
    for y in range(0,60):
        h=a*dome(y); x=round(X+h); C='jyglhlwms' if a<=0 else 'jyglhlwms'
        for i,q in enumerate(C): c.p(x-w//2+i,y,q)
for a in (-.27,.27): rib(a)
for sg in (-1,1):
    for y in range(0,62):
        x=round(X+sg*dome(y)); C='sjygglhlwd' if sg<0 else 'dwlhlggqjs'
        for i,q in enumerate(C): c.p(x-5+i,y,q)
# 圓頂的環：金線、小拱窗、下緣的齒
def ry(x): u=(x-X)/160; return round(50+12*math.sqrt(max(0,1-u*u)))
for x in range(X-160,X+161):
    y=ry(x); v=(x-X)/160; t=1 if v<-.2 else 0 if v<.5 else -1
    for j,q in enumerate(('j','y' if v<.3 else 'g','g','q','j')): c.p(x,y-4+j,q)
    for j in range(1,14): c.p(x,y+j,ST[min(5,4+t)] if j<3 else ST[3+t])
    for j,q in enumerate('mdss'): c.p(x,y+14+j,q)
    if (x-X)%6<3: c.p(x,y+15,'w'); c.p(x,y+16,'m')
for k in range(-13,14):
    x=X+k*12; y=ry(x)
    if k%4==0:
        for i in range(-5,6): 
            for j in range(1,14): c.p(x+i,y+j,'j' if abs(i)==5 else 'y' if i<-1 else 'g' if i<3 else 'q')
        c.r(x-2,y+4,5,7,'j'); c.r(x-1,y+4,3,6,'h')
    else:
        for i in range(-3,4):
            for j in range(3,13):
                if j>4 or abs(i)<3-(4-j): c.p(x+i,y+j,'k' if i==-3 or j==3+(abs(i)>1) else 'p' if i<1 else 'P')
        c.p(x-4,y+6,'d'); c.p(x+4,y+6,'h')
# ── 後牆
c.r(0,80,720,140,'w'); c.band(0,720,74,GO,(0,3,3,2,2,1,0)); c.band(0,720,81,ST,(1,2,3,4,4))
c.wall(0,86,720,205,34,13,ST,lambda x,y:4 if y<100 else 3,joint=2,var=7)
def bay(cx,ri,big):
    clip=c.inarch(cx,138,ri,45,205)
    # 遠牆：柱子、窗
    c.fill(cx,138,ri,45,205,'r')
    for sg in (-1,1):
        x=cx+sg*(ri-11)
        for i in range(-7,8):
            for y in range(92,190):
                if clip(x+i,y): c.p(x+i,y,'k' if abs(i)==7 else 'p' if i<-2 else 'r' if i<4 else 'k')
        for i in range(-10,11):
            for y,q in ((120,'P'),(121,'p'),(122,'r'),(123,'k'),(186,'k'),(187,'P'),(188,'p'),(189,'r'),(190,'k')):
                if clip(x+i,y): c.p(x+i,y,q)
    w=ri-22; wc=lambda x,y: ((x+.5-cx)/w)**2+(max(0,134-y-.5)/36)**2<=1 and y<188
    for y in range(97,188):
        for x in range(cx-w-3,cx+w+4):
            o=((x+.5-cx)/(w+3))**2+(max(0,134-y-.5)/39)**2<=1
            if wc(x,y): c.tag=5; c.p(x,y,'c' if y<158 else 'P'); c.tag=0
            elif o: c.p(x,y,'k' if ((x+.5-cx)/(w+2))**2+(max(0,134-y-.5)/38)**2>1 else 'P' if x<cx else 'p')
    lim=lambda x,y: wc(x,y) and c.at(x,y) in 'cPhp'
    for n,a,b in (('團',cx-w-34,142),('團',cx+w-58,128)): cl(n,a,b,{1:'h',2:'P',3:'P'},lim)
    for a,b,rx,ry_,sd in ((-w+4,176,13,15,3),(w-6,172,14,18,5),(-w+20,183,12,9,8),(w-22,182,12,10,9),(0,186,18,8,4)): leafcloud(c,cx+a,b,rx,ry_,'kfLu' if abs(a)>w-8 else 'krfL',sd,58,wc)
    for k in (-1,0,1):
        x=cx+k*w//2
        for y in range(97,188):
            if wc(x,y): c.p(x,y,'k'); c.p(x+1,y,'p')
    for y in (112,130,148,166):
        for x in range(cx-w,cx+w):
            if wc(x,y): c.p(x,y,'k'); c.p(x,y+1,'p')
    c.r(cx-ri,190,2*ri,16,'r'); c.band(cx-ri,cx+ri,188,FR,(0,3,2,1,0))
    fountain(cx,big)
    # 拱邊的影子
    for y in range(92,206):
        for x in range(cx-ri,cx+ri+1):
            if clip(x,y) and not clip(x-3,y-3) and c.at(x,y) in 'rpPkc': c.p(x,y,{'r':'k','p':'r','P':'p','k':'k','c':'r'}[c.at(x,y)])
    c.arch(cx,138,ri+12,57,ri,45,ST,n=17,b=4)
SHELL='''
..........hhhhh..........
......hhhhlllllhhhh......
....hhlllhlllllhlllhh....
...hlllldhlllllhdllllm...
..hllllldhlllllhdlllllm..
.hlldllldhlllllhdllldllm.
.hlldllldhlllllhdllldllm.
hllldhlllhlllllhlllhdlllm
hllldhlldhlllllhdllhdlllm
hlllldhlldhlllhdllhdllllm
.hllldhlldhlllhdllhdlllm.
.hlllldhldhlllhdlhdllllm.
..hllldhlldhlhdllhdlllm..
...hllldhldhlhdlhdlllm...
....mllldhdhlhdhdlllm....
......mmmddhlhddmmm......
.........mmmmmmm.........
'''
def fall(x,y0,y1,w,seed=0):     # 瀑布：四階水色的直紋、斷續的亮條、底下一團一團水花和水霧
    rd=random.Random(seed+x); a=0; c.tag=2; c.grp+=1; foam={28:(cx_-22,176,cx_+22,198),18:(cx_-17,184,cx_+17,200),22:(cx_-20,240,cx_+20,259)}[w] if (cx_:=x+w//2) else 0
    while a<w:
        ww=rd.choice((1,1,2,2,3)); t=rd.choice((1,2,2,3,3,4)); 
        if a<2 or a>w-3: t=min(t,2)
        for i in range(a,min(w,a+ww)):
            for y in range(y0,y1): c.p(x+i,y,AQ[t])
            y=y0+rd.randint(0,12)
            while y<y1: 
                L=rd.randint(4,11)
                for q in range(y,min(y1,y+L)): c.p(x+i,q,AQ[min(4,t+1)])
                y+=L+rd.randint(5,14)
        a+=ww
    c.tag=0
    for i in range(w):
        for j in range(3): c.p(x+i,y0+j,'W' if j<2 else 'i')
    c.zone(*foam,8,c.grp,(2,)); return
    for k in range(int(w*.9)):
        bx=x+rd.uniform(-7,w+6); r=rd.choice((2,2,3,3,4)); by=y1-rd.uniform(0,3)-(1.5 if x+4<bx<x+w-4 else 0); c.el(bx,by,r,r*.9,'i' if k%4==0 else 'W',None,y1+2)
    for k in range(w//2): c.p(round(x+rd.uniform(-10,w+9)),round(y1-rd.uniform(5,14)),'W')
def fountain(cx,big):
    if big:
        c.wall(cx-41,158,cx+42,202,17,9,ST,lambda x,y:4 if x<cx-18 else 2 if x>cx+22 else 3,joint=1,var=6); c.wall(cx-34,140,cx+35,158,17,9,ST,lambda x,y:4 if x<cx-10 else 2 if x>cx+18 else 3,joint=1,var=6)
        for x0,x1,y in ((cx-43,cx-33,156),(cx+34,cx+44,156),(cx-36,cx-22,138),(cx+23,cx+37,138)): c.band(x0,x1,y,ST,(0,5,4,2,0))
        for x in (cx-42,cx+42): c.r(x,160,1,42,'s')
        for x in (cx-35,cx+35): c.r(x,142,1,16,'s')
        c.arch(cx,146,29,25,21,17,GO+'y',n=30,b=2,key=False,mould=False); c.fill(cx,166,22,24,202,'k'); c.fill(cx,168,19,21,202,'b'); c.fill(cx,170,16,17,202,'n')
        for sg in (-1,1): c.r(cx+sg*21-1,160,3,42,'d' if sg>0 else 'l')
        c.st(SHELL,cx-13,127); fall(cx-14,146,196,28,1)
        for sg in (-1,1):
            x0=cx-52 if sg<0 else cx+16
            c.band(x0,x0+36,187,ST,(0,5,5,4,2,1)); c.r(x0+2,193,32,13,'l' if sg<0 else 'm'); c.r(x0+2,193,32,2,'d'); c.r(x0+(2 if sg<0 else 30),195,4,11,'h' if sg<0 else 'd')
            for k in range(3): c.r(x0+8+k*9,197,5,6,'m' if sg<0 else 'd'); c.r(x0+8+k*9,197,5,1,'d' if sg<0 else 's')
    else:
        c.wall(cx-25,160,cx+26,204,13,8,ST,lambda x,y:4 if x<cx-10 else 2 if x>cx+13 else 3,joint=1,var=6); c.band(cx-27,cx+28,157,ST,(0,5,4,2,0))
        for x in (cx-26,cx+26): c.r(x,162,1,42,'s')
        c.arch(cx,160,21,18,15,12,GO+'y',n=22,b=2,key=False,mould=False); c.fill(cx,176,15,14,204,'k'); c.fill(cx,178,12,12,204,'b')
        c.st('''
.......hhhh.......
....hhhllllhhh....
..hhlldhllhdllhh..
.hlldhlllllhdllm..
hlldhlldhlldhllmm.
hlldhlldhlldhllmm.
hldhllldhlldhlllm.
.hldhlldhlldhllm..
..hldhldhlldhlm...
...hmldhhlhdmm....
.....mmdhhdm......
.......mmmm.......
''',cx-9,150); fall(cx-9,163,199,18,2)
for cx,ri,b in ((X-311,50,0),(X+311,50,0),(X-140,55,0),(X+140,55,0),(X,63,1)): bay(cx,ri,b)
# ── 欄杆後面的水池
c.tag=3; c.r(0,203,720,18,'D'); c.r(0,203,720,3,'B')
rd=random.Random(4)
for k in range(70): x,y=rd.randint(0,715),rd.randint(206,218); w=rd.randint(5,16); c.r(x,y,w,1,'i' if k%3 else 'W')
c.tag=0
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
def bal(x,y,R):
    for j,l in enumerate(BAL.strip('\n').split('\n')):
        for i,q in enumerate(l):
            if q!='.': c.p(x+i,y+j,R[int(q)])
for x in range(3,720,17): bal(x,203,ST)
c.band(0,720,196,GO+'y',(0,3,3,2,2,1,0)); c.band(0,720,220,ST,(0,5,5,4,3,2,1,0))
# ── 細柱：柱頭有卷葉、直溝柱身、星星方座
CAP='''
0000000000000000000000000
0444444444433333332222220
0333333333322222221111110
.00000000000000000000000.
..034403440344034403320..
..034430344303443033210..
...0344034403440344320...
....00000000000000000....
'''
def cols(x):
    for j,l in enumerate(CAP.strip('\n').split('\n')):
        for i,q in enumerate(l):
            if q!='.': c.p(x-12+i,135+j,(GO+'y')[int(q)])
    c.torus(x,143,16,ST,((1,3),(1,2),(0,1))); c.shaft(x,146,180,17,ST,5); c.torus(x,180,17,GO+'y',((1,1),(2,3),(2,2),(1,1))); c.torus(x,184,18,ST,((1,4),(2,3),(2,2)))
    c.band(x-14,x+15,187,ST,(0,5,4,3,2,0)); c.r(x-13,193,27,28,'s'); c.r(x-12,193,25,28,'l'); c.r(x-12,193,3,28,'h'); c.r(x+7,193,6,28,'m'); c.r(x+11,193,2,28,'d')
    c.r(x-8,197,17,19,'d'); c.r(x-7,198,15,17,'i'); c.r(x-7,198,15,2,'D'); c.r(x-7,198,2,17,'D'); c.r(x-7,214,15,1,'W'); c.st(ST5,x-6,200)
for a in (-75,75,-207,207,-360,360): cols(X+a)
# ── 樓下石牆、拱洞、流下來的水
c.wall(0,228,720,258,27,10,ST,lambda x,y:3 if y<238 else 2,joint=1,var=5); c.band(0,720,228,ST,(1,1,2))
c.band(0,720,248,GO+'y',(0,3,3,2,1,0))
for a in (0,-78,78,-156,156,-333,333):
    cx=X+a; c.fill(cx,248,24,20,259,'b'); c.fill(cx,250,20,14,259,'n')
    for y in range(230,259):
        for x in range(cx-24,cx+25):
            if c.at(x,y)=='b' and c.at(x-3,y-2) not in 'bn': c.p(x,y,'n')
    fall(cx-11,237,257,22,3); c.arch(cx,248,31,27,24,20,ST,n=11,b=4,mould=False)
    for sg in (-1,1): c.r(cx+sg*27-3,248,7,10,'l' if sg<0 else 'm'); c.r(cx+sg*27+(-4 if sg<0 else 3),248,1,10,'s'); c.r(cx+sg*27+(3 if sg<0 else -4),248,1,10,'d')
# ── 前面的水：倒影、水光
c.tag=4; c.r(0,258,720,66,'D'); c.r(0,258,720,1,'W'); c.r(0,259,720,3,'B')
SW=[(30,274),(105,267),(186,276),(264,269),(348,275),(430,267),(507,276),(585,268),(663,275),(66,290),(156,295),(240,289),(322,296),(402,290),(484,295),(564,291),(646,296),(710,288),(28,312),(118,316),(210,310),(300,318),(388,312),(474,317),(558,310),(646,316)]
net(262,324,SW,64,14,.045,.07)
for a in (0,-78,78,-156,156,-333,333):
    for k in range(9): w=16-k; c.r(X+a-w//2+(k*5)%7-3,262+k*2,w,1,'W' if k%3==0 else 'i')
c.tag=0
# ── 近處的大柱
def big(x):
    c.torus(x,60,34,GO+'y',((1,0),(2,3),(2,4),(2,3),(2,2),(1,1),(0,0))); c.torus(x,67,34,ST,((0,2),(1,3)))
    c.band(x-31,x+32,69,ST,(0,5,5,4,4,3,2,1,0)); c.r(x+20,70,11,7,'m'); c.r(x+27,70,4,7,'d'); c.torus(x,78,46,ST,((3,4),(2,3),(1,2),(0,1)))
    c.shaft(x,82,214,44,ST); 
    for a,b,h in ((-14,100,9),(-9,186,14),(4,168,10),(9,96,14)): c.line(x+a,b,x+a+3,b+h//2,'m'); c.line(x+a+3,b+h//2,x+a+1,b+h,'m')
    c.torus(x,84,44,GO+'y',((2,0),(3,3),(3,4),(3,2),(2,1),(1,0)))
    for yy in range(-19,20):        # 水滴紋章
        for xx in range(-19,20):
            d=math.hypot(xx+.0,yy); v=(-xx*.6-yy*.8)/max(1,d)
            if d<=18.4: c.p(x+xx,126+yy,'j' if d>17.4 else ('y' if v>.35 else 'g' if v>-.3 else 'q') if d>14 else 'j' if d>13 else 'b' if d>11.5 and v>0 else 'n')
    c.st('''
......W......
......W......
.....WWi.....
.....WWi.....
....WWWii....
....WWiiD....
...WWWiiiD...
..WWWiiiiDD..
..WWiiiiiDD..
.WWWiiiiiDDB.
.WWiiiiiDDDB.
.WWiWiiiDDBB.
.WWiiiiDDDBB.
..WiiiDDDBB..
...iiDDDBB...
.....DBBB....
''',x-6,117)
    c.r(x-12,154,25,48,'s'); c.r(x-11,155,23,46,'i'); c.r(x-11,155,23,3,'D'); c.r(x-11,155,3,46,'D'); c.r(x-11,199,23,2,'W'); c.r(x+10,158,2,42,'W')
    for a,b in ((-12,154),(12,154),(-12,201),(12,201)): c.r(x+a-1,b-1,3,3,'w'); c.p(x+a,b,'s')
    c.st('''
........y........
........y........
........y........
.......yyg.......
.......yyg.......
.......yyg.......
......yyygg......
.....yyyyggg.....
...yyyyyygggjj...
yyyyyyyyhggggjjjj
...yyyyyygggjj...
.....yyyyggj.....
......yyggj......
.......ygj.......
.......ygj.......
.......ygj.......
........g........
........j........
........j........
''',x-8,168)
    c.torus(x,210,46,GO+'y',((1,0),(2,3),(2,4),(2,3),(2,2),(1,1),(0,0))); c.torus(x,217,48,ST,((1,4),(3,3),(4,3),(4,2),(3,1)))
    for k in range(24): w=26+k*3//8; t=k; [c.p(x+i,222+k,ST[0] if abs(i)==w else ST[5 if i<-w*.45 else 4 if i<0 else 3 if i<w*.45 else 2 if i<w*.8 else 1]) for i in range(-w,w+1)]
    c.torus(x,243,64,GO+'y',((0,0),(1,3),(1,4),(1,3),(1,2),(1,1),(0,0))); c.r(x-31,250,63,9,'s'); c.r(x-30,250,61,8,'i'); c.r(x-30,250,61,2,'D'); c.r(x+12,252,18,6,'D'); c.r(x-34,259,69,1,'W'); c.r(x-28,261,56,1,'i')
for sg in (-1,1): big(X+sg*258)
LF=S3(c='.'); BK,c=c,LF      # 藤葉自己一層，會搖
# ── 藤蔓：葉子一片一片擺，垂下來的越往下越小
def vine(x,y,n,seed,w=4):
    rd=random.Random(seed)
    c.tag=1; c.grp+=1
    for k in range(n): 
        c.av=k*5; dx=round(math.sin(k*.9+seed)*w); vleaf(c,1 if k<n//2 else 2 if k<n-2 else 3,x+dx-4+(3 if k%2 else -3),y+k*5,GR,k%2==0)
def garland(x0,x1,seed,y=72):
    rd=random.Random(seed); x=x0; c.tag=2; c.grp+=1; c.av=0
    while x<x1: vleaf(c,rd.choice((0,0,1)),x,y+rd.randint(-2,5),GR,rd.random()<.5); x+=rd.randint(5,8)
    for x in range(x0+3,x1-4,13): flower(c,x+rd.randint(-2,2),y+rd.randint(-1,5),'h','w','g')
for sg in (-1,1):
    s=lambda a:X+sg*a-(0 if sg>0 else 8)
    for a,n,k in ((52,3,1),(66,6,2),(80,9,3),(94,7,4),(108,4,5),(170,4,6),(184,7,7),(204,5,8),(222,8,9)): vine(s(a),80,n,k)
    a,b=(X-124,X-46) if sg<0 else (X+42,X+118); garland(a,b,11+sg); a,b=(X-234,X-168) if sg<0 else (X+160,X+228); garland(a,b,17+sg)
c=BK
# ══ 地面：大理石步道、蓮花水渠 ══
G=S3(c='.'); G.r(0,271,720,1,'s'); G.band(0,720,272,ST,(5,5)); 
for k,x in enumerate(range(-90,820,46)):
    for y in range(274,292):
        f=lambda q:round(q+(q-360)*(y-274)*.022); a,b=f(x),f(x+46); t=(4,5,4,3,4,5,3)[k%7]
        a2=round(x+(x-360)*(y+1-274)*.022); G.r(a,y,b-a,1,ST[t]); G.r(min(a,a2),y,max(1,abs(a2-a)),1,'d'); G.p(max(a,a2)+1,y,'h' if t<5 else 'l')
        if y in (274,275): G.r(a+2,y,(b-a)//2,1,'h')
for x,y,w in ((60,278,14),(200,284,20),(330,279,12),(470,285,18),(590,278,16)): G.line(x,y,x+w,y+3,'m'); G.line(x+w,y+3,x+w+5,y+2,'m')
for x in range(720):
    if G.at(x,283)!='.': G.p(x,283,'d'); G.p(x,284,'h')
G.band(0,720,292,ST,(2,1,0,5,4,3,2,1,0)); G.r(0,301,720,13,'D'); G.r(0,301,720,2,'b'); G.r(0,303,720,1,'B')
PAD='''
.....zzzzzzzzz.....
..zzzuuuuuLLLLzzz..
.zuuuuLLLLzLLLLffz.
zuuLLLLLLzzLLLfffffz
zuLLLLLzzfzLLfffffz
.zLLLffffffzffffffz.
..zzfffffffffffzzz..
....zzzzzzzzzzz.....
'''
LOT='''
.......vv.......
...v..vhhv..v...
..vhv.vhhRv.vRv.
..vhhvhhhRRvhRv.
.vvhhhvhhRvhRRvv
vhhvhhhvRvhRRvRRv
vhhhvhhRRRRRvRRRv
.vhhhvhRRRRvRRRv.
..vvhhhRRRRRRvv..
....vvvvvvvvv....
'''
P.update(v='#c77f9b',R='#f6b6ca')
for x,f in ((44,1),(132,0),(206,1),(300,0),(384,1),(470,0),(552,1),(640,0)): G.st(PAD,x,304); G.st(LOT,x+3,297) if f else None
G.band(0,720,314,ST,(0,5,4,0)); G.band(0,720,318,GO+'y',(3,3,2,1,0)); G.r(0,323,720,1,'s')
# ══ 教具：分數水盤 ══
Q=O3(116,100); q=58
def cyl(x,cx,rx,R,b=0):
    u=(x+.5-cx)/rx; return R[max(1,min(5,(4 if u<-.8 else 5 if u<-.42 else 4 if u<-.05 else 3 if u<.38 else 2 if u<.74 else 1)+b))]
for k in range(26): Q.el(q,54+k,54,17,lambda x,y:cyl(x,q,54,ST))
for x in range(6,110):
    yb=54+17*math.sqrt(max(0,1-((x+.5-q)/54)**2))
    for j,t in ((3,0),(4,4),(5,3),(6,2)): Q.p(x,round(yb+j),ST[t] if j!=3 else 'd')
    for j,t in ((20,0),(21,3),(22,3),(23,2),(24,1),(25,0)): Q.p(x,round(yb+j),(GO)[max(0,t-(1 if x>74 else 0))])
    if (x-6)%13==0:
        for j in range(8,19): Q.p(x,round(yb+j),'d')
        for j in range(8,19): Q.p(x+1,round(yb+j),'h')
Q.el(q,54,55,17.6,'s'); Q.el(q,53.6,54,17,lambda x,y:'h' if x<q-8 else 'l' if x<q+26 else 'w'); Q.el(q,54,48.5,14,'d'); Q.el(q,54.6,48,13.6,'b'); Q.tag=1; Q.el(q,56,47,12.6,'B'); Q.el(q,57,45,11.2,'D'); Q.tag=0
for an in (30,150,90):          # 三條隔板 → 六等分
    ca,sa=math.cos(math.radians(an)),math.sin(math.radians(an))
    for s in range(-500,501):
        t=s/500; x,y=q+48.5*t*ca,54+14*t*sa
        if an==90: Q.r(round(x)-2,round(y)-2,5,3,'l'); Q.p(round(x)-2,round(y)-1,'h'); Q.p(round(x)+2,round(y)-1,'d')
        else: Q.r(round(x),round(y)-3,1,1,'h'); Q.r(round(x),round(y)-2,1,2,'l'); Q.r(round(x),round(y),1,3,'m'); Q.r(round(x),round(y)+3,1,1,'d')
Q.shaft(q,24,52,13,ST,4); Q.torus(q,34,13,GO+'y',((1,0),(2,3),(2,3),(1,1),(0,0))); Q.torus(q,48,16,ST,((1,4),(3,4),(4,3),(4,2),(3,0)))
for k in range(12): Q.el(q,12+k*.9,23-k*1.65,6.6-k*.35,lambda x,y:cyl(x,q,23,ST))
Q.el(q,11,24,6.8,'s'); Q.el(q,10.6,23,6.2,lambda x,y:'h' if x<q else 'l'); Q.el(q,11,20,4.6,'b'); Q.tag=2; Q.el(q,11.8,19,3.8,'D'); Q.tag=0
Q.st(SHELL.replace('m','g').replace('d','q').replace('h','y').replace('l','h'),q-13,76)
# ── 天空自己一層：雲慢慢飄過圓頂和窗外（左右接得起來）
SK=S3(720,190,'c'); SK.r(0,158,720,32,'P')
for n,x,b,m in (('團',206,60,0),('斜',300,84,0),('團',436,58,0),('團',330,18,0),('長',560,50,0),('雙峰',20,80,0),('團',120,22,0),('團',655,24,0), ('團',40,140,1),('長',150,128,1),('團',330,142,1),('團',420,126,1),('斜',500,150,1),('團',640,132,1)):
    T=skc.C[n]; H=T.shape[0]; T=T[:,::-1] if x%4==0 else T
    for yy in range(H):
        for xx in range(T.shape[1]):
            v=T[yy,xx]; y=b-H+yy
            if v and (0<=y<62 if not m else 88<=y<158): SK.p((x+xx)%720,y,('hPP' if m else 'hPp')[min(3,v)-1])
if __name__=='__main__': save2('water',c,G,Q,P,(228,241,250),.14,SK,LF)
