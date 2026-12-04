# 1.35.1 P2e: the exact root of the intercept row of fuzz1351-multivariate-models#213 (summary.manova, cbind(y1, y2) ~ g,
# data on an offset of 1e8): theta = n ybar' E^-1 ybar in rational arithmetic, against R's Pillai and Wilks rows.
# Run: python3 experiments/check1351-p2e-manova-exact1.py  (output: experiments/check1351-p2e-manova-exact1.txt)
import json
from fractions import Fraction as F
c = json.load(open("experiments/fuzz1351-multivariate-models.json"))["cases"][213]
d = c["input"]["data"]
g = d["g"]; ys = [k for k in d if k.startswith("y")]
Y = [[F(d[k][i]) for k in ys] for i in range(len(g))]
n = len(g); p = len(ys)
E = [[F(0)] * p for _ in range(p)]
for L in sorted(set(g)):
    idx = [i for i in range(n) if g[i] == L]
    m = [sum(Y[i][j] for i in idx) / len(idx) for j in range(p)]
    for i in idx:
        for a in range(p):
            for b in range(p):
                E[a][b] += (Y[i][a] - m[a]) * (Y[i][b] - m[b])
yb = [sum(Y[i][j] for i in range(n)) / n for j in range(p)]
det = E[0][0] * E[1][1] - E[0][1] * E[1][0]
inv = [[E[1][1] / det, -E[0][1] / det], [-E[1][0] / det, E[0][0] / det]]
th = n * sum(yb[a] * inv[a][b] * yb[b] for a in range(2) for b in range(2))
print("exact theta", float(th), "Pillai", repr(float(th / (1 + th))), "Wilks approx F (s = 1)", repr(float(th * (n - 2 - p + 1) / p)))
print("R Pillai row", c["r"]["value"]["Pillai"][:6])
print("R Wilks row", c["r"]["value"]["Wilks"][:6])
