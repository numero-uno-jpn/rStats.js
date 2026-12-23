import json,math
from collections import Counter
for e in json.load(open('lo.json')):
    c=e['c'];a=c['args'];f=c['frames']['d']
    P=[(x,y) for x,y in zip(f['x'],f['y']) if x is not None and y is not None]
    if len(set(x for x,_ in P))>6: continue
    n=len(P);k=sorted(Counter(x for x,_ in P).items()); fc=math.floor(n*a.get('span',.75)*.2); mx=k[-1][0]
    comp=[j for j in range(len(f['x'])) if f['x'][j] is not None and f['y'][j] is not None]
    pos=[q+1 for q,j in enumerate(comp) if f['x'][j]==mx]; rf=e['r']['fit']['fields'];jf=e['now']['fit']['fields']
    g=[(rf['est:%d'%p],jf['est:%d'%p]) for p in pos if 'est:%d'%p in rf][:1]
    m=sum(y for x,y in P if x==mx)/k[-1][1]
    pj=e['now']['predict'].get('fields') or {};pr=e['r']['predict'].get('fields') or {}
    se=[round(abs(pj['est:%d'%q]-pr['est:%d'%q])/pj['se:%d'%q],3) if 'se:%d'%q in pj and pj['se:%d'%q] else None for q in range(1,5) if 'est:%d'%q in pj]
    ex=g and abs(g[0][0]-m)<1e-9*abs(m)
    print(c['id'],a.get('family',''),'fc',fc,'n(max)',k[-1][1],'>fc' if k[-1][1]>fc else '<=fc','R exact at max' if ex else 'R not exact' if g else '?',g,'counts',k,'|js-R|/se',se)
