# UNRESOLVED-special-1: J_nu(x) for x = 107811.68595070182, nu = 82061.972360855492 (fuzz1351-special-fns case 3025).
# J at the small orders f and f + 1 (f the fraction of nu) from Hankel's asymptotic expansion (Abramowitz and Stegun
# 9.2.5, 9.2.9-10: x = 1e5 makes its terms fall like (nu^2 / 8x)^k, summed to 1e-60), then the forward recurrence
# J_{n+1} = (2n / x) J_n - J_{n-1} up to nu (stable below x, the oscillatory region), at 80 digits. The same at 120
# digits as a check, and mpmath's own besselj at the small orders as a check of the expansion.
# Run: uv run --with mpmath python3 -I experiments/w147/w3/c10-besselj.py
from mpmath import mp, mpf, cos, sin, sqrt, pi, besselj, nstr, floor


def hankel_j(v, x, tol):
    # P and Q of A&S 9.2.9-10 with mu = 4 v^2; J = sqrt(2 / (pi x)) (P cos(chi) - Q sin(chi)), chi = x - (v/2 + 1/4) pi
    mu = 4 * v * v
    P = mpf(0); Q = mpf(0)
    term = mpf(1); k = 0
    while True:
        # term_k = prod_{j=1..k} (mu - (2j-1)^2) / (k! (8x)^k)
        if k % 2 == 0:
            P += term if (k // 2) % 2 == 0 else -term
        else:
            Q += term if ((k - 1) // 2) % 2 == 0 else -term
        k += 1
        term = term * (mu - (2 * k - 1) ** 2) / (k * 8 * x)
        if abs(term) < tol:
            break
    chi = x - (v / 2 + mpf(1) / 4) * pi
    return sqrt(2 / (pi * x)) * (P * cos(chi) - Q * sin(chi))


def j_big(v, x, dps):
    mp.dps = dps
    v = mpf(v); x = mpf(x)
    f = v - floor(v)
    n = int(floor(v))
    a = hankel_j(f, x, mpf(10) ** (-dps - 5))
    b = hankel_j(f + 1, x, mpf(10) ** (-dps - 5))
    for k in range(1, n):
        a, b = b, 2 * (f + k) / x * b - a
    return b, (a, f)


x = 107811.68595070182
nu = 82061.972360855492
for dps in (80, 120):
    J, _ = j_big(nu, x, dps)
    print(dps, nstr(J, 30))
mp.dps = 40
print("check besselj(f, x)", nstr(besselj(mpf(nu) - floor(mpf(nu)), mpf(x)), 30), nstr(hankel_j(mpf(nu) - floor(mpf(nu)), mpf(x), mpf(10) ** -45), 30))
