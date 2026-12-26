import json,sys,re,numpy as np
from scipy.optimize import linprog; from scipy.stats import t as T
S=sys.argv[1]; J=json.load(open(S+"/rq/in2.json")); O={o["id"]:o["r"] for o in json.load(open(S+"/rq/out2.json"))}; inf=float("inf")
C={"js=def":0,"js!=def":0,"R=def":0,"R!=def":0,"R error":0,"degenerate T":0}; ex=[]
for z in J:
    if isinstance(z["js"],str): continue
    d=z["d"]; n=z["n"]; X=[np.ones(n)]
    for t in re.search(r"~ (.*?),",z["f"]).group(1).split(" + "): X.append(np.array(d[t],float) if t!="g" else np.array([1.*(a=="b") for a in d[t]]))
    X=np.array(X).T; r=O[z["id"]]
    for k,a in enumerate(z["js"]["coefficients"]):
        Q,_=np.linalg.qr(np.delete(X,k,1)); x=X[:,k]; xt=x-Q@(Q.T@x); tau=z["tau"]; sc=np.sqrt(tau*(1-tau)*xt@xt); crit=T.ppf(.95,n-X.shape[1])
        for j,s in((1,-1),(2,1)):
            # beyond the estimate the response is -s x_j: the dual vector for ever; T is unique as the optimum of this very problem
            m=linprog(s*xt/abs(xt).max(),A_eq=Q.T,b_eq=(1-tau)*Q.sum(0),bounds=(0,1),method="highs-ds"); t=-s*(xt@(m.x-(1-tau)))/sc
            want=a["estimate"] if t>=crit else s*inf
            if abs(t-crit)<1e-9: C["degenerate T"]+=1; continue
            v=a["lower"] if j==1 else a["upper"]; v=s*inf if v is None else v
            eq=lambda p,q: p==q or abs(p-q)<1e-6
            C["js=def" if eq(v,want) else "js!=def"]+=1
            if not eq(v,want) and len(ex)<5: ex.append((z["id"],z["tau"],n,k,j,"js",v,"def",want,round(t,3),round(crit,3)))
            if isinstance(r,str): C["R error"]+=1
            else:
                q=r[k][j]; q=s*inf if abs(q)>1e300 else q; C["R=def" if eq(q,want) else "R!=def"]+=1
print(C); [print(e) for e in ex]
