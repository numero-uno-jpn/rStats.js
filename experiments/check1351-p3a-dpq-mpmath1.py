# 1.35.1 P3a: mpmath values of the new kinds of fuzz1351-distributions-dpq at their exact double arguments (60 and 120
# digits; "agree" when both agree to 1e-40). Run: python3 -I experiments/check1351-p3a-dpq-mpmath1.py (needs mpmath).
# The output is in experiments/check1351-p3a-log.md section 2. pf at 400 and 800 digits: the same expression at those precisions.
import mpmath as mp
def run(dps):
    mp.mp.dps = dps
    f = mp.mpf
    out = []
    def dln(x, m, s):
        z = (mp.log(f(x)) - f(m)) / f(s)
        return mp.exp(-z*z/2) / (f(x) * f(s) * mp.sqrt(2*mp.pi))
    def pln(x, m, s):
        z = (mp.log(f(x)) - f(m)) / f(s)
        return mp.ncdf(z)
    out.append(("dlnorm a", dln(5427558.721880707, 15.507, 5.0248973181253529e-253)))
    out.append(("dlnorm a: ln x - meanlog", mp.log(f(5427558.721880707)) - f(15.507)))
    out.append(("dlnorm b", dln(2.275045381235993, 0.82199999999999995, 5.1627428132941658e-19)))
    out.append(("dlnorm b: ln x - meanlog", mp.log(f(2.275045381235993)) - f(0.82199999999999995)))
    out.append(("dlnorm c", dln(5.6061138660717944e-69, -157.15451365258801, 4.2529741760467434e-272)))
    out.append(("plnorm d: ln x - meanlog (sdlog 0)", mp.log(f(1.6193097853019272)) - f(0.48199999999999998)))
    out.append(("plnorm e", pln(0.056983131132034036, -2.8650000000000002, 4.3439104262927019e-238)))
    out.append(("plnorm e: ln x - meanlog", mp.log(f(0.056983131132034036)) - f(-2.8650000000000002)))
    out.append(("plnorm f", pln(1.8663786452864723, 0.624, 4.5104475229786148e-39)))
    out.append(("plnorm f: ln x - meanlog", mp.log(f(1.8663786452864723)) - f(0.624)))
    a, r, x = f(4.4979588656557892e-278), f(3.3765478585210137e-54), f(2.2250738585072014e-308)
    out.append(("dgamma g", r**a * x**(a-1) * mp.exp(-r*x) / mp.gamma(a)))
    d1, d2, q = f(16.652999999999999), f(8.7923229954729006e-117), f(1e300)
    z = d1*q/(d1*q+d2)
    out.append(("pf h log", mp.log(mp.betainc(d1/2, d2/2, 0, z, regularized=True))))
    out.append(("pf h log via upper", mp.log(1 - mp.betainc(d2/2, d1/2, 0, d2/(d1*q+d2), regularized=True))))
    out.append(("dhyper i log", mp.log(f(412141592897)/(f(412141592897)+7))))
    df_, lp = f(1.6599999999999999), f(-468.09161358237088)
    def lF(t):
        return mp.log(mp.betainc(df_/2, f(1)/2, 0, df_/(df_+t*t), regularized=True)/2)
    t0 = -mp.exp((-lp + mp.log(df_)) / df_)  # a start from the tail's power law
    t = mp.findroot(lambda u: lF(-mp.exp(u)) - lp, mp.log(-t0))
    out.append(("qt j", -mp.exp(t)))
    d1, d2, x = f(6.1354610471641249e-117), f(4.4829263209672641e-273), f(1e300)
    ld = (d1/2)*mp.log(d1/d2) + (d1/2-1)*mp.log(x) - ((d1+d2)/2)*mp.log(1 + d1*x/d2) - mp.log(mp.beta(d1/2, d2/2))
    out.append(("df k log", ld))
    d1, d2 = f(2.2722084410182374e-48), f(1086.1002211246671)
    ld = (d1/2)*mp.log(d1/d2) + (d1/2-1)*mp.log(x) - ((d1+d2)/2)*mp.log(1 + d1*x/d2) - mp.log(mp.beta(d1/2, d2/2))
    out.append(("df probe log", ld))
    xs, s = f(2.0491649721193292e-185), f(2.4141456620011295e-188)
    e = mp.exp(-xs/s)
    out.append(("dlogis l", e/(s*(1+e)**2)))
    k, s = f(2.2642753398370728e-89), f(2.3652828355648362e-267)
    out.append(("pweibull m upper log", -(f(1e300)/s)**k))
    return out
a = run(60); b = run(120)
for (l, v), (_, w) in zip(a, b):
    print(l, mp.nstr(v, 20), "agree" if v == w or abs(v - w) <= abs(w) * mp.mpf(10)**-40 else "DIFFER " + mp.nstr(w, 20))
