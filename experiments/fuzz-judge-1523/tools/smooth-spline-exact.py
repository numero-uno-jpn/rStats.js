# The minimum of sum (y - f)^2 + lambda * penalty (0.333 for 1/3, as R: D0901) over cubic splines with a knot at every x,
# in 50 digits, for the data of smooth-spline-lambda.R. Unknowns: values f, second derivatives g, multipliers of the
# n - 2 continuity conditions.  python3 smooth-spline-exact.py <dir of smooth-spline-lambda.R>
import re, sys
from decimal import Decimal as D, getcontext
getcontext().prec = 50
src = open(sys.argv[1] + "/smooth-spline-lambda.R").read()
get = lambda k: [D(v) for v in re.search(r"^%s <- c\(([^)]*)\)" % k, src, re.M).group(1).split(",")]
x, y = get("x"), get("y"); n = len(x); lam, kap = D("0.001"), D("0.333")
u = [(v - x[0]) / (x[-1] - x[0]) for v in x]; h = [u[i + 1] - u[i] for i in range(n - 1)]
N = 3 * n - 2; A = [[D(0)] * (N + 1) for _ in range(N)]
for i in range(n): A[i][i] += 2; A[i][N] = 2 * y[i]
for i in range(n - 1):  # h (g_i^2 + g_i d + kap d^2), d = g_{i+1} - g_i
    p, q = n + i, n + i + 1; c = lam * h[i]
    A[p][p] += 2 * c * kap; A[q][q] += 2 * c * kap; A[p][q] += c * (1 - 2 * kap); A[q][p] += c * (1 - 2 * kap)
for j in range(n - 2):
    row = {j: 1 / h[j], j + 1: -1 / h[j] - 1 / h[j + 1], j + 2: 1 / h[j + 1], n + j: -h[j] / 6, n + j + 1: -(h[j] + h[j + 1]) / 3, n + j + 2: -h[j + 1] / 6}
    for k, v in row.items(): A[2 * n + j][k] += v; A[k][2 * n + j] += v
for c in range(N):
    p = max(range(c, N), key=lambda r: abs(A[r][c])); A[c], A[p] = A[p], A[c]
    for r in range(c + 1, N):
        if A[r][c] != 0:
            f = A[r][c] / A[c][c]
            for k in range(c, N + 1):
                if A[c][k] != 0: A[r][k] -= f * A[c][k]
z = [D(0)] * N
for r in reversed(range(N)): z[r] = (A[r][N] - sum(A[r][k] * z[k] for k in range(r + 1, N))) / A[r][r]
for v in z[:n]: print(repr(float(v)))
