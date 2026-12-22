# 拆件.py：把 12 棟手寫稿的圖層匯出成 math/fx/hub/parts.js，給大廳的動態用（會動的部分單獨一層，其餘合併成不動的層）。
# 不畫東西、不改像素：全部層照順序疊回去＝{棟}.png，一格都不能差（最後會比對）。
# 設定 P[棟] = { 部分名: dict(src=[構件…], box=(x0,y0,x1,y1) 或 [多個], codes='只拿這些色', line=True 連同外框更正層在 box 裡的格子一起拿) }
import sys, json
from 手寫 import *
from 色盤 import FILES
OUT = B+'../../fx/hub/parts.js'
def two(a, b, **k): return dict(src=a, box=b, **k)
P = {
 'dorm': {'旗': two(['旗'], None)},
 'shop': {'棚': two(['棚面'], None), '旗': two(['店旗'], None), '招牌': two(['招牌'], None), '白帽': two(['白帽'], None)},
 'well': {'大輪': two(['齒輪'], (49.5, 11, 12.6), line=True), '左輪': two(['齒輪'], (26, 19.5, 8.2), line=True), '右輪': two(['齒輪'], (73, 19.5, 8.2), line=True),
          '星': two(['鍊與星'], None), '水面': two(['水面', '星點'], None)},
 'dock': {'繩': two(['後繩', '前繩'], [(91, 60, 101, 78), (92, 82, 110, 99)], line=[(92, 66, 101, 78), (92, 86, 103, 99)]), '船': two(['船身左', '船身右', '桁帆左', '桁帆右', '氣球左', '氣球右', '右瓣轉暗', '吊繩左', '吊繩右', '金拱左', '金拱右', '艙門左', '艙門右', '船欄左', '船欄右', '旗杆', '氣球飾'], [(90, 0, 157, 60), (93, 60, 157, 80), (95, 80, 157, 125)], line=True),
          '三角旗': two(['三角旗'], (124, 0, 157, 14), line=True), '螺旋槳': two(['螺旋槳'], None), '旗': two(['旗'], None), '崖藤': two(['崖藤'], None)},
 'library': {'左紅書': two(['左紅書'], (64, 6, 87, 30), line=True), '左藍書': two(['左藍書'], (57, 47, 75, 65), line=True), '右藍書': two(['右藍書'], (148, 6, 170, 30), line=True), '右紅書': two(['右紅書'], (154, 47, 172, 67), line=True),
             '左開書': two(['開書'], (35, 26, 64, 48), line=True), '右開書': two(['開書'], (165, 26, 194, 48), line=True),
             '光軌': two(['左光軌', '左內光軌', '右光軌', '右內光軌'], [(42, 17, 64, 27), (68, 31, 86, 41), (41, 46, 58, 56), (170, 17, 186, 27), (142, 31, 160, 41), (174, 46, 192, 56)], line=True),
             '十字': two(['十字'], [(84, 2, 95, 12), (138, 8, 149, 18), (156, 39, 167, 49), (49, 58, 60, 68), (172, 58, 180, 68), (170, 60, 172, 65)], line=True),
             '環': two(['後環', '軸', '球', '前環'], (85, 0, 137, 42), line=True), '大輪': two(['大齒輪'], None), '小輪': two(['小齒輪'], None)},
 'greenhouse': {'旗': two(['旗'], None)},
 'clock': {'輪': two(['齒輪'], None), '針': two(['指針'], None), '軸心': two(['軸心'], None), '左旗': two(['長旗'], None), '右旗': two(['右長旗'], None)},
 'fire': {'大火': two(['火盆'], (36, 0, 58, 16), codes='Knhigy', line=True), '火星': two(['火星'], None), '小火': two(['角樓小火'], None), '側旗': two(['側旗左', '側旗右'], None), '門旗': two(['門上旗'], None)},
 'water': {'左浪': two(['左浪'], None), '右浪': two(['右浪'], None), '旗': two(['旗'], None)},
 'ice': {'旗': two(['旗'], None), '星光': two(['星光'], None)},
 'forest': {**{f'左團{i}': two([f'左冠團{i}影', f'左冠團{i}'], None) for i in range(1, 9)}, **{f'右團{i}': two([f'右冠團{i}影', f'右冠團{i}'], None) for i in range(1, 9)}, '左籃': two(['吊籃'], (0, 74, 17, 101), line=True), '右籃': two(['吊籃'], (118, 74, 137, 101))},
 'thunder': {'閃電': two(['左閃電', '右閃電'], [(27, 0, 47, 18), (57, 0, 77, 18)], line=True)},
}
def rle(rows):
    s = ''
    for r in rows:
        i = 0
        while i < len(r):
            j = i
            while j < len(r) and r[j] == r[i]: j += 1
            s += r[i]+(str(j-i) if j-i > 1 else ''); i = j
    return s
def pack(cells, name=None):
    xs = [x for x, _ in cells]; ys = [y for _, y in cells]; x0, y0, x1, y1 = min(xs), min(ys), max(xs)+1, max(ys)+1
    o = dict(x=x0, y=y0, w=x1-x0, h=y1-y0, d=rle([[cells.get((x, y), '_') for x in range(x0, x1)] for y in range(y0, y1)]))
    return dict(n=name, **o) if name else o
R = {}
for n in P:
    J = json.load(open(B+f'{n}-v4-look/製作/棟.json', encoding='utf-8')); W, H = SIZE[n]; L = []
    for f in FILES[n]:
        for nm, r in read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H): L.append([nm.rstrip('*'), {(x, y): c for y, q in r.items() for x, c in enumerate(q) if c != '_'}, None])
    full = compose(sum((read_parts(B+f'{n}-v4-look/製作/{f}.txt', W, H) for f in FILES[n]), []), W, H)
    line = [k for k in L if k[0] in ('外框更正', '外框接縫')]
    ins = []
    for nm, c in P[n].items():
        bx = c['box']; bx = [bx] if isinstance(bx, tuple) else bx  # 4 個數＝方框、3 個數＝圓（中心、半徑）
        inn = lambda B, x, y: not B or any((b[0] <= x < b[2] and b[1] <= y < b[3]) if len(b) == 4 else (x-b[0])**2+(y-b[1])**2 <= b[2]**2 for b in B); hit = lambda x, y: inn(bx, x, y)
        got = {}; at = None
        for i, k in enumerate(L):
            if k[0] not in c['src']: continue
            t = {p: v for p, v in k[1].items() if hit(*p) and v in c.get('codes', v)}
            if not t: continue
            at = i; got.update(t); [k[1].pop(p) for p in t]          # 放在最後一個來源構件的位置
        assert at is not None, (n, nm, c['src'], sorted({k[0] for k in L}))
        if c.get('line'):
            ln = c['line'] if isinstance(c['line'], list) else bx
            for k in line: t = {p: v for p, v in k[1].items() if inn(ln, *p)}; got.update(t); [k[1].pop(p) for p in t]
        ins.append((at, nm, got))
    for at, nm, got in sorted(ins, key=lambda q: -q[0]): L.insert(at+1, [nm, got, True])
    S = []; cur = {}
    for nm, cells, mv in L:
        if mv: cur and S.append(pack(cur)); cur = {}; S.append(pack(cells, nm))
        else: cur.update(cells)
    cur and S.append(pack(cur))
    chk = {}
    for nm, cells, mv in L: chk.update(cells)
    bad = [(x, y) for y in range(H) for x in range(W) if chk.get((x, y), '.') != full[y][x]]
    print(n, len(S), '層', '差異', len(bad), bad[:6]); R[n] = dict(w=W, h=H, pal=J['pal'], layers=S)
js = '// 由 math/art/2-草稿/v4-工具/拆件.py 從 12 棟的手寫稿匯出，不要手改（改稿之後重跑）。\n// 每層：x、y、w、h（格），d＝逐列行程碼（顏色代號＋重複次數，_＝這層沒有畫，.＝透明）；有 n 的是會動的部分。\nexport const HUB = '+json.dumps(R, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"')+';\n'
open(OUT, 'w', encoding='utf-8', newline='\n').write(js); print(len(js)//1024, 'KB')
