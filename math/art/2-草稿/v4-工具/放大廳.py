# 放大廳.py 棟 院長.png 輸出.png：用遊戲的大廳圖檔與座標（hub.js：U 270、GY 214、SP 1.38、BS 1.2）拼一張前後對照。上＝現在、下＝新稿。天空只用漸層代替。
import sys, numpy as np
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont, ImageFilter
n, dean, out = sys.argv[1:4]; M='C:/Users/USER/Desktop/像素小遊戲/math/'; K=4; op=lambda f: Image.open(f).convert('RGBA')
X0,X1,Y0,Y1=275,600,86,250; B=dict(dorm=(257,100,8),shop=(385,100,8)); GY=214
def scene(new):
    W,H=(X1-X0)*K,(Y1-Y0)*K; g=np.linspace(0,1,H)[:,None,None]; c=Image.fromarray(np.broadcast_to((np.array([[[150,186,222]]])*(1-g)+np.array([[[226,232,240]]])*g).astype('uint8'),(H,W,3)).copy()).convert('RGBA')
    f=op(M+'assets/hub/floor.jpg'); h=22*K; f=f.resize((f.width*h//f.height,h),Image.LANCZOS)
    for y in range((GY-16-Y0)*K,H,h):
        for x in range(0,W,f.width): c.paste(f,(x,y))
    def put(i,cx,h,yb,near):
        w=round(i.width*h/i.height); i=i.resize((round(w*K),round(h*K)),Image.NEAREST if near else Image.LANCZOS); p=(round((cx-X0)*K-i.width/2),round((yb-Y0)*K-i.height)); s=Image.new('RGBA',c.size); a=Image.new('RGBA',i.size,(20,14,40,90)); s.paste(a,(p[0],p[1]+12),i.getchannel('A')); c.alpha_composite(s.filter(ImageFilter.GaussianBlur(6)).crop((0,0,*c.size))); c.alpha_composite(i,p)
    for b,(x,h,dy) in B.items():
        put(op(look(n)+f'{n}.png') if new and b==n else op(M+f'assets/hub/{b}.png'),x*1.38,h*1.2,GY+dy,new and b==n)
    d=op(dean); put(d,443,d.height,GY+14,True); return c.convert('RGB')
a,b=scene(False),scene(True); o=Image.new('RGB',(a.width,a.height*2+108),(20,24,40)); d=ImageDraw.Draw(o); F=ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc',32)
d.text((16,6),'現在',font=F,fill=(255,224,150)); o.paste(a,(0,54)); d.text((16,a.height+60),'換成新宿舍（旁邊商店還是舊的）',font=F,fill=(255,224,150)); o.paste(b,(0,a.height+108)); o.save(out)
