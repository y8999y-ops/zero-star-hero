# 每棟的資料在 {棟}-v4-look/製作/棟.json：size、pal（代號→色碼，K 一定是外框）、files（圖層檔由後到前）、lines（內線色代號）。
import glob, json, os, re
B = 'C:/Users/USER/Desktop/像素小遊戲/math/art/2-草稿/'
SRC, OFF, SIZE, PAL, FILES, LINES = {}, {}, {}, {}, {}, {}
for f in glob.glob(B+'*-v4-look/製作/棟.json'):
    n = re.search(r'([\w-]+)-v4-look', f.replace('\\', '/')).group(1); j = json.load(open(f, encoding='utf-8'))
    SRC[n] = B+f'{n}-v4-look/依據/縮到遊戲格.png'; OFF[n] = (0, 0); SIZE[n] = tuple(j['size']); PAL[n] = j['pal']; FILES[n] = j['files']; LINES[n] = set(j['lines'])
