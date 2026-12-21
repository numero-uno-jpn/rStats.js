# W3 batch 3, Cnet-1: the between-designs Q of case 130 by GLS, the multi-arm study given by two of its three contrasts
# (each baseline) with the covariance of its arm variances; R's Q.inconsistency is 2.145476188328761
def solve(A, b):
    n = len(A); M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(M[r][i])); M[i], M[p] = M[p], M[i]
        for r in range(n):
            if r != i:
                f = M[r][i] / M[i][i]
                for k in range(i, n + 1): M[r][k] -= f * M[i][k]
    return [M[i][n] / M[i][i] for i in range(n)]
def inv(A):
    n = len(A); return [list(col) for col in zip(*[solve(A, [1.0 if r == c else 0.0 for r in range(n)]) for c in range(n)])]
def pool(ys, ss):
    w = [1 / s**2 for s in ss]; sw = sum(w); return sum(wi * y for wi, y in zip(w, ys)) / sw, 1 / sw
ab, vab = pool([0.122, 0.812, 0.524], [0.332, 0.103, 0.262])
ac, vac = pool([0.917, 0.885], [0.133, 0.163])
s = [0.29325756597230357, 0.29495762407505249, 0.31464265445104544]  # A-B, A-C, B-C
v = [x * x for x in s]
vA = (v[0] + v[1] - v[2]) / 2; vB = v[0] - vA; vC = v[1] - vA
arm = {"A": vA, "B": vB, "C": vC}
y = {("A", "B"): 0.373, ("A", "C"): 0.634, ("B", "C"): 0.262}
par = {"A": None, "B": 0, "C": 1, "D": 2}
def row(t1, t2):  # contrast t2 - t1 on d_B, d_C, d_D
    r = [0.0, 0.0, 0.0]
    if par[t2] is not None: r[par[t2]] += 1
    if par[t1] is not None: r[par[t1]] -= 1
    return r
for base, pairs in {"A": [("A", "B"), ("A", "C")], "B": [("A", "B"), ("B", "C")], "C": [("A", "C"), ("B", "C")]}.items():
    X = [row("A", "B"), row("B", "C"), row("C", "D"), row("A", "C")]; Y = [ab, 0.335, 0.029, ac]; n0 = 4
    V = [[0.0] * 6 for _ in range(6)]
    for i, vv in enumerate([vab, 0.131**2, 0.279**2, vac]): V[i][i] = vv
    for p in pairs: X.append(row(*p)); Y.append(y[p])
    # covariance of two contrasts of the study: share the arm common to both (with the sign of the orientation)
    for i, p in enumerate(pairs):
        for j, q in enumerate(pairs):
            cov = 0.0
            for arm_, sgn in ((p[0], -1), (p[1], 1)):
                for arm2, sgn2 in ((q[0], -1), (q[1], 1)):
                    if arm_ == arm2: cov += sgn * sgn2 * arm[arm_]
            V[n0 + i][n0 + j] = cov
    W = inv(V)
    XtW = [[sum(X[k][a] * W[k][l] for k in range(6)) for l in range(6)] for a in range(3)]
    b = solve([[sum(XtW[a][l] * X[l][c] for l in range(6)) for c in range(3)] for a in range(3)], [sum(XtW[a][l] * Y[l] for l in range(6)) for a in range(3)])
    r = [Y[k] - sum(X[k][a] * b[a] for a in range(3)) for k in range(6)]
    Q = sum(r[k] * W[k][l] * r[l] for k in range(6) for l in range(6))
    print("baseline", base, "Q", repr(Q))
