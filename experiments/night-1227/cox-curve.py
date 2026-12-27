import json
from mpmath import mp,mpf,exp,log,nstr
mp.dps=50
d=json.load(open("/private/tmp/claude-501/s/660623881302/scratchpad/night/cox3416.json"))["frames"]["d"]
T=[mpf(repr(t)) for t in d["time"]];S=d["status"];X=[mpf(repr(x)) for x in d["x1"]]
ev=sorted(set(t for t,s in zip(T,S) if s))
def ug(b):
    U=I=L=mpf(0)
    for t in ev:
        R=[i for i in range(len(T)) if T[i]>=t];D=[i for i in R if T[i]==t and S[i]];m=len(D)
        sh=mpf(0);a=[exp(b*X[i]) for i in R];s0=sum(a);s1=sum(w*X[i] for w,i in zip(a,R));s2=sum(w*X[i]**2 for w,i in zip(a,R))
        e=[exp(b*X[i]) for i in D];e0=sum(e);e1=sum(w*X[i] for w,i in zip(e,D));e2=sum(w*X[i]**2 for w,i in zip(e,D))
        for k in range(m):
            f=mpf(k)/m;z=s0-f*e0;mu=(s1-f*e1)/z;L-=log(z);U-=mu;I+=(s2-f*e2)/z-mu**2
        U+=sum(X[i] for i in D);L+=b*sum(X[i] for i in D)
    return L,U,I
lo,hi=mpf("-3"),mpf("3")
while hi-lo>mpf(10)**-40:
    m=(lo+hi)/2
    if ug(m)[1]>0:lo=m
    else:hi=m
b=(lo+hi)/2;print("beta",nstr(b,15),"loglik",nstr(ug(b)[0],15),"se",nstr(1/ug(b)[2]**.5,12))
def curve(b,x0,out):
    H=mpf(0);res=[]
    for t in ev:
        R=[i for i in range(len(T)) if T[i]>=t];D=[i for i in R if T[i]==t and S[i]];m=len(D);s0=sum(exp(b*(X[i]-x0)) for i in R);e0=sum(exp(b*(X[i]-x0)) for i in D)
        for k in range(m):H+=1/(s0-mpf(k)/m*e0)
        res.append(exp(-H))
    return res
c=curve(b,mpf("2.5"),0);print([nstr(v,10) for v in c[:6]])
