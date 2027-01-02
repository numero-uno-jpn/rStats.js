from mpmath import *
import json
mp.dps=50
tcdf=lambda t,d: betainc(mpf(d)/2,mpf(1)/2,0,mpf(d)/(d+mpf(t)**2),regularized=True)/2
x=[5.1,4.9,6.2,5.8,6.0,5.5]; y=[4.1,4.5,5.0,4.8,4.3]
def welch(x,y):
    x=[mpf(v) for v in x];y=[mpf(v) for v in y];m=lambda v:sum(v)/len(v);s=lambda v:sum((e-m(v))**2 for e in v)/(len(v)-1)
    a,b=s(x)/len(x),s(y)/len(y);t=(m(x)-m(y))/sqrt(a+b);d=(a+b)**2/(a*a/(len(x)-1)+b*b/(len(y)-1)); return 2*betainc(d/2,mpf(1)/2,0,d/(d+t*t),regularized=True)/2
q=findroot(lambda z: ncdf(z)-mpf(1e-10),-6.36)
print(json.dumps({k:nstr(v,25) for k,v in dict(n196=ncdf(mpf(1.96)),n8=ncdf(-8),n20=ncdf(-20),q10=q,t4=tcdf(-4,5),t40=tcdf(-40,5),c200=gammainc(5,100,inf,regularized=True),b500=binomial(1000,500)*mpf(0.5)**1000,lg=loggamma(1+mpf(1e-10)) if False else loggamma(mpf(1.0000000001)),welch=welch(x,y)).items()}))
