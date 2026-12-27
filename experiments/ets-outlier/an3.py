import json,glob,collections
R=[r for f in sorted(glob.glob('t[0-9].json')) for r in json.load(open(f))]
print('no own start finite',sum(r['gap'] is None for r in R),collections.Counter(r['model'] for r in R if r['gap'] is None))
for r in R:
  if r['gap'] is None:r['gap']=1e9
  r['at']=[[a[0],1e9 if a[1] is None else a[1],1e9 if a[2] is None else a[2],a[3]] for a in r['at']]
A,B=R[::2],R[1::2]
cnt=lambda g:(len(g),sum(x>.02 for x in g),sum(x>.5 for x in g),sum(x>2 for x in g))
print('all n,>.02,>.5,>2',cnt([r['gap'] for r in R]))
for m in sorted({r['model'] for r in R}):print(m,cnt([r['gap'] for r in R if r['model']==m]))
labs=sorted({a[0] for r in R for a in r['at']})
def ap(S,ch):
  o=[]
  for r in S:
    d={a[0]:a[1] for a in r['at']};o.append(min([r['gap']]+[d.get(c,1e9) for c in ch]))
  return o
ch=[]
for k in range(6):
  b=min(labs,key=lambda L:cnt(ap(A,ch+[L]))[2]);ch.append(b);print('fixed',b,'design',cnt(ap(A,ch)),'check',cnt(ap(B,ch)))
def screen(S,k):
  o=[]
  for r in S:
    d=sorted([a for a in r['at']],key=lambda a:a[2])[:k];o.append(min([r['gap']]+[a[1] for a in d]))
  return o
for k in(1,2,3,4,6,8):print('screen',k,'design',cnt(screen(A,k)),'check',cnt(screen(B,k)))
own=sum(sum(r['own']) for r in R);ex=sum(a[3] for r in R for a in r['at']);print('ms own per fit',own/len(R),'per extra start',ex/sum(len(r['at']) for r in R),'extras per fit',sum(len(r['at']) for r in R)/len(R))
e=collections.Counter();
for r in R:
  if r['gap']>.5:e['early' if r['where']<10 else 'late',r['on']]+=1
print(e,collections.Counter(('early' if r['where']<10 else 'late',r['on']) for r in R))
print('--- principled sets')
for ch in (['flat'],['flat','first|b|0.02'],['flat','med|b|0.0002'],['flat','first|b|0.02','med|b|0.0002'],['flat','first|b|0.02','med|0|0.1'],['flat','first|b|0.02','med|b|0.0002','first|b|0.95'],['flat','first|b|0.02','med|b|0.0002','first|b|0.95','first|b|0.1','init|b|0.3']):
  print(ch,cnt(ap(R,ch)),{m:cnt(ap([r for r in R if r['model']==m],ch))[2] for m in sorted({r['model'] for r in R})})
for k in (2,4):
  for ch in ([],['flat','first|b|0.02','med|b|0.0002']):
    g=[min(a,b) for a,b in zip(ap(R,ch),screen(R,k))];print('screen',k,ch,cnt(g))
