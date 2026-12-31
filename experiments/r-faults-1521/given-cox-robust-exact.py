import json
from decimal import Decimal as D, getcontext
getcontext().prec=60
j=json.load(open('given-cox-robust.json')); d=j['d']; n=len(d['x1'])
X=[[D(repr(d['x1'][i])),D(1 if d['g'][i]=='low' else 0)] for i in range(n)]; w=[D(repr(v)) for v in d['w']]; t=d['time']; s=d['status']
def inv(A):
    a,b,c,e=A[0][0],A[0][1],A[1][0],A[1][1]; k=a*e-b*c; return [[e/k,-b/k],[-c/k,a/k]]
def ev(b):
    r=[(X[i][0]*b[0]+X[i][1]*b[1]).exp() for i in range(n)]; U=[D(0)]*2; I=[[D(0)]*2 for _ in 'ab']; L=[[D(0)]*2 for _ in range(n)]
    for T in sorted({t[i] for i in range(n) if s[i]==1}):
        risk=[i for i in range(n) if t[i]>=T]; dead=[i for i in risk if t[i]==T and s[i]==1]; m=len(dead); wb=sum(w[i] for i in dead)/m
        for i in dead:
            for p in (0,1): U[p]+=w[i]*X[i][p]
        for k in range(m):
            q=D(k)/m; c={i:(1-q if i in dead else D(1)) for i in risk}
            S0=sum(c[i]*w[i]*r[i] for i in risk); z=[sum(c[i]*w[i]*r[i]*X[i][p] for i in risk)/S0 for p in (0,1)]
            for p in (0,1):
                U[p]-=wb*z[p]
                for o in (0,1): I[p][o]+=wb*(sum(c[i]*w[i]*r[i]*X[i][p]*X[i][o] for i in risk)/S0-z[p]*z[o])
            for i in risk:
                for p in (0,1): L[i][p]-=(X[i][p]-z[p])*r[i]*c[i]*wb/S0
            for i in dead:
                for p in (0,1): L[i][p]+=(X[i][p]-z[p])/m
    return U,I,L
b=[D(repr(v)) for v in j['b']]
for _ in range(8):
    U,I,L=ev(b); V=inv(I); b=[b[p]+V[p][0]*U[0]+V[p][1]*U[1] for p in (0,1)]
U,I,L=ev(b); V=inv(I); M=[[D(0)]*2 for _ in 'ab']
for g in sorted(set(d['id'])):
    u=[sum(w[i]*L[i][p] for i in range(n) if d['id'][i]==g) for p in (0,1)]
    for p in (0,1):
        for o in (0,1): M[p][o]+=u[p]*u[o]
f=lambda A,B:[[sum(A[i][k]*B[k][l] for k in (0,1)) for l in (0,1)] for i in (0,1)]
Z=f(f(V,M),V)
print('coef',[float(v) for v in b],'score',[float(v) for v in U],'se',[float(V[p][p].sqrt()) for p in (0,1)],'robust',[float(Z[p][p].sqrt()) for p in (0,1)]); print('rStats robust',j['rse'])
