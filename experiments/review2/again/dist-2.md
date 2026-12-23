# dist-2 review

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | distributions/f.ts:66-88 (with special/incbetTemme.ts:205) | pf and qf silently wrong for finite df1 >= about 1e35 with df2 >= 50 | confirmed | medium |
| F2 | distributions/summary.ts:382-397 | distSummary('kumar'): variance/skewness/kurtosis Infinity or NaN for a from 1e-3 to about 0.01, b >= 1 | confirmed | medium |
| F3 | distributions/f.ts:272 (invertContinuous call in qf1) | qf returns 1 for tiny df1 (1e-12) with df2 1e16..1e25 | confirmed | low |

## F1
    pf(0.8, 1e34, 60)  -> 0.0919017...   (right)
    pf(0.8, 1e40, 60)  -> 0.8863486540   expected pf(0.8, Infinity, 60) = 0.0919017025
    qf(0.3, 1e40, 60)  -> 1              expected 0.91987 = qf(0.3, Infinity, 60)
    qf(0.999, 1e36, 60)-> 1.77248        expected 1.89046
    qf(0.05, 1e40, 60) -> 1              expected 0.75871
Why expected: for df1 -> Infinity, F = df2 / chi2_df2; the relative difference at df1 = 1e34 is below 1e-30. The mirrored pbeta(n/(m x), n/2, m/2, {lowerTail:false}) and df() give the right values. df2 = 48 or 49 is right, 50 and up wrong (Temme branch, b = df2/2 >= 25). The huge-df2 side (df1 = 100, df2 up to 1e300) is right.
Cause (inferred from code and the thresholds): fRatios returns pd = ddDiv(mx, d), which is 1 - qd only to about 1e-32. betaIncTemme forms r*x - a from pd with a = df1/2; an error of 1e-32 in pd times a >= 5e34 swamps the difference (of order b).

## F2
    distSummary('kumar', {a: 0.001, b: 2})  -> variance Infinity, skewness NaN, kurtosis NaN
      expected 4.9925e-7, 629.32, 5.0112e5
    distSummary('kumar', {a: 0.005, b: 10}) -> variance Infinity, NaN, NaN
      expected 3.0197e-20, 1.0441e8, 3.4611e16
    a = 9.9e-4 (other branch) is right: 4.893e-7.
Why expected: E[Y^r] = b B(1 + r/a, b); central moments from these.
Cause: for a >= 1e-3 and b >= 1, centralMoments integrates (a*expm1(q(s)/a) - m)^r, where q(s) can reach log b. With log b / a in the hundreds, the powers overflow. The kumarSmallA branch (log moments) only covers a < 1e-3. (For b < 1, q <= 0, and no overflow.)

## F3
    qf(1e-30, 1e-12, 1e18, {lowerTail:false}) -> 1
    pf(1, 1e-12, 1e18, {lowerTail:false})     -> 1.387e-11, not 1e-30
    expected about 7.4227e13 (the value returned for df2 = 1e15 and 1e30, which pf maps back to p)
    Also qf(6.449e-108, 2.07e-15, 1.149e25, {lowerTail:false}) -> 1, where pf(1, ...) = 3.5e-14.
Cause: not traced. The starting value is 1 (fQuantileGuess has no guess for shapes < 1) and the inversion returns it.

## Coverage
Read completely (doc comments stripped): arcsine beta binomial cauchy chisq exponential f gamma geometric hypergeometric invgamma kumaraswamy laplace logistic lognormal negbinomial normal pareto poisson signrank smirnov summary t triangular uniform weibull wilcox; helpers recycle, dpq, discrete, vectorize, integer; parts of special/incbet and incbetTemme.

Ran against independent calculations:
- All continuous d/p/q (central): q->p round trip, tail sum, logs, d against differences of p, random parameters to 1e+-300. Nothing apart from F1 and F3.
- binom, pois, nbinom (prob and mu), geom, hyper: against own pmf sums, and quantile/difference identities at huge parameters. Clean (the only mismatches were truncation of my sums).
- signrank, wilcox: against BigInt counts up to n = 1500 and 200x200. Clean.
- psmirnov, qsmirnov: against full enumeration with and without ties, m, n <= 8. Clean. rsmirnov, simulate and exact:false only smoke-run.
- distSummary: moments against quantile integration and pmf sums, plus extreme parameters. Only F2.

Not covered: noncentral branches (ncp; other part), option-string/length/null patterns, call-order stress of the wilcox/signrank caches (only mixed-order calls within a run), r* random generators outside smirnov, vector-parameter recycling (read only, not run).

Confirmed: high 0, medium 2 (F1, F2), low 1 (F3).
