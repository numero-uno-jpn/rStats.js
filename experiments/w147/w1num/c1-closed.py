# Closed forms of the profile limits of intercept-only fits with every prior weight s (glmConfint, item 1).
# poisson y = 1,2,3,4: 20 s (e^t - 1 - t) = c^2, b = log 2.5 + t; binomial y = 0,1,0,1: b = +-2 acosh(exp(c^2 / (8 s))).
import mpmath as mp
mp.mp.dps = 1300
c = mp.sqrt(2) * mp.erfinv(mp.mpf("0.95"))
def bisect(f, a, b, n=5000):
    fa = f(a)
    for _ in range(n):
        m = (a + b) / 2
        fm = f(m)
        if (fm < 0) == (fa < 0): a, fa = m, fm
        else: b = m
        if abs(b - a) <= abs(m) * mp.mpf(10) ** (-80): break
    return (a + b) / 2
def pois(s):
    s = mp.mpf(s)
    f = lambda t: 20 * s * (mp.expm1(t) - t) - c**2
    hi = mp.mpf(10) ** -700
    while f(hi) < 0: hi *= 2
    lo = -mp.mpf(10) ** -700
    while f(lo) < 0: lo *= 2
    return mp.log(mp.mpf("2.5")) + bisect(f, lo, lo / 2), mp.log(mp.mpf("2.5")) + bisect(f, hi / 2, hi)
def binom(s):
    x = c**2 / (8 * mp.mpf(s))
    v = 2 * mp.log1p(mp.expm1(x) + mp.sqrt(mp.expm1(2 * x)))
    return -v, v
for s in ["1", "1e-10", "1e100", "1e300", "1e-300", "1048576", "1e7"]:
    lo, up = pois(s)
    print("pois", s, mp.nstr(lo, 20), mp.nstr(up, 20))
    lo, up = binom(s)
    print("binom", s, mp.nstr(lo, 20), mp.nstr(up, 20))
