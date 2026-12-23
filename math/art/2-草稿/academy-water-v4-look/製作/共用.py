# 學院室內共用：畫布、拱、柱、欄杆、瀑布、藤蔓。每個構件的位置和大小照原圖量（1 格＝原圖 4.33 像素），中心線在 x=240
from rmcv import Cv
from PIL import Image
import math
def ell(x,cx,rx): 
    t=1-((x+.5-cx)/rx)**2; return math.sqrt(t) if t>0 else -1
class Sc(Cv):
    def arch(s,cx,ys,ro,so,ri,si,B='w',S='e',L='s',I='m',joint=7,leg=0):   # 半橢圓拱：外框線、內緣暗、石塊接縫
        for y in range(max(0,int(ys-so)-1),ys+leg):
            for x in range(int(cx-ro)-1,int(cx+ro)+2):
                if not 0<=x<s.W: continue
                dy=max(0,ys-y-.5); o=((x+.5-cx)/ro)**2+(dy/so)**2; i=((x+.5-cx)/ri)**2+(dy/si)**2
                if o<=1 and i>1:
                    o2=((x+.5-cx)/(ro-1.2))**2+(dy/(so-1.2))**2; i2=((x+.5-cx)/(ri+1.3))**2+(dy/(si+1.3))**2; a=math.degrees(math.atan2(dy/so,(x+.5-cx)/ro)); c=B if a>70 else S
                    if joint and dy>0 and (a%(180/joint))<(180/joint)*.11: c=I
                    s.g[y][x]=L if o2>1 else I if i2<=1 else c
    def fill(s,cx,ys,r,h,f,y1=None):                                     # 拱洞裡面塗滿（f 是顏色或函式）
        for y in range(max(0,int(ys-h)),y1 or ys):
            for x in range(int(cx-r),int(cx+r)+1):
                if 0<=x<s.W and ((x+.5-cx)/r)**2+(max(0,ys-y-.5)/h)**2<=1: s.g[y][x]=f(x,y) if callable(f) else f
    def dither(s): pass
    def rgb(s,pal):
        im=Image.new('RGBA',(s.W,s.H)); px=im.load(); C={k:tuple(int(v[i:i+2],16) for i in (1,3,5))+(255,) for k,v in pal.items()}
        for y in range(s.H):
            for x in range(s.W):
                c=s.g[y][x]
                if c!='.': px[x,y]=C[c]
        return im
def leafy(c,LF,k,x,y,Z='z'):
    R=LF[k].strip('\n').split('\n')
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): c.st('\n'.join(''.join(Z if q!='.' else '.' for q in l) for l in R),x+dx,y+dy)
    c.st(LF[k],x,y)
LF={'大':'''
..ll...
.lllff.
llllfff
.lfffz.
..ffz..
...z...
''','小':'''
.ll..
lllf.
.ffff
..zz.
''','垂':'''
.ll.
llff
lfff
.ffz
.fz.
..z.
'''}
FL='''
..z..
.zWz.
zWyWz
.zWz.
..z..
'''
S9='''
....y....
....y....
...yyg...
..yyygg..
yyyygggjj
..yyggj..
...ygj...
....g....
....j....
'''
X=240
class Obj(Sc):      # 教具：畫完外面包一圈黑
    def el(Q,cx,cy,rx,ry,f,y0=None,y1=None):
        for y in range(int(cy-ry)-1,int(cy+ry)+2):
            for x in range(int(cx-rx)-1,int(cx+rx)+2):
                if ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1 and (y0 is None or y>=y0) and (y1 is None or y<y1) and 0<=x<Q.W and 0<=y<Q.H: Q.g[y][x]=f(x,y) if callable(f) else f
    def out(Q,K='K'):
        A=[r[:] for r in Q.g]
        for y in range(Q.H):
            for x in range(Q.W):
                if A[y][x]=='.' and any(0<=x+i<Q.W and 0<=y+j<Q.H and A[y+j][x+i]!='.' for i,j in ((1,0),(-1,0),(0,1),(0,-1))): Q.g[y][x]=K
    def line(Q,x0,y0,x1,y1,c,w=1):
        n=max(abs(x1-x0),abs(y1-y0),1)
        for k in range(int(n)+1): Q.r(round(x0+(x1-x0)*k/n),round(y0+(y1-y0)*k/n),w,1,c)
Sc.line=Obj.line; Sc.el=Obj.el
def tint(P,to,k): return {a:'#%02x%02x%02x'%tuple(round(int(v[i:i+2],16)*(1-k)+q*k) for i,q in zip((1,3,5),to)) for a,v in P.items()}
def save(name,c,G,Q,P,to,k,at=None):
    im=c.rgb(tint(P,to,k)); im.save(name+'.png'); g=G.rgb(P); g.save(name+'-g.png'); q=Q.rgb({**P,'K':'#11102e'}); q.save(name+'-p.png')
    n=[len({p for p in i.get_flattened_data() if p[3]}) for i in (im,g,q)]; im=im.copy(); im.alpha_composite(g); im.alpha_composite(q,(240-q.width//2-20,194-q.height)); im.resize((1440,648),0).save(name+'3.png'); print(name,'色數',n)
def flame(c,x,y,big=False):          # 火：外紅、中橘、內黃，左右不一樣
    F='''
.....R.......
....RRR...R..
....RrR..RR..
..R.RrrR.RrR.
.RR.RrrrRRrR.
.RrRRrggrrrR.
RRrrrrggrrrRR
RrrrgggggrrrR
RrrggyygggrrR
RrrgyyyygggrR
RrggyyyyyggrR
.RrggyyyggrR.
..RrggyggrR..
...RRrrrRR...
''' if not big else '''
......R...
...R..RR..
..RR.RrR..
..RrRRrrR.
.RrrrrgrR.
.RrggyggrR
RrrgyyyggR
RrggyyygrR
.RrggygrR.
..RRrrRR..
'''
    L=F.strip('\n').split('\n'); c.st(F,x-len(L[0])//2,y-len(L))
