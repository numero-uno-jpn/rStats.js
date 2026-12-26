from mpmath import mp, mpf, matrix, log, exp, sqrt, eigsy, lu_solve, inverse, binomial, findroot
mp.dps=60
F=lambda a:[mpf(str(v)) for v in a]
# lda: svd^2 = eigenvalues of W^-1 B, W/(n-g), B/(g-1)
g="ABBCAA"; X=matrix([[*r] for r in zip(F([20000,20000,30000,20000,30000,30000]),F([129,145,143,149,149,163]),F([20129.41,20145.52,30143.18,20149.59,30147.88,30164.01]))])
n=6;p=3; L="ABC"
mu=[sum(X[i,j] for i in range(n))/n for j in range(p)]
W=matrix(p,p);B=matrix(p,p)
for l in L:
    I=[i for i in range(n) if g[i]==l]; m=[sum(X[i,j] for i in I)/len(I) for j in range(p)]
    for a in range(p):
        for b in range(p):
            W[a,b]+=sum((X[i,a]-m[a])*(X[i,b]-m[b]) for i in I); B[a,b]+=len(I)*(m[a]-mu[a])*(m[b]-mu[b])
C=mp.cholesky(W/(n-3)); Ci=inverse(C); E=eigsy(Ci*(B/2)*Ci.T,eigvals_only=True)
print("lda svd",[mp.nstr(sqrt(abs(e)),16) for e in E], "js .961138890,.183303245  R 1.0011617,.2958540")
# multinom information at the maximum
x=F([1000,.86,1.01,.57,.56,.64,.83,.9,.77,.81,1.02,.54,.92,.49,.63,1.05,.5,1.06,.52,1.13,.52,1.12,.91,.58,1.05])
y="BACCCABAACBBBCCACBBBCBBAC"
Z=[[mpf(1),v,v*v] for v in x]; b=matrix(6,1)
def step(b):
    G=matrix(6,1);H=matrix(6,6);ll=mpf(0)
    for z,c in zip(Z,y):
        e=[mpf(0)]+[sum(b[3*k+j]*z[j] for j in range(3)) for k in range(2)]; m=max(e); q=[exp(v-m) for v in e]; s=sum(q); P=[v/s for v in q]
        ll+=log(P["ABC".index(c)])
        for k in range(2):
            for j in range(3):
                G[3*k+j]+=((c=="BC"[k])-P[k+1])*z[j]
                for k2 in range(2):
                    for j2 in range(3): H[3*k+j,3*k2+j2]+=P[k+1]*((k==k2)-P[k2+1])*z[j]*z[j2]
    return ll,G,H
ll,G,H=step(b)
for it in range(200):
    d=lu_solve(H,G);t=mpf(1)
    while True:
        r=step(b+t*d)
        if r[0]>=ll or t<mpf(10)**-20: break
        t/=2
    b+=t*d; ll,G,H=r
    if mp.norm(t*d)<mpf(10)**-25: break
V=inverse(H); print("multinom it",it,"dev",mp.nstr(-2*ll,15),"b",[mp.nstr(v,8) for v in b],"se",[mp.nstr(sqrt(V[i,i]),9) for i in range(6)],"js 10.971,28.780,18.220 R 12.006,31.674,20.019")
# exact conditional MLE of the common odds ratio
xs=[467,1840,264,1750,601,808,1450,228,1550,2480,2320,488]; T=[]; mp.dps=40
for i in range(3):
    a,c,bb,d=xs[4*i:4*i+4]; m=a+bb; nn=c+d; t=a+c; T.append((a,m,nn,t))
from mpmath import loggamma
def mean(lo_,m,nn,t):
    ks=range(max(0,t-nn),min(t,m)+1); w=[loggamma(m+1)-loggamma(k+1)-loggamma(m-k+1)+loggamma(nn+1)-loggamma(t-k+1)-loggamma(nn-t+k+1)+k*lo_ for k in ks]; M=max(w); q=[exp(v-M) for v in w]; return sum(k*v for k,v in zip(ks,q))/sum(q)
mp.dps=22; tab=[]
for a,m,nn,t in T:
    ks=range(max(0,t-nn),min(t,m)+1); tab.append((a,ks,[-loggamma(k+1)-loggamma(m-k+1)-loggamma(t-k+1)-loggamma(nn-t+k+1) for k in ks]))
def f(lo_):
    s=0
    for a,ks,w in tab:
        u=[v+k*lo_ for k,v in zip(ks,w)];M=max(u);q=[exp(v-M) for v in u if v-M>-70];kk=[k for k,v in zip(ks,u) if v-M>-70]; s+=a-sum(k*v for k,v in zip(kk,q))/sum(q)
    return s
print("mantelhaen est",mp.nstr(exp(findroot(f,(log(mpf('.237')),log(mpf('.234'))),solver='secant',tol=1e-20)),14),"js .23698834 R .23421331")
