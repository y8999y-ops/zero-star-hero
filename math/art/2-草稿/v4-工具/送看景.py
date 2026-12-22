# 送看景.py 名稱 x0 y0 x1 y1：同一塊左到右排 生成原圖｜現在遊戲裡｜新的 → 送看-對照.png；另做 送看-外框比較.png（不加黑框｜加黑框，黑框只加在預覽，不改稿；切口兩側不加框）
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
n = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); P = f'C:/Users/USER/Desktop/像素小遊戲/math/art/2-草稿/{n}-v4-look/'; F = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 34); k = max(4, min(12, 1500//(3*(x1-x0)))); w, h = (x1-x0)*k, (y1-y0)*k
src = Image.open(P+'依據/原圖裁切.png').convert('RGB'); now = Image.open(P+'依據/現版縮到同大.png').convert('RGB'); new = Image.open(P+n+'.png').convert('RGBA'); W, H = new.size
def sky(i):  # 標題頁白天的天空（title-bg.js day.sky 上、中、下三色）
    s = np.array([[0x74, 0xb9, 0xf4], [0x8f, 0xc6, 0xf2], [0xb4, 0xd8, 0xf4]], float); u = np.linspace(0, 1, H)[:, None]; a = np.where(u < .5, s[0]+(s[1]-s[0])*u*2, s[1]+(s[2]-s[1])*(u-.5)*2)
    b = Image.fromarray(np.broadcast_to(a[:, None], (H, W, 3)).astype('uint8').copy()).convert('RGBA'); b.alpha_composite(i); return b.convert('RGB').crop((x0, y0, x1, y1)).resize((w, h), 0)
def frame(i):
    a = np.array(i); al = a[..., 3] > 0; xs = np.nonzero(al.any(0))[0]; o = np.zeros_like(al); o[1:] |= al[:-1]; o[:-1] |= al[1:]; o[:, 1:] |= al[:, :-1]; o[:, :-1] |= al[:, 1:]; o &= ~al; o[:, :xs[0]] = 0; o[:, xs[-1]+1:] = 0; a[o] = (0x11, 0x10, 0x2e, 255); return Image.fromarray(a)
def sheet(items, f):
    c = Image.new('RGB', (len(items)*(w+24)+24, h+84), (20, 24, 40)); d = ImageDraw.Draw(c)
    for j, (t, i) in enumerate(items): d.text((24+j*(w+24), 16), t, font=F, fill=(255, 224, 150)); c.paste(i, (24+j*(w+24), 62))
    c.save(P+f); print(f, c.size)
sheet([('生成原圖', src.resize((round(src.width*W*k/src.width), H*k), Image.LANCZOS).crop((x0*k, y0*k, x1*k, y1*k))), ('現在遊戲裡', now.crop((x0, y0, x1, y1)).resize((w, h), 0)), ('新的', sky(new))], '送看-對照.png')
sheet([('A 不加黑框', sky(new)), ('B 加黑框', sky(frame(new)))], '送看-外框比較.png')
