import os
from fractions import Fraction as Q
for b in open(os.environ["T"]+"/inf5.out").read().split("## ")[1:]:
    L=b.splitlines();print("##",L[0])
    M=next(l for l in L if l.startswith("MM")).split()[1:];p,n=int(M[0]),int(M[1]);X=[[Q(float(v)) for v in M[2+i*p:2+(i+1)*p]] for i in range(n)]
    y=[Q(float(v)) for v in next(l for l in L if l.startswith("YY")).split()[1:]];w=[Q(float(v)) for v in next(l for l in L if l.startswith("WW")).split()[1:]]
    A=[[sum(k*r[i]*r[j] for k,r in zip(w,X)) for j in range(p)]+[Q(i==j) for j in range(p)] for i in range(p)]
    for i in range(p):
        k=next((k for k in range(i,p) if A[k][i]!=0),None)
        if k is None: print("exactly singular",i);break
        A[i],A[k]=A[k],A[i];d=A[i][i];A[i]=[a/d for a in A[i]]
        for k in range(p):
            if k!=i and A[k][i]!=0:
                f=A[k][i];A[k]=[a-f*c for a,c in zip(A[k],A[i])]
    else:
        I=[r[p:] for r in A];c=[sum(k*r[i]*v for k,r,v in zip(w,X,y)) for i in range(p)];B=[sum(I[i][j]*c[j] for j in range(p)) for i in range(p)]
        e=[v-sum(a*q for a,q in zip(r,B)) for r,v in zip(X,y)];s2=sum(k*v*v for k,v in zip(w,e))/(n-p)
        for l in L:
            if l.startswith("row"):
                i=int(l.split()[1])-1;h=w[i]*sum(X[i][a]*I[a][q]*X[i][q] for a in range(p) for q in range(p))
                print("  R    ",l);print("  exact row",i+1,"1-h",float(1-h),"cook",float(w[i]*e[i]**2/(p*s2)*h/(1-h)**2) if h!=1 else "undefined")
