exec(open("t.py").read().split("def newton")[0])
from mpmath import mp
mp.dps=40
def nls(name,f,jac,x,y,b):
    b=matrix(b);n=len(x);p=len(b)
    rss=lambda b:sum((yy-f(xx,b))**2 for xx,yy in zip(x,y))
    lam=mpf("1e-3");cur=rss(b)
    for k in range(3000):
        J=[jac(xx,b) for xx in x];r=[yy-f(xx,b) for xx,yy in zip(x,y)]
        A=matrix(p,p);g=matrix(p,1)
        for i in range(n):
            for a in range(p):
                g[a]+=J[i][a]*r[i]
                for c in range(p):A[a,c]+=J[i][a]*J[i][c]
        B=A.copy()
        for a in range(p):B[a,a]*=1+lam
        d=lu_solve(B,g);new=rss(b+d)
        if new<cur: b=b+d;lam/=10;done=(cur-new)<cur*mpf(10)**-36;cur=new
        else: lam*=10;done=lam>mpf(10)**30
        if done:break
    V=inverse(A);print(name,k,[nstr(v,14) for v in b],"se",[nstr(sqrt(V[i,i]*cur/(n-p)),14) for i in range(p)],"rss",nstr(cur,14))
lg=lambda x,b:b[0]/(1+exp((b[1]-x)/b[2]))
def lj(x,b):
    e=exp((b[1]-x)/b[2]);q=1/(1+e);return [q,-b[0]*q*q*e/b[2],b[0]*q*q*e*(b[1]-x)/b[2]**2]
nls("logis",lg,lj,D([9.7,9,9.4,.8,5.5,6.8]),D([6945000,6532000,8454000,-1220000,5258000,7310000]),[mpf(5600000),mpf(7),mpf("1.68")])
mm=lambda x,b:b[0]*x/(b[1]+x);mj=lambda x,b:[x/(b[1]+x),-b[0]*x/(b[1]+x)**2]
nls("mm1",mm,mj,D([4.1,9.6,3.8,6.6,2.8,3,5.4,6.5,3.2,9.4,6.4,8.5]),D([27.2,8.16,7.17,7.73,7.5,5.56,7.13,8.36,6.27,7.17,8.15,9.91]),[mpf(7),mpf(2)])
nls("mm2",mm,mj,D([7.9,.4,4.1,1.3,6.3,7.1,8.8,7]),D([34400000,1210000,7860000,5200000,8480000,7550000,8190000,7730000]),[mpf(14000000),mpf("1.4")])
nls("exp",lambda x,b:b[0]*exp(-b[1]*x),lambda x,b:[exp(-b[1]*x),-b[0]*x*exp(-b[1]*x)],D([1.3,6.6,5.5]),D([14,-.52,1.4]),[mpf("3.5"),mpf(".3")])
