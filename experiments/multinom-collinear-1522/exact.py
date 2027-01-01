import json,sys
from decimal import Decimal as mpf,getcontext
getcontext().prec=50
exp=lambda v:v.exp()
log=lambda v:v.ln()
def solve(A,b):
    n=len(b);A=[A[i][:]+[b[i]] for i in range(n)]
    for i in range(n):
        q=max(range(i,n),key=lambda r:abs(A[r][i]));A[i],A[q]=A[q],A[i]
        for r in range(i+1,n):
            t=A[r][i]/A[i][i]
            if t:
                for c in range(i,n+1): A[r][c]-=t*A[i][c]
    x=[mpf(0)]*n
    for i in reversed(range(n)): x[i]=(A[i][n]-sum(A[i][c]*x[c] for c in range(i+1,n)))/A[i][i]
    return x
d=json.load(open(sys.argv[1]));X=[[mpf(v) for v in r] for r in d["x"]];y=d["y"];K=d["K"];p=len(X[0]);P=(K-1)*p
# exact Gram-Schmidt columns
cols=[]
for j in range(p):
    v=[r[j] for r in X]
    for e in cols:
        t=sum(a*b for a,b in zip(e,v));v=[a-t*b for a,b in zip(v,e)]
    n=sum(a*a for a in v).sqrt();cols.append([a/n for a in v])
Z=[[c[i] for c in cols] for i in range(len(X))]
def ev(b,h=True):
    f=mpf(0);g=[mpf(0)]*P;H=[[mpf(0)]*P for _ in range(P)]
    for z,yi in zip(Z,y):
        e=[mpf(0)]+[sum(z[j]*b[k*p+j] for j in range(p)) for k in range(K-1)];m=max(e);q=[exp(v-m) for v in e];s=sum(q);q=[v/s for v in q];f-=log(q[yi])
        if not h: continue
        for k in range(1,K):
            r=q[k]-(yi==k)
            for j in range(p): g[(k-1)*p+j]+=r*z[j]
            for l in range(1,k+1):
                c=(q[k] if k==l else 0)-q[k]*q[l]
                for j in range(p):
                    for i in range(p):
                        H[(k-1)*p+j][(l-1)*p+i]+=c*z[j]*z[i]
                        if l<k: H[(l-1)*p+i][(k-1)*p+j]+=c*z[j]*z[i]
    return f,g,H
b=[mpf(0)]*P;f,g,H=ev(b)
for it in range(45):
    s=solve(H,[-v for v in g]);t=mpf(1)
    while True:
        nb=[u+t*w for u,w in zip(b,s)];nf=ev(nb,False)[0]
        if nf<=f: break
        t/=2
    d=f-nf;b=nb;f,g,H=ev(b)
    if d<mpf(10)**-9: break
print(sys.argv[1].split("/")[-1],"exact dev","%.9f"%(2*f),"iter",it)
