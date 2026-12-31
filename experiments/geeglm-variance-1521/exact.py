import json,sys
from decimal import Decimal as D,getcontext
getcontext().prec=70
def inv(A):
    n=len(A);M=[r[:]+[D(int(i==j)) for j in range(n)] for i,r in enumerate(A)]
    for c in range(n):
        p=max(range(c,n),key=lambda r:abs(M[r][c]));M[c],M[p]=M[p],M[c];q=M[c][c];M[c]=[v/q for v in M[c]]
        for r in range(n):
            if r!=c and M[r][c]!=0:
                f=M[r][c];M[r]=[a-f*b for a,b in zip(M[r],M[c])]
    return [r[n:] for r in M]
for line in sys.stdin:
    c=json.loads(line);X=[[D(v) for v in r] for r in c['x']];p=len(X[0]);b=[D(v) for v in c['beta']]
    fam=c['fam'];A=[[D(0)]*p for _ in range(p)];U=[];cl={}
    for i,g in enumerate(c['ids']): cl.setdefault(g,[]).append(i)
    for g in cl.values():
        n=len(g);mu=[];dm=[];sv=[]
        for i in g:
            e=sum(x*q for x,q in zip(X[i],b))+D(c['o'][i])
            if fam=='gaussian': m,d,v=e,D(1),D(1)
            elif fam=='poisson': m=e.exp();d=v=m
            elif fam=='binomial':
                h=e.exp();m=h/(1+h);d=v=h/(1+h)**2
            else: raise SystemExit('family '+fam)
            mu.append(m);dm.append(d);sv.append((D(c['w'][i])/v).sqrt())
        a=D(c['alpha'][0]) if c['alpha'] else D(0)
        R=[[D(1) if j==k else (a if c['corstr']=='exchangeable' else a**abs(int(c['waves'][g[j]])-int(c['waves'][g[k]])) if c['corstr']=='ar1' else D(0)) for k in range(n)] for j in range(n)]
        Ri=inv(R) if c['corstr']!='independence' else R
        Z=[[X[g[j]][q]*dm[j]*sv[j] for q in range(p)] for j in range(n)];r=[(D(c['y'][g[j]])-mu[j])*sv[j] for j in range(n)]
        T=[[sum(Ri[j][k]*Z[k][q] for k in range(n) if Ri[j][k]!=0) for q in range(p)] for j in range(n)]
        for q in range(p):
            for t in range(p): A[q][t]+=sum(T[j][q]*Z[j][t] for j in range(n))
        U.append([sum(T[j][q]*r[j] for j in range(n)) for q in range(p)])
    I=inv(A);se=[]
    for q in range(p): se.append(float(sum(sum(I[q][t]*u[t] for t in range(p))**2 for u in U).sqrt()))
    print('#%s %s %s link %s conv %s alpha %s'%(c['s'],fam,c['corstr'],c['link'],c['conv'],c['alpha'][:1]))
    for n,o,w,e in zip(c['names'],c['old'],c['now'],se): print('   %-16s old %-12s now %-12s exact %.7g'%(n[:16],'NaN' if o is None else '%.7g'%o,'NaN' if w is None else '%.7g'%w,e))
