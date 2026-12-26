from mpmath import *
mp.dps=50
F=mpf
# coxph, breslow, one covariate; curve at x=37.3 (Breslow) with its Aalen-type se
x=[F(s) for s in "36.8 37.1 36.2 35.1 36.2 36.3 36.8 37.4 37.2 376 36.2 36.6".split()]
st=[0,0,1,1,1,1,1,1,1,0,1,0]; t=[F(s) for s in "20 98 33 0.8 7.1 45 44 60 7.2 140 82 26".split()]
n=len(x)
def parts(b):
    U=F(0);I=F(0);rows=[]
    for i in sorted((i for i in range(n) if st[i]),key=lambda i:t[i]):
        R=[j for j in range(n) if t[j]>=t[i]];w=[exp(b*(x[j]-37)) for j in R];s0=fsum(w)
        m=fsum(a*x[j] for a,j in zip(w,R))/s0;U+=x[i]-m;I+=fsum(a*(x[j]-m)**2 for a,j in zip(w,R))/s0;rows.append((t[i],s0,m))
    return U,I,rows
b=F(0)
for _ in range(200):
    U,I,rows=parts(b);d=U/I
    if abs(d)>1:d=sign(d)
    b+=d
    if abs(d)<F(10)**-40:break
U,I,rows=parts(b);z=F('37.3');H=F(0);V=F(0);G=F(0)
print("beta",nstr(b,14),"se",nstr(1/sqrt(I),14))
for ti,s0,m in rows:
    e=exp(b*(z-37))/s0;H+=e;V+=e*e;G+=(z-m)*e
    print(nstr(ti,4),nstr(exp(-H),12),nstr(sqrt(V+G*G/I),12))
