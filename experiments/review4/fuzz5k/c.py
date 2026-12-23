import json,math
from fractions import Fraction as F
from decimal import Decimal as D,getcontext
getcontext().prec=60
for e in json.load(open('/private/tmp/claude-501/s/026722924481/scratchpad/triage/k2.json')):
    c=e['c']
    if c['fn']!='corTest':continue
    fr=c['frames']['d']; ks=list(fr); print(c['id'],c['args'],ks,{k:v[:5] for k,v in fr.items()},json.dumps(c.get('args')))
    a,b=[k for k in ks if k in('x','y')][:2]
    for name,conv in(('doubles as given',F),('typed decimals (15 digits)',lambda v:F('%.15g'%v))):
        P=[(conv(p),conv(q)) for p,q in zip(fr[a],fr[b]) if p is not None and q is not None];n=len(P)
        mx=sum(p for p,_ in P)/n;my=sum(q for _,q in P)/n
        sxx=sum((p-mx)**2 for p,_ in P);syy=sum((q-my)**2 for _,q in P);sxy=sum((p-mx)*(q-my) for p,q in P)
        one=1-sxy*sxy/(sxx*syy)
        t='inf' if one==0 else float(D((sxy*sxy/(sxx*syy)).numerator)/D((sxy*sxy/(sxx*syy)).denominator)*(n-2)/ (D(one.numerator)/D(one.denominator)))**.5
        print('  ',name,'n',n,'t =',t,'1-r^2',float(one))
    print('   js',e['now']['test']['fields']['stat:'],'rel',e['rel']['test']['fields']['stat:'],'R',e['r']['test']['fields']['stat:'])
