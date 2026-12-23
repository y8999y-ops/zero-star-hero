from ac0 import *
P=dict(w='#fffaf2',e='#ebe4ee',m='#cdc6e0',s='#9d98c6',y='#ffe694',g='#f2bd52',j='#b9803a',W='#eafffb',i='#aef3ee',D='#66dcdf',B='#3cb8ca',b='#2a92ae',p='#b4e4f4',q='#92d2e6',r='#6fb4cc',k='#5a9cb8',c='#8fd2f8',l='#c2e680',f='#77c463',z='#3f9464',n='#2f6ea6',t='#dfeef5',v='#b2d2e4',h='#a6d8ad')
c=Sc(480,216,'q'); X=240
# 天花板：水光（波紋一條一條手排）
c.r(0,0,480,52,'D')
def net(y0,y1,seeds,sx,sy,t1,t2,W=480,dark=None):   # 水光：每一格水光的中心都是手擺的，格和格的交界是亮線
    for y in range(y0,y1):
        for x in range(480):
            d=sorted((math.hypot(((x-a+240)%480-240)/sx,(y-b)/sy),k) for k,(a,b) in enumerate(seeds)); e=d[1][0]-d[0][0]
            if e<t1: c.g[y][x]='W'
            elif e<t2: c.g[y][x]='i'
            elif dark and d[0][0]<.42 and d[0][1]%3==0: c.g[y][x]=dark
SD=[(12,6),(44,2),(78,10),(112,4),(20,24),(56,20),(92,28),(128,22),(8,42),(40,38),(72,46),(106,44),(146,8),(150,36),(178,20),(186,2),(200,42),(222,10),(236,30),(262,4),(270,38),(290,18),(318,6),(312,40),(340,26),(352,4),(366,44),(382,16),(402,34),(414,2),(432,20),(440,44),(462,8),(466,34)]
net(0,52,SD,20,13,.06,.16)
# 大拱：柱頂往外的寬拱（出畫面），往內的細拱接到圓頂
for sg in (-1,1):
    c.arch(X+sg*250,50,92,84,76,68,joint=15); c.arch(X+sg*100,54,66,22,60,16,joint=0)
# 圓頂：玻璃外的天空、雲、金色和白色的肋
def sky(x,y): return 'c'
for y in range(0,38):
    h=100*math.sqrt(max(0,1-((38-y)/62)**2)); c.r(int(X-h),y,int(2*h),1,'c')
CL='''
.........wwwww..............
......wwwwwwwwww....www.....
....wwwwwwwwwwwwww.wwwww....
..wwwwwwwpppwwwwwwwwwwwww...
wwwwwwppppppppwwwwwpppwwwww.
.wwwpppppppppppppppppppppww.
'''
for x,y in ((X-84,14),(X-46,4),(X+6,24),(X+30,18),(X+66,8),(X-60,28)): 
    for j,l in enumerate(CL.strip('\n').split('\n')):
        for i,q in enumerate(l):
            if q!='.' and c.g[y+j][x+i]=='c': c.g[y+j][x+i]=q
for k,(a,col) in enumerate(((-.78,'r'),(-.52,'r'),(-.28,'wg'),(0,'r'),(.28,'wg'),(.52,'r'),(.78,'r'))):
    for y in range(0,38):
        h=a*100*math.sqrt(max(0,1-((38-y)/62)**2)); x=round(X+h)
        if col=='r': c.r(x,y,1,1,'k')
        else: c.r(x-2,y,5,1,'w'); c.r(x-3,y,1,1,'j'); c.r(x+1,y,2,1,'g' if a<0 else 'e'); c.r(x+3,y,1,1,'j')
for x in range(X-100,X+101):
    u=(x-X)/100; y=round(20+6*(1-u*u)); 
    if c.g[y][x] in 'cwp' : c.g[y][x]='k'
for y in range(0,39):
    for sg in (-1,1):
        h=100*math.sqrt(max(0,1-((38-y)/62)**2)); x=round(X+sg*h); c.r(x-3 if sg<0 else x-2,y,6,1,'w'); c.r(x-4 if sg<0 else x+4,y,1,1,'j'); c.r(x-3 if sg<0 else x+2,y,2,1,'g'); c.r(x+3 if sg<0 else x-3,y,1,1,'s')
# 圓頂的環：下彎的白環、小拱窗
for x in range(X-106,X+107):
    u=(x-X)/106; y=round(33+8*math.sqrt(max(0,1-u*u))-3); c.r(x,y-2,1,1,'j'); c.r(x,y-1,1,1,'y'); c.r(x,y,1,1,'g'); c.r(x,y+1,1,8,'w' if x<X+20 else 'e'); c.r(x,y+9,1,1,'m'); c.r(x,y+10,1,1,'s')
for k in range(-8,9):
    x=X+k*12; u=(k*12)/106; y=round(33+8*math.sqrt(max(0,1-u*u))-3)
    if k%3==0: c.r(x-3,y+1,7,8,'y'); c.r(x+1,y+1,3,8,'g'); c.r(x-1,y+3,3,4,'w')
    else: c.r(x-2,y+3,5,6,'q'); c.r(x-1,y+2,3,1,'q'); c.r(x-2,y+3,1,6,'r')
# 後牆：上緣金線、白牆
c.r(0,50,480,1,'j'); c.r(0,51,480,1,'y'); c.r(0,52,480,1,'g'); c.r(0,53,480,1,'j'); c.r(0,54,480,80,'e'); c.r(0,54,480,2,'m')
for x,y in ((186,62),(196,74),(284,66),(276,78),(96,64),(372,70),(384,62),(108,78)): c.r(x,y,9,1,'m'); c.r(x,y,1,4,'m')
def bay(cx,ri,big):     # 一個大拱：裡面是遠遠的窗、樹、噴泉
    ro=ri+7; c.fill(cx,92,ri,30,'q',134)
    # 遠牆的柱影
    for sg in (-1,1): c.r(cx+sg*(ri-7)-3,60,7,74,'r'); 
    c.fill(cx,92,ri,30,lambda x,y:c.g[y][x],134)
    w=ri-14; c.fill(cx,90,w,24,'p',126)
    for a,b in ((cx-w+4,80),(cx+2,74),(cx-6,96)): 
        for j,l in enumerate('..www...\n.wwwwww.\nwwwwwwww'.split('\n')):
            for i,q in enumerate(l):
                if q!='.' and 0<=a+i<480 and c.g[b+j][a+i]=='p': c.g[b+j][a+i]='w'
    TR='''
......hhhh......
....hhhhhhhh....
...hhhhhhhhrr...
.hhhhhhhhhhhrr..
hhhhhhhhhhhhhrr.
hhhhrhhhhhhhrrrr
.hhrrrhhhhrrrrrr
hhhhhhhhhrhhhrrr
hhhhhhhrrrhhrrrr
hhhhhhrrrrrrrrrr
hhhhhrrrrrrrrrrr
'''
    for a,b in ((cx-w-3,112),(cx+w-13,110),(cx-w+8,116),(cx+w-24,117)): c.st(TR,a,b)
    for k in range(-2,3): c.r(cx+k*(w//2)-(1 if k>0 else 0),66,1,60,'r') if abs(k)<2 else None
    for y in (78,90,102,114): c.r(cx-w+1,y,2*w-1,1,'r')
    c.arch(cx,90,w+2,26,w,24,'r','r','k','r',0,36)
    c.fill(cx,92,ri,30,lambda x,y:c.g[y][x],134)
    c.r(cx-ri,124,2*ri,10,'r'); c.r(cx-ri,124,2*ri,1,'q')
    fountain(cx,big)
    c.arch(cx,92,ro,38,ri,30,joint=11)
SH='''
......www......
...wwwwmwwww...
..wwmwwmwwmww..
.wwwmwwmwwmwww.
wwmwwmwmwmwwmww
wwwmwmwmwmwmwww
.wwwmwmmmwmwww.
..wwwmwmwmwww..
....wwwmwww....
......www......
'''
def fall(x,y0,y1,w):    # 瀑布：直的水紋寬窄不一，底下有水花
    pat='iWWiDiiWiDDiWWiDiDiiWWiDDiiWiD'
    for k in range(w):
        q=pat[k%len(pat)]; c.r(x+k,y0,1,y1-y0,q)
        for y in range(y0+(k*5)%9,y1,11): c.r(x+k,y,1,4,'W' if q=='i' else 'i' if q=='D' else 'D')
    c.r(x-1,y0,1,y1-y0,'B'); c.r(x+w,y0,1,y1-y0,'B'); c.r(x,y0,w,2,'W')
    FO='..W....W...\n.WWW..WWW..\nWWWWWWWWWWW\nWWiWWWWiWWW\n.WWWiWWWWW.'.split('\n')
    for k in range(-5,w+4,8): c.st('\n'.join(FO),x+k-1,y1-4)
    for a,b in ((-6,-5),(w+4,-6),(-8,-2),(w+7,-3)): c.r(x+a,y1+b,1,2,'W')
    c.r(x-4,y1+1,w+8,1,'i')
def fountain(cx,big):
    if big:
        c.r(cx-27,106,54,26,'k'); c.r(cx-26,107,52,25,'t'); c.r(cx+18,107,8,25,'v'); c.r(cx-23,94,46,13,'k'); c.r(cx-22,95,44,30,'t'); c.r(cx+14,95,8,30,'v'); c.r(cx-22,95,44,1,'w'); c.r(cx-26,107,4,1,'w'); [c.r(cx+a,b,7,1,'v') for a,b in ((-24,113),(-21,101),(-25,120),(12,104))]
        c.arch(cx,93,16,13,12,9,'y','g','j','j',0); c.fill(cx,110,14,13,'r',131); c.fill(cx,111,11,11,'b',131)
        c.st(SH,cx-7,86); fall(cx-9,97,131,18); c.r(cx-34,124,24,1,'k'); c.r(cx+10,124,24,1,'k'); c.r(cx-34,125,24,2,'w'); c.r(cx+10,125,24,2,'w'); c.r(cx-33,127,23,6,'t'); c.r(cx+10,127,23,6,'v')
    else:
        c.r(cx-17,106,34,26,'k'); c.r(cx-16,107,32,25,'t'); c.r(cx+9,107,7,25,'v'); c.r(cx-16,107,32,1,'w'); c.arch(cx,107,12,10,9,7,'y','g','j','j',0); c.fill(cx,118,10,9,'r',131)
        c.st('''
....www....
.wwwmwmwww.
wwmwwmwwmww
wwwmwmwmwww
.wwwmmmwww.
...wwwww...
''',cx-5,102); fall(cx-6,110,131,12)
for cx,ri,b in ((X,43,1),(X-93,37,0),(X+93,37,0),(X-207,34,0),(X+207,34,0)): bay(cx,ri,b)
# 欄杆前的水（樓上的水池）
c.r(0,134,480,11,'D'); 
for x in range(4,480,26): c.r(x,137,12,1,'i'); c.r(x+9,140,14,1,'i'); c.r(x+3,143,8,1,'W')
# 欄杆
BA='''
sssssss
swwwems
.swwes.
..swe..
.swwes.
swwwems
swwwems
.swwes.
'''
for x in range(6,480,12): c.st(BA,x,137)
c.r(0,132,480,1,'j'); c.r(0,133,480,1,'y'); c.r(0,134,480,2,'g'); c.r(0,136,480,1,'j')
c.r(0,145,480,1,'s'); c.r(0,146,480,2,'w'); c.r(0,148,480,1,'m'); c.r(0,149,480,1,'s')
def col(x):             # 細柱：金柱頭、白柱身、下面有星星的方座
    c.r(x-9,91,18,1,'j'); c.r(x-8,92,16,2,'y'); c.r(x-8,94,16,1,'g'); c.r(x-7,95,14,1,'j'); c.r(x-6,96,12,3,'e'); c.r(x-6,96,3,3,'w'); c.r(x-7,99,14,1,'j')
    c.r(x-6,100,12,22,'s'); c.r(x-5,100,4,22,'w'); c.r(x-1,100,4,22,'e'); c.r(x+3,100,2,22,'m')
    c.r(x-7,122,14,1,'j'); c.r(x-6,123,12,2,'g'); c.r(x-6,123,5,2,'y'); c.r(x-7,125,14,1,'j')
    c.r(x-9,126,18,1,'s'); c.r(x-9,127,18,2,'w'); c.r(x-9,129,18,1,'s'); c.r(x-8,130,16,15,'s'); c.r(x-7,130,14,15,'w'); c.r(x+3,130,4,15,'e'); c.r(x-5,132,10,11,'i'); c.r(x-5,132,10,1,'m'); c.r(x-5,132,1,11,'m')
    c.st('''
..y...
..yg..
yyyggj
.yygj.
..gj..
..j...
''',x-3,134)
for x in (X-50,X+50,X-137,X+137,0,480): col(x)
# 樓下的石牆和五個拱洞
c.r(0,150,480,22,'e'); c.r(0,150,480,1,'m')
for x in range(0,480,14):
    for k,y in enumerate((154,159,164)): c.r(x+(7 if k%2 else 0),y,12,1,'m'); c.r(x+(7 if k%2 else 0),y,1,5,'m')
c.r(0,166,480,1,'j'); c.r(0,167,480,2,'g'); c.r(0,167,480,1,'y'); c.r(0,169,480,1,'j')
for cx in (X,X-52,X+52,X-104,X+104,X-222,X+222):
    c.fill(cx,164,16,13,'b',172); c.fill(cx,166,13,8,'n',172); fall(cx-7,158,171,14); c.arch(cx,164,20,16,16,12,joint=9,leg=8)
# 水面
c.r(0,172,480,44,'D'); c.r(0,172,480,1,'W'); c.r(0,173,480,2,'B'); c.r(0,175,480,5,'D')
SW=[(20,182),(70,178),(124,184),(176,179),(232,183),(286,178),(338,184),(390,179),(442,183),(44,194),(104,197),(160,193),(214,197),(268,193),(322,197),(376,194),(430,197),(474,192),(18,208),(78,211),(140,207),(200,212),(258,208),(316,212),(372,207),(430,211)]
net(175,216,SW,44,10,.045,.12)
# 大柱（近處）：上面接大拱、金環、水滴紋章、星星石板
def pillar(x):
    c.r(x-15,60,30,84,'s'); c.r(x-14,60,8,84,'w'); c.r(x-6,60,13,84,'e'); c.r(x+7,60,7,84,'m')
    c.r(x-20,52,40,8,'s'); c.r(x-19,53,38,3,'w'); c.r(x-19,56,38,3,'e'); c.r(x+9,53,10,6,'m')
    c.r(x-12,46,24,1,'j'); c.r(x-12,47,24,2,'y'); c.r(x-12,49,24,2,'g'); c.r(x-12,51,24,1,'j')
    for y,h in ((61,3),(140,4)): c.r(x-16,y-1,32,1,'j'); c.r(x-16,y,32,h-1,'g'); c.r(x-16,y,14,h-1,'y'); c.r(x-16,y+h-1,32,1,'j')
    # 水滴紋章（代替布旗）：金圈、藍底
    for yy in range(-11,12):
        for xx in range(-11,12):
            d=xx*xx+yy*yy
            if d<=118: c.g[84+yy][x+xx]='j' if d>100 else ('y' if xx+yy<0 else 'g') if d>74 else 'j' if d>62 else 'n'
    c.st('''
....W....
....W....
...WWi...
...WWi...
..WWiiD..
..WWiiD..
.WWiiiDD.
.WiiiiDD.
.WiiiDDD.
..iiDDD..
...DDD...
''',x-4,78)
    c.r(x-8,102,16,30,'s'); c.r(x-7,103,14,28,'i'); c.r(x-7,103,14,1,'D'); c.r(x-7,103,1,28,'D')
    for a,b in ((x-8,102),(x+7,102),(x-8,131),(x+7,131)): c.r(a,b,1,1,'e')
    c.st(S9,x-4,112)
    c.r(x-18,144,36,2,'s'); c.r(x-17,144,34,1,'w'); c.r(x-18,146,36,16,'s'); c.r(x-17,146,10,16,'w'); c.r(x-7,146,14,16,'e'); c.r(x+7,146,10,16,'m')
    c.r(x-21,162,42,1,'j'); c.r(x-21,163,42,2,'y'); c.r(x-21,165,42,1,'g'); c.r(x-21,166,42,1,'j'); c.r(x-20,167,40,6,'s'); c.r(x-19,167,38,5,'i'); c.r(x-19,167,38,1,'e'); c.r(x-22,173,44,1,'W')
for x in (X-172,X+172): pillar(x)
# 藤蔓：葉子一片一片擺
V=[('大',-83,48),('大',-76,50),('小',-69,49),('大',-64,48),('大',-57,50),('大',-50,48),('大',-43,50),('小',-36,49),('大',-32,48),('垂',-78,56),('垂',-73,62),('垂',-60,56),('垂',-55,62),('垂',-57,69),('垂',-42,56),('垂',-47,63),('垂',-70,70)]
for k,a,y in V:
    leafy(c,LF,k,X+a,y); leafy(c,LF,k,X-a-7,y)
for a,y in ((-79,49),(-62,51),(-47,49),(-35,51),(-71,55)): c.st(FL,X+a,y); c.st(FL,X-a-5,y)
for x0 in (X-150,X+118):
    for k,a,y in (('大',0,49),('大',8,50),('小',16,49),('大',21,49),('垂',3,56),('垂',7,62),('垂',22,56),('垂',5,69),('小',28,50)): leafy(c,LF,k,x0+a,y)
    c.st(FL,x0+6,50); c.st(FL,x0+18,51)
# ── 前面的大理石步道＋水渠（ground）：從第 182 列到底 ──
G=Sc(480,216,'.')
G.r(0,181,480,1,'s'); G.r(0,182,480,13,'w'); G.r(0,182,480,1,'L') if 0 else None
J=[x*30 for x in range(-1,18)]
def jx(x,y): return round(x+(x-240)*(y-182)*.03)
for k,x in enumerate(J):       # 石板：斜的接縫（往中間收）、亮暗交錯
    for y in range(182,195):
        a,b=jx(x,y),jx(x+30,y)
        if k%3==1: G.r(a,y,b-a,1,'e')
for x in J:
    for y in range(182,195):
        a,b=jx(x,y),jx(x,y+1); G.r(min(a,b),y,max(1,abs(b-a)),1,'m')
G.r(0,188,480,1,'m'); G.r(0,195,480,1,'s'); G.r(0,196,480,2,'e'); G.r(0,198,480,1,'s')
G.r(0,199,480,8,'D'); G.r(0,199,480,1,'B')
for x in range(8,480,34): G.r(x,202,12,1,'i'); G.r(x+9,203,10,1,'W'); G.r(x+20,205,10,1,'i')
PAD='''
...zzzzzzzz...
.zzlllllfffzz.
zllllllzfffffz
zlllfffzzffffz
.zzffffffffzz.
...zzzzzzzz...
'''; LO='''
....WR....
.W.WWRR.R.
.WWWRRRRR.
WWWRRRRRHH
.WRRRRRHH.
..RRRRHH..
'''
for x,f in ((30,1),(112,0),(188,1),(270,0),(352,1),(430,0)): G.st(PAD,x,201); G.st(LO,x+8,197) if f else None
G.r(0,207,480,1,'s'); G.r(0,208,480,2,'w'); G.r(0,210,480,1,'j'); G.r(0,211,480,1,'y'); G.r(0,212,480,1,'g'); G.r(0,213,480,1,'j'); G.r(0,214,480,2,'e')
P.update(R='#f7b9cd',H='#e08fae',k=P['b'],h=P['h']); P['H']=P['R']
# ── 分數水盤：圓盤分成六格的噴水池（原圖中景最左邊那一座） ──
Q=Sc(76,66,'.'); qx=38
def el(cx,cy,rx,ry,f,y0=None,y1=None):
    for y in range(int(cy-ry)-1,int(cy+ry)+2):
        for x in range(int(cx-rx)-1,int(cx+rx)+2):
            if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1 and (y0 is None or y>=y0) and (y1 is None or y<y1) and 0<=x<76 and 0<=y<66: Q.g[y][x]=f(x,y) if callable(f) else f
for k in range(16): el(qx,37+k,36,11.5,lambda x,y:'w' if x<26 else 'e' if x<52 else 'm')          # 盆身
for x in range(4,72):
    yb=round(37+15+11.5*math.sqrt(max(0,1-((x+.5-qx)/36)**2))); Q.r(x,yb-3,1,1,'j'); Q.r(x,yb-2,1,1,'y' if x<34 else 'g')
el(qx,36,36,11.5,'w'); el(qx,36.5,32.5,9.3,'b'); el(qx,37.5,32,8.6,'D')
for a,b,w in ((14,34,8),(48,33,9),(24,41,7),(44,42,10),(58,38,6),(10,38,5)): Q.r(a,b,w,1,'i'); Q.r(a+2,b+1,w-3,1,'W')
for an in (90,150,30):           # 三條隔板穿過中心 → 六等分
    ca,sa=math.cos(math.radians(an)),math.sin(math.radians(an))
    for s in range(-330,331):
        x,y=qx+ca*s/10.2,36.5+sa*s/10.2*.285; 
        if ((x-qx)/33)**2+((y-36.5)/9.6)**2<=1: Q.r(round(x)-1,round(y)-1,3,2,'w'); Q.r(round(x)-1,round(y)+1,3,1,'m')
Q.r(qx-4,17,8,20,'s'); Q.r(qx-3,17,3,20,'w'); Q.r(qx,17,3,20,'e'); Q.r(qx-5,34,10,3,'w'); Q.r(qx-5,36,10,1,'m'); Q.r(qx-5,24,10,2,'g'); Q.r(qx-5,24,5,1,'y')
for k in range(8): el(qx,9+k*.9,15-k*1.5,4.2-k*.25,lambda x,y:'w' if x<34 else 'e' if x<44 else 'm')
el(qx,8,16,4.4,'w'); el(qx,8.6,13.5,3,'D'); Q.r(qx-8,8,9,1,'i'); Q.r(qx+1,9,7,1,'W')
for x,h in ((qx-17,22),(qx+14,22)):   # 兩邊流下來的水
    for k,q in enumerate('iWD'): Q.r(x+k,9+(k==(0 if x<qx else 2)),1,h,q)
    Q.st('..W.W..\n.WWWWW.\nWWiWiWW',x-2,29)
Q.st('''
.......y.......
.....yywyy.....
...yywwmwwyy...
..ywwmwmwmwwy..
.ywmwwmwmwwmwy.
.ywwmwmwmwmwwj.
..ywwmwmwmwwj..
...gywwmwwgj...
.....ggwgj.....
.......j.......
''',qx-7,50)
def outline(Q,K='K'):
    A=[r[:] for r in Q.g]
    for y in range(Q.H):
        for x in range(Q.W):
            if A[y][x]=='.' and any(0<=x+i<Q.W and 0<=y+j<Q.H and A[y+j][x+i]!='.' for i,j in ((1,0),(-1,0),(0,1),(0,-1))): Q.g[y][x]=K
outline(Q); P['K']='#11102e'
if __name__=='__main__':
    PB={k:'#%02x%02x%02x'%tuple(round(int(v[i:i+2],16)*(1-.17)+q*.17) for i,q in ((1,226),(3,240),(5,250))) for k,v in P.items()}; im=c.rgb(PB); im.save('acw.png')   # 室內整個往淡藍白退 17%：遠淡近深
    gi=G.rgb(P); gi.save('acw-g.png'); qi=Q.rgb(P); qi.save('acw-p.png'); im.alpha_composite(gi) if 0 else None; im.alpha_composite(gi); im.alpha_composite(qi,(150,128)); im.resize((1440,648),0).save('acw3.png'); print(len(im.getcolors(999)))
