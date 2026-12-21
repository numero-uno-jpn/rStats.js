import json
from decimal import Decimal as mpf, getcontext
getcontext().prec = 60
def log(v): return v.ln()
def exp(v): return v.exp()
# polr #625 of seed 1351016 (logistic, a weight of 1e8 on the row of x1 = 192.5, the outlier; x3 = 2 x1 dropped): the
# deviance of R's estimates and of rStats.js's, in 60 digits with Python's decimal (1.35.1 P3, p3r)
case = json.load(open("experiments/fuzz1351-regression-ordinal.json"))["cases"][625]
i = case["input"]
def plogis(t): return 1 / (1 + exp(-t))
def dev(b, z):
    tot = mpf(0)
    for y, x1, g, w in zip(i["y"], i["x1"], i["g"], i["w"]):
        if y == "NA" or x1 == "NA" or g == "NA": continue
        eta = mpf(x1) * mpf(b[0]) + (mpf(b[1]) if g == "a" else mpf(b[2]) if g == "b" else 0)
        j = int(y[1:]) - 1
        hi = plogis(mpf(z[j]) - eta) if j < 3 else mpf(1)
        lo = plogis(mpf(z[j - 1]) - eta) if j > 0 else mpf(0)
        tot += -2 * mpf(w) * log(hi - lo)
    return tot
v = case["r"]["value"]
R = dev(v["coefficients"], v["zeta"])
J = dev(["1.8650338278098364", "3.8069867501913492", "6.732717151359807"], ["1.2830930986273472", "2.6134178798918697", "4.337526898704397"])
print("R reports", v["deviance"][0]); print("R's estimates", format(R, ".20g")); print("rStats.js's", format(J, ".20g")); print("J-R", format(J - R, ".5g"))
