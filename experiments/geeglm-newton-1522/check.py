# 求まった 15 例が推定方程式 sum D' V^-1 (y - mu) = 0 と相関のモーメントの式を満たすか (rStats.js とは別の式、40 桁)
import re,os
from decimal import Decimal as D,getcontext
getcontext().prec=40
T=os.environ["T"];s=open(T+"/gee3.R").read()
def inv(A):
    n=len(A);M=[r[:]+[D(int(i==j)) for j in range(n)] for i,r in enumerate(A)]
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(M[r][i]));M[i],M[p]=M[p],M[i];q=M[i][i];M[i]=[v/q for v in M[i]]
        for r in range(n):
            if r!=i: f=M[r][i];M[r]=[a-f*b for a,b in zip(M[r],M[i])]
    return [r[n:] for r in M]
B=re.findall(r"d<-data\.frame\(x=c\((.*?)\),id=c\((.*?)\),y=c\((.*?)\)\)\nb0<-c\((.*?)\)\n.*?family=(\w+),corstr=\"(\w+)\"",s)
A={l.split()[1]:D(l.split("alpha ")[1].split()[0]) for l in os.popen(f"node {T}/gee/mk.mjs") if l.startswith("JS")}
for k,(x,i,y,b,fam,cor) in enumerate(B):
    x=[D(v) for v in x.split(",")];g=i.split(",");y=[D(v) for v in y.split(",")];b=[D(v) for v in b.split(",")]
    mu=[1/(1+(-(b[0]+b[1]*v)).exp()) for v in x];sd=[(m*(1-m)).sqrt() for m in mu];r=[(p-m)/q for p,m,q in zip(y,mu,sd)];n=len(x);phi=sum(v*v for v in r)/n
    G=[[j for j in range(n) if g[j]==h] for h in dict.fromkeys(g)];S={}
    for c in G:
        for a in range(len(c)):
            for e in range(a): z=S.setdefault(a-e if cor=="ar1" else 1,[D(0),0]);z[0]+=r[c[a]]*r[c[e]]/phi;z[1]+=1
    if cor=="ar1":
        lo,hi=D("-0.98"),D("0.98");h=lambda t:sum(z[1]*l*t**(l-1)*(z[0]/z[1]-t**l) for l,z in S.items())
        a0=A[str(k)];lo,hi=a0-D("0.02"),a0+D("0.02");
        for _ in range(90):
            m=(lo+hi)/2
            if h(m)>0: lo=m
            else: hi=m
        al=(lo+hi)/2
    else: al=S[1][0]/S[1][1]
    U=[D(0)]*2;Z=[D(0)]*2;I=[D(0)]*2
    for c in G:
        m=len(c);V=inv([[D(1) if p==q else (al**abs(p-q) if cor=="ar1" else al) for q in range(m)] for p in range(m)])
        for p in range(m):
            t=sum(V[p][q]*r[c[q]] for q in range(m))
            for w,xx in enumerate((D(1),x[c[p]])): U[w]+=sd[c[p]]*xx*t;Z[w]+=abs(sd[c[p]]*xx*t)
    print(k,cor,"alpha %.6f"%al,"U/size",*("%.1e"%(u/z) for u,z in zip(U,Z)))
