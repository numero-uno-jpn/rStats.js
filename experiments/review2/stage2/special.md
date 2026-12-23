# Review of src/special/

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| SP1 | special/psigamma.ts:72-74 | digamma(x) loses up to all but the first digit for x just above a negative integer | confirmed | medium (wrong number, unusual input) |
| SP2 | special/besselJY.ts:472 | besselY(x, nu) is 0 or badly wrong for x below about 4e-162 with a tiny non-zero nu | confirmed | medium (wrong number, extreme input) |

## SP1
Call: `digamma(-0.9999999999999999)`, `digamma(-4.9999999999)`, `digamma(-0.99999999)`
Output: -5545090608933970, -9999992922.44, -99999998.509
Expected: -9007199254740992 (rel. error 0.38), -9999999170.89 (6e-7), -99999999.075 (6e-9).
Why: psi(x) = psi(1-x) - pi cot(pi x), evaluated at 400 bits; near a pole psi(-n+e) ~ -1/e. Errors grow as 1e-16/e:
-1+1e-6: 6e-12, -1+1e-10: 6e-7, -1+1e-13: 9e-4; same near -10. x just BELOW a negative integer is fine.
Cause: r = x - trunc(x) is in (-1, 0]; for r near -1, Math.PI * r rounds at the size of pi while tan depends on its
distance from -pi. trigamma/psigamma use cotpi (reduces to [-1/2, 1/2]) and are accurate (< 1e-14). The same
reduction (x - Math.round(x)) in psi would fix it. D0054 in differences-from-r.md covers only large negative x.

## SP2
Call: `besselY(1e-200, 1e-18)`, `besselY(1e-200, 1e-20)`, `besselY(1e-200, 1e-13)`, `besselY(1e-200, 1e-10)`
Output: -256, 0, -293.24853515625, -293.24804401397705
Expected: -293.2480438468798 for all four to about 1e-13 (Y_0 = 2/pi (log(x/2) + gamma); at nu <= 1e-13 the
nu-dependence is below 1e-10). Relative errors 0.13, 1, 2e-6, 6e-10. `besselY(5e-324, 1e-20)` is 0 (expected -473.999).
`besselY(5e-162, 1e-20)` is right.
Cause: (x/2)*(x/2) underflows to 0, so log(0/v) = -Infinity and the test `log(EPS/2) > v * log(...)` is true for
every non-integer nu. ySmallZ (meant for x small compared with nu) then cancels terms of size 1/nu. Using
2*logHalf(x) - log(v) avoids it. besselK is not affected.

## Coverage
Read: all files of src/special/ (igamAsympCoeff only its head, the table being exercised by the Temme grids;
dd.ts fully including the expanded ddLog).
Compared with an own BigInt big-float reference (ref.mjs here): gamma, lgamma, digamma, trigamma, psigamma, beta,
lbeta, choose, lchoose, lfactorial/lgamma1p, pgamma (all tails and logs), pbeta (all tails and logs, including large
shapes), erf, erfc, erfinv, erfcinv, gammainc, perm, log1pmx, qnorm (ndtri), besselJ/Y/I/K (nu to 200, x to 220;
Hankel reference for large x; Wronskians to nu = 2e4). Random extreme-range checks (NaN, tails summing to 1,
log against linear, monotonicity) of pbeta/pgamma on 4e5 cases and qgamma/qbeta round trips on 3e5: nothing found.
Apart from SP1 and SP2 the worst errors were a few 1e-15 (up to about 3e-14 for besselI/K at x = 1e-300 or in a
cancelling negative-order case; 1e-13 in Wronskians near the turning point at x ~ 6500): not reported.
Not covered: Debye branches of besselI/K (nu > 2^28); shapes above about 1e6 against the reference (only the
consistency checks); findInverseGamma only through qgamma.

Confirmed: high 0, medium 2, low 0.
