from ac0 import *
P=dict(w='#f8f7ff',e='#e2e0fb',m='#c9c6f3',n='#b0afea',o='#969add',s='#7c80c9',k='#5f6fc0',i='#eefaff',D='#c4e8fd',B='#97cbf5',b='#74a8e6',y='#ffe9b0',g='#f2c677',j='#c39459',q='#8792d8')
c=Sc(480,216,'n')
def gothic(cx,hw,y0,ys,y1,moon=False):    # 尖拱窗：框、夜空、窗格、雪樹
    for y in range(y0-5,y1+1):
        t=(ys-y)/(ys-y0) if y<ys else 0; h=hw*(1-max(0,t)**1.9) ; H=(hw+5)*(1-max(0,(ys-y)/(ys-y0+5) if y<ys else 0)**1.9)
        if H>0: c.r(round(cx-H),y,round(2*H),1,'e'); c.r(round(cx-H),y,1,1,'s'); c.r(round(cx+H)-1,y,1,1,'s'); c.r(round(cx+H)-3,y,2,1,'m')
        if h>0: c.r(round(cx-h)-1,y,round(2*h)+2,1,'o'); c.r(round(cx-h),y,round(2*h),1,'b' if y<y0+(y1-y0)*.45 else 'B')
    if moon:
        for y in range(-17,18):
            for x in range(-17,18):
                if x*x+y*y<=280: c.g[43+y][cx+2+x]='i' if x*x+y*y<=280 and not ((x-3)**2+(y+4)**2<16 or (x+6)**2+(y-6)**2<20 or (x-7)**2+(y-8)**2<9) else 'D'
    for x,y in ((-.6,.3),(.5,.22),(-.2,.55),(.7,.6),(.15,.4),(-.75,.62),(.35,.75)): c.r(round(cx+x*hw),round(y0+y*(y1-y0)),2,2,'i')
    T='''
....i....
...iii...
....i....
..iiiii..
...iii...
.iiiiiii.
..iiiii..
iiiiiiiii
..iiiii..
.iiiiiii.
iiiiiiiii
....i....
'''
    for x in ((-hw+1,-hw//2-3,hw//2-4,hw-10) if hw>20 else (-hw//2-5,hw//2-3) if hw>12 else (-4,)): c.st(T,cx+x,y1-12,{'i':'D' if x%2 else 'i'})
    for x in ((0,-hw//2,hw//2) if hw>12 else (0,)): c.r(cx+x,ys-(8 if x else 14),2,y1-ys+(8 if x else 14),'o')
    for y in (ys+2,ys+(y1-ys)//2+2): c.r(cx-hw,y,2*hw,1,'o')
gothic(X,34,6,40,99,True)
for sg in (-1,1): gothic(X+sg*116,18,29,52,99); gothic(X+sg*67,10,31,48,99); gothic(X+sg*214,16,31,54,99)
for a,y in ((-116,42),(116,42)): c.st('...i...\n...i...\n..iii..\niiiiiii\n..iii..\n...i...\n...i...',X+a-3,y-3)
# 拱頂的肋：從大柱往中間、往外
for cx,ro,so in ((X-105,62,52),(X+105,62,52),(X,60,54),(X-220,58,50),(X+220,58,50)): c.arch(cx,34,ro,so,ro-7,so-8,'e','m','s','n',joint=0)
c.r(0,0,480,1,'m')
def ice(x,y,w,h):        # 冰柱：左亮右暗
    for k in range(h): r=w*(1-k/h)/2; c.r(round(x-r),y+k,max(1,round(r)),1,'i' if k<h*.7 else 'D'); c.r(round(x),y+k,max(1,round(r)),1,'B'); c.r(round(x-r)-1,y+k,1,1,'q'); c.r(round(x+r)+(1 if r<1 else 0),y+k,1,1,'q')
for sg in (-1,1):
    for a,w,h in ((-90,13,32),(-101,8,18),(-79,8,19),(-111,6,13),(-70,6,12),(-122,5,9)): ice(X+sg*a,0,w,h)
    x=X+sg*47; c.r(x-8,28,16,1,'s'); c.r(x-7,29,14,3,'w'); c.r(x+2,29,5,3,'m'); c.r(x-6,32,12,1,'s'); c.r(x-5,33,10,4,'e'); c.r(x+2,33,3,4,'m'); c.r(x-6,37,12,1,'s'); ice(x,38,7,19)
CR='''
......i.......
.....iiD......
....iiiDD.....
...iiiiDDB....
...iiiDDDB....
...iiiDDBB....
...iiiDDBB.i..
.i.iiiDDBBiiD.
iiDiiiDDBBiiDB
iiDBiiDDBBiiDB
iiDBiiDDBBiDBB
iiDBiiDDBBiDBB
.iDBBiDDBbiDBb
.iDDBiDDBbDDBb
..iDBiDDBbDBb.
'''
BIG='''
.........ii...........
........iiDD..........
.......iiiiDD.........
......iiiiiDDB........
......iiiiDDDBB.......
......iiiiDDDBB.......
......iiiiDDDBB.......
......iiiiDDBBB.......
......iiiiDDBBB..i....
...i..iiiiDDBBB.iiD...
..iiD.iiiiDDBBBiiiDB..
.iiiDBiiiiDDBBBiiiDBB.
.iiiDBiiiiDDBBBiiDDBB.
.iiiDBBiiiDDBBbiiDDBB.
.iiDDBBiiiDDBBbiiDDBB.
i.iiDDBiiiDDBBbiiDBBb.
iiDiDDBiiiDDBBbiDDBBbi
iiDBiDBBiiDDBBbiDDBbiD
iDDBiDDBiiDDBBbiDBBbDB
iDDBbDDBBiDDBbDDDBbDBb
.iDDBbDBBiDDBbDDBbDDBb
'''
# 欄杆、柱頭的水晶
c.r(0,98,480,1,'s'); c.r(0,99,480,2,'w'); c.r(0,101,480,2,'g'); c.r(0,101,480,1,'y'); c.r(0,103,480,1,'s'); c.r(0,104,480,17,'q')
BA='''
.sssss.
.swwes.
..swe..
.swwes.
swwwems
swwwems
swwwems
swwwems
.swwes.
..swe..
..swe..
.swwes.
swwwems
sssssss
'''
for x in range(3,480,11): c.st(BA,x,105)
c.r(0,119,480,1,'s'); c.r(0,120,480,3,'w'); c.r(0,123,480,2,'e'); c.r(0,125,480,1,'s'); c.r(0,126,480,30,'n'); c.r(0,126,480,2,'o')
for a in (-89,89,-51,51,-205,205):
    x=X+a; big=abs(a)==51; t=86 if big else 95; w=7 if big else 5
    c.r(x-w-2,t,2*w+4,1,'s'); c.r(x-w-1,t+1,2*w+2,2,'w'); c.r(x-w-1,t+3,2*w+2,1,'g'); c.r(x-w,t+4,2*w,120-t,'s'); c.r(x-w+1,t+4,w-1,119-t,'w'); c.r(x,t+4,w-3,119-t,'e'); c.r(x+w-3,t+4,2,119-t,'m')
    c.st('...i...\n..iiD..\n.iiiDD.\niiiiDDB\niiiDDDB\niiiDDBB\niiiDDBB\n.iiDDB.\n.iiDBB.\n..iDB..\n...D...' if big else '..i..\n.iiD.\niiiDB\niiDDB\niiDDB\niiDBB\n.iDB.\n..D..',x-(3 if big else 2),t-(11 if big else 8))
# 下層牆：水晶叢、短柱、中間的天平徽
for a in (-110,110): c.st(BIG,X+a-11,135); c.st(CR,X+a-33,141); c.st(CR,X+a+13,141)
for a in (-51,51): 
    x=X+a; c.r(x-9,128,18,1,'s'); c.r(x-8,129,16,3,'w'); c.r(x-8,132,16,1,'g'); c.r(x-7,133,14,36,'s'); c.r(x-6,133,6,36,'w'); c.r(x,133,4,36,'e'); c.r(x+3,133,3,36,'m')
c.r(X-26,128,52,28,'s'); c.r(X-25,129,50,27,'e'); c.r(X-22,137,44,19,'m'); c.r(X-22,137,44,1,'o')
for y in range(88,133):
    h=36 if y>98 else 36*math.sqrt(max(0,1-((98-y)/11)**2))*.5+(18 if y>96 else 0); h=36 if y>=98 else 22*math.sqrt(max(0,1-((98-y)/11)**2)); h=min(h,36-(max(0,y-122))*1.1)
    if h>2: c.r(round(X-h),y,round(2*h),1,'s'); c.r(round(X-h)+1,y,round(2*h)-2,1,'g'); c.r(round(X-h)+3,y,round(2*h)-6,1,'k')
c.r(X-38,96,16,3,'w'); c.r(X+22,96,16,3,'w'); c.r(X-20,130,40,2,'g'); c.r(X-22,97,44,2,'k')
SC='''
...........y...........
..........yyg..........
.........yyygg.........
..........ygg..........
...yyyyyyyyggggggggj...
...y.......g.......g...
..y.y......g......g.g..
..y.y......g......g.g..
.y...y.....g.....g...j.
.y...y.....g.....g...j.
yyyyyyg....g....gggggjj
.yyygg.....g.....gggjj.
..ygg......g......gjj..
...........g...........
...........g...........
...........j...........
.........yyggj.........
.......yyyygggjj.......
.....yyyyyygggggjj.....
'''
c.st(SC,X-11,106)
LV='''
...i..
..ii..
..i.i.
i.iii.
iii...
.iiii.
.iii..
i.ii..
iiii..
.iiiii
..iii.
....ii
'''
c.st(LV,X-29,107); c.st('\n'.join(l[::-1] for l in LV.strip('\n').split('\n')),X+23,107)
# 金星帶
c.r(0,155,480,1,'s'); c.r(0,156,480,2,'w'); c.r(0,158,480,1,'g'); c.r(0,159,480,7,'q'); c.r(0,166,480,1,'g'); c.r(0,167,480,1,'s')
for x in range(10,480,23): c.st('..y..\n.yyg.\nyyggj\n.ggj.\n..j..' if (x//23)%2 else '.y.\nygj\n.j.',x,160 if (x//23)%2 else 161)
# 地板：往前越大的冰磚、倒影
c.r(0,168,480,48,'m'); hs=(5,6,8,10,12,7); y=168
for k,h in enumerate(hs):
    wd=26+k*9
    for n,x in enumerate(range(-240-(k%2)*wd//2,260,wd)):
        q='mneDmnBem'[(n*5+k*3)%9]
        for yy in range(h): xx=round(X+x*(1+yy*.004)); c.r(xx,y+yy,wd,1,q); c.r(xx,y+yy,1,1,'o')
    c.r(0,y,480,1,'o'); y+=h
for a in (-110,-51,0,51,110):
    for k,w in enumerate((10,16,8,12,6,9)): c.r(X+a-w//2+(k%3-1)*3,171+k*3,w,1,'i')
def pillar(x):
    c.r(x-17,20,34,9,'s'); c.r(x-16,21,32,3,'w'); c.r(x-16,24,32,4,'e'); c.r(x+7,21,9,7,'m'); c.r(x-14,29,28,4,'g'); c.r(x-14,29,12,2,'y'); c.r(x-14,33,28,1,'s')
    c.r(x-13,34,26,96,'s'); c.r(x-12,34,8,96,'w'); c.r(x-4,34,10,96,'e'); c.r(x+6,34,6,96,'m')
    for yy in range(-10,11):       # 雪花紋章（代替布旗）
        for xx in range(-10,11):
            d=xx*xx+yy*yy
            if d<=104: c.g[66+yy][x+xx]='j' if d>90 else ('y' if xx+yy<0 else 'g') if d>66 else 'k'
    c.st('''
.......i.......
.....i.i.i.....
......iii......
..i....i....i..
.i.i...i...i.i.
...i.i.i.i.i...
....i..i..i....
.iiiiiiiiiiiii.
....i..i..i....
...i.i.i.i.i...
.i.i...i...i.i.
..i....i....i..
......iii......
.....i.i.i.....
.......i.......
''',x-7,59)
    c.st(S9.replace('y','y'),x-4,88); c.r(x-15,124,30,1,'s'); c.r(x-14,125,28,2,'g'); c.r(x-14,125,12,1,'y'); c.r(x-14,127,28,1,'s')
    c.r(x-17,129,34,6,'s'); c.r(x-16,130,32,4,'w'); c.r(x+6,130,10,4,'m'); c.r(x-15,135,30,21,'s'); c.r(x-14,135,9,21,'w'); c.r(x-5,135,12,21,'e'); c.r(x+7,135,7,21,'m'); c.r(x-19,156,38,13,'s'); c.r(x-18,157,36,3,'w'); c.r(x-18,160,36,8,'e'); c.r(x+8,157,10,11,'m')
for sg in (-1,1): pillar(X+sg*163)
for x,y in ((60,60),(108,24),(150,84),(190,26),(296,78),(330,22),(380,86),(414,50),(204,110),(276,112),(20,40),(462,30),(90,120),(392,124)): c.r(x,y,2,2,'w')
# ── 地面：冰雪石板、雪花帶 ──
G=Sc(480,216,'.'); G.r(0,181,480,1,'s'); G.r(0,182,480,14,'e')
for k,x in enumerate(range(-34,520,34)):
    G.r(x,183,32,12,'w' if k%3!=1 else 'B'); 
    if k%3==1: [G.r(x+6+j,183+j,7,1,'D') or G.r(x+18+j,183+j,3,1,'i') for j in range(12)]
    elif k%3==0: G.st('....wwwwwwwwwwwwwww....\n..wwwwwwwwwwwwwwwwwww..\nwwwwwwwwwwwwwwwwwwwwwww\nmmwwwwwwwwwwwwwwwwwwwmm\n..mmmwwwwwwwwwwwwwmmm..\n.....mmmmmmmmmmmmm.....',x+4,182)
    G.r(x+32,182,2,14,'n'); G.r(x,194,32,1,'m')
G.r(0,196,480,1,'s'); G.r(0,197,480,2,'w'); G.r(0,199,480,1,'s'); G.r(0,200,480,11,'q'); G.r(0,200,480,1,'k')
for x in range(18,480,64): G.st('....i....\n..i.i.i..\n...iii...\n.i..i..i.\niiiiiiiii\n.i..i..i.\n...iii...\n..i.i.i..\n....i....',x,201); G.st('..y..\n.yyg.\nyyggj\n.ggj.\n..j..',x+34,203)
G.r(0,211,480,1,'s'); G.r(0,212,480,2,'w'); G.r(0,214,480,2,'m')
# ── 教具：冰晶天平（兩邊一樣重） ──
Q=Obj(76,66,'.')
Q.r(23,56,30,8,'B'); Q.r(23,56,30,2,'i'); Q.r(23,56,10,8,'D'); Q.r(46,58,7,6,'b'); Q.r(28,50,20,6,'B'); Q.r(28,50,20,2,'i'); Q.r(28,52,7,4,'D'); Q.r(43,52,5,4,'b'); Q.st('..y..\n.yyg.\nyyggj\n.ggj.\n..j..',36,58)
Q.r(34,16,8,34,'B'); Q.r(34,16,3,34,'i'); Q.r(40,16,2,34,'b'); Q.r(32,46,12,4,'D'); Q.r(40,46,4,4,'b')
Q.st('...i...\n..iiD..\n.iiiDD.\niiiiDDB\niiiDDDB\niiiDDBB\n.iiDDB.\n.iiDBB.\n..iDB..',35,0)
for x in range(8,69):
    u=(x-38)/30; y=round(15+3*u*u*2-2); Q.r(x,y,1,1,'i'); Q.r(x,y+1,1,2,'D'); Q.r(x,y+3,1,1,'b')
for y in range(-7,8): h=7-abs(y); Q.r(38-h,17+y,2*h+1,1,'g'); 
for y in range(-5,6): h=5-abs(y); Q.r(38-h,17+y,2*h+1,1,'k')
Q.st('..y..\n.yyg.\nyyggj\n.ggj.\n..j..',36,15)
for cx in (12,64):
    Q.st('.gg.\ngyyj\ngyyj\n.jj.',cx-2,18)
    Q.line(cx-1,22,cx-10,43,'g'); Q.line(cx+1,22,cx+10,43,'j')
    Q.r(cx-12,43,24,2,'i'); Q.r(cx-11,45,22,2,'D'); Q.r(cx-8,47,16,2,'B'); Q.r(cx-4,49,8,1,'b')
    for x,h in ((cx-7,8),(cx+1,11)): Q.r(x,43-h,6,h,'D'); Q.r(x,43-h,2,h,'i'); Q.r(x+4,43-h,2,h,'B'); Q.r(x+1,41-h,4,2,'D'); Q.r(x+1,41-h,1,2,'i')
Q.out()
if __name__=='__main__': save('aci',c,G,Q,P,(236,240,255),.16)
