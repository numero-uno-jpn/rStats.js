# Which third term does the expansion of Mauchly's p value have, 3p (p: the dimension tested) or 3k (k: measurements)?
# The exact distribution of L = -log W from the moments of W under sphericity (p contrasts, n degrees of freedom),
#   E W^h = p^(ph) G(pn/2) / G(pn/2 + ph) * prod_{i=1..p} G((n+1-i)/2 + h) / G((n+1-i)/2),
# by inversion of the characteristic function (Gil-Pelaez), against both expansions.
from mpmath import mp, mpf, mpc, loggamma, log, exp, quad, pi, gammainc, linspace, im
mp.dps = 20
def cf(t, p, n):  # E exp(i t L) = E W^(-i t)
    h = mpc(0, -t)
    s = p*h*log(p) + loggamma(mpf(p*n)/2) - loggamma(mpf(p*n)/2 + p*h)
    for i in range(1, p+1):
        a = mpf(n+1-i)/2
        s += loggamma(a+h) - loggamma(a)
    return exp(s)
def exact(L, p, n):
    f = lambda t: im(exp(mpc(0, -t*L))*cf(t, p, n))/t
    return mpf(1)/2 + quad(f, [0, 1, 3, 6, 10, 20, 40, 80, 160, 320])/pi
up = lambda q, df: gammainc(mpf(df)/2, q/2, mp.inf, regularized=True)
def approx(L, p, n, third):
    rho = 1 - mpf(2*p*p+p+2)/(6*p*n)
    w2 = (p+2)*(p-1)*(p-2)*(2*p**3+6*p*p+3*third+2)/(288*(n*p*rho)**2)
    z = n*rho*L; f = mpf(p*(p+1))/2-1
    return up(z, f) + w2*(up(z, f+4)-up(z, f))
for p, n in [(3, 20), (3, 60), (4, 30), (4, 100), (6, 60)]:
    for q in (0.7, 1.0, 1.6):
        f = p*(p+1)/2-1
        L = mpf(q*f)/n
        e = exact(L, p, n)
        print(p, n, q, mp.nstr(e, 10), "3p error", mp.nstr(approx(L, p, n, p)-e, 3), " 3k error (k=p+1)", mp.nstr(approx(L, p, n, p+1)-e, 3))
# The coefficient itself: Box's omega2 = -1/6 (sum B3(beta + xi)/(rho x)^2 - B3(eps)/(rho y)^2) of W^(n/2), x = n/2 (p times),
# xi = (1-i)/2, y = pn/2; solved for the third term
from mpmath import bernpoly
for p, n in [(3, 20), (4, 30), (6, 60), (7, 25)]:
    rho = 1 - mpf(2*p*p+p+2)/(6*p*n); x = mpf(n)/2; y = mpf(p*n)/2
    w = -(sum(bernpoly(3, (1-rho)*x + mpf(1-i)/2) for i in range(1, p+1))/(rho*x)**2 - bernpoly(3, (1-rho)*y)/(rho*y)**2)/6
    print("p", p, "n", n, "third term", mp.nstr(w*288*(n*p*rho)**2/((p+2)*(p-1)*(p-2)) - (2*p**3+6*p*p+2), 10), "= 3p", 3*p)
