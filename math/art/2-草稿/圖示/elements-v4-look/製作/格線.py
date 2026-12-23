# 五張原圖打 34 格格線（外框那一圈在格子外面，跟介面圖示同規格）。只拿來對位置，不拿來縮圖
from PIL import Image, ImageDraw, ImageFont
import numpy as np, os
D=os.path.dirname(os.path.abspath(__file__))+'/../'; E=D.split('2-草稿')[0]+'1-參考原圖/elements/'; F=ImageFont.truetype('C:/Windows/Fonts/msjh.ttc',12); k=26
for n in ('fire','water','ice','forest','thunder'):
    i=Image.open(E+n+'.png').convert('RGBA'); al=np.array(i)[...,3]>128; ys,xs=np.nonzero(al.any(1))[0],np.nonzero(al.any(0))[0]
    w,h=xs.max()-xs.min()+1,ys.max()-ys.min()+1; c=max(w,h)/36; X=(xs.min()+xs.max()+1)/2-17*c; Y=(ys.min()+ys.max()+1)/2-17*c; print(n,'一格',round(c,2),'佔',round(w/c-2,1),'x',round(h/c-2,1))
    b=Image.new('RGBA',i.size,(120,130,165,255)); b.alpha_composite(i); b=b.convert('RGB').transform((34*k,34*k),Image.AFFINE,(c/k,0,X,0,c/k,Y),Image.BICUBIC,fillcolor=(120,130,165)); b.save(D+f'依據/原圖對位-{n}.png'); d=ImageDraw.Draw(b,'RGBA')
    for v in range(34):
        a=190 if v%10==0 else 110 if v%5==0 else 45; d.line((v*k,0,v*k,34*k),fill=(255,255,255,a)); d.line((0,v*k,34*k,v*k),fill=(255,255,255,a))
    for x in range(0,34,5):
        for y in range(0,34,5): d.text((x*k+2,y*k+1),f'{x},{y}',font=F,fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0))
    b.save(D+f'依據/格線-{n}.png')
