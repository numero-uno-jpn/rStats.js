import json,sys,math
from fractions import Fraction as F
SRC=sys.argv[1]; want=set(sys.argv[2:])
def num(v): return {'Infinity':math.inf,'-Infinity':-math.inf,'NaN':math.nan}.get(v,v) if isinstance(v,str) else (math.nan if v is None else v)
def local(x0,X,Y,W,q,deg):
    d=[abs(x-x0) for x in X]; h=sorted(d)[q-1]
    if h==0: h=F(1,10**30)
    P=[]
    for x,y,w,dd in zip(X,Y,W,d):
        if dd<h*F(999,1000) and w>0: P.append(((x-x0)/h,y,w*(1-F(dd,1)**3/h**3)**3))
    if not P: return None,'no weight'
    k=min(deg+1,len(set(p[0] for p in P)))
    note='' if k==deg+1 else 'rank %d'%k
    if k<deg+1:
        # minimum norm solution over 1,u,u^2 : solve via distinct weighted means
        us=sorted(set(p[0] for p in P)); m=[]
        for u in us:
            s=sum(p[2] for p in P if p[0]==u); m.append(sum(p[2]*p[1] for p in P if p[0]==u)/s)
        # interpolation constraints A b = m, min |b| : b=A'(AA')^-1 m, value at x0 is b0
        A=[[u**j for j in range(deg+1)] for u in us]; G=[[sum(a*b for a,b in zip(r,s)) for s in A] for r in A]; z=solve(G,m)
        return float(sum(z)),note   # A[.][0]=1
    M=[[sum(p[2]*p[0]**(i+j) for p in P) for j in range(k)] for i in range(k)]; v=[sum(p[2]*p[1]*p[0]**i for p in P) for i in range(k)]
    return float(solve(M,v)[0]),note
def solve(A,b):
    n=len(b);M=[list(map(F,r))+[F(c)] for r,c in zip(A,b)]
    for i in range(n):
        p=next(k for k in range(i,n) if M[k][i]!=0);M[i],M[p]=M[p],M[i]
        for k in range(n):
            if k!=i and M[k][i]!=0:
                f=M[k][i]/M[i][i];M[k]=[a-f*c for a,c in zip(M[k],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]
if __name__=='__main__':
  tot=[0,0]
  for e in json.load(open(SRC)):
    c=e['c'];a=c['args'];
    if want and c['id'].split('#')[1] not in want: continue
    f=c['frames']['d'];ok=[i for i in range(len(f['x'])) if f['x'][i] is not None and f['y'][i] is not None]
    X=[F(f['x'][i]) for i in ok];Y=[F(f['y'][i]) for i in ok];W=[F(f['w'][i]) if a.get('weights') else F(1) for i in ok]
    n=len(X);sp=a.get('span',.75);q=min(n,max(2,math.floor(n*sp+1e-5)));deg=a.get('degree',2)
    memo={}
    def fitall(pts,W):
        r={}
        for x0 in set(pts): r[x0]=local(x0,X,Y,W,q,deg)
        return r
    rb=[F(1)]*n
    its=4 if a.get('family')=='symmetric' else 1
    for it in range(its):
        Wt=[F(float(u*v)) for u,v in zip(W,rb)]; r=fitall(X,Wt)
        if it<its-1:
            fv=[r[x][0] if r[x][0] is not None else math.nan for x in X]; res=[abs(float(y)-v) for y,v in zip(Y,fv)]; s=sorted(res); m=6*(s[n//2]+s[(n-1)//2])/2
            if m<1e-9: break
            rb=[F((1-(u/m)**2)**2) if u<m else F(0) for u in res]
    nd=[F(x) for x in c['frames']['nd']['x']]; P=fitall(nd,Wt)
    js=e['now'];R=e['r'];rel=e['rel']; rng=float(max(Y)-min(Y))
    lbl=[int(k[4:]) for k in js['fit']['fields'] if k.startswith('est:')]; cell=math.floor(n*sp*.2)
    rows=[]
    for st,pts,val in [('fit',X,r),('predict',nd,P)]:
        for i,x0 in enumerate(pts):
            k='est:%d'%(i+1)
            if k not in (js[st].get('fields') or {}): continue
            jv=num((js[st].get('fields') or {}).get(k)); rv=num((R[st].get('fields') or {}).get(k)); lv=num((rel[st].get('fields') or {}).get(k))
            if jv is None or rv is None: continue
            rows.append((st,float(x0),val[x0][0],val[x0][1],jv,rv,lv))
    err=lambda j:max(((abs(z[j]-z[2]) if z[j]==z[j] else math.inf) for z in rows if z[2] is not None),default=0)/rng
    diff=[z for z in rows if not abs(z[4]-z[5])<=1e-6*rng]
    ed=lambda j:math.sqrt(sum((z[j]-z[2])**2 for z in diff if z[2] is not None and z[j]==z[j])/max(1,len(diff)))/rng
    print(c['id'],a,'n',n,'distinct x',len(set(X)),'cell pts',cell,'| max err/range from direct: js %.3g R %.3g 1.49.1 %.3g | where they differ (%d of %d) rms js %.3g R %.3g 1.49.1 %.3g'%(err(4),err(5),err(6) if all(z[6] is not None for z in rows) else -1,len(diff),len(rows),ed(4),ed(5),ed(6) if all(z[6] is not None for z in rows) else -1),'median res 0' if its>1 and m<1e-9 else '')
    seen=set()
    for z in sorted(diff,key=lambda z:-abs(z[4]-z[5]) if z[4]==z[4] else -9e99):
        if (z[0],z[1]) in seen or len(seen)>=3: continue
        seen.add((z[0],z[1])); print('     %s x=%.9g direct %s %s js %.7g R %.7g 1.49.1 %s'%(z[0],z[1],z[2],z[3],z[4],z[5],z[6]))
