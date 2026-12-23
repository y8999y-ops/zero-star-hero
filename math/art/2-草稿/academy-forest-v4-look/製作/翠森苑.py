from ac0 import *
P=dict(a='#3f2b22',b='#5a3b27',c='#7a4f2c',d='#9c6635',e='#bd8142',f='#d99e58',t='#f0c47c',z='#3a6a34',h='#5c963c',l='#8fc44a',L='#c6e26e',i='#d2f0d6',p='#a9dcb8',w='#fff2d2',W='#fffdf2',y='#ffdc6a',g='#f2a83e',s='#2e1f19')
c=Sc(480,216,'a')
# 樹洞的內壁：直的木紋，一條一條手排
for x,y,w,h in ((60,30,10,60),(84,54,7,70),(140,70,9,60),(160,40,6,50),(108,100,8,46),(318,72,9,60),(342,46,7,56),(372,96,9,48),(396,50,8,70),(420,70,10,60),(14,60,9,80),(456,56,9,84),(224,124,8,30),(262,128,7,28)): c.r(x,y,w,h,'b'); c.r(x+2,y+6,3,h-14,'c')
def limb(pts,ws,T='fedcb'):          # 粗樹根：照手定的幾個點彎過去；左上亮、右下暗
    n=len(pts); P2=[pts[0]]+list(pts)+[pts[-1]]; S=[]
    for k in range(n-1):
        p0,p1,p2,p3=P2[k:k+4]
        for q in range(28):
            u=q/28; f=lambda a,b,c_,d: .5*((2*b)+(-a+c_)*u+(2*a-5*b+4*c_-d)*u*u+(-a+3*b-3*c_+d)*u**3); S.append((f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1]),ws[k]+(ws[k+1]-ws[k])*u))
    import numpy as np
    A=np.array(S); x0,x1=int(max(0,A[:,0].min()-18)),int(min(480,A[:,0].max()+18)); y0,y1=int(max(0,A[:,1].min()-18)),int(min(216,A[:,1].max()+18)); d=np.gradient(A[:,:2],axis=0); d/=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]))[:,None]
    nx,ny=-d[:,1],d[:,0]; li=nx*-.6+ny*-.8
    for y in range(y0,y1):
        for x in range(x0,x1):
            q=(A[:,0]-x-.5)**2+(A[:,1]-y-.5)**2; k=int(np.argmin(q/A[:,2]**2))      # 最近的那一段：到中心線的距離決定亮暗
            if q[k]>A[k,2]**2: continue
            v=((x+.5-A[k,0])*nx[k]+(y+.5-A[k,1])*ny[k])/A[k,2]; e=abs(v)>.93; v*=li[k]*1.12; g=(x*3+k*2)%17/17*.10-.05
            c.g[y][x]=T[4] if e and v<.1 else T[0] if v>.60+g else T[1] if v>.14+g else T[2] if v>-.38+g else T[3]
D='edcbs'
for sg in (-1,1):       # 後面一層暗的根
    m=lambda L:[(X+sg*(x-X),y) for x,y in L]
    limb(m([(176,-6),(150,30),(168,70),(150,110),(120,160)]),[8,7,8,8,12],D); limb(m([(58,14),(84,80),(76,120),(56,162)]),[8,8,9,13],D); None
for sg in (-1,1):       # 前面亮的大根
    m=lambda L:[(X+sg*(x-X),y) for x,y in L]
    limb(m([(214,8),(182,34),(170,72),(184,112),(168,140),(140,162)]),[10,11,10,11,12,15]); limb(m([(100,14),(116,70),(124,104),(104,132),(76,162)]),[7,9,10,12,16]); limb(m([(186,112),(206,136),(238,162)]),[7,8,11]); limb(m([(120,108),(146,138),(178,162)]),[5,7,10])
limb([(66,34),(110,14),(170,20),(240,10),(310,20),(370,14),(414,34)],[14,11,9,10,9,11,14])
limb([(40,-4),(66,34)],[10,14]); limb([(440,-4),(414,34)],[10,14])
LEAF='''
.......l....ll......
...ll.lLl..lLLl.ll..
..lLLllLhllLLhllLLl.
.lLLhllhhlLLhhlhhhh.
lLLhhzlhhlLhhzhhhzh.
.hhhzzhhzhhhzzhhzzz.
..hzz.hzzhhzz.zzz...
...z...z..zz........
'''
LEAB='''
.....ll.......
..l.lLLl.ll...
.lLlLLhllLLl..
lLLhlhhhlLhhh.
.lhhzhhzhhhzhh
..hzz.hhzhzzz.
...z..hz..z...
.......z......
'''
def window(cx,cy,R,rr):
    for y in range(int(cy-R-rr)-1,int(cy+R+rr)+2):
        for x in range(int(cx-R-rr)-1,int(cx+R+rr)+2):
            d=math.hypot(x+.5-cx,y+.5-cy); v=((x-cx)*-.6+(y-cy)*-.8)/max(1,d)
            if d<=R: c.g[y][x]='i'
            elif d<=R+1.5: c.g[y][x]='s'
            elif d<=R+rr:
                k=(d-R)/rr; c.g[y][x]='s' if k>.93 else ('f' if v>.35 else 'e' if v>-.3 else 'd') if k<.5 else 'b' if k<.6 else ('e' if v>.35 else 'd' if v>-.3 else 'c')
def inside(cx,cy,R,L):
    A={(x,y) for y in range(int(cy-R)-1,int(cy+R)+2) for x in range(int(cx-R)-1,int(cx+R)+2) if math.hypot(x+.5-cx,y+.5-cy)<=R}
    for t,x,y in L:
        for j,l in enumerate(t.strip('\n').split('\n')):
            for i,q in enumerate(l):
                if q!='.' and (x+i,y+j) in A: c.g[y+j][x+i]=q
CLO='''
.....wwww.....
..wwwwwwwww...
.wwwwwwwwwwww.
wwwwwwwwwwwwww
'''
TR='''
......hhh..hh.....
....hhhhhhhhhhh...
..hhhlhhhhhhhhhh..
.hhllhhhzhhhhzhhh.
hhllhhhhhhhzzhhhhh
hhhhhhzhhhzzhhhzzh
.hhhzzzhhhhhhzzzz.
..zzzhhhhzzzzzzz..
....zzzzzzzzzz....
'''
window(X,68,36,11); inside(X,68,36,[(CLO,X-26,58),(CLO,X+8,66),(TR,X-38,34),(TR,X-32,40),(TR,X+16,36),(TR,X+20,44),(TR,X-36,86),(TR,X-22,92),(TR,X+4,90),(TR,X+20,84),(TR,X-8,98)])
c.r(X-2,32,1,72,'s'); c.r(X-1,32,3,72,'c'); c.r(X+2,32,1,72,'s'); c.r(X-36,66,72,1,'s'); c.r(X-36,67,72,3,'c'); c.r(X-36,67,72,1,'d'); c.r(X-36,70,72,1,'s')
for y in range(-12,13):
    for x in range(-12,13):
        d=math.hypot(x+.5,y+.5)
        if d<12: c.g[68+y][X+x]='s' if d>11 else ('e' if x+y<0 else 'c') if d>7.4 else 's' if d>6.6 else 'i'
for sg in (-1,1):
    cx=X+sg*95; window(cx,60,16,7); inside(cx,60,16,[(CLO,cx-8,58),(TR,cx-18,42),(TR,cx-2,46),(TR,cx-14,66)]); c.r(cx-1,44,3,32,'c'); c.r(cx-16,59,32,3,'c'); c.r(cx-3,57,7,7,'c'); c.r(cx-2,58,4,4,'e')
# 地板
c.r(0,160,480,56,'d'); y=160
for k,h in enumerate((6,7,9,10,12,12)):
    c.r(0,y,480,h,'d' if k%2 else 'e'); c.r(0,y,480,1,'f' if k else 's'); c.r(0,y+h-1,480,1,'b')
    for x in ((40,170,300,430),(90,230,350),(20,150,280,410),(70,200,330,460),(120,250,390),(30,180,310))[k]: c.r(x,y,1,h,'b')
    y+=h
SUN=((-92,168,60),(-40,166,44),(18,170,52),(70,174,40),(-70,176,46),(120,168,30),(-140,172,34))
for a,yy,w in SUN: c.r(X+a+8,yy,w-14,1,'t'); c.r(X+a,yy+1,w,3,'t'); c.r(X+a+12,yy+4,w-10,1,'t'); c.r(X+a+20,yy+5,w-34,1,'t')
# 兩根柱子、花燈
LAMP='''
.....jj.....
....jzzj....
..yyWWWWyy..
.yWWWWWWWWy.
yWWyWWWyWWWg
yWWyWWWyWWyg
yWyyWWyyWWgg
gWygWWygWygg
.gg.gWyg.gg.
.....gg.....
'''.replace('j','h')
def lamp(x,y,st): c.r(x+5,y-st,1,st+1,'z'); c.st(LAMP,x,y)
for sg in (-1,1):
    x=X+sg*172; c.r(x-12,28,24,126,'s'); c.r(x-11,28,7,126,'f' if sg<0 else 'e'); c.r(x-4,28,9,126,'e' if sg<0 else 'd'); c.r(x+5,28,6,126,'d' if sg<0 else 'c')
    for a,b,h in ((-8,50,26),(-1,70,40),(4,44,30),(-6,110,24),(2,122,20)): c.r(x+a,b,1,h,'c')
    c.r(x-15,148,30,8,'s'); c.r(x-14,149,28,3,'f'); c.r(x-14,152,28,3,'d'); c.r(x-18,156,36,9,'s'); c.r(x-17,157,34,3,'f'); c.r(x-17,160,34,4,'d')
    c.line(x+(12 if sg<0 else -13),66,x+(20 if sg<0 else -21),62,'z',2); lamp(x+(14 if sg<0 else -27),66,3)
# 葉子：上面一大片、根上一叢一叢、小白花
for k,(x,y) in enumerate(((-8,-3),(6,2),(20,-4),(34,-3),(48,-5),(62,-2),(146,-5),(160,-1),(176,-4),(230,-5),(244,-4),(290,-5),(306,-1),(322,-4),(398,-3),(414,-5),(430,-3),(444,2),(460,-3),(100,-5),(372,-5))): c.st(LEAB if k%3==1 else LEAF,x,y)
VI='''
..ll..
.lLl..
..hllh
.hhlLl
..zhh.
.lhz..
lLlh..
.hhz..
'''
for x,y,n in ((26,8,5),(64,6,2),(130,2,4),(170,6,2),(206,2,1),(262,2,1),(318,6,4),(346,4,3),(404,6,3),(450,8,5),(90,22,2),(386,22,2)):
    for k in range(n): c.st(VI,x+(k%2),y+k*8)
for x,y,s in ((118,18,14),(144,6,8),(322,18,12),(350,10,10)): lamp(x,y+s,s)
for k,(x,y) in enumerate(((166,96),(176,104),(148,145),(54,119),(284,97),(298,83),(328,121),(60,152),(114,152),(372,150),(398,145),(208,152),(264,154),(186,111),(92,128),(362,132))): c.st(LEAB if k%2 else LEAF,x,y)
FLO='''
.sWWs.
sWWWWs
WWggWW
WWggWW
sWWWWs
.sWWs.
'''.replace('s','w')
for x,y in ((176,98),(186,107),(66,121),(294,99),(306,84),(158,146),(382,150),(408,146),(12,204),(462,203)): c.st(FLO,x,y)
for x,y in ((0,206),(14,210),(452,206),(466,210),(150,211),(320,210)): c.st(LEAF,x,y)
# ── 地面：木板、綠地毯、草 ──
G=Sc(480,216,'.'); G.r(0,181,480,1,'s'); G.r(0,182,480,14,'e'); G.r(0,182,480,1,'t'); G.r(0,188,480,1,'c'); G.r(0,189,480,1,'f'); G.r(0,195,480,1,'c')
for x in (24,96,168,300,372,444): G.r(x,183,1,5,'c'); G.r(x+34,190,1,5,'c')
def rug(x):
    for k in range(13): o=round((13-k)*.8); G.r(x+o,182+k,96-2*o+o,1,'h'); G.r(x+o-4,182+k,4,1,'w' if k%2 else 'f'); G.r(x+96-o+o,182+k,4,1,'w' if k%2 else 'f')
    G.r(x+14,184,78,1,'t'); G.r(x+6,193,88,1,'t'); 
    for k in range(-14,15): a=5-abs(k)*5//14; G.r(x+50+k,188-a,1,1,'t'); G.r(x+50+k,188+a,1,1,'t')
for x in (40,280): rug(x)
for x in (150,390,-20): G.st(LEAF,x,188); G.st(LEAF,x+14,189); G.st(FLO,x+10,184)
G.r(0,196,480,1,'s'); G.r(0,197,480,3,'f'); G.r(0,200,480,1,'d'); G.r(0,201,480,1,'s'); G.r(0,202,480,14,'c'); G.r(0,208,480,1,'b'); G.r(0,215,480,1,'s')
for x in range(30,480,60): G.r(x,197,18,8,'s'); G.r(x+1,197,16,6,'e'); G.r(x+1,197,16,1,'t'); G.r(x+1,202,16,1,'c')
for x in range(8,480,60): G.st(LEAF,x,203)
# ── 教具：樹樁上的日晷 ──
Q=Obj(72,62,'.'); P.update({'K':'#11102e','j':'#b9803a'})
for y in range(34,59): h=22+(3 if y>52 else 0)-(1 if 40<y<50 else 0); Q.r(36-h,y,2*h,1,'d'); Q.r(36-h,y,9,1,'e'); Q.r(36+h-10,y,10,1,'c')
for x,y,h in ((20,40,16),(29,38,14),(40,42,14),(49,39,16)): Q.r(x,y,2,h,'b')
Q.el(36,34,29,7.5,'c'); Q.el(36,32,29,7.5,'e'); Q.el(36,31.5,26,6.2,'f')
Q.el(36,27,24,8,'j'); Q.el(36,24,24,8,'w'); Q.el(36,24,21.5,6.8,'f'); Q.el(36,23.6,20.5,6.3,'w')
for k in range(12): a=k*math.pi/6; Q.r(round(35.5+17.5*math.cos(a)),round(23.4+5.1*math.sin(a)),2 if k%3 else 3,1,'c' if k%3 else 's')
for k in range(16): Q.r(32+k,24-k-2,max(2,14-k),1,'y' if k%3 else 'g') if 0 else None
Q.st('''
..........yg
.........yyg
........yyyg
.......yyyyg
......yyyygg
.....yyyyyg.
....yyyyygg.
...yyyyyyg..
..yyyyyygg..
.yyyyyyyg...
yyyyyyggg...
gggggggj....
''',31,12)
Q.r(24,25,9,1,'j'); Q.r(21,26,7,1,'j')
for x,y in ((6,30),(50,31),(24,50)): Q.st(LEAB,x-1,y)
Q.st('''
...ll...
.lLLlll.
lLLllhhh
lLllzhhh
.llhzhh.
..lhzh..
...zz...
''',32,40); Q.st(FLO,56,34)
for x,y in ((10,8),(58,6),(24,3)): Q.st('.y.\nyyg\n.g.',x,y)
Q.out()
if __name__=='__main__': save('act',c,G,Q,P,(226,232,196),.17)
