# Block B (hypothesis tests and power), 1.49.2

## htest-6 (experiment 01-ranks.R/.out: PMCMRplus and quade.test give the reported values)
- F1 manyOneUTest: fixed (sign of U - n1 nj / 2; same fault in PMCMRplus, recorded). No other function takes a sign from rank sums (grep "rankSum").
- F2 pageTest: fixed (continuity correction by alternative; PMCMRplus has the same fault).
- F3 quadeTest: fixed (A = 0 gives NaN p; R gives (k!)^(1 - b)).
- F4 williamsTest: fixed (reject null where the critical value is NaN; R's critical value is NA). shirleyWilliamsTest uses df = Inf: not affected.
- suspicion shirleyWilliamsTest "boot" on decreasing data: left (two-sided bootstrap uses the increasing statistic as PMCMRplus; documented behaviour of the function "implied by two-sided"; no independent definition to test against).

## htest-4 (03-power.R/.out: WebPower, exact2x2, epiR give the reported values; pROC's kappa leaves ncases)
- P1 wpCorrelation: fixed (sign of r kept when rho0 != 0; r solved beyond rho0 where (0, 1) does not bracket)
- P2 powerPaired2x2: fixed (tail by pb against pc * nullOddsRatio)
- P3 epiSss*/epiSsequ*: fixed (error when solving n with the difference beyond the margin, as non-inferiority does; on the margin itself n stays Infinity as before and as epiR, so the existing degenerate fixture holds; superiority power below the margin is that of declaring superiority). Open remark: with D >= delta and sidedTest 1 epiR's formula still adds the mirrored tail (2 alpha at D = delta); not an item, not changed.
- P4 gsdesign: fixed (panels refined where the next look's law is narrower than 0.03; alpha off by 8.9e-6 at t1 = 0.999999 before, < 5e-10 now; same bits otherwise)
- P5 powerEpiInt/ssizeEpiInt: fixed (p00..p11 must sum to 1 within 0.01)
- P6 pwrChisqTest: fixed (N with w = 0 is an error)
