from fractions import Fraction as F
from math import comb,factorial,fsum,log1p,expm1
import json,random
random.seed(1);out=[]
def exact(n,c,k):
    # P(no class has >=k): n! [x^n] (sum_{j<k} x^j/j!)^c / c^n
    base=[F(1,factorial(j)) for j in range(min(k,n+1))]
    def mul(a,b):
        r=[F(0)]*(min(n,len(a)+len(b)-2)+1)
        for i,x in enumerate(a):
            for j,y in enumerate(b):
                if i+j<=n: r[i+j]+=x*y
        return r
    res=[F(1)];p=base;e=c
    while e:
        if e&1: res=mul(res,p)
        e>>=1
        if e: p=mul(p,p)
    S=(res[n] if n<len(res) else F(0))*factorial(n)/F(c)**n
    return float(1-S)
for _ in range(160):
    n=random.randint(1,26);c=random.choice([1,2,3,7,12,50,365,1000,10**5,10**7]);k=random.randint(2,6)
    out.append([n,c,k,exact(n,c,k)])
for n,c in [(200000,1e12),(200000,1e10),(300000,3.7e11),(1000000,1e15),(150000,2e5),(150000,4e5),(120000,1e18),(100500,1e9)]:
    out.append([n,c,2,-expm1(fsum(log1p(-i/c) for i in range(1,n)))])
json.dump(out,open('b.json','w'))
