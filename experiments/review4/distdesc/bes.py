from mp import *; import random,json,math
random.seed(4); out=[]
def g():
    x=10**random.choice([random.uniform(-320,-280),random.uniform(-30,0),random.uniform(-2,1.6),random.uniform(-300,-1)])
    c=random.random(); s=random.choice([1,1,-1])
    if c<.25: v=random.randint(0,8)
    elif c<.5: v=random.randint(0,8)+random.choice([-1,1])*10**random.uniform(-16,-2)
    elif c<.7: v=10**random.uniform(-300,-1)
    else: v=random.uniform(0,20) if random.random()<.7 else random.uniform(20,90)
    return s*v,x
def fl(d):
    try: return float(d)
    except OverflowError: return 'inf'
for _ in range(2500):
    v,x=g(); V,X=D(v),D(x); r=[fl(f(V,X)) for f in (I,K,J,Y)]
    out.append([v,x]+[('Inf' if z==math.inf else '-Inf' if z==-math.inf else z) for z in r])
dg=[]
for _ in range(400):
    n=random.randint(1,30); x=-n+random.choice([-1,1])*10**random.uniform(-16,-0.31)
    if x==int(x): continue
    dg.append([x,float(digam(D(x)))])
json.dump([out,dg],open('bes.json','w'))
