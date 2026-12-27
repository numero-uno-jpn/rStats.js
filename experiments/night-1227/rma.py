from mpmath import *
mp.dps=60
D=lambda a:[mpf(repr(v)) for v in a]
def P(vi,X,t):
    k=len(vi);p=X.cols;W=diag([1/(v+t) for v in vi]);return W-W*X*inverse(X.T*W*X)*X.T*W
def fit(name,yi,vi,mods,method,start=mpf("0.02")):
    yi=matrix(D(yi));vi=D(vi);k=len(vi);X=matrix(k,1+len(mods))
    for i in range(k):
        X[i,0]=1
        for j,m in enumerate(mods):X[i,j+1]=mpf(repr(m[i])) if isinstance(m[i],float) else mpf(m[i])
    def g(t):
        Q=P(vi,X,t)
        if method=="REML": return (yi.T*Q*Q*yi)[0]-sum(Q[i,i] for i in range(k))
        if method=="ML": return (yi.T*Q*Q*yi)[0]-sum(1/(v+t) for v in vi)
        if method=="EB": return (yi.T*Q*yi)[0]-(k-X.cols)
    t=mpf(0)
    if g(t)>0:
        hi=mpf(1)
        while g(hi)>0:hi*=2
        lo=mpf(0)
        for _ in range(190):
            m=(lo+hi)/2
            if g(m)>0:lo=m
            else:hi=m
        t=lo
    Q=P(vi,X,t);tr=sum((Q*Q)[i,i] for i in range(k))
    P0=P(vi,X,mpf(0));s2=(k-X.cols)/sum(P0[i,i] for i in range(k))
    W=diag([1/(v+t) for v in vi]);V=inverse(X.T*W*X);b=V*X.T*W*yi
    print(name,method,"tau2",nstr(t,12),"se(1/2 tr PP)",nstr(sqrt(2/tr),12),"se ML",nstr(sqrt(2/sum((1/(v+t))**2 for v in vi)),12),"I2",nstr(100*t/(t+s2),12),"b",[nstr(v,10) for v in b],"z",[nstr(b[i]/sqrt(V[i,i]),10) for i in range(X.cols)])
fit("two",[1.3,6.4],[.0001,54000.],[],"REML")
fit("170020084",[.3,1.3,0,.4],[.000001,1.8,.48,.04],[[4.5,5,5.1,3.9],[0,0,1,1]],"REML")
fit("ML",[-.257,.637,-1.25,.247,.253,.278,.265,.213,-.215,.332],[.1219,.113,1.013,.1127,.0667,.1967,.0665,.0512,.0497,.0043],[],"ML")
fit("EB",[0,.4,0,.1,-.2,.2,-.2,.3,.4,.5,.6,.1,.2,.7,.3,.1,.2,.4,.2,-.1,.3,.5],[.61,.05,.2,.01,1.6,.42,.23,.05,.01,.08,.03,.37,.08,2.1,.14,.09,.2,.0001,1.7,.09,.24,.0001],[[8.1,6.2,4.7,5.9,1.9,.3,3,5.8,4.2,4.4,6.5,4.8,.8,3.8,8.3,7.4,6,7.5,2.6,3.5,2.8,5.3],[int(c=="B") for c in "AAABABBAABBBAAAAABBBAB"]],"EB")
