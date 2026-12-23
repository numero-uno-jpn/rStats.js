# htest-1: wilcoxTest free1way fisherTest twoByTwo mantelhaenTest boschlooTest core/mantelhaen core/scoreDistribution

Paths are under lib/src/htest/. Scripts a.mjs to i.mjs in this folder (import stage1/lib/rstats.mjs).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| H1 | core/mantelhaen.ts:35,71 | mantelhaenTest exact: null density built in linear scale underflows; wrong estimate/CI/p for large strata with a strong association | confirmed | high |
| H2 | free1way.ts:839,870 | free1way B: Monte Carlo p ignores weights (observed statistic weighted, permutations not) | confirmed | high |
| H3 | free1way.ts:974 | free1waySummary: exact / Monte Carlo p is returned as two-sided for alternative less and greater | confirmed | high |
| H4 | free1way.ts:835,848 | free1way exact: fractional weights rounded silently; p = 0 when all round to 0 | confirmed | high |
| H5 | free1way.ts:1061-1063 | free1wayConfint: no upper limit exists but a finite one is returned, from a numerical breakdown; 90% interval wider than 95% | confirmed | high |
| H6 | free1way.ts:1078-1089 | free1wayConfint what "PI": about 0 instead of 1 for a large shift (probit, cloglog, loglog) | confirmed | medium |
| H7 | free1way.ts:844-866 | free1way exact: N = 30 probit does not return in 60 s / memory, although limit is 60 | confirmed | medium |
| H8 | free1way.ts:1348-1352 | powerFree1wayTest solving delta: alternative "less", or mu != 0, fails although a shift exists | confirmed | medium |
| H9 | free1way.ts:1089 | free1wayConfint what PI/OVL on a failed (NaN) interval throws "non-finite function value" (loglog) instead of NaN | confirmed | low |
| H10 | wilcoxTest.ts conditionalCI | one-sample conditional interval: mirrored data give mirrored ends but another confLevel | suspected | low |

## Details

H1. `t=[[450,50],[50,450]]; mantelhaenTest([t,t],{exact:true})`
got estimate 156.6, confInt [62.6, 3331], p 6.7e-321. Independent log-domain convolution (h.mjs): conditional MLE 80.28 (asymptotic estimate 81).
`t=[[900,100],[100,900]]`: estimate NaN, confInt [1.797e308, NaN], p 0, no warning; expected MLE 80.64.
Cause: stratumDensity uses dhyper1(..., false), convolution in linear scale, logNull = log(d0) is -Infinity where underflowed; the observed S lies there. Fix: convolve in log scale (or with scaling).

H2. y 1..8, groups a,b alternating, weights [5,4,5,4,5,4,5,4], B 20000, setSeed(3): pValueMC = 0.
Same data as replicated rows: pValueMC = 0.21855 (exact 0.2224, and centred and covariance are identical in both calls). Cause: monteCarlo takes no weights; its sums are unweighted and compared with the weighted quadratic form.

H3. y=[1.1,2.3,2.9,3.4,4.8,5.2,6.7,7.1], groups aaaabbbb, {exact:true}; free1waySummary(f,{test:"Permutation",alternative:a}).test.pValue
= 0.02857 for two.sided, less and greater (z = +2.31). Expected: greater 1/70 = 0.0143, less about 1. Same with {B:20000} (0.02835 for both sides). Cause: `p = fit.perm.pValueExact ?? fit.perm.pValueMC ?? zP(stat)`, both stored values are two-sided.

H4. y 1..6, groups a a b a b b, {weights:[.4,.4,.4,.4,.4,.4], exact:true}: pValueExact = 0, no warning.
weights [1.4,1,1,1,1,1]: p computed on weights all 1 against a statistic computed with 1.4. Expected: a warning "cannot compute exact permutation distribution" for non-integer weights. Cause: Math.round(w[i]) in exactTwoSample.

H5. y=[1.1,2.3,2.9,3.4,4.8,5.2,6.7,7.1,2.2,3.8,5.9,6.4,8.0,8.8,9.5], groups 8 a then 7 b, link "cloglog".
free1wayConfint(f) (Permutation, the default) = [[-0.284, 113.195]]; level 0.9 upper = 186.6 (wider than 95%); what "PI" = [0.429, 3.4e-14] (lower above upper, see H6).
The permutation statistic saturates at 2.4665 for every shift from 12 to 113.1 (fitAt), below qchisq(.95,1) = 3.84, so there is no upper limit; at 113.3 it jumps to 3.949 (rounding breakdown) and uniroot finds that jump. Expected: NaN with the documented warning (or Infinity).

H6. free1wayConfint({coefficients:[50],mu:[0],vcov:[[0]],jeffreys:0,link:"cloglog"},{test:"Wald",what:"PI"}) = 1.2e-8 (expected 1/(1+exp(-50)) = 1); probit 50: 3.3e-99 (expected 1); loglog 50: 1.0e-10. |d| <= 30 is right. Real fits reach this with separated groups or an interval end as in H5. Cause: integrate over (-Inf, Inf) misses the shifted mass. Closed forms exist: probit pnorm(d/sqrt 2), cloglog/loglog plogis(d).

H7. free1way(v,h,{exact:true,link:"probit"}) with v_i = i + ((i*7)%11)*.01, alternating groups: N=20 0.1 s, N=26 4 s, N=30 not finished within 60 s (killed). Cause: distinct sums grow as choose(N, m) in Maps; only the guard N > 60.

H8. powerFree1wayTest(20,{delta:-1,alternative:"less"}).power = 0.547, but powerFree1wayTest(20,{power:0.547,alternative:"less"}) throws "the power cannot be reached".
powerFree1wayTest(50,{delta:2,mu:1}).power = 0.72; powerFree1wayTest(50,{power:0.8,mu:1}) throws "f() values at end points not of opposite sign" (a delta a little above 2 reaches 0.8; at delta near 0 power is already above 0.8 two-sided).
Cause: only delta in (1e-8, hi) searched, assuming monotone from mu = 0. D1310 records positive-only search for a power below sig.level only.

H9. free1wayConfint(free1way(same y, g, {link:"loglog"})) = [[NaN,NaN]]; with what "PI"/"OVL" the call path threw "non-finite function value" (b.mjs).

H10 (suspected). x=[-3,4,-2,5,2,-1], {mu:1,exact:true,confInt:true,confLevel:.8,alternative:"less"} gives (-Inf,2] level .8125; -x, mu -1, "greater" gives [-2,Inf) level .875. p-values agree. Appears with duplicated Walsh averages (the "midpoint" is then the average itself and the strict e>0 count is one-sided) and with values equal to mu. The code states agreement with R-devel, so probably inherited.

Known patterns (one line each): free1waySummary/Confint take test "wald" as Rao, Confint takes what "auc" as PI; free1wayConfint level 95 gives [NaN,NaN] without an error.

## Coverage
Read: wilcoxTest.ts, free1way.ts, core/mantelhaen.ts, core/scoreDistribution.ts fully; fisherTest.ts, twoByTwo.ts, mantelhaenTest.ts, boschlooTest.ts apart from parts of the header/type declarations.
Ran: wilcoxTest (brute-force permutation p, 1- and 2-sample, mirrors: all p agree), fisherTest (2x2, 150 r x c against enumeration: agree), boschlooTest (40 tables against own supremum: agree), mantelhaenTest, binomDiffCI, binomRatioCI, oddsRatio (group swap identities: agree), free1way, free1waySummary, free1wayConfint, rfree1way, powerFree1wayTest (free1way weights+blocks+censoring equal replicated rows for coefficients, vcov, Rao, perm, logLik).
Not covered: free1way MPL_Jeffreys, nbins, rfree1way distribution check, fisher simulate/midp against independent values, digitsRank.

Confirmed: high 5 (H1-H5), medium 3 (H6-H8), low 1 (H9).
