# 大廳的雲：每一朵由手擺的雲瓣（cx, 底往上的高度, 寬半徑, 高半徑）從後到前疊；光從左上來，亮面的邊緣是大小不一的瓣
import numpy as np, math
from PIL import Image
L=(-.56,-.83)
def lobe(T,cx,cy,rx,ry,W,seed=0,lit=.50,sh=-.60,wrap=False):
    r=np.random.RandomState(int(cx*7+cy*13+seed)); bumps=[]; p=-1.15
    while p<1.15: w=r.choice([.3,.42,.55,.7]); bumps.append((p,w,r.uniform(.14,.36))); p+=w*r.uniform(.8,1.05)
    H=T.shape[0]
    for y in range(max(0,int(cy-ry)-1),min(H,int(cy+ry)+2)):
        for X in range(int(cx-rx)-1,int(cx+rx)+2):
            x=X%W if wrap else X
            if not 0<=x<W: continue
            nx,ny=(X+.5-cx)/rx,(y+.5-cy)/ry; d=nx*nx+ny*ny
            if d>1: continue
            v=nx*L[0]+ny*L[1]; q=nx*-L[1]+ny*L[0]; b=0
            for (p0,w,a) in bumps:
                u=(q-p0)/w
                if 0<=u<=1: b=max(b,a*math.sqrt(max(0,1-(2*u-1)**2))*1)
            T[y,x]=1 if v>lit-b+.10 else 3 if v<sh+b*.8 else 2
def clean(T,n=9):   # 小於 n 格的碎點併進旁邊的顏色
    H,W=T.shape; seen=np.zeros((H,W),bool)
    for y in range(H):
        for x in range(W):
            if seen[y,x] or T[y,x]==0: continue
            c=T[y,x]; q=[(y,x)]; seen[y,x]=True; P=[]; nb=[]
            while q:
                a,b=q.pop(); P.append((a,b))
                for i,j in ((1,0),(-1,0),(0,1),(0,-1)):
                    u,v=a+i,b+j
                    if 0<=u<H and 0<=v<W:
                        if T[u,v]==c:
                            if not seen[u,v]: seen[u,v]=True; q.append((u,v))
                        elif T[u,v]: nb.append(T[u,v])
            if len(P)<n and nb:
                m=max(set(nb),key=nb.count)
                for a,b in P: T[a,b]=m
    return T
def cloud(lobes,W,H,base,wave=()):
    W+=14; T=np.zeros((H,W),int)
    for l in lobes: lobe(T,l[0]+12,base-l[1],l[2],l[3],W,*(l[4:] or ()))
    for x in range(W):   # 底：起伏的下緣、一層影子
        k=sum(a*math.sin(x/p+f) for a,p,f in wave); b=base+round(k*.5)
        T[max(0,b):,x]=0; col=T[:b,x]
        for y in range(max(0,b-3-round(abs(k))),b):
            if T[y,x]==2: T[y,x]=3
    return clean(clean(T))
COL=[(251,246,244),(214,218,248),(184,191,240),(163,171,226)]
def rgba(T,hz=(200,222,246),k=0,cols=COL):
    a=np.zeros(T.shape+(4,),np.uint8)
    for i in (1,2,3,4):
        c=cols[i-1]; a[T==i]=[round(c[j]+(hz[j]-c[j])*k) for j in range(3)]+[255]
    return Image.fromarray(a)
WV=((3.2,10,0),(2.4,19,2),(1.6,6,1))
C={
'塔':cloud([(70,62,24,20),(48,50,24,19),(90,48,26,20),(30,33,26,18),(70,36,34,25),(108,31,26,18),(12,14,20,12),(48,17,32,18),(90,17,36,18),(128,14,24,13),(150,6,16,7)],170,90,86,WV),
'寬':cloud([(120,46,30,22),(84,40,30,21),(152,36,26,18),(54,28,30,18),(112,28,40,24),(178,22,26,15),(24,12,26,13),(74,13,36,16),(136,14,42,17),(196,10,24,11),(218,5,14,6)],236,76,72,WV),
'雙峰':cloud([(40,54,23,20),(112,40,22,17),(24,34,22,17),(56,34,26,19),(92,26,24,16),(126,24,24,16),(12,13,18,11),(44,15,30,16),(82,13,30,13),(120,11,30,13),(148,6,18,8)],170,80,76,WV),
'斜':cloud([(132,52,22,18),(112,42,24,18),(148,38,22,17),(86,28,26,17),(126,26,34,21),(58,17,26,14),(98,14,34,15),(140,12,30,14),(30,9,24,10),(168,7,18,9),(8,4,12,5)],188,76,72,WV),
'團':cloud([(46,30,24,19),(26,20,22,15),(68,20,24,16),(12,8,14,9),(42,11,28,13),(76,9,24,11),(98,4,12,5)],112,54,50,WV),
'長':cloud([(30,15,22,12),(66,22,26,16),(104,17,24,13),(142,24,24,16),(172,14,22,12),(14,6,16,8),(48,8,28,10),(90,8,32,10),(134,9,32,12),(180,6,24,8),(204,3,12,5)],220,46,42,WV),
}
if __name__=='__main__':
    S=Image.new('RGB',(480,330),(150,186,222)); x=y=h=0
    for n,T in C.items():
        i=rgba(T)
        if x+i.width>480: x=0; y+=h+4; h=0
        S.paste(i,(x,y),i); x+=i.width+6; h=max(h,i.height)
    S.resize((1440,990),0).save('sk1.png')
