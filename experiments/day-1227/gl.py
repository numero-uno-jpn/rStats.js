import json
from mpmath import *
mp.dps=60
for line in open("mg2.txt").read().split("\n")[1:4]:
    try: e=json.loads(line)
    except Exception: continue
    x=[mpf(repr(v)) for v in e[2]];y=[1 if c=="B" else 0 for c in e[3]]
    cols={"~ x":[1],"~ I(x^2)":[2],"~ x + I(x^2)":[1,2]}[e[1]]
    X=[[mpf(1)]+[v**p for p in cols] for v in x];p=len(X[0]);b=matrix(p,1)
    def dev(b):
        s=mpf(0)
        for r,t in zip(X,y):
            h=fsum(r[j]*b[j] for j in range(p));h=h if t else -h
            s+=2*(log(1+exp(-h)) if h>-10000 else -h)
        return s
    f=dev(b)
    for it in range(300):
        G=matrix(p,1);H=matrix(p,p)
        for r,t in zip(X,y):
            h=fsum(r[j]*b[j] for j in range(p));q=1/(1+exp(-h)) if h>-100000 else mpf(0)
            for j in range(p):
                G[j]+=(t-q)*r[j]
                for k in range(p):H[j,k]+=q*(1-q)*r[j]*r[k]
        d=lu_solve(H,G);s=mpf(1)
        while dev(b+s*d)>f and s>mpf(2)**-80:s/=2
        b+=s*d;n=dev(b)
        if abs(f-n)<mpf(10)**-30:break
        f=n
    print("exact deviance",nstr(n,12),"iterations",it,"multinom",e[4],"glm",e[5])
