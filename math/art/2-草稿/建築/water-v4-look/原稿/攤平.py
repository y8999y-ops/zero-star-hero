# 把我手寫的稿（可用直欄寫、可指定鏡到右邊）攤成工具吃的逐列 txt。gen.py 棟 稿.txt
# @@ 檔名 → 新輸出檔；## 零件 → 零件區；直 x[-x2] 色y…；鏡 新名 [a=b,…]：上一個構件左右鏡射成新構件
import sys,json,re
from glob import glob
n,src=sys.argv[1:3]; A='C:/Users/USER/Desktop/像素小遊戲/math/art/2-草稿/'; O=(glob(A+f'{n}-v4-look')+glob(A+f'*/{n}-v4-look'))[0]+'/製作/'; W,H=json.load(open(O+'棟.json',encoding='utf-8'))['size']
T=open(src,encoding='utf-8').read().replace('\r','').split('\n'); out={}; cur=None; parts={}; pn=None; mode=None; sec=None
def rowsfrom(g):
    L=[]
    for y in sorted(g):
        r=g[y]; s=[]; x=0; prev='_'
        for x in range(W+1):
            c=r.get(x,'_') if x<W else '_'
            if c!=prev and not(x==W and prev=='_'): s.append(f'{c}{x}')
            prev=c
        if s:
            L.append((y,' '.join(s)))
    R=[]; i=0
    while i<len(L):
        j=i
        while j+1<len(L) and L[j+1][0]==L[j][0]+1 and L[j+1][1]==L[i][1]: j+=1
        R.append((f'{L[i][0]}-{L[j][0]}' if j>i else f'{L[i][0]}')+' '+L[i][1]); i=j+1
    return R
def flush():
    global sec
    if sec is None: return
    nm,lines,g=sec
    ys=[y for l in lines if l[0].isdigit() for y in range(int(l.split()[0].split('-')[0]),int(l.split()[0].split('-')[-1])+1)]
    if (g or len(ys)>len(set(ys)) or any(l[0] in '貼排鏡' for l in lines)) and nm[-1]!='*': nm+='*'
    cur.append('== '+nm); cur.extend(rowsfrom(g)); cur.extend(lines)
def need(p):
    q=p+'鏡'
    if p.endswith('鏡'): return p[:-1]
    if q not in parts: parts[q]=[r[::-1] for r in parts[p]]
    return q
def mirror(nm,lines,g,mp):
    m=dict(z.split('=') for z in mp.split(',')) if mp else {}
    L=[]
    for t in lines:
        if t[0]=='貼':
            _,p,x,y,*r=t.split(); d=dict(z.split('=') for z in r[0].split(',')) if r else {}; w=len(parts[p][0]); d2={**{k:v for k,v in m.items()},**{k:m.get(v,v) for k,v in d.items()}}
            L.append(f'貼 {need(p)} {W-int(x)-w} {y}'+(' '+','.join(f'{k}={v}' for k,v in d2.items()) if d2 else ''))
        elif t[0]=='排':
            _,p,y,*xs=t.split(); w=len(parts[p][0])
            for x in xs: L.append(f'貼 {need(p)} {W-int(x)-w} {y}'+(' '+','.join(f'{k}={v}' for k,v in m.items()) if m else ''))
        else:
            ys,*q=t.split(); q=[(k[0],int(k[1:])) for k in q]
            if q[-1][0] not in '_': q.append(('_',W))
            segs=[(c,a,b) for (c,a),(_,b) in zip(q,q[1:]) if c!='_']; r={}
            for c,a,b in segs:
                for x in range(a,b): r[W-1-x]=m.get(c,c)
            L.append(ys+' '+rowsfrom({0:r})[0].split(' ',1)[1])
    return [nm,L,{y:{W-1-x:m.get(c,c) for x,c in r.items()} for y,r in g.items()}]
for ln,t in enumerate(T,1):
    t=t.rstrip()
    t=re.sub(r' _(\d+)(?= [^\s_]\1(?:\s|$))','',t) if t[:1].isdigit() else t
    if not t or t.startswith('#') and not t.startswith('##'): continue
    if t=='## 零件': mode='p'; continue
    if t[:2]=='@@': flush(); sec=None; cur=out.setdefault(t[2:].strip(),[]); mode='s'; continue
    if mode=='p':
        if t[0]=='@': pn=t[1:]; parts[pn]=[]
        else: parts[pn].append(t); assert len(t)==len(parts[pn][0]),(ln,pn,t,len(t),len(parts[pn][0]))
        continue
    if t[:2]=='==': flush(); sec=[t[2:].strip(),[],{}]; continue
    if t[0]=='鏡' and len(t.split())>2 and t.split()[2].isdigit(): sec[1].append(t); continue  # 工具自己的「鏡 構件 和 換色」原樣留著
    if t[0]=='鏡': _,nm,*mp=t.split(); s=sec; flush(); sec=mirror(nm,s[1],s[2],mp[0] if mp else ''); continue
    if t[0]=='直':
        _,xs,*q=t.split(); a,b=(xs.split('-')*2)[:2]; q=[(k[0],int(k[1:])) for k in q]; assert q[-1][0]=='_' and all(u[1]<v[1] for u,v in zip(q,q[1:])),(ln,t)
        for x in range(int(a),int(b)+1):
            for (c,s),(_,e) in zip(q,q[1:]):
                if c!='_':
                    for y in range(s,e): sec[2].setdefault(y,{})[x]=c
        continue
    if t[0] in '貼排': assert t.split()[1].replace('鏡','') in parts or t.split()[1] in parts,(ln,t); 
    if t[0]=='貼' and t.split()[1] not in parts: need(t.split()[1][:-1])
    sec[1].append(t)
flush()
for f,L in out.items(): open(O+f+'.txt','w',encoding='utf-8').write('\n'.join(L)+'\n')
open(O+'零件.txt','w',encoding='utf-8').write('\n'.join('@'+k+'\n'+'\n'.join(v) for k,v in parts.items())+'\n')
j=json.load(open(O+'棟.json',encoding='utf-8')); j['files']=list(out)+(['9外框'] if '9外框' in j.get('files',[]) else []); json.dump(j,open(O+'棟.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
