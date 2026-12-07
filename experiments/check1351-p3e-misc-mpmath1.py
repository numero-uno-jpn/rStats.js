# 1.35.1 P3e: mpmath values of fuzz1351-distributions-misc cases where rStats.js and mvtnorm differ by more than their
# error estimates (experiments/check1351-p3a-log.md section 12). Run: python3 -I experiments/check1351-p3e-misc-mpmath1.py
# (needs mpmath).
import mpmath as mp
mp.mp.dps = 40
f = mp.mpf
Phi = lambda x: mp.ncdf(x)
def box(lo, up):
    p = f(1)
    for a, b in zip(lo, up):
        p *= Phi(f(b)) - Phi(f(a))
    return p
def bvn(a1, b1, a2, b2, rho):
    rho = f(rho); s = mp.sqrt(1 - rho ** 2)
    g = lambda x: mp.npdf(x) * (Phi((f(b2) - rho * x) / s) - Phi((f(a2) - rho * x) / s))
    pts = [f(a1)] + sorted({mp.mpf(v) for v in [f(b2) / rho, f(a2) / rho] if f(a1) < v < f(b1)}) + [f(b1)]
    return mp.quad(g, pts)
inf = mp.inf
print("#428 identity (sigma diagonal), 2-d:", mp.nstr(box([-inf, -inf], [f(1.3200000000000001) / mp.sqrt(f(4.1127840000000004)), f(0.85699999999999998) / mp.sqrt(f(6.6254759999999999))]), 20),
      "(rStats.js 0.46804340784676673, R 0.46804340784675003)")
# a singular correlation of ones: P(max lower < X < min upper)
for lab, lo, up, js, r in [("#11", [-1.29, -1.101, -1.1319999999999999], [1.2389999999999999, 0.8620000000000001, 0.28300000000000014], "0.47596325291829206", "0.47596325291809383"),
                           ("#463", [-0.81599999999999995, -0.14499999999999999, -1.71], [0.98299999999999998, 0.59999999999999998, 1.0289999999999999], "?", "0.28339144635484997"),
                           ("#312", [-1.7889999999999999, -1.5900000000000001], [0.75000000000000022, 0.37599999999999989], "0.5906241494708805", "0.59062414947105013")]:
    print(lab, "all-ones correlation:", mp.nstr(Phi(f(min(up))) - Phi(f(max(lo))), 20), "(rStats.js", js, ", R", r, ")")
print("#274 rho 0.999:", mp.nstr(bvn(-inf, f(1.3779999999999999), -inf, f(1.1379999999999999), 0.999), 20), "(rStats.js 0.8724397588324032, R 0.87243975877555924)")
print("#402 identity tail, 3-d:", mp.nstr(box([6.423, 7.9790000000000001, 7.742], [inf, inf, inf]), 20), "(rStats.js 2.5362649382791916e-40, R NaN)")
mp.mp.dps = 50
print("pbvnorm rho 0.99999999991829469:", mp.nstr(bvn(f(-0.30499999999999999), f(1.5720000000000001), f(-1.6970000000000001), f(0.21999999999999997), f(0.99999999991829469)), 20),
      "(rStats.js 0.2068813464883797, R 0.20688134649786949)")
