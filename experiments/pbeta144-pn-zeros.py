"""1.44.0 (pbeta at b = 1.4): the real zeros in b of the coefficients p_n of (sinh(w)/w)^(b - 1) in w^(2n), n = 1..30,
b in (0, 40] (the region of src/special/incbetLargeA.ts), from Miller's recurrence p_n = (1/n) sum_k (k b - n) p_(n-k)/(2k+1)!
with p_n as exact polynomials in b. Output in experiments/pbeta144-pn-zeros.txt.

    python3 -I experiments/pbeta144-pn-zeros.py   (needs mpmath)
"""
from fractions import Fraction as F
import mpmath as mp
mp.mp.dps = 50
N = 30
fact = [1]
for k in range(1, 2*N+2): fact.append(fact[-1]*k)
def padd(p, q):
    r = [F(0)]*max(len(p), len(q))
    for i, c in enumerate(p): r[i] += c
    for i, c in enumerate(q): r[i] += c
    return r
def pmul(p, q):
    r = [F(0)]*(len(p)+len(q)-1)
    for i, a in enumerate(p):
        for j, b in enumerate(q): r[i+j] += a*b
    return r
P = [[F(1)]]
for n in range(1, N+1):
    s = [F(0)]
    for k in range(1, n+1):
        s = padd(s, pmul([F(-n, fact[2*k+1]), F(k, fact[2*k+1])], P[n-k]))
    P.append([c / n for c in s])
for n in range(1, N+1):
    coeffs = [mp.mpf(c.numerator)/c.denominator for c in reversed(P[n])]
    rts = mp.polyroots(coeffs, maxsteps=500, extraprec=400)
    real = sorted(float(mp.re(r)) for r in rts if abs(mp.im(r)) < 1e-20 and 0 < mp.re(r) <= 40 and abs(mp.re(r)-1) > 1e-12)
    print(n, real)
