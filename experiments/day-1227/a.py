from mpmath import *
mp.dps=50
F=mpf
def Pm(v,X,t):
    k=len(v);W=diag([1/(a+t) for a in v]);A=X.T*W*X
    return W-W*X*(A**-1)*X.T*W
def rma(y,v,X,name,ci=None):
    y=matrix([F(a) for a in y]);v=[F(a) for a in v];X=matrix(X);k=len(v);p=X.cols
    q=lambda t:(y.T*Pm(v,X,t)*y)[0]
    s=max(v)
    def bis(f,lo,hi):
        for _ in range(160):
            m=(lo+hi)/2
            if (f(lo)>0)==(f(m)>0): lo=m
            else: hi=m
        return lo
    grid=[F(0)]+[s*F(10)**(F(j)/8) for j in range(-48,49)]
    def roots(f):
        fs=[f(g) for g in grid]
        return [bis(f,grid[i],grid[i+1]) for i in range(len(grid)-1) if (fs[i]>0)!=(fs[i+1]>0)]
    sc=lambda t:(lambda P:(y.T*P*P*y)[0]-sum(P[i,i] for i in range(k)))(Pm(v,X,t))
    print(name,"PM/EB",[nstr(r,12) for r in roots(lambda t:q(t)-(k-p))],"REML",[nstr(r,12) for r in roots(sc)])
    for r in roots(lambda t:q(t)-(k-p))[:1]+roots(sc)[:1]:
        C=(X.T*diag([1/(a+r) for a in v])*X)**-1; print("   se",[nstr(sqrt(C[i,i]),12) for i in range(p)])
    for lev in ci or []:
        qq=lambda pr:findroot(lambda z:gammainc(F(k-p)/2,0,z/2,regularized=True)-pr,(F(10)**-8,F(20)),solver='anderson',tol=1e-25,verify=False)
        a=(1-F(lev))/2; z=2*erfinv(a)**2 if k-p==1 else qq(a) # chi2_1 quantile
        print("   chi2 low",nstr(z,12),"hi tau2",[nstr(r,14) for r in roots(lambda t:q(t)-z)])
D=lambda g:[[1,1 if a else 0] for a in g]
x1=['3.6','4.6','0.2','5.2']
rma(['-0.009','0.7','-0.1','-7.7'],['0.15','0.19','0.11','14'],[[1,F(x),g] for x,g in zip(x1,[0,1,1,0])],"PM",['0.95'])
rma(['0.0000036','0.0000067','0.000003','-0.0000088','0.0000049'],['3.5e-11','3.5e-11','6e-14','6e-14','2.9e-11'],D([0,1,1,1,1]),"EB")
x=[3.9,10,4.5,7.4,1.2,4.7,1.6,5,5.3,5.8,3.9,2.7,4.7,2.6,8.6,7.8,6.6,5]
y="0.0000064,0.0000046,0.0000074,0.0000048,0.0000012,0.0000061,9.9e-7,0.000003,0.0000039,-3.1e-7,0.0000042,0.0000054,0.0000041,-2.1e-7,0.0000018,0.0000039,0.0000025,0.0000039".split(",")
v="2.4e-12,6.1e-12,1.6e-11,1.8e-11,1.6e-11,3.1e-11,1.4e-11,2.7e-12,3.5e-11,7.4e-12,2.9e-12,4.8e-12,1.7e-11,4.8e-12,1.7e-12,2.2e-12,1e-11,2.5e-12".split(",")
rma(y,v,[[1,F(str(a))] for a in x],"REML18")
# conditional MLE of the common odds ratio: E[S] = s, summed per stratum
import math
n=[540,780,230,510,470,180,450,2300,1600,2400,200,1200,2200,2300,670,2500,1200,720,1600,1400]
S=[]
for i in range(5):
    a,b,c,d=n[4*i:4*i+4]; m=a+b; nn=c+d; t=a+c
    lo=max(0,t-nn);hi=min(m,t)
    lg=[math.lgamma(m+1)-math.lgamma(u+1)-math.lgamma(m-u+1)+math.lgamma(nn+1)-math.lgamma(t-u+1)-math.lgamma(nn-t+u+1) for u in range(lo,hi+1)]
    S.append((a,lo,lg))
def E(th):
    r=0
    for a,lo,lg in S:
        w=[l+(lo+i)*th for i,l in enumerate(lg)];M=max(w);e=[math.exp(z-M) for z in w];r+=sum((lo+i)*z for i,z in enumerate(e))/sum(e)-a
    return r
l,h=0.0,3.0
for _ in range(60):
    m=(l+h)/2
    if E(m)<0:l=m
    else:h=m
print("MH conditional MLE",math.exp(l))
