import json,math,re
exec(open('/private/tmp/claude-501/s/026722924481/scratchpad/triage/w.py').read().split("for e in d:")[0].replace("sys.argv[1]","'/private/tmp/claude-501/s/026722924481/scratchpad/triage/wk.json'"))
import time; t0=time.time(); res=Counter()
num=lambda s:float('inf') if s in('Infinity','Inf') else float('-inf') if s in('-Infinity','-Inf') else float(s)
for e in d:
    c=e['c'];a=c['args'];f=c['frames']['d']; js=e['now']['test']['fields']; R=e['r']['test']['fields']
    if 'lo:' not in js or a['design']!='two' or a.get('exact',True) is False: continue
    if time.time()-t0>85: print('stopped at',c['id']);break
    alt=a.get('alternative','two.sided').replace('.sided','')
    al=1-F(a.get('confLevel','.95')); g=f['g']; lv=sorted(set(q for q,v in zip(g,f['y']) if q is not None and v is not None))
    x=[fr(v) for v,h in zip(f['y'],g) if h==lv[0] and v is not None]; y=[fr(v) for v,h in zip(f['y'],g) if h==lv[1] and v is not None]
    if len(x)>=50 or len(y)>=50: continue
    D=sorted(set(p-q for p in x for q in y)); 
    ok=lambda t:two(x,y,t,True,True,alt)[1]>al
    # bisection from an accepted centre: P monotone on each side nearly; check neighbours
    reg=[]  # regions index: 0 = below D0, 2i+1 = D[i], 2i+2 = after D[i]
    def T_(k): return D[0]-1 if k==0 else D[(k-1)//2] if k%2 else ((D[k//2-1]+D[k//2])/2 if k//2<len(D) else D[-1]+1)
    memo={}
    def A(k):
        if k not in memo: memo[k]=ok(T_(k))
        return memo[k]
    M=2*len(D); mid=[k for k in range(M+1) if D and (k==M//2)][0]
    if alt=='less': mid=0
    if alt=='greater': mid=M
    if not A(mid): res['centre rejected']+=1; print(c['id'],'centre'); continue
    if A(0): lo=float('-inf')
    else:
        l,h=0,mid
        while h-l>1:
            q=(l+h)//2
            if A(q):h=q
            else:l=q
        for q in range(max(0,l-6),l):
            if A(q): h=q;break
        lo=float(D[(h-1)//2])
    if A(M): hi=float('inf')
    else:
        l,h=mid,M
        while h-l>1:
            q=(l+h)//2
            if A(q):l=q
            else:h=q
        for q in range(min(M,h+6),h,-1):
            if A(q): l=q;break
        hi=float(D[(l-1)//2] if l%2 else D[l//2])
    w=min((float(D[i+1]-D[i]) for i in range(len(D)-1)),default=1)
    eq=lambda u,v:u==v or abs(u-v)<1e-6*max(abs(u),abs(v),1e-300) or abs(u-v)<.3*w
    J=[num(js[k]) for k in('lo:','hi:')]; Q=[num(R[k]) for k in('lo:','hi:')]
    j=eq(J[0],lo) and eq(J[1],hi); r=eq(Q[0],lo) and eq(Q[1],hi)
    res['js '+str(j)+' R '+str(r)]+=1
    if not j: res['js narrower' if J[0]>=lo and J[1]<=hi or eq(J[0],lo) and J[1]<=hi or eq(J[1],hi) and J[0]>=lo else 'js wider/other']+=1
    if not r: res['R narrower' if (eq(Q[0],lo) or Q[0]>lo) and (eq(Q[1],hi) or Q[1]<hi) else 'R wider/other']+=1
    if len(x)+len(y)<16 or res['js False R True']<3: print(c['id'],len(x),len(y),alt,'inv',(lo,hi),'js',J,'R',Q)
print(res)
