import json,sys
exec(open("/private/tmp/claude-501/s/660623881302/scratchpad/night/rma.py").read().split('fit("two"')[0])
mp.dps=70
F=mpf; w={"old":[0,0,0],"now":[0,0,0]};bad=[]
C=json.load(open("/private/tmp/claude-501/s/660623881302/scratchpad/night/rmaex.json"))
for c in C:
    vi=[F(repr(v)) for v in c["vi"]];k=len(vi);X=matrix(k,2 if c.get("mods") else 1)
    for i in range(k):
        X[i,0]=1
        if c.get("mods"):X[i,1]=F(repr(c["mods"][i][0]))
    y=matrix([F(repr(v)) for v in c["yi"]])
    for q in ("old","now"):
        t,se,i2=[F(v) if v not in("NaN","undefined","null") else F("nan") for v in c[q]]
        Q=P(vi,X,t)
        if c["method"]=="REML":
            true=sqrt(2/sum((Q*Q)[i,i] for i in range(k)))
            score=((y.T*Q*Q*y)[0]-sum(Q[i,i] for i in range(k)))*true**2/2 # Newton step still to go, in tau2 (the information is tr P^2 / 2)
            off=(score if t>0 else max(score,0))/true
        else:
            P0=P(vi,X,F(0));V=diag([v+t for v in vi]);true=sqrt(2*sum((P0*V*P0*V)[i,i] for i in range(k)))/sum(P0[i,i] for i in range(k))
            est=max(F(0),((y.T*P0*y)[0]-(k-X.cols))/sum(P0[i,i] for i in range(k)));off=(t-est)/true
        e=abs(se/true-1) if not isnan(se) else F("inf")
        if e>1e-6:w[q][0]+=1
        if abs(off)>1e-4:w[q][1]+=1
        w[q][2]=max(w[q][2],e)
        if q=="now" and (e>1e-6 or abs(off)>1e-4):bad.append((c["method"],nstr(e,3),nstr(off,3),c))
print(len(C),{q:(v[0],v[1],nstr(v[2],3)) for q,v in w.items()},"(se wrong, estimate off, worst se)")
bad.sort(key=lambda b:-abs(mpf(b[2])))
for b in bad[:4]:print(b[0],b[1],b[2],json.dumps({k:b[3][k] for k in("yi","vi","mods","now","old","w") if k in b[3]})[:500])
