# A1 item 4 (special1b1 deep): mpmath's values (60 digits) at the points where rStats.js and R differ
# (c15-special1b1.mts writes them): which of the two is closer to the truth, and by how many ulps.
#   uv run --with mpmath python experiments/w148/a1/c15-judge.py <special-diff.json>
import json, sys
import mpmath as mp
mp.mp.dps = 60
rows = json.load(open(sys.argv[1]))
def truth(d):
    f = d["fn"]
    D = lambda k: mp.mpf(float(d[k]))  # the exact double of the argument
    if f == "gamma": return mp.gamma(D("x"))
    if f == "lgamma": return mp.log(abs(mp.gamma(D("x")))) if abs(D("x")) < 1e5 else mp.loggamma(D("x")).real
    a, lower, lg = D("a"), d["lower"], d["log"]
    if f == "pgamma":
        x = D("x")
        q = mp.gammainc(a, x, mp.inf, regularized=True)  # the upper tail (mpmath's lower series does not converge at a = 1e10)
        p = 1 - q if lower else q
        return mp.log(p) if lg else p
    if f == "qgamma":
        p = D("p"); p = mp.exp(p) if lg else p
        target = p if lower else 1 - p
        g = lambda x: mp.gammainc(a, 0, x, regularized=True) - target
        x0 = mp.mpf(d["r"]) if mp.mpf(d["r"]) > 0 else mp.mpf(d["mine"])
        return mp.findroot(g, x0)
for d in rows:
    try:
        t = truth(d)
    except Exception as e:
        print(f'{d["fn"]:7s} {json.dumps({k: d[k] for k in d if k not in ("fn", "mine", "r", "rel")})[:70]:72s} mpmath failed: {type(e).__name__}'); continue
    mine, r = mp.mpf(d["mine"]), mp.mpf(d["r"])
    ulp = lambda v: max(abs(float(v)) * 2.0 ** -52, 5e-324)
    em, er = abs(mine - t), abs(r - t)
    print(f'{d["fn"]:7s} {json.dumps({k: d[k] for k in d if k not in ("fn", "mine", "r", "rel")})[:70]:72s} truth {mp.nstr(t, 17):24s} rStats.js {float(em / ulp(t)):9.3g} ulp  R {float(er / ulp(t)):9.3g} ulp  {"rStats.js" if em < er else "R" if er < em else "tie"} closer')
