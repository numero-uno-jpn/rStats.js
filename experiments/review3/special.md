# special (lib/src/special/) - third reading

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| S1 | besselJY.ts:119-123 (ySmallZ) | besselY(x, nu), and besselJ(x, -nu), wrong by up to 1.6e-3 for nu within rounding of an integer (not equal to it) and x < 1: the first series stops before its resonant term n = round(nu), whose partner in the second series is included | confirmed | medium (wrong number, no warning; nu from arithmetic such as 0.07*100) | older |
| S2 | besselJY.ts:474-477 -> 497-504 | the new branch condition sends -0.026 < nu < 0 with x below about 1e-300 to Temme's branch, where Y_(u+1) overflows: J_abs(nu) becomes 0 (or NaN below 3.5e-309), so besselJ(x, nu), besselY(x, nu) lose a term or are NaN; besselY(1.386e-308, 6.4e-73) takes 2 s (cf1JY runs to its 1e8 limit) | confirmed | low (x < 1e-300) | NEW in 1.49.2 |
| S3 | besselJY.ts:498-500 (yForward) | besselY(x, n) is NaN, not -Infinity, for integer n >= 3 and x < 1.1e-308 (Infinity - Infinity) | confirmed | low | older |
| S4 | besselIK.ts:62-71, 460-461 | besselI(1e-310, -0.9999999) is Infinity, 1.99985722058e303 expected (K_(u+1) overflows before the factor sin(pi nu)) | confirmed | low | older |
| S5 | besselIK.ts:78-97 (cf1IK) | besselI for x of 1e8 to 6e10 and nu of 1e4 to 1e6: up to 3.8e-13 relative (up to 1e6 continued-fraction steps in double) | confirmed | low | older |

## Evidence
S1. nu = 0.07*100 = 7.000000000000001:
- besselY(0.26, nu) = -366226669.748113; right -366271194.887264593 (1.2e-4 off). besselY(0.26, 7) = -366271194.8872631 is right, and Y is smooth in nu.
- besselY(0.2, nu) = -2295647620.13; right -2295654722.06189.
- besselJ(0.26, -nu) = -1.0220046099e-6; right -1.02212884816e-6.
- besselY(0.7785265827189263, 8.999999999999998) = -63840478.41; right -63740671.0202554489 (1.6e-3 off).
- Just past the border of the branch besselY(0.79, 8.999999999999998) = -55908615.88908352 is right.
Right values: mpmath bessely, 80 digits, and again the definition (J_v cos(pi v) - J_-v)/sin(pi v) with both power series summed at 80 digits (same 18 digits).
Why: term n of the first series has the factor 1/(n - v). For v = 7 + 9e-16 the terms fall below eps before n = 7 and the loop breaks, but term 7 is about 1e-4 of the sum; it cancels against gamma(-v) cos(pi v) (x/2)^v b, which is included.
Error grows as 1/abs(v - n): 7e-10 at v = 7 - 2.4e-10. 282 of 1800 besselY points with abs(v - n) < 1e-6 were above 1e-13.
Fix: do not break while n <= v + 1, or send v near an integer to Temme's branch.

S2. new / old / right:
- besselJ(1e-307, -0.012): 4836.736448477763 / 4836.736655032901 / the old value (the difference is J_0.012 = 2.07e-4).
- besselJ(4e-309, -0.01): 1214.6375292 / 1214.6383520 / 1214.63835198650557.
- besselJ(1e-310, -1e-5): NaN / 1.00716471767 / 1.00716471766994.
- besselY(1e-310, -0.01): NaN / -40102.784952 / -40102.7849519545.
Right values: mpmath besselj and bessely, 60 to 80 digits. The hunk does repair what it was written for (positive tiny nu: besselY(1.5e-311, 1.3e-19) was -1024, now -455.69, right).
Fix: in the branch x <= 2 with n = 0 take J from jSmallZ (at least where y1 overflows or W is Infinity).

S3. besselY(1e-310, 3) and (1e-310, 10): NaN; besselY(1e-310, 2) = -Infinity. abs(Y) >= Gamma(n)(2/x)^n/pi is far above the doubles.

S4. mpmath besseli(-0.9999999, 1e-310) = 1.99985722058e303; I_-v = I_v + (2/pi) sin(pi v) K_v, and K_v is about 6.4e309.

S5. besselI(59997104394.99796, 622104.7093122052, scaled) = 6.473303584161893e-8; right 6.4733035841643373e-8 (Hankel's expansion at 60 digits).

## The other 1.49.2 hunk
psigamma.ts digamma just above a negative integer: right at every tested distance (1e-15 to 0.5, borders 0.0099/0.0101) from 0..-59; nothing that was right became wrong.
notOptions hunks: read only.

## Read and tested, no fault found (mpmath, 40+ digits; largest relative error, conditioned near zeros)
- gamma 8e-16 (5400 points, poles to -178, 1/2/33/171.62 borders), lgamma 4e-16, digamma 6e-16, trigamma 6e-16, lgamma1p, lfactorial, log1pmx 9e-16
- psigamma orders 0 to 100, both signs: 4e-15; choose, lchoose (rCompatible both, k to 1e5, k = 28..32, negative and fractional n) 4e-15; beta 6e-15, lbeta 2e-15 (1e-300 to 1e300); perm 4e-15
- erf, erfc 1e-15; erfinv, erfcinv 5e-16; gammainc (all four) 3e-15
- incomplete gamma P, Q and logs: 16000 (a, x), a from 1e-300 to 1e7, borders 20, 200, 0.3, 4.5 sd, 1e-3, 1.1, 64: 3.4e-15 (2e-14 for subnormal values)
- incomplete beta through pbeta, 4 forms: 2060 (x, a, b), shapes 1e-12 to 1e9, borders b x = 1, 0.95, a = 15, b = 40, m = 25: 4e-15
- Bessel J, Y, I, K, scaled and not, negative, half-integer, near-half-integer and tiny orders: x to 1e15, order to 1e7, borders 2, 5, 8, 30, x = 90.5 nu, x = nu, x = nu/4: J, Y 3e-14 of the amplitude, I, K 1e-14 apart from S1 to S5 (K 5e-14 at x near 1e-300, nu near 1/2)

## Not reached
- Debye's expansion for orders above 2^28 (besselI, besselK) and the RangeError limits: read only
- incomplete beta with shapes above 1e9 and gamma with a above 1e7 (huge, vast and overflow branches): read only
- findInverseGamma, ndtri: starting values, only read (ndtri also through erfinv); log1mexp, log1pexp: read, a few values
- double-double off (setDoubleDouble(false)); the table of igamAsympCoeff only through the results
