import json, numpy as np, sys
from scipy.optimize import minimize
c=json.load(open(sys.argv[1]))  # python3 lmer-beside-singular.py lmer-beside-singular.json; d=c['frames']['d']; w=None
y=np.array(d['y'],float); x=np.array(d['x1'],float); lv=sorted(set(d['g'])); ids=sorted(set(d['id'])); n=len(y)
print('n',n,'ids',len(ids),'g',lv)
def setup(shift):
    X=np.column_stack([np.ones(n),x-shift]+[np.array([v==l for v in d['g']],float) for l in lv[1:]])
    Z=np.zeros((n,2*len(ids)))
    for i,v in enumerate(d['id']): k=ids.index(v); Z[i,2*k]=1; Z[i,2*k+1]=x[i]
    return X,Z
X,Z=setup(x.mean())
def crit(t):
    L=np.array([[t[0],0],[t[1],t[2]]]); ZL=Z@np.kron(np.eye(len(ids)),L); V=np.eye(n)+ZL@ZL.T
    C=np.linalg.cholesky(V); A=np.linalg.solve(C,X); b=np.linalg.solve(C,y); Q,R=np.linalg.qr(A); r=b-Q@(Q.T@b); p=X.shape[1]
    return 2*np.log(np.diag(C)).sum()+2*np.log(abs(np.diag(R))).sum()+(n-p)*(1+np.log(2*np.pi*(r@r)/(n-p)))
js=[0.0036262860317589833,0.010595155988217747,0.003892254166026311]; r=[0.1294386962,-0.0046419516,0.0114166958]
print('logLik at rStats.js',-crit(js)/2,'at R',-crit(r)/2)
best=[]
rng=np.random.default_rng(1)
for s in [js,r,[1,0,1],[0,.01,.01],[0,.0113,0]]+[list(rng.uniform([0,-.05,0],[1,.05,.05])) for _ in range(25)]:
    t=np.array(s)
    for _ in range(3): o=minimize(crit,t,method='Nelder-Mead',options=dict(xatol=1e-10,fatol=1e-13,maxiter=6000,maxfev=6000,initial_simplex=np.array([t]+[t+e for e in np.diag([.05,.005,.005])]))); t=o.x
    best.append((round(-o.fun/2,7),[round(abs(v) if i!=1 else v,5) for i,v in enumerate(o.x)]))
import collections
for k,v in collections.Counter((b[0]) for b in best).most_common(8): print('local maximum',k,'reached',v,'times',[b[1] for b in best if b[0]==k][0])
g=[(crit(np.array(js)+e)-crit(np.array(js)-e))/2e-6 for e in np.diag([1e-6]*3)]; print('gradient at rStats.js',g)
h=np.diag([2e-4,1e-4,1e-4]); J=np.array(js); H=np.array([[(crit(J+a+b)-crit(J+a-b)-crit(J-a+b)+crit(J-a-b))/(4*a.sum()*b.sum()) for b in h] for a in h]); print('Hessian eigenvalues at rStats.js',np.linalg.eigh(H))
# the two points on the scale of the sd of the effect at the mean of x and of the slope times the sd of x
m,sx=x.mean(),x.std()
for nm,t in(('js',js),('R',r)):
    L=np.array([[t[0],0],[t[1],t[2]]]); A=np.array([[1,m],[0,sx]]); G=A@L@L.T@A.T; print(nm,'norm. covariance',G.round(5).tolist(),'chol',np.linalg.cholesky(G+1e-15*np.eye(2)).round(5).tolist())
