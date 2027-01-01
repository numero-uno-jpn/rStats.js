import json,re,glob,os
from decimal import Decimal as Dm,getcontext
getcontext().prec=40
getcontext().Emin=-10**9
getcontext().Emax=10**9
class M:
    mpf=staticmethod(lambda v:Dm(str(v)))
    sqrt=staticmethod(lambda v:Dm(v).sqrt())
    exp=staticmethod(lambda v:v.exp())
    log1p=staticmethod(lambda v:(1+v).ln() if v>Dm('1e-30') else v)
    nstr=staticmethod(lambda v,k:'%.8g'%float(v))
    @staticmethod
    def matrix(a,b):
        return {}
    @staticmethod
    def lu_solve(H,G):
        m=len(G);a=[[H[i,j] for j in range(m)]+[G[i]] for i in range(m)]
        for j in range(m):
            for l in range(j+1,m):
                f=a[l][j]/a[j][j]
                for k in range(j,m+1): a[l][k]-=f*a[j][k]
        x=[Dm(0)]*m
        for j in reversed(range(m)): x[j]=(a[j][m]-sum(a[j][k]*x[k] for k in range(j+1,m)))/a[j][j]
        return x
mp=M
T=os.environ['T']
def prof(d,j,b):
    g=sorted(set(d['g']));n=len(d['y'])
    X=[[1,d['x1'][i],d['x2'][i]]+[int(d['g'][i]==l) for l in g[1:]] for i in range(n)]
    X=[[mp.mpf(str(v)) for v in r] for r in X]
    o=[k for k in range(6) if k!=j] if j is not None else list(range(6))
    # orthonormal basis
    Q=[]
    for c in o:
        v=[r[c] for r in X]
        for q in Q:
            t=sum(a*e for a,e in zip(q,v));v=[e-t*a for a,e in zip(q,v)]
        s=mp.sqrt(sum(e*e for e in v));Q.append([e/s for e in v])
    off=[r[j]*b if j is not None else mp.mpf(0) for r in X];m=len(Q)
    # start: offset projected out
    th=[-sum(a*e for a,e in zip(q,off)) for q in Q]
    def dev(th):
        eta=[off[i]+sum(Q[k][i]*th[k] for k in range(m)) for i in range(n)]
        return eta,2*sum(mp.log1p(mp.exp(-e if y else e)) for e,y in zip(eta,d['y']))
    eta,D=dev(th);lam=mp.mpf('1e-3');still=0
    for it in range(600):
        mu=[1/(1+mp.exp(-e)) for e in eta];W=[u*(1-u) for u in mu]
        H=mp.matrix(m,m);G=mp.matrix(m,1)
        for a in range(m):
            G[a]=sum(Q[a][i]*(d['y'][i]-mu[i]) for i in range(n))
            for c in range(m): H[a,c]=sum(Q[a][i]*Q[c][i]*W[i] for i in range(n))+(lam if a==c else 0)
        s=mp.lu_solve(H,G);t2=[th[k]+s[k] for k in range(m)];e2,D2=dev(t2)
        if D2<=D:
            still=still+1 if D-D2<mp.mpf('1e-9') else 0
            th,eta,D=t2,e2,D2;lam/=8
        else: lam*=4
        if still>4: break
    return D

d=dict(x1=[42.4,66.5,59.6,54.1,52.1,42.1,43.6,44.3,68.5,11.1,64.9,45.9,48.1,66.8,40.8,43.6,47.1],x2=[159,327,335,291,276,103,191,227,346,56,281,268,216,273,228,165,239],g=["low"]*5+["control"]*3+["high"]*4+["mid"]*5,y=[0,1,1,0,1,1,1,1,0,0,1,0,1,1,0,1,1])
D0=prof(d,None,0);print('z at -200.672528426 (2.5758293):',mp.nstr(mp.sqrt(prof(d,0,mp.mpf('-200.672528426'))-D0),8))
