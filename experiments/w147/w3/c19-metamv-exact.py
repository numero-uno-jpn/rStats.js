# W3 batch 2, UNRESOLVED-metamv-6: case 315 of fuzz1351-tests-metamv in exact rational arithmetic (the doubles of the
# record): ~ 1 | study with sigma2 = 2 fixed, ML, intercept only. The GLS estimate, its standard error and the ML
# log-likelihood, against R's and rStats.js's.
from fractions import Fraction as F
import math
yi = ["-1.4495849609375e-07","-4.3106079101562501e-07","-1.0013580322265625e-07","-1.4209747314453124e-07","NA","3.6144256591796875e-07","-1.6212463378906251e-08","-5.1593780517578128e-07","-2.7751922607421873e-07","-7.8201293945312503e-08","1.0490417480468749e-08","2.7561187744140623e-07","1.1730194091796875e-07"]
vi = ["3.3378455555066469e-14","4.9294612836092709e-14","8.3218765212222932e-14","2.3010215954855084e-14","3.9290171116590502e-14","1.5552359400317073e-14","8.9403329184278844e-14","7.5397110776975752e-14","2.219167072325945e-14","7.0940586738288402e-14","8.7220541900023817e-14","6.7848304752260446e-14","4.3564796214923261e-14"]
study = ["1","1","1","1","2","2","2","3","3","3","3","4","4"]
keep = [i for i in range(len(yi)) if yi[i] != "NA"]
y = [F(float(yi[i])) for i in keep]; v = [F(float(vi[i])) for i in keep]; s = [study[i] for i in keep]
n = len(y)
M = [[(F(2) if s[a] == s[b] else F(0)) + (v[a] if a == b else F(0)) for b in range(n)] for a in range(n)]
def solve(A, b):
    A = [row[:] + [b[i]] for i, row in enumerate(A)]
    m = len(A); det = F(1)
    for c in range(m):
        p = next(r for r in range(c, m) if A[r][c] != 0)
        if p != c: A[c], A[p] = A[p], A[c]; det = -det
        det *= A[c][c]
        for r in range(c + 1, m):
            f = A[r][c] / A[c][c]
            if f: A[r] = [x - f * z for x, z in zip(A[r], A[c])]
    x = [F(0)] * m
    for r in range(m - 1, -1, -1):
        x[r] = (A[r][m] - sum(A[r][j] * x[j] for j in range(r + 1, m))) / A[r][r]
    return x, det
one = [F(1)] * n
Mi1, det = solve(M, one)
Miy, _ = solve(M, y)
a = sum(Mi1); b = sum(Miy)
beta = b / a
se = math.sqrt(1 / a)
r = [yy - beta for yy in y]
Mir, _ = solve(M, r)
q = sum(x * z for x, z in zip(r, Mir))
ll = -0.5 * (n * math.log(2 * math.pi) + (math.log(det.numerator) - math.log(det.denominator)) + float(q))
print("exact: beta", float(beta), "se", repr(se), "ll", repr(ll))
print("R:     beta 1.1775632636318511e-08 se 0.70684797310814607 ll 105.27045521109505")
print("js:    se 0.7074090835467288 ll 105.26751994431923")
# case 304: ~ 1 | species with the known correlation matrix R (sigma2 = 0.05 fixed), ML, intercept only: the standard error
yi = ["-9.5367431640625002e-09"] * 9 + ["NA"] + ["-9.5367431640625002e-09"] * 3
vi = ["8.9676177594810718e-14", "6.7302607931196686e-14", "4.7657522372901442e-14", "5.4751581046730277e-14", "5.2295945351943376e-14", "7.8489392763003708e-14", "5.311449058353901e-14", "8.2945916801691058e-14", "5.0658854888752102e-14", "6.584741640836001e-14", "7.5851858127862217e-14", "8.5674400907009845e-14", "7.421476766467095e-14"]
sp = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3]
Rm = [["1", "0.54500000000000004", "0.55400000000000005", "0.40999999999999998"], ["0.54500000000000004", "1", "0.69299999999999995", "0.74199999999999999"], ["0.55400000000000005", "0.69299999999999995", "1", "0.622"], ["0.40999999999999998", "0.74199999999999999", "0.622", "1"]]
keep = [i for i in range(len(yi)) if yi[i] != "NA"]
v = [F(float(vi[i])) for i in keep]; s = [sp[i] for i in keep]; n = len(keep)
s2 = F(float("0.050000000000000003"))
M = [[s2 * F(float(Rm[s[a]][s[b]])) + (v[a] if a == b else F(0)) for b in range(n)] for a in range(n)]
Mi1, _ = solve(M, [F(1)] * n)
print("case 304 exact se", repr(math.sqrt(1 / sum(Mi1))), " R 0.18396032856789749, js 0.18396614043996273")
