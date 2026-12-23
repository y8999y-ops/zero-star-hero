# 每棟的資料在 {棟}-v4-look/製作/棟.json：size、pal（代號→色碼，K 一定是外框）、files（圖層檔由後到前）、lines（內線色代號）。
import glob, json, os, re
B = 'C:/Users/USER/Desktop/像素小遊戲/math/art/2-草稿/'
SRC, OFF, SIZE, PAL, FILES, LINES = {}, {}, {}, {}, {}, {}
def look(n):  # 某一件的資料夾：正在畫的在 2-草稿/ 最外層，做完的收在分類資料夾（建築、小物件…），兩邊都會找；都沒有就是要新開一件（放最外層）
    return next((d.replace('\\', '/')+'/' for q in ('', '*/') for d in glob.glob(B+f'{q}{n}-v4-look')), B+f'{n}-v4-look/')
for f in glob.glob(B+'*/*-v4-look/製作/棟.json')+glob.glob(B+'*-v4-look/製作/棟.json'):
    n = re.search(r'([\w-]+)-v4-look', f.replace('\\', '/')).group(1); j = json.load(open(f, encoding='utf-8'))
    SRC[n] = f.replace('\\', '/').split('製作/')[0]+'依據/縮到遊戲格.png'; OFF[n] = (0, 0); SIZE[n] = tuple(j['size']); PAL[n] = j['pal']; FILES[n] = j['files']; LINES[n] = set(j['lines'])
