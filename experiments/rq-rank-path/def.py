import json,sys,numpy as np
from scipy.optimize import linprog; from scipy.stats import t as tdist
S=sys.argv[1]; J={z["id"]:z for z in json.load(open(S+"/rq/in.json"))}; O={o["id"]:o["r"] for o in json.load(open(S+"/rq/out.json"))}
import re
def design(z):
    d=z["d"]; n=z["n"]; terms=re.search(r"y ~ (.*?), data",z["f"]).group(1).split(" + "); X=[np.ones(n)]; N=["(Intercept)"]
    for t in terms:
        v=d[t]
        if isinstance(v[0],str):
            for l in sorted(set(v))[1:]: X.append(np.array([1.*(a==l) for a in v])); N.append(t+l)
        else: X.append(np.array(v,float)); N.append(t)
    return np.array(X).T,N
for id,term,side in(("11003572","x1",-1),("11003572","x1",1),("10001712","(Intercept)",1),("30109329","(Intercept)",1)):
    z=J[id]; X,N=design(z); y=np.array(z["d"]["y"],float); k=N.index(term); n,p=X.shape; tau=float(re.search(r"tau = ([\d.]+)",z["f"]).group(1)) if "tau" in z["f"] else .5
    a=z["js"]["coefficients"][k]; js=a["lower"] if side<0 else a["upper"]; r=O[id][k][1 if side<0 else 2]; est=a["estimate"]
    Z=np.delete(X,k,1); Q,_=np.linalg.qr(Z); x=X[:,k]; xt=x-Q@(Q.T@x); sc=np.sqrt(tau*(1-tau)*xt@xt); crit=tdist.ppf(.95,n-p)
    def T(b):
        m=linprog(-(y-x*b)/abs(y-x*b).max(),A_eq=Q.T,b_eq=(1-tau)*Q.sum(0),bounds=(0,1),method="highs-ds"); return xt@(m.x-(1-tau))/sc
    far=max(js,r) if side>0 else min(js,r); B=np.linspace(est,est+(far-est)*1.4,1401)[1:]; v=np.array([T(b) for b in B]); L=[]
    # events: where T changes; refined by bisection
    for i in range(1,len(B)):
        if abs(v[i]-v[i-1])>1e-7:
            lo,hi,tl=B[i-1],B[i],v[i-1]
            for _ in range(45):
                m=(lo+hi)/2
                if abs(T(m)-tl)<1e-7: lo=m
                else: hi=m
            L.append((hi,v[i]))
    print(id,term,"js",js,"R",r,"critical",round(-side*crit,4)); print("   T after",[(float(f"{b:.6g}"),round(float(t),4)) for b,t in [(B[0],v[0])]+L])
    prev=(est,v[0])
    for b,t in L:
        if (t<=-crit if side>0 else t>=crit): print("   interpolated",prev[0]+(b-prev[0])*((-side*crit)-prev[1])/(t-prev[1])); break
        prev=(b,t)
