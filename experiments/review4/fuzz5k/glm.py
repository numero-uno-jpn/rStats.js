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

SRC=__import__('os').environ.get('SRC','/private/tmp/claude-501/s/026722924481/scratchpad/triage/k2.json')
PI=D('3.14159265358979323846264338327950288419716939937510582097494459230781640628620899')
def Phi_logs(z): # log Phi(z), phi/Phi ; series / continued fraction
    a=abs(z); phi=(-(z*z)/2).exp()/(2*PI).sqrt()
    if a<6:
        t=a;u=a;k=1
        while abs(t)>D(10)**-65: t=t*a*a/(2*k+1);u+=t;k+=1
        hi=phi*u; up=D('.5')-hi
    else:
        f=D(0)
        for k in range(400,0,-1): f=k/(a+f)
        up=phi/(a+f)
    P=up if z<0 else 1-up
    return P,phi
def parts(fam,link,y,eta):
    # returns -loglik contribution (dev/2 up to const), d/deta, d2/deta2 (observed)
    if fam=='Gamma' and link=='inverse':
        if eta<=0: raise ValueError
        return y*eta-eta.ln(), y-1/eta, 1/eta**2
    if fam=='Gamma': m=eta.exp(); return y/m+eta, 1-y/m, y/m
    if fam=='poisson' and link=='log': m=eta.exp(); return m-y*eta, m-y, m
    if fam=='binomial' and link=='logit':
        P=1/(1+(-eta).exp()); return (1+(eta).exp()).ln()-y*eta, P-y, P*(1-P)
    if fam=='binomial' and link=='probit':
        z=eta if y else -eta; P,ph=Phi_logs(z); r=ph/P; g=-r*(1 if y else -1); return -P.ln(), g, r*(r+z)
    if fam=='binomial' and link=='cloglog':
        m=eta.exp()
        if y: q=m/(m.exp()-1); return -(1-(-m).exp()).ln(), -q, -q*(1-m*m.exp()/(m.exp()-1))
        return m,m,m
def dev(fam,ys,ws,nll):
    if fam=='Gamma': return 2*(nll-sum(w*(1+y.ln()) for y,w in zip(ys,ws)))
    if fam=='poisson': return 2*(nll-sum(w*(y-y*y.ln()) if y else D(0) for y,w in zip(ys,ws)))
    return 2*nll
def fitg(X,y,w,fam,link,maxit=80):
    p=len(X[0]);b=[D(0)]*p; mu=sum(a*b_ for a,b_ in zip(y,w))/sum(w)
    b[0]=1/mu if link=='inverse' else mu.ln() if link=='log' else D(0)
    def f(b):
        L=D(0);g=[D(0)]*p;H=[[D(0)]*p for _ in range(p)]
        for x,yy,ww in zip(X,y,w):
            e=sum(u*v for u,v in zip(x,b));a,c,h=parts(fam,link,yy,e);L+=ww*a
            for i in range(p):
                g[i]+=ww*c*x[i]
                for j in range(p):H[i][j]+=ww*h*x[i]*x[j]
        return L,g,H
    L,g,H=f(b)
    for it in range(maxit):
        V=inv(H);st=[sum(V[i][j]*g[j] for j in range(p)) for i in range(p)];q=D(1)
        while True:
            nb=[u-q*v for u,v in zip(b,st)]
            try:
                n=f(nb)
                if n[0]<=L+D(10)**-45: break
            except (ValueError,ArithmeticError): pass
            q/=2
            if q<D(10)**-20: return b,L,it,False
        done=max(map(abs,st))<D(10)**-22*max(1,max(map(abs,b)))
        b=nb;L,g,H=n
        if done:return b,L,it,True
    return b,L,it,False
for e in json.load(open(SRC)):
    c=e['c']
    if c['fn']!='glm' or(want and c['id'].split('#')[1] not in want):continue
    a=c['args'];d=c['frames']['d'];nd=c['frames'].get('nd');sf=e['now']['summary']['fields'];rf=(e['r'].get('summary') or {}).get('fields') or {}
    names=[k[4:] for k in sf if k.startswith('est:')];use=[k for k in names if num(sf['est:'+k])==num(sf['est:'+k])]
    vars_=set(re.findall(r'\b(x\d|g|h)\b',' '.join(a['terms'])));n=len(d['y'])
    ok=[i for i in range(n) if d['y'][i] is not None and all(d[v][i] is not None for v in vars_)]
    def row(fr,i):
        r=[]
        for nm in use:
            p=D(1)
            if nm!='(Intercept)':
                for q in nm.split(':'):p*=comp(q,fr,i,{})
            r.append(p)
        return r
    X=[row(d,i) for i in ok]; m0=[sum(r[j] for r in X)/len(X) if j else D(0) for j in range(len(use))]; s0=[max(abs(r[j]-m0[j]) for r in X) or D(1) for j in range(len(use))]
    Z=[[(r[j]-m0[j])/s0[j] for j in range(len(use))] for r in X]
    y=[D(d['y'][i]) for i in ok]; w=[D(d['w'][i]) if a.get('weights') else D(1) for i in ok]
    b,L,it,conv=fitg(Z,y,w,a['family'],a['link']); bb=[u/v for u,v in zip(b,s0)]; bb[0]=b[0]-sum(b[j]*m0[j]/s0[j] for j in range(1,len(b)))
    print(c['id'],a['family'],a['link'],a['terms'],'MLE' if conv else 'NO FINITE MLE?',it,'deviance exact %.12g js %s R %s'%(dev(a['family'],y,w,L),sf['val:deviance'],rf.get('val:deviance')))
    print('   beta',{k:'%.8g'%v for k,v in zip(use,bb)},'\n   js  ',{k:'%.8g'%num(sf['est:'+k]) for k in names},'warn',e['now']['summary'].get('warnings'))
    # anova: sequential
    A=e['now'].get('anova',{}).get('fields') or {}; R=(e['r'].get('anova') or {}).get('fields') or {}
    for i in range(1,len(a['terms'])):
        key=[k.split('|')[1] for k in A if k.startswith('val:Resid. Dev|')][1:][i-1:i]
        rows=[k.split('|')[1] for k in A if k.startswith('val:Resid. Dev|')]
        tv=lambda nm:[re.sub(r'^(log|I|poly|factor)','',q) for q in nm.split(':')]
        # columns belonging to the first i rows (after NULL)
        def owner(nm):
            for ti,t in enumerate(rows[1:]):
                tq=t.split(':'); nq=nm.split(':')
                if len(tq)==len(nq) and all(z==u or (z in('g','h') or z.startswith('factor')) and u.startswith(z) for z,u in zip(tq,nq)): return ti
            return 99
        cols=[0]+[j for j,nm in enumerate(use) if j and owner(nm)<i]
        bs,Ls,its,cv=fitg([[r[j] for j in cols] for r in Z],y,w,a['family'],a['link'])
        print('   anova Resid. Dev|%s exact %.10g (%s) js %s R %s'%(rows[i],dev(a['family'],y,w,Ls),cv,A['val:Resid. Dev|'+rows[i]],R.get('val:Resid. Dev|'+rows[i],(e['r'].get('anova') or {}).get('error'))))
    pj=(e['now'].get('predict') or {}).get('fields') or {};pr=(e['r'].get('predict') or {}).get('fields') or {}
    if a['family'] in('poisson','binomial') and conv:
        for q in range(len(nd['x1'])):
            eta=sum(u*v for u,v in zip(row(nd,q),bb)); 
            v={'logit':lambda:1/(1+(-eta).exp()),'log':lambda:eta.exp(),'cloglog':lambda:1-(-eta.exp()).exp(),'probit':lambda:Phi_logs(eta)[0]}[a['link']]() if a['type']=='response' else eta
            print('   predict',q+1,'exact %.8g js %s R %s | se js %s R %s'%(v,pj.get('est:%d'%(q+1)),pr.get('est:%d'%(q+1)),pj.get('se:%d'%(q+1)),pr.get('se:%d'%(q+1))))
