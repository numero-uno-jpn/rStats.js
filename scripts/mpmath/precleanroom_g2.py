"""High-precision d/p/q of the distributions outside base R (G2 of the clean-room rewrite of 2026-12,
experiments/precleanroom-log.md), from the exact doubles of the inputs, for deciding the differences between the old
and new code. Reads the differences JSON of scripts/precleanroom-diff.ts and prints, per difference of a finite value,
the reference and the errors of old and new in units of the reference's ulp.

    uv run --with mpmath python scripts/mpmath/precleanroom_g2.py <differences.json> [name filter]
"""
import json, math, re, sys
import mpmath as mp

mp.mp.dps = 700

# the inputs of test/helpers/precleanroomCases.ts
FIXED = [-math.inf, -1e308, -3, -1, -0.5, 0, 5e-324, 1e-300, 0.1, 0.25, 0.5, 0.75, 0.9, 1 - 2**-53, 1, 1.5, 3, 1e308, math.inf, math.nan]
PS = [0, 5e-324, 1e-300, 1e-10, 0.1, 0.5, 0.9, 1 - 1e-10, 1 - 2**-53, 1, -0.1, 1.1, math.nan]
LOGPS = [-math.inf, -745, -700, -23, -2.3, -0.69, -0.105, -1e-10, -1e-300, 0, 0.1, math.nan]


def points(lo, hi):
    inner = []
    if math.isfinite(lo) and math.isfinite(hi) and lo < hi:
        inner = [lo + (hi - lo) * t for t in [0, 1e-12, 1e-3, 0.3, 0.5, 0.7, 1 - 1e-3, 1 - 1e-12, 1]]
    return FIXED + inner


def kumar_cdf_upper(x, a, b):
    return (1 - x**a) ** b


def kumar(kind, v, a, b):
    a, b = mp.mpf(a), mp.mpf(b)
    if kind == "d":
        x = mp.mpf(v)
        if x <= 0 or x >= 1:
            return None
        return a * b * x ** (a - 1) * (1 - x**a) ** (b - 1)
    if kind == "p":
        x = mp.mpf(v)
        if x <= 0 or x >= 1:
            return None
        return kumar_cdf_upper(x, a, b)  # the upper tail; the caller takes the requested form
    return None


def quantile_kumar(Q, a, b):
    """x with upper tail Q"""
    return (1 - Q ** (1 / mp.mpf(b))) ** (1 / mp.mpf(a))


FAMILIES = {"kumar": ("a", "b"), "invgamma": ("alpha", "beta")}


def parse(name):
    m = re.match(r"^([dpq])(\w+) (\{.*?\})( log)?( lowerTail (true|false) logP (true|false))?$", name)
    if not m:
        return None
    kind, fam, js = m.group(1), m.group(2), m.group(3)
    params = json.loads(js.replace('"Infinity"', "1e999").replace('"-Infinity"', "-1e999").replace('"NaN"', "NaN"))
    return kind, fam, params, bool(m.group(4)), m.group(6) == "true", m.group(7) == "true"


def ulps(x, ref):
    if ref is None:
        return None
    if isinstance(x, float) and math.isnan(x):
        return "nan"
    r = float(ref)
    if math.isinf(r) or r == 0 and ref != 0:
        return 0 if x == r else "range"
    u = math.ulp(r) if r != 0 else 5e-324
    return float(abs(mp.mpf(x) - ref) / u)


def invgamma_d(x, alpha, beta):
    x, a, b = mp.mpf(x), mp.mpf(alpha), mp.mpf(beta)
    if x <= 0 or not mp.isfinite(x):
        return None
    return mp.exp(a * mp.log(b) - (a + 1) * mp.log(x) - b / x - mp.loggamma(a))


def invgamma_upper(x, alpha, beta):
    """P[X > x] = P[Gamma(alpha) < beta / x]"""
    return mp.gammainc(mp.mpf(alpha), 0, mp.mpf(beta) / mp.mpf(x), regularized=True)


def quantile_error(x, target_lower, upper_fn, density_fn):
    """ulps of x from the true quantile: (F(x) - p) / f(x) over ulp(x)"""
    if not math.isfinite(x) or x <= 0:
        return None
    F = 1 - upper_fn(x)
    f = density_fn(x)
    if f is None or f == 0:
        return None
    return float(abs((F - target_lower) / f) / math.ulp(x))


def laplace_ref(kind, params, log, lower, logp, index):
    mu = params.get("mu")
    sg = params.get("sigma")
    mu = 0.0 if mu is None else mu
    sg = 1.0 if sg is None else sg
    if not (math.isfinite(mu) and math.isfinite(sg) and sg > 0):
        return None
    M, S = mp.mpf(mu), mp.mpf(sg)
    if kind in ("d", "p"):
        x = points(mu - 20, mu + 20)[index]
        if not math.isfinite(x):
            return None
        z = (mp.mpf(x) - M) / S
        if kind == "d":
            f = mp.exp(-abs(z)) / (2 * S)
            return mp.log(f) if log else f
        small = mp.exp(-abs(z)) / 2
        P = small if z < 0 else 1 - small
        v = P if lower else 1 - P
        return mp.log(v) if logp else v
    p = (LOGPS if logp else PS)[index]
    if not math.isfinite(p):
        return None
    pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
    if not (0 < pr < 1):
        return None
    P = pr if lower else 1 - pr
    return M + S * mp.log(2 * P) if P <= 0.5 else M - S * mp.log(2 * (1 - P))


def pareto_ref(kind, params, log, lower, logp, index):
    a = params.get("a")
    b = params.get("b")
    a = 1.0 if a is None else a
    b = 1.0 if b is None else b
    if not (math.isfinite(a) and math.isfinite(b) and a > 0 and b > 0):
        return None
    A, B = mp.mpf(a), mp.mpf(b)
    if kind in ("d", "p"):
        x = points(b, b * 100)[index]
        if not (math.isfinite(x) and x > b):
            return None
        X = mp.mpf(x)
        if kind == "d":
            f = A / B * (B / X) ** (A + 1)
            return mp.log(f) if log else f
        Q = (B / X) ** A
        v = 1 - Q if lower else Q
        return mp.log(v) if logp else v
    p = (LOGPS if logp else PS)[index]
    if not math.isfinite(p):
        return None
    pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
    if not (0 < pr < 1):
        return None
    Q = 1 - pr if lower else pr
    return B * Q ** (-1 / A)


def arcsine_ref(kind, params, log, lower, logp, index):
    a = params.get("a")
    b = params.get("b")
    a = 0.0 if a is None else a
    b = 1.0 if b is None else b
    if not (math.isfinite(a) and math.isfinite(b) and a < b):
        return None
    A, B = mp.mpf(a), mp.mpf(b)
    W = B - A
    if kind in ("d", "p"):
        x = points(a, b)[index]
        if not (math.isfinite(x) and a < x < b):
            return None
        X = mp.mpf(x)
        if kind == "d":
            f = 1 / (mp.pi * mp.sqrt((X - A) * (B - X)))
            return mp.log(f) if log else f
        P = 2 / mp.pi * mp.asin(mp.sqrt((X - A) / W))
        v = P if lower else 1 - P
        return mp.log(v) if logp else v
    p = (LOGPS if logp else PS)[index]
    if not math.isfinite(p):
        return None
    pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
    if not (0 < pr < 1):
        return None
    P = pr if lower else 1 - pr
    return A + W * mp.sin(mp.pi * P / 2) ** 2


def triang_ref(kind, params, log, lower, logp, index):
    a = params.get("a"); b = params.get("b"); c = params.get("c")
    a = -1.0 if a is None else a
    b = 1.0 if b is None else b
    if c is None:
        c = (a + b) / 2 if math.isfinite(a + b) else a / 2 + b / 2
    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(c) and a < b and a <= c <= b):
        return None
    A, B, C = mp.mpf(a), mp.mpf(b), mp.mpf(c)
    W = B - A
    if kind in ("d", "p"):
        x = points(a, b)[index]
        if not (math.isfinite(x) and a < x < b):
            return None
        X = mp.mpf(x)
        if kind == "d":
            f = 2 * (X - A) / (W * (C - A)) if X < C else (2 / W if X == C else 2 * (B - X) / (W * (B - C)))
            return mp.log(f) if log else f
        P = (X - A) ** 2 / (W * (C - A)) if X <= C and C > A else 1 - (B - X) ** 2 / (W * (B - C))
        v = P if lower else 1 - P
        return mp.log(v) if logp else v
    p = (LOGPS if logp else PS)[index]
    if not math.isfinite(p):
        return None
    pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
    if not (0 < pr < 1):
        return None
    P = pr if lower else 1 - pr
    return A + mp.sqrt(P * W * (C - A)) if P <= (C - A) / W else B - mp.sqrt((1 - P) * W * (B - C))


def reference(kind, fam, params, log, lower, logp, index):
    if fam == "triang":
        return triang_ref(kind, params, log, lower, logp, index)
    if fam == "arcsine":
        return arcsine_ref(kind, params, log, lower, logp, index)
    if fam == "pareto":
        return pareto_ref(kind, params, log, lower, logp, index)
    if fam == "laplace":
        return laplace_ref(kind, params, log, lower, logp, index)
    if fam == "invgamma":
        al, be = params.get("alpha"), params.get("beta")
        be = 1.0 if be is None else be
        if not (al > 0 and be > 0 and math.isfinite(al) and math.isfinite(be)):
            return None
        if kind == "d":
            x = points(0, math.inf)[index]
            r = invgamma_d(x, al, be)
            return None if r is None else (mp.log(r) if log else r)
        if kind == "p":
            x = points(0, math.inf)[index]
            if not (x > 0 and math.isfinite(x)):
                return None
            Q = invgamma_upper(x, al, be)
            v = 1 - Q if lower else Q
            return mp.log(v) if logp else v
        if kind == "q":
            p = (LOGPS if logp else PS)[index]
            if not math.isfinite(p):
                return None
            pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
            if not (0 < pr < 1):
                return None
            return ("residual", (pr if lower else 1 - pr), lambda x: invgamma_upper(x, al, be), lambda x: invgamma_d(x, al, be))
        return None
    if fam != "kumar":
        return None
    a, b = params.get("a"), params.get("b")
    if not (isinstance(a, float) or isinstance(a, int)) or not (a > 0 and b > 0 and math.isfinite(a) and math.isfinite(b)):
        return None
    if kind == "d":
        x = points(0, 1)[index]
        r = kumar("d", x, a, b)
        if r is None:
            return None
        return mp.log(r) if log else r
    if kind == "p":
        x = points(0, 1)[index]
        Q = kumar("p", x, a, b)
        if Q is None:
            return None
        P = 1 - Q
        v = P if lower else Q
        return mp.log(v) if logp else v
    if kind == "q":
        p = (LOGPS if logp else PS)[index]
        if not math.isfinite(p):
            return None
        pr = mp.exp(mp.mpf(p)) if logp else mp.mpf(p)
        if not (0 < pr < 1):
            return None
        Q = 1 - pr if lower else pr
        return quantile_kumar(Q, a, b)
    return None


def main():
    diffs = json.load(open(sys.argv[1]))
    pat = sys.argv[2] if len(sys.argv) > 2 else ""
    for d in diffs:
        if pat and pat not in d["name"]:
            continue
        p = parse(d["name"])
        m = re.match(r"^\[(\d+)\]$", d["field"])
        if not p or not m:
            continue
        kind, fam, params, log, lower, logp = p
        try:
            ref = reference(kind, fam, params, log, lower, logp, int(m.group(1)))
        except Exception as e:
            print(d["name"], d["field"], "ref error", e)
            continue
        try:
            old, new = float(d["old"]), float(d["new"])
        except ValueError:
            print(f"{d['name']:60} {d['field']:6} old {d['old']} new {d['new']} (not numbers)")
            continue
        if isinstance(ref, tuple):
            _, target, upper_fn, density_fn = ref
            o, n = quantile_error(old, target, upper_fn, density_fn), quantile_error(new, target, upper_fn, density_fn)
            print(f"{d['name']:60} {d['field']:6} ref {'(residual)':>26}  old {o if not isinstance(o, float) else round(o, 2)} ({d['old']})  new {n if not isinstance(n, float) else round(n, 2)} ({d['new']})")
            continue
        o, n = ulps(old, ref), ulps(new, ref)
        rs = mp.nstr(ref, 17) if ref is not None else "None"
        print(f"{d['name']:60} {d['field']:6} ref {rs[:26]:>26}  old {o if not isinstance(o, float) else round(o, 2)} ({d['old']})  new {n if not isinstance(n, float) else round(n, 2)} ({d['new']})")


main()
