# High-precision values of the cases of experiments/fuzz1351-special-fns.json (1.35.1 P2), for the known difference
# "R is off where rStats.js is not" of test/fuzz1351-special-fns.test.ts: the mathematical value of each case at its
# exact double arguments, by mpmath at increasing precision (60, 150, 400, 1000 digits) until two agree to 1e-20
# (cancellation in the reflections and arguments far from 1 need more than 60 digits), each case within 30 seconds.
#
#   python3 -I experiments/fuzz1351-special-fns-mpmath.py experiments/fuzz1351-special-fns.json [fn ...] \
#     > experiments/fuzz1351-special-fns-mpmath.jsonl
#
# (with functions named, only their cases are written: a partial run to merge into the file).
#
# One line per case: {"key": fn + " " + the input as recorded (JSON), "ref": {field: value with 25 digits, or null
# where mpmath gives no value (a pole, a timeout, no agreement)}}. The values of R's definitions are those of
# rStats.js's doc comments (choose's k rounded half to even; lfactorial(x) = log|Gamma(x + 1)|; gammainc's lower and
# upper incomplete gamma functions and their logs; erfcinv(z) = erfinv(1 - z)). Needs mpmath (pip install mpmath).
import json
import signal
import sys

import mpmath as mp
from mpmath.libmp import NoConvergence


class Timeout(Exception):
    pass


def on_alarm(signum, frame):
    raise Timeout()


signal.signal(signal.SIGALRM, on_alarm)


def arg(v):
    if isinstance(v, list):
        v = v[0]
    if v in ("NaN", "NA"):
        return mp.nan
    if v == "Inf":
        return mp.inf
    if v == "-Inf":
        return -mp.inf
    return mp.mpf(float(v))  # the exact double R had


def one_plus(x):
    # 1 + x exactly (at 1e-300 the sum needs 300 digits, more than the working precision: lfactorial(1e-300))
    return mp.fadd(1, x, exact=True)


def cot_derivative(n, t):
    # the n-th derivative of cot at a point whose cotangent is t: P_0(t) = t, P_(k+1)(t) = -(1 + t^2) P_k'(t)
    p = [mp.mpf(0), mp.mpf(1)]
    for _ in range(n):
        d = [p[i] * i for i in range(1, len(p))]
        q = [mp.mpf(0)] * (len(d) + 2)
        for i, c in enumerate(d):
            q[i] -= c
            q[i + 2] -= c
        p = q
    return mp.polyval(p[::-1], t)


def polygamma(n, x):
    # far below 0 (mpmath's own psi takes minutes there) by the reflection
    # psi_n(x) = (-1)^n psi_n(1 - x) - pi^(n + 1) cot^(n)(pi x), with x exact
    if x < -1000:
        return (-1) ** n * mp.psi(n, mp.fsub(1, x, exact=True)) - mp.pi ** (n + 1) * cot_derivative(n, mp.cot(mp.pi * x))
    return mp.psi(n, x)


def half_even(k):
    return int(mp.nint(k))


def values(fn, inp, opts):
    g = {k: arg(v) for k, v in inp.items()}
    if any(mp.isnan(v) or mp.isinf(v) for v in g.values()):
        return None
    if fn == "gamma":
        return {"v": mp.gamma(g["x"])}
    if fn == "lgamma":
        return {"v": mp.log(abs(mp.gamma(g["x"])))}
    if fn == "factorial":
        return {"v": mp.gamma(one_plus(g["x"]))}
    if fn == "lfactorial":
        return {"v": mp.loggamma(one_plus(g["x"])).real if one_plus(g["x"]) > 0 else mp.log(abs(mp.gamma(one_plus(g["x"]))))}
    if fn == "digamma":
        return {"v": polygamma(0, g["x"])}
    if fn == "trigamma":
        return {"v": polygamma(1, g["x"])}
    if fn == "psigamma":
        return {"v": polygamma(half_even(g["deriv"]) if "deriv" in g else 0, g["x"])}
    if fn == "beta":
        return {"v": mp.beta(g["a"], g["b"])}
    if fn == "lbeta":
        return {"v": mp.log(abs(mp.beta(g["a"], g["b"])))}
    if fn in ("choose", "lchoose"):
        k = half_even(g["k"])
        v = mp.binomial(g["n"], k) if k >= 0 else mp.mpf(0)
        return {"v": v if fn == "choose" else mp.log(abs(v))}
    scaled = isinstance(opts, dict) and opts.get("expon.scaled") is True
    if fn == "besselI":
        return {"v": mp.besseli(g["nu"], g["x"]) * (mp.exp(-g["x"]) if scaled else 1)}
    if fn == "besselK":
        return {"v": mp.besselk(g["nu"], g["x"]) * (mp.exp(g["x"]) if scaled else 1)}
    if fn == "besselJ":
        return {"v": mp.besselj(g["nu"], g["x"], maxterms=10**6)}
    if fn == "besselY":
        return {"v": mp.bessely(g["nu"], g["x"])}
    if fn == "gammainc":
        lo = mp.gammainc(g["a"], 0, g["x"])
        up = mp.gammainc(g["a"], g["x"], mp.inf)
        return {"lower": lo, "upper": up, "logLower": mp.log(lo), "logUpper": mp.log(up)}
    if fn == "erfinv":
        return {"v": mp.erfinv(g["y"])}
    if fn == "erfcinv":
        y = g["y"]
        if 0 < y < mp.mpf("1e-10"):
            # the root of log erfc(t) = log y (erfinv(1 - y) needs 1 - y to hundreds of digits; on the log scale, as
            # the root finder's tolerance is absolute)
            return {"v": mp.findroot(lambda t: mp.log(mp.erfc(t)) - mp.log(y), mp.sqrt(-mp.log(y)))}
        return {"v": mp.erfinv(mp.fsub(1, y, exact=True))}
    raise ValueError(fn)


def close(a, b):
    if a is None or b is None or set(a) != set(b):
        return False
    for k in a:
        x, y = a[k], b[k]
        if mp.isnan(x) or mp.isnan(y):
            return False
        if mp.isinf(x) or mp.isinf(y):
            if x != y:
                return False
            continue
        if abs(x - y) > mp.mpf("1e-20") * max(abs(x), abs(y)):
            return False
    return True


def reference(fn, inp, opts):
    prev = None
    for dps in (60, 150, 400, 1000):
        mp.mp.dps = dps
        try:
            cur = values(fn, inp, opts)
        except Timeout:
            raise
        except (ZeroDivisionError, ValueError, OverflowError, NoConvergence):
            cur = None
        if cur is None:
            return None
        if close(prev, cur):
            return cur
        prev = cur
    return None


def text(v):
    if mp.isnan(v):
        return None
    if mp.isinf(v):
        return "Inf" if v > 0 else "-Inf"
    return mp.nstr(v, 25, min_fixed=1, max_fixed=0)


cases = json.load(open(sys.argv[1]))["cases"]
only = set(sys.argv[2:])
for c in cases:
    if only and c["fn"] not in only:
        continue
    signal.alarm(30)
    try:
        ref = reference(c["fn"], c["input"], c["opts"])
    except Timeout:
        ref = None
    finally:
        signal.alarm(0)
    out = None if ref is None else {k: text(v) for k, v in ref.items()}
    key = c["fn"] + " " + json.dumps(c["input"], separators=(",", ":"))
    print(json.dumps({"key": key, "ref": out}), flush=True)
