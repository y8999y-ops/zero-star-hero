# 接進遊戲.py <math 資料夾>：把五個元素圖標加進 src/icons-hd.js，大廳個人卡、個人資料的字圓章換成圖標。每一處都先確認只有一個地方符合才改
import sys, os, json
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); from 出圖 import read
M=sys.argv[1].rstrip('/')+'/'; A=read('原稿-34.txt'); N=34
def ed(p,subs):
    raw=open(M+p,encoding='utf-8',newline='').read(); crlf='\r\n' in raw; t=raw.replace('\r\n','\n')
    for a,b in subs: assert t.count(a)==1,(p,t.count(a),a[:80]); t=t.replace(a,b)
    open(M+p,'w',encoding='utf-8',newline='').write(t.replace('\n','\r\n') if crlf else t); print('改好',p)
rows=''; sub=''
for n,(pal,R) in A.items():
    g=[['.']*N for _ in range(N)]
    for y,q in R.items():
        for (c,a),(_,b) in zip(q,q[1:]):
            if c!='_': g[y][a:b]=[c]*(b-a)
    rows+=f'  "attr-{n}": [\n'+''.join(f'    "{"".join(r)}",\n' for r in g)+'  ],\n'; sub+=f'"attr-{n}": {json.dumps(pal)}, '
ed('src/icons-hd.js',[('export const HD_SUB = {','export const HD_SUB = {'+sub),('export const HD = {\n','export const HD = {\n'+rows)])
ed('src/ui-icons.js',[('name === "area" || name === "unit" ? `${name}-','name === "area" || name === "unit" || name === "attr" ? `${name}-'),
  ('  const hd = size >= 36;\n','  const hd = size >= 36 || name === "attr";      // attr＝五種屬性（fire、water、ice、forest、thunder），只有細緻版\n')])
ed('src/scenes/hub.js',[('      el("span.wpbadge", { style: { "--c": ATTRS[s.attr]?.color ?? "#ccc" } }, ATTRS[s.attr]?.name ?? "？"),','      ATTRS[s.attr] ? icon("attr", { variant: s.attr, size: 36, cls: "wpattr", alt: `${ATTRS[s.attr].name}屬性` }) : el("span.wpbadge", { style: { "--c": "#ccc" } }, "？"),')])
ed('src/scenes/profile.js',[('.pidrow .pbadge { cursor: pointer; }','.pidrow .pbadge, .pidrow .pattr { cursor: pointer; }'),('tip(el("div.pbadge", { style: { "--c": a?.color ?? "#ccc" } }, a?.name ?? "？"),','tip(a ? icon("attr", { variant: s.attr, size: 54, cls: "pattr", alt: `${a.name}屬性` }) : el("div.pbadge", { style: { "--c": "#ccc" } }, "？"),')])
