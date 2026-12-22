# 轉遊戲.py 棟=遊戲檔名 …：把通過的手寫圖層搬進遊戲（math/fx/art/檔名.js）。只搬字元格，不改像素、不畫形狀。
# 每個圖層一個字元格（_＝不寫、.＝挖空），外框更正那層不搬：遊戲裡每一格動作都用同一套規則（fx/_drawn.js）重新收外框。
import json, sys
from 手寫 import *
from 色盤 import FILES, LINES
OUT = B+'../../fx/art/'; os.makedirs(OUT, exist_ok=True)
for a in sys.argv[1:]:
    n, name = a.split('='); W, H = SIZE[n]; J = json.load(open(B+f'{n}-v4-look/製作/棟.json', encoding='utf-8')); L = []
    for f in FILES[n]:
        if f == '9外框': continue
        for nm, R in read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H):
            if not R: continue
            y0, y1 = min(R), max(R); rows = [''.join(R.get(y, ['_']*W)) for y in range(y0, y1+1)]
            x0 = min(len(r)-len(r.lstrip('_')) for r in rows if r.strip('_')); x1 = max(len(r.rstrip('_')) for r in rows)
            L.append((nm.rstrip('*'), x0, y0, [r[x0:x1] for r in rows]))
    pal = {k: v for k, v in PAL[n].items()}; used = set(''.join(''.join(r) for *_, r in L))
    s = f'// 轉遊戲.py 產生：{n} 的手寫圖層（原稿在 art/2-草稿/{n}-v4-look/製作/，要改圖請改原稿再重跑）。每格一個字元：_ 不畫、. 挖空、其他查 pal。\n'
    s += f'export default {{\n  w: {W}, h: {H},\n  pal: {json.dumps(pal)},\n  lines: "{"".join(sorted(LINES[n]))}",\n  fam: {json.dumps(J.get("fam", {}))},\n  layers: [\n'
    for nm, x, y, rows in L: s += f'    {{ n: "{nm}", x: {x}, y: {y}, rows: [\n' + ''.join(f'      "{r}",\n' for r in rows) + '    ] },\n'
    open(OUT+f'{name}.js', 'w', encoding='utf-8', newline='\n').write(s+'  ],\n};\n'); print(name, W, H, [(nm, x, y, len(r[0]), len(r)) for nm, x, y, r in L], 'K' in pal, sorted(set(pal)-used))
