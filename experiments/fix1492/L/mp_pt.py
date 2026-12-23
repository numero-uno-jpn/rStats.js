# Independent 60-digit computation of powerTransform: the textbook profile log-likelihood, its maximum by a dense
# search and bisection of the numerical derivative, the curvature by numerical differentiation.
import json, sys
from mpmath import mp, mpf, log, exp, sqrt, diff, pi, sinh
mp.dps = 200

def bc(x, l):
    return log(x) if l == 0 else (x**l - 1) / l

def bc_var_form(x, l):
    # without the constant -1/l, which the variance does not see (it would swallow x**l / l where that is tiny)
    return log(x) if l == 0 else x**l / l

def yj(x, l):
    return bc(1 + x, l) if x >= 0 else -bc(1 - x, 2 - l)

def loglik(x, l, fam):
    n = len(x)
    if fam == "bc":
        z = [bc_var_form(v, l) for v in x]
    elif min(x) >= 0:
        z = [bc_var_form(1 + v, l) for v in x]
    elif max(x) <= 0:
        z = [bc_var_form(1 - v, 2 - l) for v in x]
    else:
        z = [yj(v, l) for v in x]
    m = sum(z) / n
    s2 = sum((v - m)**2 for v in z) / n
    jac = sum(log(v) for v in x) if fam == "bc" else sum((1 if v >= 0 else -1) * log(1 + abs(v)) for v in x)
    return -mpf(n) / 2 * (log(2 * pi * s2) + 1) + (l - 1) * jac

def spread(x, fam):
    s = [log(v) for v in x] if fam == "bc" else [(1 if v >= 0 else -1) * log(1 + abs(v)) for v in x]
    return max(s) - min(s)

def fit(x, fam):
    R = spread(x, fam)
    f = lambda l: loglik(x, l, fam)
    grid = sorted([sinh(mpf(k) / 4) / R for k in range(-42, 43)] + [mpf(1)])
    i = max(range(len(grid)), key=lambda j: f(grid[j]))
    a, b = grid[i - 1], grid[i + 1]
    d = lambda l: diff(f, l)
    assert d(a) > 0 > d(b), (d(a), d(b), grid[i])
    for _ in range(100):
        c = (a + b) / 2
        if d(c) > 0: a = c
        else: b = c
    l = (a + b) / 2
    se = sqrt(-1 / diff(f, l, 2))
    return dict(lambda_=float(l), se=float(se), logLik=float(f(l)), lrt0=float(2 * (f(l) - f(0))), lrt1=float(2 * (f(l) - f(1))))

five = [1.2, 3.4, 2.2, 8.9, 15.1]
mpg = [21,21,22.8,21.4,18.7,18.1,14.3,24.4,22.8,19.2,17.8,16.4,17.3,15.2,10.4,10.4,14.7,32.4,30.4,33.9,21.5,15.5,15.2,13.3,19.2,27.3,26,30.4,15.8,19.7,15,21.4]
hp = [110,110,93,110,175,105,245,62,95,123,123,180,180,180,205,215,230,66,52,65,97,150,150,245,175,66,91,113,264,175,335,109]
a = [(i + 1)**2 + 5 for i in range(40)]
cases = {
    "mpg bc": (mpg, "bc"), "mpg yj": (mpg, "yj"), "hp bc": (hp, "bc"), "hp yj": (hp, "yj"), "a bc": (a, "bc"), "a yj": (a, "yj"),
    "big bc": ([1, 2, 3, 4, 5, 1e6], "bc"), "big yj": ([1, 2, 3, 4, 5, 1e6], "yj"), "ties bc": ([1, 1, 1, 2], "bc"), "ties yj": ([1, 1, 1, 2], "yj"), "three bc": ([1, 2, 7], "bc"),
    "five bc": (five, "bc"), "five yj": (five, "yj"),
    "neg yj": ([-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2], "yj"),
    "allneg yj": ([-9.5, -4, -3.1, -1, -0.5, -0.1], "yj"),
    "dates bc": ([18262, 18263, 18265, 18270, 18300, 18628], "bc"),
    "tiny bc": ([1e-9, 2e-9, 3.5e-9, 9e-9, 4e-8], "bc"),
    "huge bc": ([1e12, 3e12, 4e12, 9e12, 5e13], "bc"),
    "offset bc": ([1e12, 1e12 + 1, 1e12 + 2, 1e12 + 7], "bc"),
    "outlier bc": ([1, 2, 3, 4, 5, 1e12], "bc"),
    "mixed scales bc": ([1e-9, 1e-3, 1, 2, 1e12], "bc"),
    "tiny yj": ([-3e-9, -1e-9, 1e-9, 2e-9, 8e-9], "yj"),
    "huge mixed yj": ([-2.0, 0.5, 1e9, 2e9, 2.5e9, 7e9], "yj"),
    "two bc": ([1, 1, 1, 2], "bc"), "two yj": ([1, 3], "yj"),
    "three yj": ([1, 2, 7], "yj"),
}
out = {}
for name, (x, fam) in cases.items():
    xs = [mpf(float(v)) for v in x]
    try:
        out[name] = dict(x=[float(v) for v in x], family="bcPower" if fam == "bc" else "yjPower", **fit(xs, fam))
    except AssertionError as e:
        print(name, "no bracket", e, file=sys.stderr)
    print(name, file=sys.stderr, flush=True)
json.dump(out, sys.stdout, indent=1)
