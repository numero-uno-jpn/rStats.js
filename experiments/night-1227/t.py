from mpmath import mp, mpf, matrix, lu_solve, log, exp, sqrt, inverse, nstr, erfc, diff
from fractions import Fraction as Q
mp.dps=50
D=lambda a:[mpf(repr(v)) if isinstance(v,float) else mpf(v) for v in a]
def newton(X,ts,st,w,dist,b):
    p=len(X[0]); n=len(X)
    def ll(b):
        s=exp(b[p]); t=mpf(0)
        for i in range(n):
            z=(ts[i]-sum(X[i][j]*b[j] for j in range(p)))/s
            if dist=="w": t+=w[i]*((z-exp(z)-b[p]) if st[i] else -exp(z))
            else: t+=w[i]*((z-b[p]-2*log(1+exp(z))) if st[i] else -log(1+exp(z)))
        return t
    def derivs(b):
        s=exp(b[p]);g=matrix(p+1,1);H=matrix(p+1,p+1)
        for i in range(n):
            z=(ts[i]-sum(X[i][j]*b[j] for j in range(p)))/s; e=exp(z)
            if dist=="w": l1,l2=((1-e,-e) if st[i] else (-e,-e))
            else:
                q=e/(1+e); l1,l2=((1-2*q,-2*q*(1-q)) if st[i] else (-q,-q*(1-q)))
            u=[-X[i][j]/s for j in range(p)]+[-z]
            for a in range(p+1):
                g[a]+=w[i]*(l1*u[a]-(1 if a==p and st[i] else 0))
                for c in range(p+1):
                    dd=(X[i][a]/s if c==p and a<p else X[i][c]/s if a==p and c<p else z if a==p and c==p else 0)
                    H[a,c]+=w[i]*(l2*u[a]*u[c]+l1*dd)
        return g,H
    b=matrix(b); f=ll(b)
    for k in range(200):
        g,H=derivs(b)
        if max(abs(v) for v in g)<mpf(10)**-35: break
        try: d=lu_solve(-H,g)
        except ZeroDivisionError: d=g
        if sum(d[i]*g[i] for i in range(p+1))<0: d=g
        h=mpf(1)
        while ll(b+h*d)<f and h>mpf(10)**-30: h/=2
        b=b+h*d; f=ll(b)
    g,H=derivs(b); V=inverse(-H)
    return b,[sqrt(V[i,i]) for i in range(p+1)],f,max(abs(v) for v in g)
def show(n,r): print(n,"est",[nstr(v,14) for v in r[0]],"\n  se",[nstr(v,14) for v in r[1]],"z",[nstr(r[0][i]/r[1][i],10) for i in range(len(r[1]))],"ll",nstr(r[2],14),"grad",nstr(r[3],2))
x1=D([35.9,36.3,36.7,36.7,36.5,37.9,36.9,36.7,37.9,37.2,36.4,36.7,36.6,37.1,36.2,37.4]);g=[1,1,1,1,1,3,3,3,3,0,0,0,0,2,2,2]
t=D([7.16,5.31,5.8,3.66,6.98,4.95,8.84,3.91,4.53,1.69,8.48,7.55,3.42,3.69,0.453,0.556]);s=[0,1,1,0,1,1,1,1,1,0,1,1,1,1,0,1]
m=log(mpf(37)); r=newton([[mpf(1),log(x)-m]+[mpf(int(k==j)) for j in (1,2,3)] for x,k in zip(x1,g)],[log(v) for v in t],s,[mpf(1)]*16,"w",[2,0,0,0,0,0]); show("sr1 (intercept at log 37)",r)
x1=D([2011,2008,2013,2003,2011,2005,2016,2001,2013,2013,2000,2010,2009,2013,2011]);G="no unknown no no no no no unknown unknown yes yes unknown yes yes unknown".split()
t=D([5.82,2.72,1.35,2.74,1.11,3.96,.827,3.26,2.44,4.68,14.8,1.32,1.27,3.74,1.37]);s=[1,0,1,0,1,0,1,0,0,1,0,1,1,1,1];w=D([1.08,2.71,.26,.729,.198,1.88,.702,.0348,.00906,3,.0231,1.68,.588,1.62,70.2])
r=newton([[mpf(1),x-2010]+[mpf(int(k==j)) for j in ("unknown","yes")] for x,k in zip(x1,G)],[log(v) for v in t],s,w,"l",[1,0,0,0,0]); show("sr2 (intercept at 2010)",r)
# poisson
x1=D([100057.8,100047.5,100033.6,100055.1,100052.2,100052.2,100064.3,100059.8]);x2=D([19.6,25.1,23,20.9,17.7,16.4,21.7,20.9]);x3=D([100077.4,100072.6,100056.6,100076,100069.9,100068.6,100086,100080.7]);G="ACBCBBCC";y=[0,0,2,1,1,2,0,0]
X=matrix([[1,(a-100050),b-20,c-100070,int(k=="B"),int(k=="C")] for a,b,c,k in zip([log(v)*100050-log(mpf(100050))*100050+100050 for v in x1],x2,x3,G)])
b=matrix(6,1); 
for k in range(1,61):
    eta=X*b if k>1 else matrix([log(mpf(v)+mpf("0.1")) for v in y]); mu=[exp(v) for v in eta]
    A=matrix(6,6);c=matrix(6,1)
    for i in range(8):
        zz=eta[i]+(y[i]-mu[i])/mu[i]
        for a in range(6):
            c[a]+=X[i,a]*mu[i]*zz
            for q in range(6): A[a,q]+=X[i,a]*mu[i]*X[i,q]
    b=lu_solve(A,c); V=inverse(A); mu=[exp(v) for v in X*b]
    dev=2*sum((y[i]*log(y[i]/mu[i]) if y[i] else 0)-(y[i]-mu[i]) for i in range(8))
    if k in(15,18,20,21,22,23,24,25,26,30): print("poisson it",k,"dev",nstr(dev,12),"se gB gC",nstr(sqrt(V[4,4]),10),nstr(sqrt(V[5,5]),10))
# mantelhaen exact
x=[5,4,4,2,4,5,2,4,3,2,4,5]; de=Q(0);V=Q(0)
for i in range(3):
    a,b_,c_,d_=x[4*i:4*i+4]; n=a+b_+c_+d_; r1=a+c_; c1=a+b_; de+=a-Q(r1*c1,n); V+=Q(r1*(n-r1)*c1*(n-c1),n*n*(n-1))
print("MH delta",de,"stat",float((abs(de)-Q(1,2))**2/V),float(de**2/V))
