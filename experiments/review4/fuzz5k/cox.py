import json,sys,re
from decimal import Decimal as D,getcontext
getcontext().prec=70; getcontext().Emax=10**9; getcontext().Emin=-10**9
from fractions import Fraction as F
want=set(sys.argv[1:])
def num(v): return float('inf') if v=='Infinity' else float('-inf') if v=='-Infinity' else float('nan') if v is None else float(v)
def inv(A):
    n=len(A); M=[r[:]+[D(int(i==j)) for j in range(n)] for i,r in enumerate(A)]
    for i in range(n):
        p=max(range(i,n),key=lambda k:abs(M[k][i])); M[i],M[p]=M[p],M[i]
        pv=M[i][i]; M[i]=[a/pv for a in M[i]]
        for k in range(n):
            if k!=i and M[k][i]!=0:
                q=M[k][i]; M[k]=[a-q*b for a,b in zip(M[k],M[i])]
    return [r[n:] for r in M]
def comp(name,d,i,mean):
    f=d
    m=re.match(r'^log\((\w+)\)$',name)
    if m: return D(f[m[1]][i]).ln()
    m=re.match(r'^I\((\w+)\^2\)$',name)
    if m: return D(f[m[1]][i])**2
    m=re.match(r'^poly\((\w+), 2\)([12])$',name)
    if m: v=D(f[m[1]][i])-mean[m[1]]; return v**int(m[2])
    if name in f and name.startswith('x'): return D(f[name][i])
    m=re.match(r'^factor\((\w)\)(.*)$',name)
    if m: return D(int(str(f[m[1]][i])==m[2]))
    return D(int(str(f[name[0]][i])==name[1:]))
for e in json.load(open(T_:='/private/tmp/claude-501/s/026722924481/scratchpad/triage/k2.json')):
    c=e['c']
    if c['fn']!='coxph' or(want and c['id'].split('#')[1] not in want):continue
    a=c['args'];d=c['frames']['d'];nd=c['frames'].get('nd'); js=e['now']; r=e['r']; jf=js['fit']['fields'];rf=r['fit']['fields']
    names=[k[4:] for k in jf if k.startswith('est:')]
    alias=[k for k in names if num(jf['est:'+k])!=num(jf['est:'+k])]
    use=[k for k in names if k not in alias]
    if not use: continue
    vars_=set(re.findall(r'\b(x\d|g|h)\b',' '.join(a['terms'])))
    n=len(d['time']); ok=[i for i in range(n) if d['time'][i] is not None and d['status'][i] is not None and all(d[v][i] is not None for v in vars_)]
    mean={k:sum(D(d[k][i]) for i in ok)/len(ok) for k in d if k.startswith('x') and k in vars_}
    X=[]
    for i in ok:
        row=[]
        for nm in use:
            p=D(1)
            for q in nm.split(':'): p*=comp(q,d,i,mean)
            row.append(p)
        X.append(row)
    cen=[sum(r_[j] for r_ in X)/len(X) for j in range(len(use))]; X=[[u-v for u,v in zip(r_,cen)] for r_ in X]
    sc=[max(abs(r_[j]) for r_ in X) or D(1) for j in range(len(use))]; X=[[u/v for u,v in zip(r_,sc)] for r_ in X]
    t=[d['time'][i] for i in ok]; s=[d['status'][i] for i in ok]; w=[D(d['w'][i]) if a.get('weights') else D(1) for i in ok]
    strat=[d[a['strata']][i] if a.get('strata') else 0 for i in ok]
    p=len(use); efr=a.get('ties')!='breslow'
    ev=sorted(set((strat[i],t[i]) for i in range(len(ok)) if s[i]),key=str)
    def ll(b):
        eta=[sum(x*y for x,y in zip(r_,b)) for r_ in X]; rr=[w[i]*eta[i].exp() for i in range(len(ok))]
        L=D(0);U=[D(0)]*p;I=[[D(0)]*p for _ in range(p)];H=[]
        for st,tt in ev:
            R=[i for i in range(len(ok)) if strat[i]==st and t[i]>=tt];E=[i for i in R if t[i]==tt and s[i]]
            def mom(S): 
                return sum(rr[i] for i in S),[sum(rr[i]*X[i][j] for i in S) for j in range(p)],[[sum(rr[i]*X[i][j]*X[i][k] for i in S) for k in range(p)] for j in range(p)]
            a0,a1,a2=mom(R);b0,b1,b2=mom(E); m=len(E); wb=sum(w[i] for i in E)/m
            for i in E: L+=w[i]*eta[i]; U=[U[j]+w[i]*X[i][j] for j in range(p)]
            for k in range(m):
                q=D(k)/m if efr else D(0); z0=a0-q*b0; z1=[a1[j]-q*b1[j] for j in range(p)]
                L-=wb*z0.ln(); xb=[z/z0 for z in z1]; U=[U[j]-wb*xb[j] for j in range(p)]
                for j in range(p):
                    for l in range(p): I[j][l]+=wb*((a2[j][l]-q*b2[j][l])/z0-xb[j]*xb[l])
                H.append((tt,wb/z0,xb,wb/z0/z0))
        return L,U,I,H
    def scaled(fl): 
        # coefficients of scaled columns (constants cancel in the likelihood)
        return [D(num(fl['est:'+k]))*sc[j] if num(fl['est:'+k])==num(fl['est:'+k]) else D(0) for j,k in enumerate(use)]
    poly=any('poly' in k for k in use)
    out=[]
    b=[D(0)]*p if poly else scaled(jf)
    LJ=None if poly else ll(b)[0]; LR=None if poly else ll(scaled(rf))[0]
    conv=False
    for it in range(60):
        L,U,I,H=ll(b)
        try: V=inv(I)
        except Exception: break
        st=[sum(V[j][k]*U[k] for k in range(p)) for j in range(p)]
        f=D(1)
        while True:
            nb=[x+f*y for x,y in zip(b,st)]
            try: good=ll(nb)[0]>=L-D(10)**-50
            except Exception: good=False
            if good or f<D(10)**-12: break
            f/=2
        b=nb
        if max(map(abs,st))<D(10)**-30: conv=True;break
        if max(map(abs,b))>10**9: break
    L,U,I,H=ll(b)
    if conv: V=inv(I)
    print(c['id'],'terms',a['terms'],'ties',a.get('ties'),'alias',alias,'MLE converged' if conv else 'NO FINITE MLE (diverging) after %d'%it,'loglik exact %.10g'%L,'| at js beta',LJ and '%.10g'%LJ,'reported',jf['val:loglik'],'| at R beta',LR and '%.10g'%LR,'reported',rf['val:loglik'])
    if conv:
        wald=sum(b[j]*I[j][k]*b[k] for j in range(p) for k in range(p)); print('   beta exact',{k:(None if poly else float(b[j]/sc[j])) for j,k in enumerate(use)},'se',{k:(None if poly else float(V[j][j].sqrt()/sc[j])) for j,k in enumerate(use)}); print('   Wald exact %.7g js %s R %s'%(wald,jf['stat:wald'],rf['stat:wald']))
    print('   js',{k:v for k,v in jf.items() if k[:3] in('est','se:')});print('   R ',{k:v for k,v in rf.items() if k[:3] in('est','se:')},r['fit'].get('warnings'))
    if nd and conv:
        jc=js['curves'].get('fields');rc=r['curves'].get('fields')
        if not jc or not rc: print('   curves',js['curves'].get('error'),r['curves'].get('error')); 
        wj=wr=wjs=wrs=0; shown=0
        for q in range(2):
            x=[]
            for j,nm in enumerate(use):
                pr=D(1)
                for z in nm.split(':'): pr*=comp(z,nd,q,mean)
                x.append((pr-cen[j])/sc[j])
            lp=sum(u*v for u,v in zip(x,b)); er=lp.exp()
            for k in (jc or {}):
                m=re.match(r'^est:%d@(\d+)$'%(q+1),k)
                if not m: continue
                tt=float(jc['val:time '+m[1]]); hs=[h for h in H if h[0]<=tt*(1+1e-12)]
                S=(-er*sum((h[1] for h in hs),D(0))).exp()
                g=[sum(h[1]*(x[j]-h[2][j]) for h in hs) for j in range(p)]
                se=float(er*(sum((h[3] for h in hs),D(0))+sum(g[i]*V[i][j]*g[j] for i in range(p) for j in range(p))).sqrt())
                S=float(S); ej=abs(num(jc[k])-S); wj=max(wj,ej); jse=num(jc.get('se:'+k[4:],'nan'))
                if se>0 and S>1e-280: wjs=max(wjs,abs(jse/se-1),abs((jse/S)/se-1) if 0 else abs(jse/se-1))
                if rc:
                    Rv=num(rc[k]); er_=abs(Rv-S); wr=max(wr,er_ if er_==er_ else 9)
                    if (er_>1e-3 or er_!=er_) and shown<2: shown+=1; print('   curve %s t=%g exact S %.8g se %.6g | js %s se %s | R %s se %s | lp %.6g'%(k,tt,S,se,jc[k],jc.get('se:'+k[4:]),rc[k],rc.get('se:'+k[4:]),lp))
        print('   curves: max |S-exact| js %.2g R %.2g ; max rel se error js %.2g'%(wj,wr,wjs))
