import os,json,sys
from decimal import Decimal as D,getcontext
getcontext().prec=70
T=os.environ["T"];js=json.load(open(T+"/zph/js.json"));cur=None;R={}
for s in open(T+"/zg.out"):
    s=s.rstrip("\n")
    if s.startswith("## "): cur=s[3:];R[cur]={};continue
    k,_,v=s.partition(" ")
    if cur and k in("DIM","X","Y","Z","DF","NM","ASG","GT","GX","ZERR","RB"): R[cur][k]=v
def solve(A,b):
    n=len(A);M=[r[:]+[c] for r,c in zip(A,b)]
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(M[r][i]));M[i],M[p]=M[p],M[i]
        for r in range(i+1,n):
            f=M[r][i]/M[i][i]
            for c in range(i,n+1): M[r][c]-=f*M[i][c]
    x=[D(0)]*n
    for i in reversed(range(n)): x[i]=(M[i][n]-sum(M[i][c]*x[c] for c in range(i+1,n)))/M[i][i]
    return x
only=sys.argv[1:]
for k,r in R.items():
    if only and k not in only: continue
    b=js[k]["b"];b=list(b.values()) if isinstance(b,dict) else b
    n,p=map(int,r["DIM"].split());X=r["X"].split();cols=[j for j in range(p) if b[j] is not None]
    X=[[D(X[i*p+j]) for j in cols] for i in range(n)];B=[D(repr(b[j])) for j in cols];q=len(cols)
    Y=r["Y"].split();
    if len(Y)!=2*n: print(k,"start-stop");continue
    tm=[float(Y[2*i]) for i in range(n)];st=[float(Y[2*i+1])>0 for i in range(n)]
    gt=r["GT"].split();gx=r["GX"].split();G={float(t):D(g) for t,g in zip(gt,gx)}
    ev=[i for i in range(n) if st[i]];miss=[t for t in {tm[i] for i in ev} if t not in G]
    if miss: print(k,"no transform",len(miss));continue
    gm=sum(G[tm[i]] for i in ev)/len(ev)
    ew=[sum(x*c for x,c in zip(row,B)) for row in X];mx=max(ew);w=[(e-mx).exp() for e in ew]
    I=[[D(0)]*q for _ in range(q)];C=[[D(0)]*q for _ in range(q)];H=[[D(0)]*q for _ in range(q)];U=[D(0)]*q
    for t in sorted({tm[i] for i in ev}):
        rk=[i for i in range(n) if tm[i]>=t];dd=[i for i in ev if tm[i]==t];d=len(dd);ds=set(dd);g=G[t]-gm
        steps=d if js[k]["ties"]=="efron" and d>1 else 1
        for m in range(steps):
            f=D(m)/D(steps);c=[w[i]*(1-f if i in ds else 1) for i in rk];s=sum(c)
            xb=[sum(ci*X[i][a] for ci,i in zip(c,rk))/s for a in range(q)]
            fac=D(d)/D(steps)
            for a in range(q):
                U[a]+=g*(sum(X[i][a] for i in dd)/D(steps)-fac*xb[a])
                for e in range(a,q):
                    v=fac*sum(ci*(X[i][a]-xb[a])*(X[i][e]-xb[e]) for ci,i in zip(c,rk))/s
                    I[a][e]+=v;C[a][e]+=g*v;H[a][e]+=g*g*v
    for M in(I,C,H):
        for a in range(q):
            for e in range(a): M[a][e]=M[e][a]
    S=[solve(I,[C[a][e] for a in range(q)]) for e in range(q)]
    M=[[H[a][e]-sum(C[a][z]*S[e][z] for z in range(q)) for e in range(q)] for a in range(q)]
    def stat(ix): 
        s=solve([[M[a][e] for e in ix] for a in ix],[U[a] for a in ix]);return sum(U[a]*x for a,x in zip(ix,s))
    asg=r.get("ASG"); 
    if asg: a1,a2=[z.split() for z in asg.split("|")];term={int(x)-1:int(y) for x,y in zip(a1,a2)}
    else: term={j:1 for j in range(p)}
    out=[]
    for tt in sorted(set(term.values())):
        ix=[i for i,j in enumerate(cols) if term[j]==tt]
        if ix: out.append(f"t{tt}({len(ix)})={float(stat(ix)):.8g}")
    print(k,"\n   exact",*out,f"GLOBAL({q})={float(stat(list(range(q)))):.8g}","\n   R    ",r.get("NM"),r.get("Z",r.get("ZERR","")),"df",r.get("DF"))
