# 1.35.1 P3 (p3c): mpmath values of the fourth seed's new kinds of fuzz1351-distributions-dpq at their exact double
# arguments (300 and 600 digits: the F density's terms cancel from 1e124). Run: python3 -I
# experiments/check1351-p3c-dpq-mpmath1.py (needs mpmath). The output is in experiments/check1351-p3a-log.md section 3.
import mpmath as mp

def run(dps):
    mp.mp.dps = dps
    f = mp.mpf
    out = []
    d1, d2 = f(6.5799959297905676e+121), f(2.3103934966600895e-216)
    for x in [2.1459955977858654e-218, 1]:
        x = f(x)
        out.append(("df(%s, 6.58e121, 2.31e-216, log)" % mp.nstr(x, 17), (d1 / 2) * mp.log(d1 / d2) + (d1 / 2 - 1) * mp.log(x)
                    - (d1 + d2) / 2 * mp.log1p(d1 * x / d2) - mp.log(mp.beta(d1 / 2, d2 / 2))))
    d1, d2 = f(3.2092460612292067e-231), f(9.3043690910329934e+230)
    for x in [3.0452901858978446e+234, 4.9363814636100901e+234]:
        x = f(x)
        out.append(("df(%s, 3.21e-231, 9.30e230, log) (seed 1351015)" % mp.nstr(x, 17), (d1 / 2) * mp.log(d1 / d2) + (d1 / 2 - 1) * mp.log(x)
                    - (d1 + d2) / 2 * mp.log1p(d1 * x / d2) - mp.log(mp.beta(d1 / 2, d2 / 2))))
    x, m, s = f(1e300), f(11.927), f(8.9893711528932678e+52)
    out.append(("dlnorm(1e300, 11.927, 8.99e52, log)", -mp.log(x * s * mp.sqrt(2 * mp.pi)) - ((mp.log(x) - m) / s) ** 2 / 2))
    for x, loc, sc in [(-1e100, 13.048, 1.4643839038747378e-213), (1e300, 0, 5.5218303165829022e-15), (-1e300, 0, 5.5218303165829022e-15)]:
        z = (f(x) - f(loc)) / f(sc)
        out.append(("pcauchy(%g, %g, %g, log)" % (x, loc, sc), mp.log(mp.mpf(1) / 2 + mp.atan(z) / mp.pi)))
    out.append(("qcauchy(-1072.05, 0, 1.025e-188, log.p): log(-q)",
                mp.log(-f(1.0251289116484586e-188) * mp.tan(mp.pi * (mp.exp(f(-1072.0499204494631)) - mp.mpf(1) / 2)))))
    x, a, sc = f(7.9822695240652785e-282), f(1.4507399566793507e-120), f(9.5606499405883684e-285)
    out.append(("dgamma(7.98e-282, 1.45e-120, scale 9.56e-285, log)", (a - 1) * mp.log(x) - x / sc - mp.loggamma(a) - a * mp.log(sc)))
    sz, mu = f(1.009850345069664e-199), f(8.4571522307372265e+234)
    out.append(("dnbinom(0, 1.01e-199, mu 8.46e234, log)", sz * mp.log(sz / (sz + mu))))
    # qgamma(p, shape, scale, upper) for a tiny shape: P[G <= x] ~ x^a / Gamma(a + 1), so log x = (log(1 - p_upper) + lgamma(a + 1)) / a
    a, sc = f(9.2784060221416438e-158), f(1.3147033611891045e+17)
    out.append(("qgamma(0.912, 9.28e-158, scale 1.31e17, upper): log q", mp.log(sc) + (mp.log(1 - f(0.91200000000000003)) + mp.loggamma(a + 1)) / a))
    return out

lo, hi = run(300), run(600)
for (name, v), (_, w) in zip(lo, hi):
    mp.mp.dps = 60
    print("%s: %s%s" % (name, mp.nstr(w, 17), "" if abs(v - w) <= mp.mpf(10) ** -40 * max(1, abs(w)) else "  (300 digits: %s)" % mp.nstr(v, 17)))
