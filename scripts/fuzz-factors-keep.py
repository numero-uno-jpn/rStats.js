# node scripts/fuzz-coverage.mjs --write-factors rewrites every area: python3 scripts/fuzz-factors-keep.py <the base commit's area file> <area file> fn... keeps the base's blocks except the named functions' (1.48.0)
import re, sys
def blocks(text):
    lines=text.split('\n'); out={}; order=[]; i=0; head=[]; tail=[]
    while i<len(lines) and not re.match(r'^    "[^"]+": \{$',lines[i]): head.append(lines[i]); i+=1
    while i<len(lines):
        m=re.match(r'^    "([^"]+)": \{$',lines[i])
        if not m: tail=lines[i:]; break
        j=i
        while not re.match(r'^    \},?$',lines[j]): j+=1
        out[m.group(1)]=lines[i:j+1]; order.append(m.group(1)); i=j+1
    return head,out,order,tail
base,new,keep=sys.argv[1],sys.argv[2],set(sys.argv[3:])
bh,bb,bo,bt=blocks(open(base).read()); nh,nb,no,nt=blocks(open(new).read())
res=[]
for n in no:
    if n not in keep and n not in bb: continue
    b=list(nb[n] if n in keep or n not in bb else bb[n]); b[-1]='    },'; res.append(b)
res[-1][-1]='    }'
open(new,'w').write('\n'.join(bh+[l for b in res for l in b]+bt))
print('kept new blocks:', sorted(keep & set(no)))
