import json,sys,itertools,collections
D=json.load(open(sys.argv[1]))
def rcuts(c):
    # leaves have a=0
    return sorted(set(v for v,a in zip(c["xi"],c["a"]) if a))
def run(x,fc,rule):
    n=len(x); lo,hi=x[0],x[-1]; mg=.005*(hi-lo); out=[]; nodes=[]
    def split(l,u,a,b):
        if u-l+1<=fc or u<l: return
        r=rule(x,l,u,a,b)
        if r is None: return
        j,v=r
        if v<=a or v>=b: return
        out.append(v); split(l,j,a,v); split(j+1,u,v,b)
    split(0,n-1,lo-mg,hi+mg); return sorted(set(out))
def cand(right_first=True, uright=1, lleft=0, cond=None):
    def f(x,l,u,a,b):
        m=(l+u)//2
        if m<u and x[m]==x[m+1]:
            for d in range(1,u-l+1):
                R,L=m+d,m-d
                okR=R<=u-uright and x[R]!=x[R+1]; okL=L>=l+lleft and x[L]!=x[L+1]
                for ok,j in ([(okR,R),(okL,L)] if right_first else [(okL,L),(okR,R)]):
                    if ok: return j,x[j]
            return None
        return m,x[m]
    return f


def g(_):
    def f(x,l,u,a,b):
        m=(l+u)//2
        for d in range(0,u-l+2):
            if m+d<u and x[m+d]!=x[m+d+1]: return m+d,x[m+d]
            if m+d==u: return m,x[m]
            if m-d>=l and x[m-d]!=x[m-d+1]: return m-d,x[m-d]
        return None
    return f
for k,f in {"right end, split at m":g(0)}.items():
    bad=sorted((c for c in D if run(c["x"],c["fc"],f)!=rcuts(c)),key=lambda c:len(c["x"]))
    print(k,len(D)-len(bad),"of",len(D))
    for c in bad[:10]: print(" ",c["fc"],c["x"],"R",rcuts(c),"mine",run(c["x"],c["fc"],f))
