import json
exec(open("/private/tmp/claude-501/s/660623881302/scratchpad/night/rma.py").read().split('fit("two"')[0])
mp.dps=40
def scan(yi,vi,Xm,meth):
    y=matrix([mpf(repr(v)) for v in yi]);v=[mpf(repr(a)) for a in vi];k=len(v);X=matrix(Xm)
    def ll(t):
        W=[1/(a+t) for a in v];A=matrix(X.cols,X.cols)
        for i in range(k):
            for a in range(X.cols):
                for b in range(X.cols):A[a,b]+=W[i]*X[i,a]*X[i,b]
        c=matrix(X.cols,1)
        for i in range(k):
            for a in range(X.cols):c[a]+=W[i]*X[i,a]*y[i]
        b=lu_solve(A,c);r=y-X*b;q=-sum(log(a+t) for a in v)/2-sum(W[i]*r[i]**2 for i in range(k))/2
        if meth=="REML":q-=log(det(A))/2
        return q,b,A
    g=lambda t:diff(lambda s:ll(s)[0],t)
    grid=[mpf(0)]+[mpf(10)**(mpf(e)/8) for e in range(-56,17)];L=[ll(t)[0] for t in grid];out=[]
    for i in range(len(grid)):
        if (i==0 or L[i]>L[i-1]) and (i==len(grid)-1 or L[i]>L[i+1]):
            t=grid[i]
            if i>0:
                lo,hi=grid[i-1],grid[i+1]
                for _ in range(90):
                    a=lo+(hi-lo)*mpf("0.382");b=lo+(hi-lo)*mpf("0.618")
                    if ll(a)[0]>ll(b)[0]:hi=b
                    else:lo=a
                t=(lo+hi)/2
            l,b,A=ll(t);V=inverse(A);out.append((nstr(t,10),nstr(l,14),"b",nstr(b[0],10),"z",[nstr(b[j]/sqrt(V[j,j]),10) for j in range(X.cols)]))
    print(meth,"local maxima (tau2, loglik):");[print("  ",o) for o in out]
yi=[-.257,.637,-1.25,.247,.253,.278,.265,.213,-.215,.332];vi=[.1219,.113,1.013,.1127,.0667,.1967,.0665,.0512,.0497,.0043]
scan(yi,vi,[[1]]*10,"ML")
c=json.load(open("/private/tmp/claude-501/s/660623881302/scratchpad/night/rma694.json"));d=c["frames"]["d"];print(c["args"],list(d))
if not c["args"].get("mods") and not c["args"].get("terms"): scan(d["yi"],d["vi"],[[1]]*len(d["yi"]),"REML")
g=d["g"];lv=sorted(set(map(str,g)));print(lv);scan(d["yi"],d["vi"],[[1]+[int(str(a)==q) for q in lv[1:]] for a in g],"REML")
