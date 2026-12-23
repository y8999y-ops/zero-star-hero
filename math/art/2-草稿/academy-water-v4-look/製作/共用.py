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
