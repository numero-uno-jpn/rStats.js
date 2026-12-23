# dist1: noncentral t/beta/chisq/F, ptukey, mvt, bvnorm, birthday, multinomial

diff/dist1.diff never appeared; the changes were taken from lib/old.mjs against lib/new.mjs, module by module (derived.diff). nt, nchisq, bvnorm: no change. tukey, multinomial: only the generated lines.

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| 1 | mvt.ts:120, 132-146 | positiveSemidefinite's tolerance (1e-8) rejects singular correlation matrices rounded to 3 or 6 digits; the value was right before | confirmed | medium (wrong error) | new in 1.49.2 |
| 2 | mvt.ts:500-533 | pmvt with 3 or more variables, low df, limits far out: the rare small chi values are missed; 1 - P is about 0 for 4.7e-5, reported error up to 1e9 times too small | confirmed | medium | older |
| 3 | mvt.ts:654-663 | qmvt, very low df, quantile on the negative side below -3.6e21: stops after 60 doublings and returns that end as the answer (the positive side was fixed in 1.49.2) | confirmed | low | older, sibling left |
| 4 | bvnorm.ts:138 | pbvnorm (and pmvt in 2 dimensions) with -Inf and Inf limits in a lower tail: the reflection test is NaN, the tail is lost by cancellation | confirmed | low | older |
| 5 | mvt.ts:616-731 | qmvt with p within about 1e-5 of 0 or 1: the quantile is only as good as abseps, also in one dimension where qt is exact | confirmed | low | older |
| 6 | mvt.ts:474, bvnorm.ts:136 | lower > upper (swapped limits) gives probability 0 without an error | confirmed (behaviour) | low | older |

## 1
Tukey contrasts of three groups, n = 4, 7, 9 (rank 2): correlations 0.6637465183, -0.4522670169, 0.3668996929.
pmvt([-2.5,-2.5,-2.5],[2.5,2.5,2.5],17,{corr}): exact 0.943786788 (both versions). Rounded to 6 digits: 1.49.1 0.943786722, 1.49.2 throws "must be positive semidefinite". To 3 digits: 0.943777523 / throws. To 4 and 2 digits both give a value (the rounding happens to fall on the other side). The value of 1.49.1 is right because it differs from that of the exact matrix by 7e-8 and 9e-6, the size of the rounding. A tolerance of the order of typical rounding (or a warning) would keep the indefinite matrices out. D1623 records the error, not that rounded matrices are hit. Script z.mjs.

## 2
Three variables, all correlations 0.5, limits ±q. Reference: trapezoid over log s and the common factor (m2.mjs `ref`; it agrees with the library to 2e-6 at 36 ordinary points and to 2.3e-6 in 150 random problems). Bound without any integration: 1 - P is at least the one-variable 2 pt(-q).

| df | q | 1 - P | reference | one variable | reported error |
|---|---|---|---|---|---|
| 1 | 21221 | 2.28e-7 | 4.73e-5 | 3e-5 | 8.0e-7 |
| 1 | 31831 | 5.2e-12 | 3.15e-5 | 2e-5 | 1.8e-11 |
| 2 | 577.35 | 1.2e-15 | 5.79e-6 | 3e-6 | 4.0e-15 |
| 3 | 90.237 | 4.6e-8 | 6.49e-6 | 3e-6 | 1.6e-7 |

Also pmvt([1e4,1e4,1e4],[Inf,Inf,Inf],2) = 0 with error 0; reference 1.12e-9 (within abseps, but the error is given as 0). At df 0.5, q = 1e8: 0.99999994, error 2.1e-7; one-variable bound 0.99993586. For df 5 and 10, and at 1 - P of 1e-4 and above, no miss was seen. Cause: 12 x 512 points, and the loop stops when the shifts agree, which they do when all miss. Scripts m2, m4, m5, m1.

## 3
qmvt(5e-4, 0.1, {tail:"lower.tail"}) = -3.63e21; qt(5e-4, 0.1) = -1.64e29. pt(-3.63e21, 0.1) = 0.0029, not 0.0005 (abseps 1e-5). Same for {tail:"upper.tail"} at 0.9995, and with 2 variables (pmvt there: 0.00188). From df 0.12 on at p = 1e-3 it is right to the tolerance. Same in 1.49.1.

## 4
pbvnorm([-Inf,-Inf],[-10,Inf],0.5) = 0; it is pnorm(-10) = 7.6e-24. The mirror image pbvnorm([10,-Inf],[Inf,Inf],0.5) gives 7.6e-24. a1 + b1 + a2 + b2 is -Inf + Inf = NaN, so the rectangle is not reflected. pmvt([-Inf,-1],[-20,Inf],50): 5.13e-29, mirror 3.86e-29. The help promises 1e-15 absolute, which holds.

## 5
qmvt(0.999999, 5) = 19.50 with lower.tail; qt = 24.77 (pt(19.50, 5) = 0.9999967). df 2: 210.9 against 707.1. qmvnorm in one dimension is right (it needs no lattice). The help says c is within about 1e-4.

## 6
pmvnorm([1,1],[-1,2]) = {value 0, error 0}; pbvnorm the same.

## No fault found
- Noncentral t, chisq, beta, F: p, q, d, both tails, log, round trip. 1040 random calls (df 0.1 to 5000, ncp to 3000, p from 1e-60 to 1 - 1e-12) and 480 near the switches of method (df to 1e8, ncp to 2e4, p from 1e-200). Against mpmath (Poisson mixtures at 30 to 60 digits; two integrals for t) the largest relative error is 7e-14. For t the steep integrands (|ncp| >= 14) needed the second integral; all of those agree to 7e-14 too. Not covered: 4 chisq calls past my time limit.
- F with df2 1e8 to 1e30 against the chisq limit (P, Q, density; ncp to 3e6), and df1 1e10 to 1e30: agree (the 1.49.2 change in nbeta).
- ptukey/qtukey: 110 random cases (k 2 to 300, df 2 to 2000 and Inf, nranges 1 to 5, p from 1e-14), both tails and log, against an independent double integral: all but two within 1e-9; those two (6e-6 and 4e-9 apart) agree to 2e-15 once the reference's step is made finer; k = 2 against pt.
- pbvnorm: 250 random rectangles, rho to 1 - 2e-9, against mpmath: 2e-16 absolute.
- pmvnorm/pmvt: 36 + 150 factor-structured problems, singular Tukey matrices against ptukey (errors to 7e-6 where maxpts is reached, with the reported error larger), rho = ±1 against closed forms (df 3 and Inf), bivariate t against pt and the orthant formula, df 0.05 to 1e300.
- equicorrelatedExceedance (1.49.2 changes): one variable against pt, df 1 to Inf, q 0.1 to 60; quantiles for k 1 and 5.
- pbirthday exact against the generating function in mpmath (11 cases), coincident 2 with up to 2e5 people; qbirthday is the smallest n (all options). dmultinom: 300 random cases with zeros, both scales.
- rt, rchisq, rf, rbeta noncentral: means (rbeta also P(X < 0.5)); vector parameters.

## Not reached
- The far branches of nt.ts (ncp beyond 4e9, logs beyond 1e9, df below 1e-5) and the "gamma", "w" methods of nbeta.ts beyond the limits above: read, not checked.
- pmvt/pmvnorm for more than 6 variables, matrices without a factor structure other than Tukey's, qmvnorm/qmvt with unequal sigma.
