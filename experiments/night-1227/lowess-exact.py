from mpmath import mp,mpf,nstr
mp.dps=60
def lowess(x,y,f,it=3,eps=mpf(10)**-40):
    o=sorted(range(len(x)),key=lambda i:x[i]);X=[mpf(str(x[i])) for i in o];Y=[mpf(str(y[i])) for i in o];n=len(X)
    ns=max(min(int(f*n+1e-7),n),2);rw=[mpf(1)]*n;rng=X[-1]-X[0];traces=[]
    for step in range(it+1):
        F=[]
        for i in range(n):
            # the window of the ns nearest points
            l=0
            while l+ns<n and X[i]-X[l]>X[l+ns]-X[i]:l+=1
            r=l+ns-1;h=max(X[i]-X[l],X[r]-X[i]);w=[mpf(0)]*n
            for j in range(n):
                d=abs(X[j]-X[i])
                if d<=h*mpf("0.999"):
                    w[j]=(mpf(1) if d<=h*mpf("0.001") else (1-(d/h)**3)**3)*rw[j]
            s=sum(w)
            if s<=0:F.append(Y[i]);continue
            w=[v/s for v in w];a=sum(v*p for v,p in zip(w,X));c=sum(v*(p-a)**2 for v,p in zip(w,X))
            if c**.5>mpf("0.001")*rng:
                b=(X[i]-a)/c;w=[v*(1+b*(p-a)) for v,p in zip(w,X)]
            F.append(sum(v*q for v,q in zip(w,Y)))
        traces.append(F)
        R=[abs(p-q) for p,q in zip(Y,F)];q=sorted(R);cm=3*(q[n//2]+q[n-1-n//2]);sc=sum(R)/n
        print(step,"6*median residual",nstr(cm,6),"mean",nstr(sc,4),[nstr(v,8) for v in F][:10])
        if step==it or cm<mpf("1e-7")*sc:break
        rw=[mpf(1) if r<=cm*mpf("0.001") else mpf(0) if r>cm*mpf("0.999") else (1-(r/cm)**2)**2 for r in R]
lowess([53.3,54.1,61.4,60.8,48.7,36.2,33,38.8,46.1,47.8],[5.59,5.21,5.42,5.42,5.08,4.72,5.45,4.81,4.71,4.75],0.3)
lowess([6.5,7.4,8,7.5,6.7,10.4,3.3,8.1,6.1,11.6,9,7.7,5.4],[190,309,292,265,216,232,315,317,194,205,337,234,233],0.3)
