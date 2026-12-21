# High-precision references of bivariate t rectangle probabilities (D1120, item 5): E[Phi2(a S, b S; rho)] with
# S = sqrt(chi2_nu / nu), the bivariate normal orthant by mpmath (Owen's T / Sheppard's integral), the outer integral by
# mpmath.quad on log S. mpmath only.
import mpmath as mp
mp.mp.dps = 40
def Q(x):
    return mp.erfc(x / mp.sqrt(2)) / 2
def orthant(h, k, r):
    # P(X > h, Y > k) = Q(h) Q(k) + (1 / 2 pi) int_0^{asin r} exp(-(h^2 - 2 h k sin t + k^2) / (2 cos^2 t)) dt
    if r == 0:
        return Q(h) * Q(k)
    f = lambda t: mp.exp(-(h * h - 2 * h * k * mp.sin(t) + k * k) / (2 * mp.cos(t) ** 2))
    return Q(h) * Q(k) + mp.quad(f, [0, mp.asin(r)]) / (2 * mp.pi)
def rect(a, b, r):
    inf = mp.inf
    def o(h, k):
        if h == inf or k == inf: return mp.mpf(0)
        if h == -inf and k == -inf: return mp.mpf(1)
        if h == -inf: return Q(k)
        if k == -inf: return Q(h)
        return orthant(h, k, r)
    return o(a[0], a[1]) - o(a[0], b[1]) - o(b[0], a[1]) + o(b[0], b[1])
def bvt(a, b, r, nu):
    nu = mp.mpf(nu)
    logc = mp.log(2) + (nu / 2) * mp.log(nu / 2) - mp.loggamma(nu / 2)
    def g(t):
        s = mp.exp(t)
        sc = lambda v: v * s if v not in (mp.inf, -mp.inf) else v
        return mp.exp(logc + nu * t - nu * s * s / 2) * rect([sc(a[0]), sc(a[1])], [sc(b[0]), sc(b[1])], r)
    w = 1 / mp.sqrt(nu)
    pts = sorted(set([mp.mpf(-60), mp.mpf(-10), mp.mpf(-3), mp.mpf(-1), mp.mpf("-0.3"), mp.mpf("0.3"), mp.mpf(1), mp.mpf(3)] + [k * w for k in range(-60, 61, 4)]))
    pts = [p for p in pts if p >= -60 and p <= 3]
    return mp.quad(g, pts)
inf = mp.inf
cases = [
    ([7.923, 7.412], [inf, inf], 0, 21),
    ([6.679, 7.655], [inf, inf], mp.mpf("0.999"), 30),
    ([7.948, 6.833], [inf, inf], 0, 5),
    ([6.971, 6.724], [inf, inf], 0, 3),
    ([-2, -2], [2, 2], mp.mpf("0.5"), 10),
    ([5.6, 6.6], [inf, inf], mp.mpf("-0.8"), 21),
    ([5.658, 6.889], [inf, inf], mp.mpf("0.5"), 89651),
    ([-inf, -inf], [-0.713, 0.957], 0, 95602),
    ([-inf, -inf], [1.669, -0.634], 0, 89566),
    ([-0.771, -0.752], [0.459, 0.82], 0, 880597),
    ([-inf, -inf], [0.321, 0.52], 0, 208749),
    ([-inf, -inf], [0.554, -0.956], mp.mpf("0.5"), 256142),
]
for a, b, r, nu in cases:
    a = [mp.mpf(str(v)) if v not in (inf, -inf) else v for v in a]
    b = [mp.mpf(str(v)) if v not in (inf, -inf) else v for v in b]
    print([float(v) for v in a], [float(v) for v in b], float(r), nu, mp.nstr(bvt(a, b, r, nu), 20))
