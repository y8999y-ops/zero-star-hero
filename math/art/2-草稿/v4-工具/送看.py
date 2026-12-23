# 送看.py 棟…：每棟一張「左＝遊戲現在用的圖、右＝新稿」，兩邊放大到同樣大小，存成 {棟}-v4-look/送看-前後對照.png
import sys
from 色盤 import look
from PIL import Image, ImageDraw, ImageFont
M = 'C:/Users/USER/Desktop/像素小遊戲/math/'; F = ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', 34)
for n in sys.argv[1:]:
    p = look(n); new = Image.open(p+n+'.png').convert('RGBA'); k = max(4, min(8, 1000//max(new.size))); w, h = new.width*k, new.height*k
    old = Image.open(M+f"assets/hub/{'dock' if n == 'dock' else n}.png").convert('RGBA'); old = old.crop(old.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()); r = min(w/old.width, h/old.height); old = old.resize((round(old.width*r), round(old.height*r)), Image.LANCZOS)
    c = Image.new('RGBA', (w*2+90, h+100), (78, 90, 116, 255)); d = ImageDraw.Draw(c)
    d.text((30, 18), '現在', font=F, fill=(255, 224, 150)); d.text((w+60, 18), '新的', font=F, fill=(255, 224, 150))
    c.alpha_composite(old, (30+(w-old.width)//2, 70+h-old.height)); c.alpha_composite(new.resize((w, h), 0), (w+60, 70)); c.convert('RGB').save(p+'送看-前後對照.png'); print(n, c.size)
