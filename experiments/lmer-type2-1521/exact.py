# The Type II F of x1 in y ~ x1 * g + (1 | id) (given#2400017293 of rstats-fuzz: one x1 at 9997) in 60 digits.
# python3 -I exact.py < data.json
import json, sys
from decimal import Decimal as D, getcontext
getcontext().prec = 60
d = json.load(sys.stdin)
rows = [i for i in range(len(d['y'])) if d['y'][i] is not None and d['x1'][i] is not None and d['g'][i] is not None]
lev = sorted(set(d['g'][i] for i in rows)); print('levels', lev, 'n', len(rows))
num = lambda v: D(repr(v))
X = [[D(1), num(d['x1'][i])] + [D(int(d['g'][i] == l)) for l in lev[1:]] + [num(d['x1'][i]) * int(d['g'][i] == l) for l in lev[1:]] for i in rows]
y = [num(d['y'][i]) for i in rows]; p = len(X[0])
def solve(A, B):
    n = len(A); M = [A[i][:] + B[i][:] for i in range(n)]
    for c in range(n):
        q = max(range(c, n), key=lambda r: abs(M[r][c])); M[c], M[q] = M[q], M[c]
        M[c] = [v / M[c][c] for v in M[c]]
        for r in range(n):
            if r != c: f = M[r][c]; M[r] = [a - f * b for a, b in zip(M[r], M[c])]
    return [r[n:] for r in M]
# the hypothesis: the row of x1 after 1 and g in X'X, over the pivot; the columns of x1:g follow it
XX = [[sum(r[i] * r[j] for r in X) for j in range(p)] for i in range(p)]
g = p - 5 if False else (len(lev) - 1); first = [0] + list(range(2, 2 + g)); last = [1] + list(range(2 + g, p))
Z = solve([[XX[i][j] for j in first] for i in first], [[XX[i][j] for j in last] for i in first])
row = [XX[1][j] - sum(XX[1][first[k]] * Z[k][m] for k in range(len(first))) for m, j in enumerate(last)]
L = [D(0)] * p
for m, j in enumerate(last): L[j] = row[m] / row[0]
print('L of x1, x1:g', ['%.12g' % L[j] for j in last])
def F(L, theta, sigma=None):
    t2 = D(theta) ** 2; cl = {}
    for k, i in enumerate(rows): cl.setdefault(d['id'][i], []).append(k)
    A = [[D(0)] * p for _ in range(p)]; b = [D(0)] * p; yy = D(0)
    for c in cl.values():
        w = t2 / (1 + len(c) * t2); sx = [sum(X[k][j] for k in c) for j in range(p)]; sy = sum(y[k] for k in c)
        for i in range(p):
            b[i] += sum(X[k][i] * y[k] for k in c) - w * sx[i] * sy
            for j in range(p): A[i][j] += sum(X[k][i] * X[k][j] for k in c) - w * sx[i] * sx[j]
        yy += sum(y[k] ** 2 for k in c) - w * sy ** 2
    beta = [r[0] for r in solve(A, [[v] for v in b])]; u = [r[0] for r in solve(A, [[v] for v in L])]
    s2 = (yy - sum(q * r for q, r in zip(beta, b))) / (len(rows) - p)
    e = sum(q * r for q, r in zip(L, beta)); return e * e / (s2 * sum(q * r for q, r in zip(L, u)))
R = [D(0)] * p; R[last[0]] = D(1); R[last[-1]] = L[last[-1]]
for th in ('0.9285304012067289', '0.9285332882'):
    print('theta', th, 'F with L %.10g' % F(L, th), ' F with the small entries of L set to 0 %.10g' % F(R, th))
