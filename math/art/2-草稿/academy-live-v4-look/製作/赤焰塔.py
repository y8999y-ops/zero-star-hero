from ad0 import *
P=dict(s='#47202f',a='#6c2d3b',b='#8b3c45',c='#a84d4d',d='#c26657',e='#db8768',S='#5c2839',k='#98504f',m='#bb6d5f',n='#d88f74',o='#eeb18e',p='#fdd6b0',A='#6d3a4c',B='#824858',C='#97575f',D='#ac6b6a',E='#c28376',R='#cc4327',r='#ee6b2c',g='#ffa23c',y='#ffd566',W='#fff3bf',j='#7d4b29',q='#b87a32')
BR='sabcde'; SR='Skmnop'; FR='ABCDE'; FI='RrgyW'; GO='jjqgyW'
c=S3(c='B'); flame=lambda *a,**k:None      # 火交給遊戲畫
# ── 遠牆：弧形高塔，離火越近的磚越亮
c.tag=1; c.auxf=lambda x,y: math.hypot((x-X)/190,(y-26)/84)
c.wall(0,0,720,168,30,11,FR+'E',lambda x,y:(4 if math.hypot((x-X)/190,(y-26)/84)<.62 else 3 if math.hypot((x-X)/190,(y-26)/84)<1.05 else 2 if math.hypot((x-X)/190,(y-26)/84)<1.6 else 1),joint=0,var=7)
c.tag=0; c.auxf=None
def win(x,y,w=18,h=31):      # 火光窗：石框、窗台、窗外的夕陽雲
    for j in range(-3,h+4):
        for i in range(-3,w+3):
            u=(i+.5-w/2)/(w/2); top=(1-math.sqrt(max(0,1-u*u)))*w/2 if abs(u)<1 else 99; u2=(i+.5-w/2)/(w/2+3); t2=(1-math.sqrt(max(0,1-u2*u2)))*(w/2+3)-3 if abs(u2)<1 else 99
            if abs(u)<1 and j>=top and j<h:
                v=j/h; c.tag=3; c.p(x+i,y+j,'y' if v<.34 else 'g' if v<.66 else 'r'); c.tag=0
            elif j>=t2 and j<h+1: c.p(x+i,y+j,'A' if j<t2+1 or i in (-3,w+2) else 'E' if i<w/2 else 'C')
    for a,b,l in ((2,9,7),(8,12,8),(3,17,9),(9,21,7),(2,25,8)): c.r(x+a,y+b,l,1,'W' if b<12 else 'y'); c.r(x+a+1,y+b+1,l-3,1,'y' if b<16 else 'g')
    c.r(x+w//2-1,y,2,h,'A'); [c.r(x,y+k,w,1,'A') for k in (h//3+1,2*h//3+1)]; c.r(x-5,y+h+1,w+10,1,'E'); c.r(x-5,y+h+2,w+10,2,'D'); c.r(x-5,y+h+4,w+10,1,'A')
for a,y in ((-165,-8),(-112,12),(-150,70),(-104,80),(-230,104),(-178,128),(-292,30),(-322,92)):
    c.grp+=1; win(X+a-9,y); c.grp+=1; win(X-a-9,y)
c.grp=0
def ramp(pts,front=True):    # 盤旋走道：上緣亮、小拱欄杆、底下的影子
    R=SR if front else FR+'E'
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        for x in range(x0,x1):
            y=round(y0+(y1-y0)*(x-x0)/(x1-x0)); k=(x-pts[0][0])%11
            for j,t in enumerate((0,5,4,2)): c.p(x,y+j,R[t])
            for j in range(4,13): c.p(x,y+j,R[4] if k<2 else R[3] if k<3 else R[1] if (j>5 or 4<k<9) and k<10 else R[2])
            for j,t in enumerate((0,4,3,3,2,1,0)): c.p(x,y+13+j,R[t])
            for j in range(3): c.p(x,y+20+j,'A' if c.at(x,y+20+j) in 'BCDE' else c.at(x,y+20+j))
def curve(a,b,ya,yb,sag,n=16): return [(round(a+(b-a)*k/n),round(ya+(yb-ya)*k/n+sag*math.sin(math.pi*k/n))) for k in range(n+1)]
ramp(curve(122,308,-12,58,14),False); ramp(curve(412,598,58,-12,14),False)
# ── 中間的火盆塔
c.tag=1; c.auxf=lambda x,y: math.hypot((x-X)/190,(y-26)/84)
c.wall(X-54,66,X+55,168,19,10,FR+'E',lambda x,y:(4 if x<X-22 else 5 if x<X-4 else 3 if x<X+24 else 2)-(1 if y>120 else 0),joint=0,var=6)
c.tag=0; c.auxf=None
c.r(X-55,66,1,102,'A'); c.r(X+55,66,1,102,'A')
for x0,y0 in ((X-8,86),(X+22,112)):
    for j in range(20):
        for i in range(12):
            if j>5 or (i-5.5)**2+(j-6)**2<36: c.p(x0+i,y0+j,'A' if i in (0,11) or j==0 else 'g' if j<12 else 'r')
    c.r(x0+5,y0+1,1,19,'A'); c.r(x0,y0+10,12,1,'A')
ramp(curve(244,421,142,102,14)); ramp(curve(310,474,168,144,-5))
for y in range(60,86):       # 塔頂的圓平台
    u=(y-64)/22; h=71*math.sqrt(max(0,1-u*u)) if y>64 else 71
    for x in range(round(X-h),round(X+h)): v=(x-X)/71; c.p(x,y,SR[4 if v<-.5 else 5 if v<-.1 else 4 if v<.25 else 3 if v<.6 else 2] if y<66 else SR[3 if v<-.2 else 2 if v<.5 else 1])
for x in range(X-71,X+72):
    u=(x-X)/71; y=round(58+11*math.sqrt(max(0,1-u*u))); k=(x-X+71)%12
    for j,q in enumerate(('j','W' if u<-.1 else 'y','y' if u<.3 else 'g','g','q','j')): c.p(x,y+j,q)
    for j in range(6,15): c.p(x,y+j,'o' if k<2 else 'n' if k<3 else 'a' if (j>7 or 4<k<10) else 'm')
    for j,t in enumerate((0,5,4,3,1,0)): c.p(x,y+15+j,SR[max(0,t-(1 if u>.4 and t>1 else 0))])
for y in range(40,64):       # 火盆
    h=50-(y-40)*.62
    for x in range(round(X-h),round(X+h)+1): v=(x-X)/h; c.p(x,y,'j' if abs(v)>.97 else 'y' if -.62<v<-.34 and y<47 else 'g' if v<-.1 and y<48 else 'q' if v<.35 else 'j')
for k in range(-3,4):
    cx=X+k*14; 
    for y in range(47,62):
        for x in range(cx-4,cx+5):
            if y>51 or (x-cx)**2+(y-51)**2<18: c.p(x,y,'s' if x<cx+2 else 'a')
    c.p(cx-5,54,'y')
c.band(X-54,X+55,36,'jqgyW',(0,3,4,3,2,1,0))
flame(c,X,37,122,60,FI,2,[(-.88,.30),(-.76,.46),(-.64,.36),(-.52,.62),(-.40,.50),(-.28,.80),(-.16,.62),(-.04,1.0),(.08,.78),(.20,.90),(.32,.56),(.44,.72),(.56,.44),(.68,.56),(.80,.34),(.90,.26)])
# ── 走廊欄杆：小拱、方柱、石球
c.band(0,720,164,SR,(0,5,5,4,3,2,1,0)); c.r(0,172,720,14,'n')
for x in range(-4,720,15):
    for y in range(172,186):
        for i in range(10):
            if y>176 or (i-4.5)**2+(y-177)**2<25: c.p(x+i,y,'A' if i<2 or y<174 else 'B' if y<180 else 'C')
    c.r(x+10,173,1,13,'p'); c.r(x+11,173,2,13,'o'); c.r(x+13,173,1,13,'m'); c.r(x+14,173,1,13,'k')
c.band(0,720,186,SR,(0,5,4,4,3,3,2,1,0))
def bpost(x):
    c.r(x-12,166,24,29,'S'); c.torus(x,160,26,SR,((0,0),(1,4),(1,5),(0,3),(-1,1),(-1,0)))
    for y in range(166,194):
        for i in range(-10,11): u=(i+10)/20; c.p(x+i,y,SR[4 if u<.12 else 5 if u<.36 else 4 if u<.6 else 3 if u<.84 else 2])
    c.r(x-6,171,13,17,'k'); c.r(x-5,172,11,15,'n'); c.r(x-5,172,11,1,'m'); c.r(x-5,186,11,1,'o'); ball(c,x,151,9,SR)
for a in (-196,-67,67,196,-324,324): bpost(X+a)
# ── 樓下：磚牆、拱洞裡的火光
c.wall(0,195,720,300,24,10,BR,lambda x,y:2 if y<204 else 3,joint=0,var=5)
GL='abcRrgy'
for a,ri,si in ((0,56,37),(-123,42,33),(123,42,33),(-211,29,24),(211,29,24),(-307,38,31),(307,38,31)):
    cx=X+a; ys=206+si; clip=c.inarch(cx,ys,ri,si,300)
    c.tag=2; c.grp+=1; c.auxf=lambda x,y: math.hypot((x-cx)/ri,(y-262)/52)
    c.wall(cx-ri,ys-si,cx+ri+1,300,18,8,GL,lambda x,y:(5 if math.hypot((x-cx)/ri,(y-262)/52)<.30 else 4 if math.hypot((x-cx)/ri,(y-262)/52)<.48 else 3 if math.hypot((x-cx)/ri,(y-262)/52)<.66 else 2 if math.hypot((x-cx)/ri,(y-262)/52)<.86 else 1),clip,joint=0,var=9)
    c.tag=0; c.auxf=None
    for y in range(ys-si,300):       # 拱洞左邊、上面的影子
        for x in range(cx-ri,cx+ri+1):
            if clip(x,y) and not clip(x-4,y-4): c.p(x,y,'s' if not clip(x-2,y-2) else 'a')
    c.arch(cx,ys,ri+13,si+12,ri,si,SR,n=15 if ri>40 else 11,b=3)
def torch(x,y):
    c.band(x-10,x+11,y,GO,(0,4,5,3,2,0)); c.r(x-8,y+6,17,2,'q'); c.r(x-8,y+6,6,2,'g'); c.r(x-6,y+8,13,2,'j'); c.r(x-3,y+10,7,3,'j'); c.r(x-1,y+13,3,7,'s'); c.r(x-4,y+20,9,2,'s'); flame(c,x,y,22,25,FI,x%7)
def pil(x,w=22):
    c.torus(x,198,w+6,SR,((2,0),(3,4),(3,5),(3,4),(2,3),(1,2),(0,1),(0,0))); c.shaft(x,206,276,w,SR)
    c.torus(x,208,w,SR,((1,3),(1,1))); c.torus(x,274,w+2,SR,((1,0),(2,4),(3,4),(3,3),(2,1),(2,0))); c.torus(x,280,w+8,SR,((1,4),(1,4),(1,3)))
    for y in range(283,300):
        for i in range(-w//2-5,w//2+6): u=(i+w/2+5)/(w+10); c.p(x+i,y,SR[0 if i in (-w//2-5,w//2+5) else 4 if u<.12 else 5 if u<.36 else 4 if u<.55 else 3 if u<.8 else 2])
for a in (-176,-66,66,176,-259,259): pil(X+a,16 if abs(a)==176 else 22); torch(X+a,238)
c.band(0,720,299,SR,(0,5,4,3,1)); c.wall(0,304,720,324,40,11,BR,lambda x,y:3,joint=0)
# ── 近處的大柱
def big(x):
    c.shaft(x,0,164,32,SR)
    for y,w in ((4,40),(24,44),(42,52),(148,44)): c.torus(x,y,w,SR,((0,0),(1,4),(2,5),(2,4),(2,4),(2,3),(1,3),(1,2),(0,1),(0,0)))
    for y,h in ((14,10),(34,8)): c.shaft(x,y,y+h,36,SR)
    for a,b,h in ((-9,66,10),(6,82,12),(-4,140,7)): c.line(x+a,b,x+a+2,b+h//2,'m'); c.line(x+a+2,b+h//2,x+a,b+h,'n')
    torch(x,118)
for sg in (-1,1): big(X+sg*262)
# ══ 地面 ══
G=S3(c='.'); G.r(0,271,720,1,'S'); G.band(0,720,272,SR,(5,5))
for k,x in enumerate(range(-90,820,46)):
    for y in range(274,293):
        f=lambda q,yy:round(q+(q-360)*(yy-274)*.022); a,b,a2=f(x,y),f(x+46,y),f(x,y+1); t=(3,4,4,3,5,4,3)[k%7]; G.r(a,y,b-a,1,SR[t]); G.r(min(a,a2),y,max(1,abs(a2-a)),1,'k'); G.p(max(a,a2)+1,y,SR[min(5,t+1)])
for x in range(720): G.p(x,283,'k'); G.p(x,284,'p')
for x,y,w in ((66,277,13),(214,287,18),(350,278,12),(500,288,16),(610,277,14)): G.line(x,y,x+w,y+3,'m'); G.line(x+w,y+3,x+w+5,y+1,'m')
G.band(0,720,293,SR,(1,0)); G.band(0,720,295,GO,(4,3,2,0)); G.r(0,299,720,17,'R'); G.r(0,299,720,2,'b'); G.r(0,314,720,2,'b')
FM='''
...........g........g..
.....g....gg...g...gy..
....gg..ggyg..gg..ggy..
...gyg.gyyyg.gyg.ggyyg.
..gyyggyyyyggyyg.gyyyg.
.gyyyyyyyyyyyyyggyyyqg.
.gyyqyyyyqyyyyyyyyyqqg.
.gyqqyyyqqqyyqqyyyqqg..
..gqqyyqqqqqyqqqqyqqg..
...gqqqqqqqqqqqqqqgg...
.....gggqqqqqqqggg.....
.........ggggg.........
'''
for x in range(30,720,120): 
    G.st(FM,x,302); G.st(ST3,x+68,304)
    for i in range(26): G.p(x+32+i,309+round(2.4*math.sin(i/4)),'g'); G.p(x+84+i,309+round(2.4*math.sin(i/4+2)),'g')
G.band(0,720,316,GO,(0,2,3,4,2,0)); G.r(0,322,720,2,'s')
# ══ 教具：大算盤 ══
Q=O3(102,94); P.update({'1':'#2f8fe0','2':'#7cc6fa','3':'#1f5aa0','4':'#d8f0ff','5':'#59b04a','6':'#a4dc6a','7':'#2f7440','8':'#e4f7b8'})
WD='jjqgyW'
def bead(x,y,R):       # 珠子：扁圓、左上反光
    for j in range(11):
        for i in range(9):
            u=(i-4)/4.6; v=(j-5)/5.6
            if u*u+v*v<=1: q=-u*.55-v*.8; Q.p(x+i,y+j,R[0] if u*u+v*v>.80 and q<.1 else R[3] if (u+.35)**2+(v+.42)**2<.07 else R[2] if q>.30 else R[1] if q>-.45 else R[0])
for x in (8,80):
    for y in range(16,88):
        for i in range(12): u=i/11; Q.p(x+i,y,WD[3 if u<.08 else 4 if u<.22 else 5 if u<.34 else 4 if u<.5 else 3 if u<.68 else 2 if u<.9 else 1])
    for y in (30,56): Q.torus(x+6,y,12,WD,((1,1),(2,4),(2,3),(2,2),(1,0)))
    for y in range(82,92): Q.r(x-4,y,20,1,'q'); Q.r(x-3,y,5,1,'y'); Q.r(x+2,y,8,1,'g'); Q.r(x+13,y,3,1,'j')
    Q.r(x-4,82,20,1,'W'); ball(Q,x+6,9,8,WD)
for y,h in ((20,6),(76,6)):
    for j in range(h): Q.r(20,y+j,60,1,WD[(4,5,3,3,2,1)[j]])
    for k in range(5): Q.r(26+k*12,y+2,5,2,'q')
CO=[('bRr','p',(0,1,2,4,5)),('qgy','W',(0,1,3,4,5)),('756','8',(0,2,3,4,5)),('312','4',(0,1,2,3,5))]
for k,(m,hi,xs) in enumerate(CO):
    y=27+k*12; Q.r(20,y+5,60,1,'q'); Q.r(20,y+6,60,1,'j')
    # 珠子交給遊戲畫（會滑動）
if __name__=='__main__': save2('fire',c,G,Q,P,(236,178,150),.14)
