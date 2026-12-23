# 手寫的一列一列（顏色+幾格）展開成 零件.txt 的格子；只展開、檢查寬度，不產生形狀
import sys,re
src,out,add=sys.argv[1:4]; o=[]; 
for l in open(src,encoding='utf-8'):
    l=l.split('#')[0].rstrip()
    if not l: continue
    if l[0]=='@': n,w,h=l[1:].split(); w=int(w); h=int(h); o.append([n,w,h,[]]); continue
    m=re.search(r'x(\d+)$',l); k=int(m[1]) if m else 1; l=re.sub(r'\s*x\d+$','',l); r=''.join(t[0]*int(t[1:]) for t in l.split()); assert len(r)==o[-1][1],(o[-1][0],len(o[-1][3]),l,len(r)); o[-1][3]+= [r]*k
for n,w,h,r in o: assert len(r)==h,(n,len(r),h)
open(out,'w',encoding='utf-8').write('# 手寫的石板（右邊一格和最下面一列是石縫）\n'+'\n'.join('@'+n+'\n'+'\n'.join(r) for n,w,h,r in o)+'\n'+open(add,encoding='utf-8').read())
