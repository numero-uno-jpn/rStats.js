# 1.35.1 P3 (p3c): mpmath values of the new kinds of fuzz1351-distributions-extra at their exact double arguments (60
# and 200 digits; the closed forms of extraDistr's help pages: the inverse gamma through the regularized incomplete gamma
# function of beta / x, the Kumaraswamy, Pareto, triangular and Laplace distributions in closed form). Run:
# python3 -I experiments/check1351-p3c-extra-mpmath1.py (needs mpmath). The output is in
# experiments/check1351-p3a-log.md section 4.
import mpmath as mp

def run(dps):
    mp.mp.dps = dps
    f = mp.mpf
    out = []
    # inverse gamma: log density alpha log beta - lgamma(alpha) - (alpha + 1) log x - beta / x
    a, be, x = f(4.7143719330342535e+206), f(0.71499999999999997), f(1.5166389291220248e-207)
    out.append(("dinvgamma #22 log", a * mp.log(be) - mp.loggamma(a) - (a + 1) * mp.log(x) - be / x))
    a, be, x = f(1.675837769637219e+186), f(4.4997111985576141e-30), f(2.6850517872811162e-216)
    out.append(("dinvgamma #114 (seed 1351014) log", a * mp.log(be) - mp.loggamma(a) - (a + 1) * mp.log(x) - be / x))
    # P[X <= x] = Q(alpha, beta / x); where alpha is huge, the standardized distance (z - alpha) / sqrt(alpha)
    for name, xx, aa, bb in [("pinvgamma #115", 1.2782483032698178e-243, 1.2258964052536134e+244, 15.67),
                             ("pinvgamma #177", 2.6445805929501322e-204, 2.8057379002856183e+203, 0.74199999999999999)]:
        z = f(bb) / f(xx)
        out.append((name + " (z - alpha) / sqrt(alpha)", (z - f(aa)) / mp.sqrt(f(aa))))
    # test/extradist.test.ts "inverse gamma: huge alpha, a subnormal gamma quantile" (its expected value changed in 1.35.1)
    z = f(367.1185757428926) / f(2.403439191651939e-65)
    out.append(("extradist.test.ts huge alpha (z - alpha) / sqrt(alpha)", (z - f(1.527471870384886e67)) / mp.sqrt(f(1.527471870384886e67))))
    z = 1 / f(3.2497970089964788e-117) * f(6.7778136803403471e-14)
    out.append(("pinvgamma #124 (z - alpha) / sqrt(alpha)", (z - f(2.0856113971356331e+103)) / mp.sqrt(f(2.0856113971356331e+103))))
    # #138 (alpha 1.98e25, beta 1): P[X <= x] = Q(alpha, 1 / x) as the integral of the gamma density beyond z
    a = f(1.9771512144161465e+25)
    for xx in [5.0577820892055301e-26, 5.0577820892121962e-26]:
        z = 1 / f(xx)
        lf = lambda y: mp.exp((a - 1) * mp.log(y) - y - mp.loggamma(a))
        sd = mp.sqrt(a)
        out.append(("pinvgamma #138 x=%r (z - alpha) / sqrt(alpha)" % xx, (z - a) / sd))
        # (a coarse split [z, z + sd / 10, z + sd, z + 10 sd] was 5e-7 off for the first: 400 pieces over 1 sd, then to 10 sd)
        out.append(("pinvgamma #138 x=%r" % xx, mp.quad(lf, [z + k * sd / 400 for k in range(401)] + [z + 2 * sd, z + 10 * sd])))
    a, x = f(1212.8200250056066), f(0.00051723497856633049)
    out.append(("pinvgamma #102 log upper = log P[G <= 1/x]", mp.log1p(-mp.gammainc(a, 1 / x, mp.inf, regularized=True))))
    a, be, x = f(11.363), f(17.629000000000001), f(1164565367373963.2)
    out.append(("pinvgamma #126 upper = P[G <= beta/x]", mp.gammainc(a, 0, be / x, regularized=True)))
    a, be, x = f(1.6741966112091093e-220), f(1.3163192429023086e-255), f(4.4942328371557898e+307)
    out.append(("pinvgamma #130 log upper", mp.log(mp.gammainc(a, 0, be / x, regularized=True))))
    # qinvgamma #470 (seed 1351015): the lower tail p of X is the upper tail of the gamma distribution at y = beta / x,
    # solved for log y in the log of Q(alpha, y)
    a, be = f(8.5201464207764608e-116), f(5.291477106575692e-284)
    for lp in [-363.00060941576078, -17336.378186209073]:
        g = lambda t: mp.log(mp.gammainc(a, mp.exp(t), mp.inf, regularized=True)) - f(lp)
        t = mp.findroot(g, mp.log(-f(lp)))
        out.append(("qinvgamma #470 log p=%r" % lp, be / mp.exp(t)))
    # dkumar #642 (seed 1351015): a b x^(a-1) (1 - x^a)^(b-1)
    a, b, x = f(0.11141885636728337), f(0.05158625554647564), f(0.99999999991808752)
    out.append(("dkumar #642", a * b * x ** (a - 1) * (1 - x ** a) ** (b - 1)))
    # qkumar #1210 (seed 1351015)
    a, b = f(90.425790636929634), f(7.6093766459937673e+132)
    out.append(("qkumar #1210 p=0.024", (1 - (1 - f(0.024)) ** (1 / b)) ** (1 / a)))
    # Kumaraswamy: q(p) = (1 - (1 - p)^(1/b))^(1/a) for the lower tail p
    a, b = f(1.5660000000000001), f(15.000999999999999)
    for p in [7.411322400469671e-33, 2.5510008798325469e-37]:
        out.append(("qkumar #602 p=%r" % p, (1 - (1 - f(p)) ** (1 / b)) ** (1 / a)))
    a, b = f(5596.8228376541056), f(719.75319377055496)
    for pu in [1.1382939776023539e-142, 0.99999999999989353]:
        out.append(("qkumar #668 upper p=%r" % pu, (1 - f(pu) ** (1 / b)) ** (1 / a)))
    a, b = f(7.6168557068156248e-31), f(2137.6102538419882)
    out.append(("qkumar #637 upper log p=-89.17 (log of the quantile)", mp.log(1 - mp.exp(f(-89.174009187948599) / b)) / a))
    a, b = f(12.976000000000001), f(16.052)
    out.append(("qkumar #714 log p=-31.555", (1 - (1 - mp.exp(f(-31.555017019385016))) ** (1 / b)) ** (1 / a)))
    # Pareto: upper tail pu: x = b pu^(-1/a); lower p: 1 - (b / x)^a
    out.append(("qpareto #911 upper log p -672.5 (log x)", mp.log(f(14.077)) + f(672.51540422998744)))
    out.append(("ppareto #882", 1 - (1 / f(4.0430000000000001)) ** f(7.6586293254380204e-141)))
    # triangular: x = a + sqrt(p (b - a)(c - a)) left of the mode, b - sqrt(pu (b - a)(b - c)) right of it
    a, b, c = f(-3.7446057376525771e+290), f(23.831739782240856), f(0)
    out.append(("qtriang #1170 p=0.095", a + mp.sqrt(f(0.095000000000000001) * (b - a) * (c - a))))
    a, b, c = f(-1), f(3.3713783075377822e-35), f(0)
    for lp in [-370.68816354894494, -80, -33.240293008210621]:
        pu = mp.exp(f(lp))
        x = b - mp.sqrt(pu * (b - a) * (b - c)) if pu <= (b - c) / (b - a) else a + mp.sqrt((1 - pu) * (b - a) * (c - a))
        out.append(("qtriang #1172 upper log p=%r" % lp, x))
    a, b, c = f(0), f(7.9733935040171646e+23), f(0)
    pp = mp.exp(f(-581.57356982260706))
    out.append(("qtriang #1190 log p=-581.57", b * pp / (1 + mp.sqrt(1 - pp))))
    a, b = f(-5959622604417.0371), f(11483.771259517904)
    c = f((-5959622604417.0371 + 11483.771259517904) / 2)  # R's default c = (a + b) / 2 in doubles
    q = f(-2)
    out.append(("ptriang #1126 log lower (c = (a + b) / 2 in doubles)", mp.log(1 - (b - q) ** 2 / ((b - a) * (b - c)))))
    # Laplace: upper tail at x < mu: 1 - exp(-(mu - x) / sigma) / 2; quantile of an upper tail pu < 1/2: mu - sigma log(2 pu)
    mu, s = f(6673.8779479286914), f(0.77900000000000003)
    out.append(("plaplace #1389 log upper", mp.log(1 - mp.exp(-(mu - f(6601.6298629311859)) / s) / 2)))
    out.append(("qlaplace #1435 upper p", f(8.3620000000000001) - mp.log(2 * f(3.039545038624906e-194))))
    return out

lo, hi = run(60), run(200)
for (name, v), (_, w) in zip(lo, hi):
    mp.mp.dps = 60
    print("%s: %s%s" % (name, mp.nstr(w, 17), "" if abs(v - w) <= mp.mpf(10) ** -40 * max(1, abs(w)) else "  (60 digits: %s)" % mp.nstr(v, 17)))
