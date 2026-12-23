# htest-1: wilcoxTest, free1way, fisherTest, twoByTwo, mantelhaenTest, boschlooTest, core/mantelhaen, core/scoreDistribution

Paths are under stage1/lib/src/htest/. Scripts are in this folder (w, f, f2-f5, fi, t, m, m2, b, a, e, p .mjs).
None of the findings below is explained in differences-from-r.md (grepped).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | free1way.ts:974 | `free1waySummary` ignores `alternative` for the permutation test when the fit has `exact: true` or `B > 0` | confirmed | high |
| F2 | core/mantelhaen.ts:67-71 | `mantelhaenTest(exact: true)`: convolved null density underflows; wrong OR and CI for large tables with strong association | confirmed | high |
| F3 | free1way.ts:848 | `exact: true` rounds fractional weights to integers (weights 0.4: p = 0) | confirmed | medium |
| F4 | free1way.ts:835-836 | exact p-value permutes the observations of a dropped (uninformative) block together with the informative one | confirmed | medium |
| F5 | free1way.ts:853 | `exact: true` with probit/cloglog/loglog: the n <= 60 limit does not bound the work; n = 32 does not finish in 55 s | confirmed | medium |
| F6 | free1way.ts:1085 | `free1wayConfint(what: "PI")`: numeric integral returns about 0 instead of about 1 for large shifts (probit, loglog) | confirmed | medium |
| F7 | free1way.ts:1085 | `what: "PI"` throws "non-finite function value" (probit/loglog) when the shift limits are NaN | confirmed | medium |

## F1 one-sided alternative ignored (high)
y = [1.1,2.3,2.9,3.4,4.8,5.2,6.7,2.2,3.8,5.9,6.4,8.0], g = 7 ones, 5 twos.
`free1waySummary(free1way(y,g,{exact:true}),{test:'Permutation',alternative:a}).test.pValue`
- got: two.sided / less / greater = 0.34343 / 0.34343 / 0.34343 (same with `B: 100000`: 0.34434 three times)
- expected: that of the Wilcoxon test, 0.34343 / 0.17172 / 0.86616 (`wilcoxTest(..., exact: true)`; without `exact` free1way itself gives 0.291 / 0.854 / 0.146). The result says `alternative: "less"`.
- cause: `p = fit.perm.pValueExact ?? fit.perm.pValueMC ?? zP(stat)`; both stored p-values are two-sided (`exactTwoSample` counts |s - mean| >= |obs|; `monteCarlo` uses the quadratic form).

## F2 exact Mantel-Haenszel underflow (high)
`mantelhaenTest([t, [[3,0],[2,0]]], {exact:true})` (the second stratum carries no information, so the answer must equal `fisherTest(t)`)
- t = [[900,100],[100,900]]: OR 155.47, CI [62.7, 3223]; fisherTest: 80.64, [59.87, 109.68]
- t = [[1000,10],[10,1000]]: OR Infinity, CI [1.80e308, Infinity]; fisherTest: 9517, [3873, 26704]
- two ordinary strata [[450,50],[60,440]], [[430,70],[40,460]]: OR 69.40; 67.68 by the same equation E[S] = s solved with all densities on the log scale.
- cause: central densities are convolved in linear space, so values below about 1e-308 become 0, and `logNull = d0.map(Math.log)` = -Inf. Under psi far from 1 the mass belongs exactly there. Silent. Happens when the p-value is below about 1e-290.

## F3 fractional weights with exact (medium)
Same data, `free1way(y,g,{weights: y.map(()=>w), exact:true}).perm.pValueExact`
- w = 0.4: 0 (no warning); w = 0.6: 0.530; w = 1.4: 0.149 (w = 1: 0.343)
- expected: no exact p-value (warning "cannot compute exact permutation distribution") or an error; a permutation p-value cannot be 0.
- cause: the scores are expanded `Math.round(w)` times while the observed `centred` uses the true weights. (Integer weights agree with the expanded data.)

## F4 dead block in the exact p-value (medium)
The data above plus a block "z" of four rows with the same response (two per group):
`free1way([...y,100,100,100,100], [...g,1,1,2,2], {blocks:[...12×'a', ...4×'z'], exact:true})`
- got: nBlocks 1, centred and covariance identical to the fit without block z, but pValueExact 0.3208
- expected: 0.3434 (a block with one response value carries no information; permutations are within blocks, as `monteCarlo` does)
- cause: the condition tests `blocks.length` (informative blocks only), then `exactTwoSample` gets all of `obs`, including block z with residual 0.

## F5 exact with non-logit links does not return (medium)
y = (i*7919) % n + 1, groups i % 2, `free1way(y,g,{link:'probit', exact:true})`
- n = 20: 0.1 s; n = 26: 3.7 s and 0.9 GB; n = 32: killed after 55 s. Logit n = 60: 0.6 s.
- expected: an answer, or the "cannot compute exact permutation distribution" warning.
- cause: scores that are not equally spaced give C(n, n/2) distinct sums, one Map key each (C(32,16) = 6e8). The limit is only on n <= 60.

## F6 PI near 0 for a large shift (medium)
`free1way([1,2,3,4,5,6],[1,1,1,2,2,2],{link:'probit'})` then `free1wayConfint(f,{test:'Wald',what:'PI'})`
- got [[0, 0]] for the shift interval [-148430, 148457]; loglog the same. Expected [0, 1] (logit gives [0, 1]).
- with a modified fit (coefficients [20], vcov 0.01, probit): PI limits 2.3e-6 and 2.6e-7; expected pnorm(19.8/sqrt2) = 1. loglog d = 40: 4.6e-15, expected 1.
- cause: `integrate` over (-Inf, Inf) misses the peak of pdf(z - d) far from 0.

## F7 PI of NaN limits throws (medium)
y = [1,2,3,4,5,7,6,8,9,10], g = 6 ones, 4 twos; `free1wayConfint(free1way(y,g,{link:'probit'}), {what:'PI'})`
- got RangeError "non-finite function value"
- expected NaN limits with the warning "failed to compute confidence interval", as the shift scale (and logit `what:'PI'`) gives.
- cause: `pi(NaN)` passes a NaN integrand to `integrate`.

## The three swept patterns (one line each)
- free1waySummary/free1wayConfint: unknown strings silently taken as another option: alternative 'lower' acts as "greater"; test 'wald' (lower case) computes Rao; what 'or' returns PI.
- wilcoxTest: unknown alternative and paired length mismatch are rejected; null in x is dropped as missing.
- fisherTest, mantelhaenTest: null counts rejected.

## Checked without fault
- wilcoxTest: exact p (one-sample with zeros and ties, two-sample with ties; all three alternatives) equal to complete enumeration over about 600 random small samples; two-sample estimate, level >= nominal, swap symmetry of p, interval and level; one-sample estimate and sign symmetry of p. The one-sample conditional interval is not exactly mirrored under x -> -x with zeros or repeated end Walsh averages: this follows the documented R-devel rule (D0078, D0079), not reported.
- core/scoreDistribution: via the enumeration above.
- fisherTest: r x c and 2 x 2 p against enumeration (600 tables), or != 1, mid-p, both one-sided, CI limits against the noncentral hypergeometric tails, conditional MLE, row swap reciprocity, zero margins.
- twoByTwo: mn, mee, koopman and odds-ratio score limits against score-test inversion with a numerically found restricted MLE (154 tables including 0 and n). Wald, AC, Newcombe, Katz and the odds-ratio code read only.
- boschlooTest: 150 random tables, four variants, against a 4001-point grid over pi with a direct region.
- free1way fit: 150 random small fits (blocks, censoring, integer weights; logit) against direct Nelder-Mead likelihood maximisation.
- mantelhaenTest asymptotic and I x J x K: read only.

## Coverage
Read completely: wilcoxTest.ts, core/scoreDistribution.ts, free1way.ts, fisherTest.ts, twoByTwo.ts, mantelhaenTest.ts, core/mantelhaen.ts, boschlooTest.ts.
Run: wilcoxTest, free1way, free1waySummary, free1wayConfint, fisherTest, binomDiffCI, binomRatioCI, oddsRatio, mantelhaenTest, boschlooTest.
Not covered: rfree1way and powerFree1wayTest (read only), MPL_Jeffreys, nbins, wilcoxTest's normal approximation, Edgeworth terms and digitsRank (read only), helpers in core/twoProportions.ts (tested through their callers only).

Confirmed findings: 7 (high 2, medium 5, low 0).
