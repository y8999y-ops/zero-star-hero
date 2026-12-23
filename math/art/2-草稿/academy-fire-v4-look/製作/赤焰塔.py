from ac0 import *
P=dict(s='#4f1f31',a='#6b2b3a',b='#873741',c='#a5474a',m='#85475a',n='#97545f',o='#ac696a',d='#c26a60',e='#d98d74',f='#efb795',y='#ffe58c',g='#ffb94a',r='#f27f36',R='#d14f2d',j='#8a5230',q='#c98a3e')
c=Sc(480,216,'n')
# 遠牆：磚縫一段一段、越往中間越亮的暖光
for y in range(0,112):
    for x in range(480):
        k=y//6; bx=((x+(k%2)*7)//14)*14+7-(k%2)*7; d=math.hypot((bx-X)/150,(k*6+3-22)/70)+((bx*7+k*13)%5-2)*.03; c.g[y][x]='o' if d<.62 else 'n' if d<1.15 else 'm'
for k,(x,y) in enumerate(((60,18),(96,34),(40,52),(132,40),(74,74),(118,92),(150,74),(30,90),(168,30),(52,104),(142,104),(100,58))):
    for sx in (X-(X-x),X+(X-x)-12): c.r(sx,y,12,1,'m'); c.r(sx+5,y+4,14,1,'m'); c.r(sx+4,y,1,4,'m')
WI='''
...sssss...
..sgggggs..
.sggysyggs.
.sgyysyygs.
sgyyysyyygs
sgyyysyyygs
sgyyysyyygs
sssssssssss
sgyyysyyggs
sgyyysygggs
sgyyyswgggs
sggyysggggs
sggyysggrgs
sggggsggrgs
sgggrsgrrrs
sggrrsrrrrs
sssssssssss
'''.replace('w','g')
for a,y in ((-110,-3),(-75,9),(-100,48),(-69,55),(-153,70),(-118,86),(-196,20),(-212,60)):
    for sg in (1,-1): c.st(WI,X+(a-5 if sg>0 else -a-5),y)
def band(pts,h,fill='d',top='e',arc='b',st=9):      # 彎彎的走道：上緣亮、一格一格小拱
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        for x in range(x0,x1):
            u=(x-x0)/(x1-x0); u=u*u*(3-2*u) if 0 else u; y=round(y0+(y1-y0)*u); c.r(x,y,1,1,'f' if fill=='d' else top); c.r(x,y+1,1,1,top); c.r(x,y+2,1,h-3,fill); c.r(x,y+h-1,1,1,'s' if fill=='d' else 'm')
            if (x-pts[0][0])%st in range(3,st-1): c.r(x,y+3+(1 if (x-pts[0][0])%st in (3,st-2) else 0),1,h-6,arc)
def curve(a,b,ya,yb,sag,n=12): return [(round(a+(b-a)*k/n),round(ya+(yb-ya)*k/n+sag*math.sin(math.pi*k/n))) for k in range(n+1)]
# 上面的環狀走道（左右）
band(curve(82,206,-6,40,10),11,'o','d','m'); band(curve(274,398,40,-6,10),11,'o','d','m')
# 中間的火盆塔：塔身、兩圈走道、火盆
for y in range(44,112):
    for x in range(X-36,X+37): c.g[y][x]='o' if x<X-12 else 'n' if x<X+16 else 'm'
for y in range(50,112,7):
    for x in range(X-34+(y//7%2)*6,X+34,13): c.r(x,y,11,1,'m'); c.r(x,y,1,6,'m')
c.st(WI.replace('\n','\n'),X-12,58) if 0 else None
band(curve(165,281,94,68,8),11); band(curve(207,315,112,96,-4),10)
for y in range(40,57):
    h=47*math.sqrt(max(0,1-((y-43)/14)**2)) if y>43 else 47; c.r(round(X-h),y,round(2*h),1,'d' if y>47 else 'e')
for x in range(X-46,X+47):
    u=(x-X)/47; y=round(42+7*math.sqrt(1-u*u)-3); c.r(x,y,1,1,'q'); c.r(x,y+1,1,1,'y' if x<X else 'g'); c.r(x,y+2,1,1,'q'); 
    if (x-X)%8 in (2,3,4,5): c.r(x,y+4,1,5,'a')
    c.r(x,y+10,1,1,'s')
for y in range(26,42):
    h=33-(y-26)*.35; c.r(round(X-h),y,round(2*h),1,'j' if y>30 else 'q')
for x in range(X-32,X+33):
    if (x-X)%10 in (2,3,4,5,6): c.r(x,33,1,6,'s')
c.r(X-34,26,68,1,'s'); c.r(X-34,27,68,2,'g'); c.r(X-34,27,30,1,'y'); c.r(X-34,29,68,1,'j')
FI=[(-30,8),(-25,14),(-20,9),(-15,19),(-9,14),(-3,27),(3,22),(9,16),(14,21),(20,11),(25,13),(30,7)]    # 大火：每一撮的高低手排
for col,k,dx in (('R',1,5.2),('r',.8,4.6),('g',.56,4.2),('y',.32,3.8)):
    for a,h in FI:
        H=h*k+4
        for y in range(int(H)): w=dx*(1-(y/H)**1.6)+.3; c.r(round(X+a*(1 if col in 'Rr' else .86)-w+math.sin(y/3+a)*.8),26-y,max(1,round(2*w)),1,col)
for x,y in ((-60,18),(-48,46),(-88,40),(52,14),(66,40),(90,50),(-30,62),(44,76),(-130,24),(128,30),(-64,82),(76,88)): c.r(X+x,y,2,2,'g'); c.r(X+x,y,1,1,'y')
# 走廊欄杆
c.r(0,110,480,1,'s'); c.r(0,111,480,2,'f'); c.r(0,113,480,2,'e'); c.r(0,115,480,9,'d'); c.r(0,115,480,1,'c'); c.r(0,124,480,1,'s'); c.r(0,125,480,2,'e'); c.r(0,127,480,3,'d'); c.r(0,130,480,1,'s')
for x in range(2,480,9): c.r(x+1,116,5,8,'a'); c.r(x,118,7,6,'a'); c.r(x+1,117,5,7,'m')
BALL='''
...fff...
.ffyyfe..
.fyyffee.
ffyffeed.
ffffeeed.
ffffeedd.
.feeeedd.
.eeeedd..
...ddd...
'''
for a in (-131,-45,45,131,-217,217):
    x=X+a; c.r(x-8,107,16,3,'s'); c.r(x-7,108,14,2,'f'); c.r(x-6,110,12,20,'s'); c.r(x-5,110,4,19,'f'); c.r(x-1,110,5,19,'e'); c.r(x+3,110,2,19,'d'); c.r(x-8,124,16,1,'s'); c.r(x-8,125,16,3,'e'); c.st(BALL,x-4,98)
# 下層：磚牆、五個拱洞（裡面有火光）
c.r(0,131,480,69,'c')
for k,y in enumerate(range(133,200,6)):
    c.r(0,y+5,480,1,'b')
    for x in range(-6+(k%2)*8,480,16): c.r(x,y,1,5,'b')
def glow(cx,ri):
    def f(x,y):
        d=math.hypot((x-cx)/ri,(y-172)/34); b=((y-137)%6==5) or ((x+((y-137)//6%2)*8)%16==0)
        return ('r' if not b else 'R') if d<.34 else ('R' if not b else 'c') if d<.58 else ('c' if not b else 'b') if d<.84 else ('b' if not b else 'a')
    return f
def torch(x,y):
    c.r(x-6,y,12,1,'s'); c.r(x-5,y+1,10,2,'q'); c.r(x-5,y+1,4,1,'g'); c.r(x-3,y+3,6,2,'j'); c.r(x-1,y+5,3,4,'j'); c.r(x-2,y+9,4,1,'s'); flame(c,x,y,True)
for a,ri,top in ((0,37,24),(-82,28,22),(82,28,22),(-141,19,15),(141,19,15),(-205,26,20),(205,26,20)):
    cx=X+a; ys=138+top; c.fill(cx,ys,ri,top,glow(cx,ri),200); c.arch(cx,ys,ri+6,top+6,ri,top,'f','e','s','d',joint=11,leg=0)
def post(x,w=8):
    c.r(x-w-3,132,2*w+6,1,'s'); c.r(x-w-2,133,2*w+4,3,'f'); c.r(x-w-2,136,2*w+4,2,'e'); c.r(x-w-2,138,2*w+4,1,'s'); c.r(x-w,139,2*w,60,'s'); c.r(x-w+1,139,w-3,60,'f'); c.r(x-2,139,w-2,60,'e'); c.r(x+w-4,139,3,60,'d')
    c.r(x-w-3,187,2*w+6,1,'s'); c.r(x-w-2,188,2*w+4,4,'f'); c.r(x,188,w+2,4,'e'); c.r(x-w-3,192,2*w+6,1,'s'); c.r(x-w-3,193,2*w+6,7,'e'); c.r(x+w-2,193,5,7,'d')
for a in (-117,-44,44,117,-174,174): post(X+a,6 if abs(a)==117 else 8); torch(X+a,159)
c.r(0,199,480,1,'s'); c.r(0,200,480,2,'e'); c.r(0,202,480,14,'c')
# 近處的大柱（左右）
def pillar(x):
    c.r(x-11,0,22,108,'s'); c.r(x-10,0,6,108,'f'); c.r(x-4,0,9,108,'e'); c.r(x+5,0,5,108,'d')
    for y,h,w in ((2,12,16),(18,10,14),(30,10,18),(100,10,14)): c.r(x-w,y,2*w,1,'s'); c.r(x-w+1,y+1,2*w-2,h-2,'e'); c.r(x-w+1,y+1,9,h-2,'f'); c.r(x+w-7,y+1,6,h-2,'d'); c.r(x-w,y+h-1,2*w,1,'s')
    c.r(x-8,78,16,1,'s'); c.r(x-7,79,14,3,'q'); c.r(x-7,79,6,1,'y'); c.r(x-5,82,10,3,'j'); c.r(x-2,85,4,7,'j'); c.r(x-3,92,6,1,'s'); flame(c,x,79)
for sg in (-1,1): pillar(X+sg*174)
# ── 地面：石板、紅地毯 ──
G=Sc(480,216,'.'); G.r(0,181,480,1,'s'); G.r(0,182,480,14,'e')
for k,x in enumerate(range(-30,510,30)):
    for y in range(182,196):
        a=round(x+(x-240)*(y-182)*.03); b=round(x+30+(x-210)*(y-182)*.03)
        if k%3==1: G.r(a,y,b-a,1,'f')
        n=round(x+(x-240)*(y-181)*.03); G.r(min(a,n),y,max(1,abs(a-n)),1,'d')
G.r(0,188,480,1,'d'); G.r(0,196,480,1,'s'); G.r(0,197,480,1,'g'); G.r(0,198,480,1,'q'); G.r(0,199,480,12,'R'); G.r(0,199,480,1,'a')
FM='''
......g....g.
...g.gg..ggg.
..gg.ggggggg.
.ggg.gqqgggg.
.gqgggqqqggg.
.gqqqqqqqqgg.
..gqqqqqqgg..
....gggggg...
'''
for x in range(20,480,80): G.st(FM,x,201); G.st('..y..\n..y..\nyygjj\n..g..\n..j..',x+44,203)
G.r(0,211,480,1,'a'); G.r(0,212,480,1,'g'); G.r(0,213,480,1,'q'); G.r(0,214,480,2,'s')
# ── 教具：大算盤 ──
Q=Obj(66,60,'.')
def bead(x,y,l,m,d): Q.st('.lmm.\nllmmd\nlmmmd\nmmmdd\n.mdd.'.replace('l','1').replace('m','2').replace('d','3'),x,y,{'1':l,'2':m,'3':d})
P.update({'B':'#3f86e4','D':'#8fd0fa','v':'#2d3289','G':'#6cbf4a','L':'#c4e878','z':'#2f7a48'})
for x in (5,53):
    Q.r(x,9,8,47,'q'); Q.r(x,9,3,47,'g'); Q.r(x+6,9,2,47,'j'); Q.r(x-2,52,12,6,'g'); Q.r(x-2,52,4,6,'y'); Q.r(x+7,52,3,6,'j'); Q.r(x-1,20,10,2,'y'); Q.r(x-1,22,10,1,'j')
    Q.st('..ggg..\n.gyyggq\ngyyyggq\ngyygggq\nggggggq\n.ggggq.\n..qqq..',x,2)
Q.r(13,12,40,3,'g'); Q.r(13,12,40,1,'y'); Q.r(13,14,40,1,'j'); Q.r(13,48,40,4,'g'); Q.r(13,48,40,1,'y'); Q.r(13,51,40,1,'j')
for y,(l,m,d),xs in ((17,('f','R','a'),(14,19,24,40,46)),(25,('y','g','q'),(14,19,30,35,46)),(33,('L','G','z'),(14,20,36,41,46)),(41,('D','B','v'),(14,19,24,29,46))):
    Q.r(13,y+2,40,1,'j')
    for x in xs: bead(x,y,l,m,d)
Q.out()
if __name__=='__main__': save('acf',c,G,Q,P,(236,176,150),.2)
