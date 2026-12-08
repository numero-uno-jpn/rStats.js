"""High-precision moments of distSummary's distributions, from the exact doubles of the parameters, for deciding the
differences between the old and new code (experiments/precleanroom-log.md). Reads the differences JSON (name, field,
old, new) and prints, per difference, the reference and the errors of old and new in units of the reference's ulp."""
import json, sys, math
import mpmath as mp

def mpf(x):
    if x is None:
        return None
    return mp.mpf(x)

def moments(dist, p):
    """(mean, variance, skewness, kurtosis, mode) as mpf, None where undefined, mp.inf where infinite"""
    g = lambda k, d=None: (mpf(p[k]) if k in p and p[k] is not None else (mpf(d) if d is not None else None))
    inf = mp.inf
    if dist == "norm":
        m, s = g("mean", 0), g("sd", 1)
        return m, s * s, 0, 0, m
    if dist == "lnorm":
        mu, s = g("meanlog", 0), g("sdlog", 1)
        w = mp.exp(s * s)
        return mp.exp(mu + s * s / 2), (w - 1) * mp.exp(2 * mu + s * s), (w + 2) * mp.sqrt(w - 1), w**4 + 2 * w**3 + 3 * w**2 - 6, mp.exp(mu - s * s)
    if dist == "unif":
        a, b = g("min", 0), g("max", 1)
        return (a + b) / 2, (b - a) ** 2 / 12, 0, mpf(-6) / 5, None
    if dist == "exp":
        r = g("rate", 1)
        return 1 / r, 1 / r**2, 2, 6, 0
    if dist == "gamma":
        k = g("shape")
        sc = g("scale") if "scale" in p else 1 / g("rate", 1)
        return k * sc, k * sc * sc, 2 / mp.sqrt(k), 6 / k, (k - 1) * sc if k >= 1 else 0
    if dist == "chisq":
        k = g("df")
        return k, 2 * k, mp.sqrt(8 / k), 12 / k, max(k - 2, 0)
    if dist == "beta":
        a, b = g("shape1"), g("shape2")
        s = a + b
        sk = 2 * (b - a) * mp.sqrt(s + 1) / ((s + 2) * mp.sqrt(a * b))
        ku = 6 * ((a - b) ** 2 * (s + 1) - a * b * (s + 2)) / (a * b * (s + 2) * (s + 3))
        mode = (a - 1) / (s - 2) if a > 1 and b > 1 else None
        return a / s, a * b / (s * s * (s + 1)), sk, ku, mode
    if dist == "f":
        d1, d2 = g("df1"), g("df2")
        mean = d2 / (d2 - 2) if d2 > 2 else None
        var = 2 * d2**2 * (d1 + d2 - 2) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) if d2 > 4 else (inf if d2 > 2 else None)
        sk = (2 * d1 + d2 - 2) * mp.sqrt(8 * (d2 - 4)) / ((d2 - 6) * mp.sqrt(d1 * (d1 + d2 - 2))) if d2 > 6 else None
        ku = 12 * (d1 * (5 * d2 - 22) * (d1 + d2 - 2) + (d2 - 4) * (d2 - 2) ** 2) / (d1 * (d2 - 6) * (d2 - 8) * (d1 + d2 - 2)) if d2 > 8 else None
        mode = (d1 - 2) / d1 * d2 / (d2 + 2) if d1 > 2 else 0
        return mean, var, sk, ku, mode
    if dist in ("logis",):
        s = g("scale", 1)
        return g("location", 0), s * s * mp.pi**2 / 3, 0, mpf(6) / 5, g("location", 0)
    if dist == "laplace":
        s = g("sigma", 1)
        return g("mu", 0), 2 * s * s, 0, 3, g("mu", 0)
    if dist == "arcsine":
        a, b = g("a", 0), g("b", 1)
        return (a + b) / 2, (b - a) ** 2 / 8, 0, mpf(-3) / 2, None
    if dist == "triang":
        a, b = g("a", -1), g("b", 1)
        c = g("c") if p.get("c") is not None else None
        if c is None:
            c = mpf(float((a + b) / 2)) if abs(a + b) < 1e308 else mpf(float(a / 2 + b / 2))
        q = a * a + b * b + c * c - a * b - a * c - b * c
        sk = mp.sqrt(2) * (a + b - 2 * c) * (2 * a - b - c) * (a - 2 * b + c) / (5 * q**1.5)
        return (a + b + c) / 3, q / 18, sk, mpf(-3) / 5, c
    if dist == "invgamma":
        a, b = g("alpha"), g("beta", 1)
        mean = b / (a - 1) if a > 1 else inf
        var = b * b / ((a - 1) ** 2 * (a - 2)) if a > 2 else (inf if a > 1 else None)
        sk = 4 * mp.sqrt(a - 2) / (a - 3) if a > 3 else None
        ku = (30 * a - 66) / ((a - 3) * (a - 4)) if a > 4 else None
        return mean, var, sk, ku, b / (a + 1)
    if dist == "pareto":
        a, b = g("a", 1), g("b", 1)
        mean = a * b / (a - 1) if a > 1 else inf
        var = b * b * a / ((a - 1) ** 2 * (a - 2)) if a > 2 else (inf if a > 1 else None)
        sk = 2 * (1 + a) / (a - 3) * mp.sqrt((a - 2) / a) if a > 3 else None
        ku = 6 * (a**3 + a**2 - 6 * a - 2) / (a * (a - 3) * (a - 4)) if a > 4 else None
        return mean, var, sk, ku, b
    if dist in ("weibull", "kumar"):
        if dist == "weibull":
            k, lam = g("shape"), g("scale", 1)
            raw = lambda r: lam**r * mp.gamma(1 + r / k)
            mode = lam * ((k - 1) / k) ** (1 / k) if k > 1 else 0
        else:
            a, b = g("a"), g("b")
            raw = lambda r: b * mp.beta(1 + r / a, b)
            mode = ((a - 1) / (a * b - 1)) ** (1 / a) if a > 1 and b > 1 else None
        m1, m2, m3, m4 = (raw(r) for r in range(1, 5))
        v = m2 - m1**2
        c3 = m3 - 3 * m1 * m2 + 2 * m1**3
        c4 = m4 - 4 * m1 * m3 + 6 * m1**2 * m2 - 3 * m1**4
        return m1, v, c3 / v**1.5, c4 / v**2 - 3, mode
    if dist == "binom":
        n, pr = g("size"), g("prob")
        q = 1 - pr
        return n * pr, n * pr * q, (1 - 2 * pr) / mp.sqrt(n * pr * q), (1 - 6 * pr * q) / (n * pr * q), None
    if dist == "pois":
        l = g("lambda")
        return l, l, 1 / mp.sqrt(l), 1 / l, None
    if dist == "geom":
        pr = g("prob")
        q = 1 - pr
        return q / pr, q / pr**2, (2 - pr) / mp.sqrt(q), 6 + pr**2 / q, 0
    if dist == "nbinom":
        n = g("size")
        if "mu" in p:
            mu = g("mu")
            pr, q = n / (n + mu), mu / (n + mu)
        else:
            pr = g("prob")
            q = 1 - pr
        mode = mp.floor((n - 1) * q / pr) if n > 1 else 0
        return n * q / pr, n * q / pr**2, (2 - pr) / mp.sqrt(n * q), 6 / n + pr**2 / (n * q), mode
    if dist == "hyper":
        m, n, k = g("m"), g("n"), g("k")
        N = m + n
        var = k * (m / N) * (n / N) * (N - k) / (N - 1)
        sk = (N - 2 * m) * mp.sqrt(N - 1) * (N - 2 * k) / (mp.sqrt(k * m * n * (N - k)) * (N - 2)) if N > 2 else None
        ku = ((N - 1) * N**2 * (N * (N + 1) - 6 * m * n - 6 * k * (N - k)) + 6 * k * m * n * (N - k) * (5 * N - 6)) / (k * m * n * (N - k) * (N - 2) * (N - 3)) if N > 3 else None
        return k * m / N, var, sk, ku, mp.floor((k + 1) * (m + 1) / (N + 2))
    return None

def ulps(x, ref):
    if ref is None or x is None:
        return None
    if isinstance(x, float) and math.isnan(x):
        return "nan"
    if ref == mp.inf or ref == -mp.inf:
        return 0 if x == float(ref) else "inf"
    r = float(ref)
    if math.isinf(r):
        return 0 if x == r else "ovf"
    u = math.ulp(r) if r != 0 else 5e-324
    return float(abs(mp.mpf(x) - ref) / u)

def main():
    diffs = json.load(open(sys.argv[1]))
    pat = sys.argv[2] if len(sys.argv) > 2 else ""
    for d in diffs:
        name = d["name"]
        if pat and pat not in name:
            continue
        dist, _, js = name.partition(" ")
        try:
            p = json.loads(js.replace('"Infinity"', "1e999").replace('"-Infinity"', "-1e999").replace('"NaN"', "NaN"))
        except Exception:
            continue
        need = int(60 + 2 * max([abs(math.log10(abs(v))) for v in p.values() if isinstance(v, (int, float)) and v not in (0,) and math.isfinite(v)] + [0]))
        mp.mp.dps = min(need, 2000)
        try:
            r = moments(dist, p)
        except Exception as e:
            print(name, d["field"], "ref error", e)
            continue
        if r is None:
            continue
        mean, var, sk, ku, mode = r
        ref = {"mean": mean, "variance": var, "sd": (mp.sqrt(var) if var is not None and var != mp.inf else var), "skewness": sk, "kurtosis": ku, "mode": mode}.get(d["field"])
        old, new = d["old"], d["new"]
        old, new = float(old), float(new)
        try:
            o, n_ = ulps(old, ref), ulps(new, ref)
        except Exception:
            o = n_ = "?"
        print(f"{name:48} {d['field']:9} ref {(mp.nstr(ref, 17) if ref is not None else 'None')[:26]:>26}  old {o}  new {n_}")

main()
