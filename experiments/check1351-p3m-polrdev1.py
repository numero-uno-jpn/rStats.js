import json, sys
from mpmath import mp, mpf, ncdf, log
mp.dps = 60
# polr #383 of seed 1351010: R's deviance against the deviance of its estimates and of rStats.js's, in 60 digits
case = json.load(open("experiments/fuzz1351-regression-ordinal.json"))["cases"][383]
c = {"y": case["input"]["y"], "g": case["input"]["g"], "w": case["input"]["w"], "off": case["opts"]["offset"]}
def dev(ga, gb, z):
    tot = mpf(0)
    for y, g, w, o in zip(c["y"], c["g"], c["w"], c["off"]):
        w = mpf(w)
        if w == 0: continue
        eta = mpf(o) + (mpf(ga) if g == "a" else mpf(gb) if g == "b" else 0)
        j = int(y[1:]) - 1
        hi = ncdf(mpf(z[j]) - eta) if j < 3 else mpf(1)
        lo = ncdf(mpf(z[j-1]) - eta) if j > 0 else mpf(0)
        tot += -2 * w * log(hi - lo)
    return tot
R = dev("5.5278253103970645", "6.0242015031477196", ["5.3676297517402336", "5.5182539720817898", "5.9621641134549934"])
J = dev(5.527815526026371, 6.024187085890411, [5.367621797280969, 5.518239524000872, 5.962113585618324])
print("R", mp.nstr(R, 20)); print("J", mp.nstr(J, 20)); print("J-R", mp.nstr(J - R, 5))
