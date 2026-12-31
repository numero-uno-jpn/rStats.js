# The log-likelihood of structTS at given variances in 60 digits: python3 -I structts-exact.py cases.json
# cases.json: [{"id", "type", "f", "y": [...], "fits": [{"name", "coef": [...], "loglik"}]}] (null: a missing value)
import json, sys
from decimal import Decimal as D, getcontext
getcontext().prec = 60
PI = D("3.14159265358979323846264338327950288419716939937510582097494")

def loglik(y, kind, f, coef):
    p = {"level": 1, "trend": 2}.get(kind, f + 1)
    obs = [v for v in y if v is not None]
    n = len(obs)
    mean = sum(obs) / n
    k = D(10) ** 4 * sum((v - mean) ** 2 for v in obs) / (n - 1)
    h, V = coef[-1], coef[:-1]
    def T(c):
        o = list(c)
        if p > 1: o[0] = c[0] + c[1]
        if p > 2: o[2:] = [-sum(c[2:])] + list(c[2:-1])
        return o
    P = [[k] * p for _ in range(p)]
    a = [y[0]] + [D(0)] * (p - 1)
    total = D(0)
    for v in y:
        a = T(a)
        P = [T(r) for r in zip(*[T(c) for c in zip(*P)])]
        P = [list(r) for r in zip(*P)]
        for i, q in enumerate(V): P[i][i] += q
        if v is None: continue
        g = [r[0] + (r[2] if p > 2 else 0) for r in P]
        F = g[0] + (g[2] if p > 2 else 0) + h
        e = v - a[0] - (a[2] if p > 2 else 0)
        total += F.ln() + e * e / F
        a = [x + q / F * e for x, q in zip(a, g)]
        P = [[P[i][j] - g[i] * g[j] / F for j in range(p)] for i in range(p)]
    return -total / 2 - D(n) / 2 * (2 * PI).ln()

for c in json.load(open(sys.argv[1])):
    y = [None if v is None else D(v) for v in c["y"]]
    for fit in c["fits"]:
        e = loglik(y, c["type"], c["f"], [D(v) for v in fit["coef"]])
        print(c["id"], fit["name"], "exact %.10f" % e, "reported - exact %.1e" % (D(fit["loglik"]) - e))
