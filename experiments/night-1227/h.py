# all heights that some order of the tied merges can give, exactly (fractions)
from fractions import Fraction as F
import itertools
def run(name,D,method,want):
    n=len(D);seen=set();res=set()
    def go(act,d,size,hs):
        key=(frozenset(act),tuple(hs))
        if len(act)==1: res.add(tuple(sorted(hs)));return
        m=min(d[a,b] for a in act for b in act if a<b)
        for a in act:
            for b in act:
                if a<b and d[a,b]==m:
                    na,nb=size[a],size[b];d2=dict(d);s2=dict(size);c=max(size)+1;s2[c]=na+nb
                    for k in act:
                        if k in(a,b):continue
                        x,y=d[min(a,k),max(a,k)],d[min(b,k),max(b,k)]
                        v={"median":(x+y)/2-m/4,"mcquitty":(x+y)/2,"average":(na*x+nb*y)/F(na+nb)}[method]
                        d2[k,c]=v
                    go([k for k in act if k not in(a,b)]+[c],d2,s2,hs+[m])
    go(list(range(n)),{(i,j):D[i][j] for i in range(n) for j in range(n) if i<j},{i:1 for i in range(n)},[])
    tops=sorted({float(r[-1]) for r in res}|{float(v) for r in res for v in r[-1:]});print(name,"possible largest heights",tops,"| rStats.js, R",want)
q=lambda a:[F(str(v)) for v in a]
def mx(x,y):return [[max(abs(a-c),abs(b-d)) for c,d in zip(x,y)] for a,b in zip(x,y)]
run("median",mx(q([108,120,102,105,106]),q([108,131,110,103,114])),"median",(22.3125,19.8125))
run("average",mx(q([106,104,108,104]),q([5.65,3.65,4.24,4.56])),"average",(3.3333333,3))
x=[416,411,415,417,415];run("mcquitty (x only: x2 is lost beside 1e9)",[[F(abs(a-b)*10**7) for b in x] for a in x],"mcquitty",(52500000,47500000))
