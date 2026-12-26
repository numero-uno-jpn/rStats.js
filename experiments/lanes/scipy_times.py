import numpy as np, scipy, scipy.stats as st, time, json, sys
rng=np.random.default_rng(1); out={}
def best(f,s=1.2):
    b=9e9; T=time.perf_counter()
    while time.perf_counter()-T<s: t=time.perf_counter(); f(); b=min(b,time.perf_counter()-t)
    return b*1e3
for n in (30,1000,100000):
    x,y,z=(rng.normal(50,3,n) for _ in range(3)); lx,ly,lz=x.tolist(),y.tolist(),z.tolist()
    json.dump([lx,ly,lz],open(f"{sys.argv[1]}/d{n}.json","w"))
    out[n]={"mean":best(lambda:np.mean(x)),"variance":best(lambda:np.var(x,ddof=1)),"cor":best(lambda:st.pearsonr(x,y)),"tTest":best(lambda:st.ttest_ind(x,y,equal_var=False)),"onewayTest":best(lambda:st.f_oneway(x,y,z)),"wilcoxTest":best(lambda:st.mannwhitneyu(x,y)),"lm":best(lambda:st.linregress(x,y))}
    r=st.ttest_ind(x,y,equal_var=False); out[n]["t"]=r.statistic
json.dump(out,open(sys.argv[1]+"/sci.json","w"))
