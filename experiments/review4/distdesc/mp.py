from decimal import Decimal as D, getcontext, localcontext
from fractions import Fraction
from math import comb
getcontext().prec=130; getcontext().Emin=-10**9; getcontext().Emax=10**9
def _pi():
    # Machin
    def atan_inv(n):
        x=D(1)/n; s=x; t=x; k=1; n2=n*n
        while abs(t)>D(10)**-140:
            t=-t/n2; k+=2; s+=t/k
        return s
    return 4*(4*atan_inv(5)-atan_inv(239))
PI=_pi()
B=[Fraction(1)]
for m in range(1,121):
    B.append(-sum(comb(m+1,j)*B[j] for j in range(m))/(m+1))
def fd(f): return D(f.numerator)/D(f.denominator)
BD=[fd(b) for b in B]
def sinpi(x):
    n=int(x.to_integral_value()); r=(x-n)*PI; s=r;t=r;k=1
    while abs(t)>abs(s)*D(10)**-128 and t!=0:
        t=-t*r*r/((k+1)*(k+2));k+=2;s+=t
    return -s if n%2 else s
def cospi(x):
    n=int(x.to_integral_value()); r=(x-n)*PI; s=D(1);t=D(1);k=0
    while abs(t)>D(10)**-135 and t!=0:
        t=-t*r*r/((k+1)*(k+2));k+=2;s+=t
    return -s if n%2 else s
def lgam(x): # x>0
    p=D(1)
    while x<60: p*=x; x+=1
    s=(x-D('0.5'))*x.ln()-x+(2*PI).ln()/2
    for k in range(1,60): s+=BD[2*k]/(2*k*(2*k-1))/x**(2*k-1)
    return s-p.ln()
def rgamma(x): # 1/gamma
    if x>0: return (-lgam(x)).exp()
    if x==x.to_integral_value(): return D(0)
    return sinpi(x)*lgam(1-x).exp()/PI
def digam(x):
    if x<0: return digam(1-x)-PI*cospi(x)/sinpi(x)
    s=D(0)
    while x<60: s-=1/x; x+=1
    s+=x.ln()-1/(2*x)
    for k in range(1,60): s-=BD[2*k]/(2*k)/x**(2*k)
    return s
def bser(v,x,sg):
    h=x/2; h2=sg*h*h; t=(v*h.ln()).exp()*rgamma(v+1); s=t; k=0
    if v<0 and v==v.to_integral_value(): raise ValueError
    while True:
        k+=1; t=t*h2/(k*(k+v)); s+=t
        if abs(t)<=abs(s)*D(10)**-125 and k>abs(v)+5: return s
def nudge(v): return v+D(10)**-45 if v==v.to_integral_value() or abs(v)<D(10)**-45 else v
def J(v,x):
    if v<0 and v==v.to_integral_value(): return (-1)**int(-v)*J(-v,x)
    return bser(nudge(v),x,-1)
def I(v,x):
    if v<0 and v==v.to_integral_value(): return I(-v,x)
    return bser(nudge(v),x,1)
def Y(v,x):
    v=nudge(v); return (bser(v,x,-1)*cospi(v)-bser(-v,x,-1))/sinpi(v)
def K(v,x):
    v=nudge(v); return PI/2*(bser(-v,x,1)-bser(v,x,1))/sinpi(v)
