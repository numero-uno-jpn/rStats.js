import json,sys
from mpmath import mp,mpf,matrix,lu_solve
mp.dps=60; K=mpf("0.333")
def one(c):
    xf=[mpf(v) for v in c["x"]]; mn,r=xf[0],xf[-1]-xf[0]; x=[(v-mn)/r for v in xf]; z=[mpf(v) for v in c["z"]]; n=len(x); m=n-2; h=[b-a for a,b in zip(x,x[1:])]; l=mpf(c["lambda"])
    P,R,Q=matrix(n,n),matrix(m,n),matrix(n,m)
    for i,v in enumerate(h): P[i,i]+=K*v;P[i+1,i+1]+=K*v;P[i,i+1]=P[i+1,i]=(1-2*K)*v/2
    for j in range(m): Q[j,j]=1/h[j];Q[j+1,j]=-1/h[j]-1/h[j+1];Q[j+2,j]=1/h[j+1];R[j,j]=h[j]/6;R[j,j+1]=(h[j]+h[j+1])/3;R[j,j+2]=h[j+1]/6
    # f -> penalty matrix T = Q (R P^-1 R')^-1 Q'; S = (I + l T)^-1
    T=Q*((R*(P**-1)*R.T)**-1)*Q.T; I=mp.eye(n); H=(I+l*T)**-1; f=H*matrix(z); left=n-sum(H[i,i] for i in range(n)); res=[z[i]-f[i] for i in range(n)]; g=sum(v*v for v in res)/n/(left/n)**2
    def e(s): return None if s is None else (float(max(abs(mpf(v)-f[i]) for i,v in enumerate(s["y"]))),float(abs(mpf(s["gcv"])/g-1)))
    import math
    return (c["near"],round(math.log10(left)),e(c["a"]),e(c["b"]))
if __name__=="__main__":
    from multiprocessing import Pool; D={}
    for k,b,a,n in Pool(6).imap_unordered(one,json.load(open(sys.argv[1]))): D.setdefault((k,b),[]).append((a,n))
    for k in sorted(D):
        A=[v[0] for v in D[k] if v[0]]; N=[v[1] for v in D[k]]
        print("near-ties" if k[0] else "plain","n-df~1e%d"%k[1],len(N),"old f %.0e gcv %.0e"%(max(v[0] for v in A),max(v[1] for v in A)) if A else "old error","errors",len(N)-len(A),"| new f %.0e gcv %.0e"%(max(v[0] for v in N),max(v[1] for v in N)))
