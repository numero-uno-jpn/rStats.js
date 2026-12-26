# M-estimation of (propensity logit, weighted means) with 40 digits: V = A^-1 B A^-T, A by the analytic Jacobian
from mpmath import mp,mpf,matrix,exp,sqrt,mpf
mp.dps=40
tr=[1,0,1,0,0,1,0,0,1,0,1,0]; age=[52,40,61,58,33,47,50,45,39,55,49,36]; sm=[1,0,1,1,0,0,1,0,1,0,0,0]
Y=[128,131,135,142,120,126,137,130,119,133,125,129]; n=12
Z=[[mpf(1),mpf(a),mpf(s)] for a,s in zip(age,sm)]
g=matrix(3,1)
def p_(g): return [1/(1+exp(-sum(g[k]*z[k] for k in range(3)))) for z in Z]
for _ in range(60):
    p=p_(g); U=matrix(3,1); H=matrix(3,3)
    for i in range(n):
        for a in range(3):
            U[a]+=(tr[i]-p[i])*Z[i][a]
            for b in range(3): H[a,b]+=p[i]*(1-p[i])*Z[i][a]*Z[i][b]
    g+=mp.lu_solve(H,U)
p=p_(g); w=[1/p[i] if tr[i] else 1/(1-p[i]) for i in range(n)]
X=[[mpf(1),mpf(t)] for t in tr]
XX=matrix(2,2); XY=matrix(2,1)
for i in range(n):
    for a in range(2):
        XY[a]+=w[i]*X[i][a]*Y[i]
        for b in range(2): XX[a,b]+=w[i]*X[i][a]*X[i][b]
b=mp.lu_solve(XX,XY)
# d w / d g = -(1-p)/p z for treated, p/(1-p) z for controls
A=matrix(5,5); B=matrix(5,5)
for i in range(n):
    r=Y[i]-b[0]-b[1]*tr[i]; dw=-(1-p[i])/p[i] if tr[i] else p[i]/(1-p[i])
    psi=[(tr[i]-p[i])*z for z in Z[i]]+[w[i]*r*x for x in X[i]]
    for a in range(5):
        for c in range(5): B[a,c]+=psi[a]*psi[c]
    for a in range(3):
        for c in range(3): A[a,c]+=-p[i]*(1-p[i])*Z[i][a]*Z[i][c]
    for a in range(2):
        for c in range(3): A[3+a,c]+=dw*Z[i][c]*r*X[i][a]
        for c in range(2): A[3+a,3+c]+=-w[i]*X[i][a]*X[i][c]
V=A**-1*B*(A**-1).T
print("exact",[mp.nstr(sqrt(V[k,k]),17) for k in(3,4)],[mp.nstr(v,17) for v in b])
