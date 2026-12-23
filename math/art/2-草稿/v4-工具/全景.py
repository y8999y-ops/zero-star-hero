# 全景.py 院長.png 輸出.png [x0 x1]：整條大廳（或一段）前後對照。上＝現在、下＝新稿（還沒畫好的先用舊圖）。座標照 hub.js：U 270、GY 214、SP 1.38、BS 1.2。不是遊戲截圖，天空用漸層代替。
import sys, os, numpy as np
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont, ImageFilter
dean, out = sys.argv[1:3]; M = 'C:/Users/USER/Desktop/像素小遊戲/math/'; op = lambda f: Image.open(f).convert('RGBA'); GY = 214
B = dict(dock=(100,104,14), dorm=(257,100,8), shop=(385,100,8), well=(520,98,16), library=(750,160,10), fire=(935,128,8), water=(1070,116,10), ice=(1222,116,10), forest=(1380,112,10), thunder=(1530,126,8), greenhouse=(1670,98,10), clock=(1810,168,8))
X0, X1 = (int(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (0, 2620); Y0, Y1 = 0, 250; K = 2 if X1-X0 > 1000 else 4 if X1-X0 < 500 else 3
def scene(new):
    W, H = (X1-X0)*K, (Y1-Y0)*K; g = np.linspace(0, 1, H)[:, None, None]
    c = Image.fromarray(np.broadcast_to(np.array([[[150,186,222]]])*(1-g)+np.array([[[226,232,240]]])*g, (H, W, 3)).astype('uint8').copy()).convert('RGBA')
    f = op(M+'assets/hub/floor.jpg'); h = 22*K; f = f.resize((f.width*h//f.height, h), Image.LANCZOS)
    for y in range((GY-16-Y0)*K, H, h):
        for x in range(0, W, f.width): c.paste(f, (x, y))
    def put(i, cx, h, yb, near):
        w = i.width*h/i.height; i = i.resize((round(w*K), round(h*K)), Image.NEAREST if near else Image.LANCZOS); x, y = round((cx-X0)*K-i.width/2), round((yb-Y0)*K-i.height)
        if x+i.width < 0 or x > W: return
        l = Image.new('RGBA', c.size); s = Image.new('RGBA', c.size); s.paste(Image.new('RGBA', i.size, (20,14,40,90)), (x, y+3*K), i.getchannel('A')); l.paste(i, (x, y), i)
        c.alpha_composite(s.filter(ImageFilter.GaussianBlur(1.5*K))); c.alpha_composite(l)
    for b, (x, h, dy) in B.items():
        p = look(b)+f'{b}.png'; n = new and os.path.exists(p); put(op(p) if n else op(M+f'assets/hub/{b}.png'), x*1.38, h*1.2, GY+dy, n)
    d = op(dean)
    for x in (443, 1170, 1586, 2023): put(d, x, d.height, GY+20, True)
    return c.convert('RGB')
a, b = scene(False), scene(True); o = Image.new('RGB', (a.width, a.height*2+108), (20,24,40)); d = ImageDraw.Draw(o); F = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 32)
d.text((16, 6), '現在', font=F, fill=(255,224,150)); o.paste(a, (0, 54)); d.text((16, a.height+60), '換成新的', font=F, fill=(255,224,150)); o.paste(b, (0, a.height+108)); o.save(out); print(o.size)
