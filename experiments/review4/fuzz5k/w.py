import json,sys,math,re
from fractions import Fraction as F
from collections import Counter
from statistics import NormalDist
src=open(sys.argv[1]).read()
d=json.loads(src,parse_float=str,parse_int=str)
# decimals: shortest repr rounded to 12 significant digits = the typed decimal
def fr(s):
    return F('%.12g'%float(s))
def ranks(v):
    idx=sorted(range(len(v)),key=lambda i:v[i]); r=[0]*len(v); i=0
    while i<len(v):
        j=i
        while j+1<len(v) and v[idx[j+1]]==v[idx[i]]: j+=1
        for k in range(i,j+1): r[idx[k]]=i+j+2   # doubled
        i=j+1
    return r
def two(x,y,t,exact,correct,alt):
    v=[a-t for a in x]+list(y); r=ranks(v); m=len(x); n=len(y); N=m+n
    w2=sum(r[:m])-m*(m+1)
    if exact:
        # DP: number of subsets of size m with sum s
        tot=[Counter() for _ in range(m+1)]; tot[0][0]=1
        for ri in r:
            for k in range(m-1,-1,-1):
                for s,c in tot[k].items(): tot[k+1][s+ri]+=c
        T0=sum(r[:m]); C=math.comb(N,m); lo=sum(c for s,c in tot[m].items() if s<=T0)/C; hi=sum(c for s,c in tot[m].items() if s>=T0)/C
        p={'two':min(1,2*min(lo,hi)),'less':lo,'greater':hi}[alt]; return w2/2,p
    ties=sum(c**3-c for c in Counter(v).values()); 
    sd=math.sqrt(m*n/12*((N+1)-ties/(N*(N-1))));z=w2/2-m*n/2
    if sd==0:return w2/2,1.0
    return w2/2,pn(z,sd,correct,alt),z/sd
def pn(z,sd,correct,alt):
    c=0
    if correct: c={'two':(z>0)-(z<0),'greater':1,'less':-1}[alt]*.5
    z=(z-c)/sd; Phi=NormalDist().cdf
    return {'two':2*min(Phi(z),Phi(-z)),'greater':Phi(-z),'less':Phi(z)}[alt]
def one(x,t,correct,alt):
    e=[a-t for a in x if a!=t]; n=len(e); r=ranks([abs(a) for a in e]); V2=sum(ri for ri,a in zip(r,e) if a>0)
    ties=sum(c**3-c for c in Counter(abs(a) for a in e).values()); sd=math.sqrt(n*(n+1)*(2*n+1)/24-ties/48) if n else 0
    z=V2/2-n*(n+1)/4
    return V2/2,(pn(z,sd,correct,alt) if sd else 1.0),(z/sd if sd else 0)
for e in d:
    c=e['c']
    if c['fn']!='wilcoxTest': continue
    a=c['args']; f=c['frames']['d']; alt=a.get('alternative','two.sided').replace('.sided',''); cl=float(a.get('confLevel',.95)); al=1-cl; mu=fr(a.get('mu','0')); cor=a.get('correct',True) is not False
    if a['design']=='two':
        g=f['g']; lv=sorted(set(q for q in g if q is not None)); x=[fr(v) for v,h in zip(f['y'],g) if h==lv[0] and v is not None]; y=[fr(v) for v,h in zip(f['y'],g) if h==lv[1] and v is not None]
        ex=a.get('exact',True) is not False and len(x)<50 and len(y)<50
        test=lambda t:two(x,y,t,ex,cor,alt); D=sorted(set(p-q for p in x for q in y))
    else:
        if a['design']=='paired': x=[fr(p)-fr(q) for p,q in zip(f['x'],f['y']) if p is not None and q is not None]
        else: x=[fr(v) for v in f['y'] if v is not None]
        ex=False; test=lambda t:one(x,t,cor,alt); D=sorted(set((p+q)/2 for p in x for q in x))
    print(c['id'],'exact' if ex else 'normal','test',[float(u) for u in test(mu)])
    # scan: accepted region over points and midpoints, near the reported limits only if many
    pts=[]
    js=e['now']['test']['fields']; R=e['r']['test']['fields']
    if ex and len(x)*len(y)>200:
        keep=[i for i,v in enumerate(D) if any(abs(float(v)-float(z.get(k,0) if z.get(k) not in('Infinity','-Infinity') else 0))<=2.1*float(D[1]-D[0] if 0 else min(D[j+1]-D[j] for j in range(len(D)-1))) for z in(js,R) for k in('lo:','hi:'))]
    else: keep=range(len(D))
    out=[]
    for i in keep:
        if i==0: out.append((float(D[0]),'<',test(D[0]-1)[1]))
        out.append((float(D[i]),'=',test(D[i])[1])); 
        t=(D[i]+D[i+1])/2 if i+1<len(D) else D[i]+1
        out.append((float(D[i]),'>',test(t)[1]))
    if ex and len(x)*len(y)>200:
        for o in out: print('    %.10g %s p=%.6f'%o)
    else:
        acc=[o for o in out if o[2]>al]; print('  accepted from',acc[0],'to',acc[-1],'; contiguous',len(acc)==out.index(acc[-1])-out.index(acc[0])+1)
        zs=[(D[i],test(D[i])[2],test((D[i]+D[i+1])/2 if i+1<len(D) else D[i]+1)[2]) for i in range(len(D))] if not ex else []
        if zs:
            print('  z=0 on',[ (float(z[0]),round(z[1],4),round(z[2],4)) for z in zs if abs(z[1])<1e-12 or abs(z[2])<1e-12 or (z[1]>0)!=(z[2]>0)][:5])
    print('   js',js,'\n   R ',R)
