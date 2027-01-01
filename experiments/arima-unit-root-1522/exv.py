import json,os
from decimal import Decimal as mpf,getcontext
getcontext().prec=60
pi=mpf("3.14159265358979323846264338327950288419716939937510582")
log=lambda v:v.ln()
def matrix(n,m): return [[mpf(0)]*m for _ in range(n)]
def lu_solve(A,b):
    n=len(b);A=[r[:]+[b[i]] for i,r in enumerate(A)]
    for k in range(n):
        t=max(range(k,n),key=lambda i:abs(A[i][k]));A[k],A[t]=A[t],A[k]
        for i in range(k+1,n):
            f=A[i][k]/A[k][k]
            for j in range(k,n+1): A[i][j]-=f*A[k][j]
    x=[mpf(0)]*n
    for k in reversed(range(n)): x[k]=(A[k][n]-sum(A[k][j]*x[j] for j in range(k+1,n)))/A[k][k]
    return x
def cholesky(V):
    n=len(V);L=matrix(n,n)
    for i in range(n):
        for j in range(i+1):
            s=V[i][j]-sum(L[i][k]*L[j][k] for k in range(j))
            if i==j: L[i][i]=s.sqrt()
            else: L[i][j]=s/L[j][j]
    return L
def loglik(y,phi,theta):
    p,q=len(phi),len(theta);th=[mpf(1)]+theta;m=max(p,q)
    psi=[mpf(1)]
    for j in range(1,q+1): psi.append(th[j]+sum(phi[i]*psi[j-1-i] for i in range(min(p,j))))
    rhs=[sum(th[j]*psi[j-k] for j in range(k,q+1)) if k<=q else mpf(0) for k in range(m+1)]
    A=matrix(m+1,m+1);b=[mpf(0)]*(m+1)
    for k in range(m+1):
        A[k][k]+=1;b[k]=rhs[k]
        for i in range(p): A[k][abs(k-1-i)]-=phi[i]
    g=list(lu_solve(A,b));n=len(y)
    while len(g)<n: k=len(g);g.append(sum(phi[i]*g[k-1-i] for i in range(p)))
    idx=[i for i in range(n) if y[i] is not None];N=len(idx)
    V=matrix(N,N)
    for a in range(N):
        for c in range(N): V[a][c]=g[abs(idx[a]-idx[c])]
    L=cholesky(V);z=[];ld=mpf(0)
    for a in range(N):
        z.append((mpf(y[idx[a]])-sum(L[a][c]*z[c] for c in range(a)))/L[a][a]);ld+=2*log(L[a][a])
    s=sum(v*v for v in z)/N
    return -(N*log(2*pi*s)+ld+N)/2
def diffed(y,o):
    a=o["args"];S=a.get("seasonal") or {"order":[0,0,0],"period":1};y=[None if v is None else mpf(v) for v in y]
    for lag,k in ((1,a["order"][1]),(S["period"],S["order"][1])):
        for _ in range(k): y=[None if y[i] is None or y[i-lag] is None else y[i]-y[i-lag] for i in range(lag,len(y))]
    return y
for o in json.load(open(os.environ["T"]+"/iss/pts-v.json")):
    print(o["id"])
    for nm,l,c in o["pts"]:
        c=[mpf(v) for v in c];p,dd,q=o["args"]["order"];phi=c[:p];th=c[p:p+q]
        S=o["args"].get("seasonal")
        if S and S["order"][2] or S and S["order"][0]:
            s=S["period"];P=S["order"][0];sP=c[p+q] if P else mpf(0);sm=c[p+q+P] if S["order"][2] else mpf(0);full=[mpf(1)]+th+[mpf(0)]*(s)
            base=[mpf(1)]+th
            for i,v in enumerate(base): full[i+s]+=sm*v
            th=full[1:]
            if P:
                base=[mpf(1)]+[-v for v in phi];f2=base+[mpf(0)]*s
                for i,v in enumerate(base): f2[i+s]-=sP*v
                phi=[-v for v in f2[1:]]
        print("  ",nm,"reported",round(l,4),"exact",round(float(loglik(diffed(o["y"],o),phi,th)),4),"1-sum(ar)","%.3g"%float(1-sum(phi)))
