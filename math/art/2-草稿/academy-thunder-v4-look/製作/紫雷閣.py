from ac0 import *
P=dict(a='#1f2170',b='#2b2d8a',c='#3c3aa2',d='#5b43b8',e='#7f55cc',s='#241f66',m='#4a41a6',n='#6153c0',o='#7e6ed6',p='#a493ea',q='#c3b6f6',x='#743b3c',r='#ad6348',Q='#d68d60',f='#f2bb8a',y='#fff3b0',g='#ffd660',j='#c98f3a',t='#262572',W='#ffffff')
c=Sc(480,216,'a')
for y in range(0,150):
    for x in range(480): c.g[y][x]='a' if y<56 else 'b' if y<104 else 'c'
# 星空：圓頂的骨、星座（星星和連線一顆一顆擺）
for ro,so in ((236,190),(150,176),(70,168)):
    for y in range(0,150):
        t=1-((150-y)/so)**2 if so>150-y else 0; h=ro*math.sqrt(max(0,t))
        for sg in (-1,1): c.r(round(X+sg*h),y,3,1,'c' if y<104 else 'd'); c.r(round(X+sg*h)+3,y,1,1,'s')
for x in range(480):
    for y0,k in ((14,30),(70,26),(116,12)): u=(x-X)/240; y=round(y0+k*(1-u*u)-k*.35); c.r(x,y,1,2,'c' if y0<100 else 'd'); c.r(x,y+2,1,1,'s')
ST='''
..y..
..y..
yyyyy
..y..
..y..
'''; DOT='.y.\nyyy\n.y.'
CON=[[(-90,20),(-72,11),(-84,27),(-88,33)],[(-109,65),(-94,58)],[(84,12),(97,17),(92,30),(77,25),(84,12)],[(90,54),(97,48),(101,57),(110,54)],[(55,103),(68,91),(73,95)],[(-196,30),(-184,18),(-176,34)],[(182,22),(196,34),(206,24)]]
for L in CON:
    for (x0,y0),(x1,y1) in zip(L,L[1:]): c.line(X+x0,y0,X+x1,y1,'p')
    for x,y in L: c.st(DOT,X+x-1,y-1)
for x,y in ((-116,53),(-75,90),(-58,99),(-33,6),(52,30),(-106,41),(120,43),(-150,14),(150,60),(30,8),(-206,70),(212,66),(-140,84)): c.st(ST,X+x-2,y-2)
for x,y in ((-60,22),(-50,14),(-104,24),(-46,40),(40,20),(64,38),(118,14),(-66,46),(-126,30),(60,64),(-90,48),(108,34),(-28,16),(20,4),(-160,46),(166,40),(-188,56),(194,52),(136,78),(-24,100),(28,104),(-220,16),(224,14)): c.r(X+x,y,1,1,'q'); 
from skc import C as CC
def big(n,x,b):       # 大朵的夜雲：用大廳天空那套手排雲瓣，換成紫色
    T=CC[n]; h=T.shape[0]
    for yy in range(h):
        for xx in range(T.shape[1]):
            v=T[yy,xx]
            if v and 0<=x+xx<480 and 0<=b-h+yy<150: c.g[b-h+yy][x+xx]='ede'[v-1] if v<3 else 'd'
for n,x,b in (('長',-40,122),('寬',300,150),('雙峰',10,150),('斜',170,152),('團',392,128),('團',118,134)): big(n,x,b)
for sg,x0,y0 in ((-1,-118,88),(1,126,88)):       # 遠方的閃電
    x=X+x0; c.r(x-8,y0,18,1,'y')
    for dx,dy,ex,ey in ((1,1,-3,6),(-3,6,1,11),(1,11,-7,14),(1,11,2,20),(2,20,-2,26)): c.line(x+dx,y0+dy,x+ex,y0+ey,'y')
def lit(x,y,w,h): c.r(x,y,w,h,'g'); c.r(x+w//2,y,1,h,'x'); c.r(x,y+h//2,w,1,'x')
def spire(x,w,y0,y1): 
    for k in range(18): h=w*k/36; c.r(round(x-h),y0+k,max(1,round(2*h)),1,'t')
    c.r(x-w//2+1,y0+18,w-2,y1-y0-18,'t'); c.r(x,y0-5,1,6,'t'); lit(x-2,y0+22,5,7)
def dome(x,w,y0,y1):
    for k in range(12): h=w/2*math.sqrt(1-((12-k)/12)**2); c.r(round(x-h),y0+k,round(2*h),1,'t')
    c.r(x-w//2,y0+12,w,y1-y0-12,'t'); c.r(x,y0-8,1,8,'t'); c.r(x-2,y0-4,5,5,'t'); [lit(x+k,y0+17,4,6) for k in range(-w//2+3,w//2-5,8)]
c.r(0,136,480,16,'t')
for x,w,h in ((20,30,6),(64,24,9),(200,26,7),(236,20,10),(290,30,6),(410,26,8),(452,24,7)): c.r(x,136-h,w,h,'t')
for a,w,y in ((-135,14,106),(22,14,108),(102,14,106),(-205,14,108),(206,14,106)): spire(X+a,w,y,150)
for a,w,y in ((-101,34,120),(134,34,120),(-24,16,126)): dome(X+a,w,y,150)
# 中間的大星象儀
c.r(X-1,0,4,102,'x'); c.r(X-1,0,2,102,'f'); c.r(X+1,0,1,102,'r')
for y,w in ((8,9),(11,13),(14,7),(84,9),(90,15),(93,11),(97,5)): c.r(X+1-w//2,y,w,3,'r'); c.r(X+1-w//2,y,w//2,2,'f'); c.r(X+1-w//2,y+2,w,1,'x')
def ring(cx,cy,rx,ry,rot,w,part=None,cols='fQrx'):    # 斜的圓環
    ca,sa=math.cos(rot),math.sin(rot)
    for k in range(0,1440):
        a=k*math.pi/720; u,v=rx*math.cos(a),ry*math.sin(a)
        if part=='前' and math.sin(a)<0 or part=='後' and math.sin(a)>0: continue
        x,y=cx+u*ca-v*sa,cy+u*sa+v*ca
        for j in range(w): c.r(round(x),round(y)+j,1,1,cols[min(3,j*4//w)])
ring(X-8,42,50,11,.04,2,'後','rrxx'); ring(X,60,73,16,0,2,'後','rrxx'); ring(X+1,56,54,15,-.72,4,'後','rrxx')
for y in range(-13,14):
    for x in range(-13,14):
        d=math.hypot(x+.5,y+.5)
        if d<13: c.g[54+y][X+1+x]='j' if d>12 else 'y' if x+y<-4 else 'g'
c.r(X+1,42,1,25,'j'); c.r(X-11,54,24,1,'j')
for y in range(-11,12): h=5*math.sqrt(1-(y/12)**2); c.r(round(X+1-h),54+y,1,1,'j'); c.r(round(X+1+h),54+y,1,1,'j')
ring(X-8,42,50,11,.04,2,'前','Qrxx'); ring(X+1,56,54,15,-.72,4,'前')
for k in range(-73,74):       # 最大的環：寬帶子，上面有星星
    y=round(52+16*math.sqrt(max(0,1-(k/73.5)**2))*.55); c.r(X+k,y,1,1,'f' if k<20 else 'Q'); c.r(X+k,y+1,1,8,'r' if -50<k<40 else 'x'); c.r(X+k,y+9,1,1,'Q'); c.r(X+k,y+10,1,1,'x')
for k in (-52,-22,1,33,53): y=round(52+16*math.sqrt(1-(k/73.5)**2)*.55); c.st(ST if k!=1 else S9.replace('j','g'),X+k-(2 if k!=1 else 4),y+(3 if k!=1 else 1))
for a,y,R,l,m,dk in ((-34,33,6,'q','p','o'),(47,47,5,'y','f','Q'),(-46,76,5,'y','f','Q')):
    for v in range(-R,R+1):
        for u in range(-R,R+1):
            if u*u+v*v<=R*R+1: c.g[y+v][X+a+u]=l if u+v<-R*.5 else dk if u+v>R*.6 else m
# 欄杆
c.r(0,144,480,1,'s'); c.r(0,145,480,1,'f'); c.r(0,146,480,2,'Q'); c.r(0,148,480,1,'x'); c.r(0,149,480,15,'b')
BA='''
.sssss.
.sppos.
..son..
.sppos.
spppons
spppons
spppons
spppons
.sppos.
..son..
..son..
.sppos.
spppons
sssssss
'''
for x in range(4,480,12): c.st(BA,x,149)
c.r(0,163,480,1,'x'); c.r(0,164,480,2,'Q'); c.r(0,166,480,1,'x'); c.r(0,167,480,49,'m'); c.r(0,167,480,3,'n'); c.r(0,170,480,1,'s')
for a in range(-210,240,42):     # 下層的尖拱板
    cx=X+a+(0 if a%2==0 else 0)
    for y in range(173,212): h=17 if y>186 else 17*(1-((186-y)/14)**2*.9); c.r(round(cx-h),y,round(2*h),1,'n'); c.r(round(cx-h)+2,y,max(0,round(2*h)-4),1,'c') if y>175 else None; c.r(round(cx-h)+2,y,1,1,'s') if y>175 else None
for a in (-110,0,110): c.st('''
....gg....
...gyyg...
...gyyg...
.gg.gg.gg.
gyygjjgyyg
gyygjjgyyg
.gg.gg.gg.
...gyyg...
...gyyg...
....gg....
''',X+a-5,176)
def post(x):
    c.r(x-8,143,16,2,'s'); c.r(x-8,144,16,3,'q'); c.r(x-7,147,14,17,'s'); c.r(x-6,147,5,17,'q'); c.r(x-1,147,5,17,'p'); c.r(x+3,147,3,17,'o'); c.r(x-10,164,20,1,'x'); c.r(x-9,165,18,3,'Q'); c.r(x-9,168,18,1,'x'); c.r(x-7,169,14,44,'s'); c.r(x-6,169,4,44,'p'); c.r(x-2,169,5,44,'o'); c.r(x+3,169,3,44,'n'); c.r(x-9,208,18,8,'s'); c.r(x-8,209,16,7,'o'); c.r(x-8,209,7,7,'p')
    for v in range(-9,10):
        for u in range(-9,10):
            d=math.hypot(u+.0,v)
            if d<=8.4: c.g[132+v][x+u]='j' if d>7.6 or u==0 or v==0 else 'y' if u+v<-2 else 'g'
    for k in range(-12,13): yy=round(132+3*math.sqrt(1-(k/12.5)**2)); c.r(x+k,yy,1,2,'r'); c.r(x+k,yy,1,1,'f')
    c.r(x-3,140,7,3,'r'); c.r(x-3,140,3,1,'f')
for a in (-64,64): post(X+a)
def pillar(x):
    c.r(x-13,0,26,142,'s'); c.r(x-12,0,8,142,'p'); c.r(x-4,0,10,142,'o'); c.r(x+6,0,6,142,'n'); c.r(x-8,25,16,16,'s'); c.r(x-7,26,14,14,'p'); c.r(x-7,26,14,1,'n')
    for y,w in ((19,15),(43,18)): c.r(x-w,y,2*w,1,'x'); c.r(x-w,y+1,2*w,3,'Q'); c.r(x-w,y+1,w-2,1,'f'); c.r(x-w,y+4,2*w,1,'x')
    for yy in range(-10,11):       # 閃電紋章（代替布旗）
        for xx in range(-10,11):
            d=xx*xx+yy*yy
            if d<=104: c.g[64+yy][x+xx]='j' if d>90 else ('y' if xx+yy<0 else 'g') if d>66 else 'a'
    c.st('....yyy\n...yyg.\n..yyg..\n.yyyyy.\n...yyg.\n..yyg..\n.yyg...\n.yg....\nyg.....\ng......',x-3,59)
    for yy in range(80,124):       # 燈籠和暖光
        for xx in range(-11,12):
            d=math.hypot(xx/11,(yy-102)/20); 
            if d<1 and c.g[yy][x+xx] in 'pon': c.g[yy][x+xx]='f' if d<.62 else 'q'
    c.st('''
......x......
.....xrx.....
....xrrrx....
...xrQQrrx...
..xxxxxxxxx..
..xyyxyyxgx..
..xyyxyyxgx..
..xyyxyyxgx..
..xyyxygxgx..
..xyyxygxgx..
..xyyxygxgx..
..xygxygxgx..
..xxxxxxxxx..
...xrQrrrx...
....xxrxx....
......x......
''',x-6,94)
    c.r(x-17,136,34,1,'x'); c.r(x-17,137,34,3,'Q'); c.r(x-17,137,15,1,'f'); c.r(x-17,140,34,1,'x'); c.r(x-19,141,38,3,'s'); c.r(x-18,142,36,2,'q'); c.r(x-15,144,30,21,'s'); c.r(x-14,144,9,20,'p'); c.r(x-5,144,12,20,'o'); c.r(x+7,144,7,20,'n'); c.r(x-10,148,20,12,'n'); c.r(x-9,149,18,10,'o')
    c.r(x-15,164,30,1,'x'); c.r(x-15,165,30,4,'Q'); c.r(x-15,169,30,1,'x'); c.r(x-12,170,24,46,'s'); 
    for k in range(-11,11,4): c.r(x+k,170,3,46,'p' if k<-3 else 'o' if k<5 else 'n')
    c.r(x-14,206,28,10,'s'); c.r(x-13,207,26,9,'o'); c.r(x-13,207,10,9,'p')
for sg in (-1,1): 
    c.arch(X+sg*238,14,74,66,60,52,'o','n','s','m',joint=0); pillar(X+sg*167)
# ── 地面：紫石板、閃電毯 ──
G=Sc(480,216,'.'); G.r(0,180,480,1,'s'); G.r(0,181,480,1,'y'); G.r(0,182,480,1,'g'); G.r(0,183,480,1,'j'); G.r(0,184,480,13,'o')
for x in range(-20,500,28):
    for k in range(13): a,b=round(x+(x-240)*k*.03),round(x+(x-240)*(k+1)*.03); G.r(min(a,b),184+k,max(1,abs(a-b)),1,'s')
    G.r(x+3,185,16,2,'p') if (x//28)%2 else None
G.r(0,190,480,1,'s')
for x in range(30,480,120):
    for k in range(13): o=(0,1,0,2,1,0,1,2,0,1,0,2,1)[k]; G.r(x-o,184+k,64+2*o,1,'a'); G.r(x-o-2,184+k,2,1,'g'); G.r(x+64+o,184+k,2,1,'g')
    G.st('.........yyyyyy\n.......yyyyyg..\n.....yyyyyg....\n...yyyyyyyyyyy.\n......yyyyyg...\n....yyyyg......\n..yyyyg........\n.yyg...........\nyg.............',x+25,186); G.st(ST,x+8,188); G.st(ST,x+51,188)
G.r(0,197,480,1,'j'); G.r(0,198,480,1,'y'); G.r(0,199,480,1,'g'); G.r(0,200,480,1,'j'); G.r(0,201,480,4,'r'); G.r(0,201,480,1,'Q'); G.r(0,205,480,1,'x'); G.r(0,206,480,10,'a')
for x in range(14,480,48): G.r(x,200,16,14,'j'); G.r(x+1,201,14,12,'g'); G.r(x+2,202,12,10,'a'); G.st(ST,x+6,205)
# ── 教具：雷光塔和齒輪（一圈一圈有規律） ──
Q=Obj(70,68,'.'); P.update({'K':'#11102e','i':'#bfe8ff','D':'#7cc8fa'})
def gear(cx,cy,R,n,hole):
    for y in range(int(cy-R-3),int(cy+R+4)):
        for x in range(int(cx-R-3),int(cx+R+4)):
            d=math.hypot(x+.5-cx,y+.5-cy); a=math.atan2(y+.5-cy,x+.5-cx); t=(a*n/(2*math.pi))%1
            if d<R or (d<R+3 and t<.5): Q.r(x,y,1,1,'f' if (x-cx)+(y-cy)<-R*.5 else 'x' if (x-cx)+(y-cy)>R*.9 else 'Q' if d>R*.62 else 'r')
            if R*.34<d<R*.62 and abs(math.sin(2*a+.785*0))>.42 : Q.g[y][x]='x'
    for y in range(-hole,hole+1):
        for x in range(-hole,hole+1):
            if x*x+y*y<=hole*hole: Q.g[int(cy)+y][int(cx)+x]='g' if x+y<0 else 'j'
gear(52,40,12,12,3); gear(33,54,7,8,2); Q.r(48,52,8,13,'n'); Q.r(48,52,3,13,'p'); Q.r(45,62,14,4,'m'); Q.r(45,62,14,1,'o')
Q.r(4,54,26,11,'r'); Q.r(4,54,26,2,'f'); Q.r(4,56,8,9,'Q'); Q.r(25,56,5,9,'x'); Q.r(2,62,30,4,'Q'); Q.r(2,62,30,1,'f'); Q.r(2,65,30,1,'x'); Q.r(11,55,12,8,'a'); Q.st('...yy\n..yy.\n.yyyy\n..yg.\n.yg..\n.g...',14,56)
Q.r(12,24,10,30,'r'); Q.r(12,24,3,30,'f'); Q.r(19,24,3,30,'x')
for y in (30,37,44): Q.r(7,y,20,3,'g'); Q.r(7,y,20,1,'y'); Q.r(9,y+2,18,1,'j')
Q.r(8,22,18,4,'Q'); Q.r(8,22,8,2,'f'); Q.r(8,25,18,1,'x')
Q.el(17,13,9,9,'p'); Q.el(16,12,7.5,7.5,'q'); Q.el(14.5,10,3.6,3.2,'W'); Q.line(12,16,16,12,'y'); Q.line(16,12,15,17,'y'); Q.line(15,17,21,14,'y')
for L in (((27,9),(31,6),(33,10),(38,5)),((7,8),(3,4)),((27,15),(31,17),(36,14)),((6,15),(1,18))):
    for (x0,y0),(x1,y1) in zip(L,L[1:]): Q.line(x0,y0,x1,y1,'y')
Q.out()
if __name__=='__main__': save('acl',c,G,Q,P,(214,206,250),.2)
