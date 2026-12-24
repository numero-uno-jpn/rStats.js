# Review: src/special (second, independent reading)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| S1 | lib/src/special/psigamma.ts, psi(), reflection `r = x - Math.trunc(x)` / `Math.tan(Math.PI * r)` | digamma just above a negative integer is wrong (up to 38 %) | confirmed | medium |

## S1
Call: `digamma(-0.9999999999999999)`, `digamma(-0.9999999999)`
Output: -5545090608933970 ; -9999992923.72307
Expected: -9007199254740992 ; -9999999172.17
Why: digamma(x) = digamma(x + n + 1) - sum_{k=0..n} 1/(x + k), with e = x + n exact, so digamma(-n + e) = -1/e + O(1).
Other points: digamma(-4.999999999999999) = -1127230973209129.5 (expected -1125899906842622); digamma(-19.9999999999) is 1.2e-8 off.
The other side of each pole (x = -n - e) and trigamma at the same points are right.
Cause: for x in (-n, -n + 1/2) trunc leaves r near -1. Math.PI * r is then next to the zero of tan at -pi, where
the error of Math.PI (1.2e-16) and of the product is as large as pi e. Reducing to the nearest integer
(r = x - Math.round(x), as cotpi in the same file does) keeps r exact and small. D0054 (R off for large negative x
and near the positive zero) does not cover this.

## Read
Completely: loader, rCompatible, constants, gamma, erf, log1p, log1pmx, ndtri, polevl, choose, beta, lgammaDiff, extra,
psigamma, igam, incbet, igami, incbetPrefactor, incbetTemme, incbetLargeA, besselIK, besselJY, besselSeries.
Not read: igamAsympCoeff (table), dd.ts beyond its first 60 lines.

## Run (independent check)
- gamma, lgamma: recurrence, reflection. digamma, trigamma, psigamma (deriv to 100): recurrences.
- beta, lbeta, choose, lchoose, perm, factorial: exact BigInt products, recurrences.
- besselI/J/Y/K: integral representations (x 0.05 to 200, order to +-40); order recurrences and Wronskians to x 1e6, order 3000.
- erf, erfc: quadrature; erfinv, erfcinv: round trip. gammainc: integer shapes and recurrence. log1pmx, log1mexp,
  log1pexp, lgamma1p, lfactorial: alternative formulas.
- Helpers: pgamma, pbeta: integer-shape sums, shape recurrences, shapes to 1e14; qgamma, qbeta round trips.
- Doc examples of all public functions.
Apart from S1 none of these showed a fault (large discrepancies met on the way were errors of my references).

## Not covered
Independent values for Bessel functions at large order near the turning point (only recurrences), Debye branch of
besselI/K, extreme subnormal shapes of pbeta/pgamma, double-double switch-off mode.

Confirmed: high 0, medium 1, low 0.
