# r15 / output

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| O1 | htest/mcreg.ts:1509 | BCa bootstrap interval of PaBa/PBequi/TS on whole numbers or data on a grid: replicates tied with the estimate are now counted as "not below", so z0 is far from 0 and the interval excludes the estimate (0.845-0.854 for an estimate of 1 with > 97 % of the replicates at 1) | confirmed | high | new in 1.49.2, 4th round (old and mid: 1-1) |
| O2 | causal/mediationProcedures.ts:169 | sobelTest, mediationMonteCarlo: with a mediator I(M - pre), `+ G + G:pre` and `+ I(C - pre) + C` are refused; the same fits written `+ pre*G`, `+ C + pre` are accepted with the same coefficient | confirmed | medium | new, 4th round (old and mid answer) |
| O3 | internal/checkOptions.ts:52 | callback exemption does not know Set.forEach (value, value, set): 69 functions (pnorm, median, mean, sd, variance, poissonTest, auc, pAdjust ...) and bartlettTest stop; right in 1.49.1 | confirmed | medium | new in 1.49.2 (mid wrong too) |
| O4 | htest/power.ts:85 | powerPropTest, unknown p1/p2: solveFor's own error ("no sign change found in 1000 iterations") passes the new search, although a root in [0, 1] exists (n 10, p1 0.96, power 0.8: p2 = 0.41) | confirmed | medium | incomplete (old: the same error) |
| O5 | htest/power.ts:86 | the root on the other side of the known proportion comes with R's warning at p1 = 0.95 and without one at 0.97; for unknown p1 nearly always without | confirmed | low | incomplete / older |
| O6 | causal/mediationProcedures.ts:169 | `M:G` without G beside I(M - pre) is still accepted (documented as found) | confirmed | low | incomplete (old the same) |
| O7 | causal/moderation.ts:172 | simSlopes: `y ~ I(x - c)*z + x + c` gives -0.0006, `+ c + x` 0.4974 for the same fitted model: the order of aliased terms decides | confirmed | low | back to the state of old (mid: an error for both) |
| O8 | htest/mcreg.ts:763 (equiAnalytic) | analytical PBequi and TS on whole numbers: limits -Inf and Inf (with the warning) in about 1.7 times as many data sets as in old, and other finite limits in about a third | observed; whether wrong is not derived (suspected) | medium | new in 1.49.2, an earlier round (mid = new) |

All calls: `import * as N from "../lib/new.mjs"` in this folder; scripts named below are here.

## O1 (mc3.mjs, mc4.mjs, last.mjs)
```js
const x=[5,11,3,6,3,1,9,4,5,8,8,8,5,9,1,3,1,10,4,7,9,3,4,7,3,10,2,4,6,10];
const y=[5,11,3,5,3,2,9,4,5,8,8,8,5,10,1,4,1,10,4,7,9,4,4,6,3,11,2,4,5,10];
N.mcreg(x,y,{methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:999,rngSeed:1}).slope
// new  estimate 1, confInt [0.8452, 0.8541]    mid and old: [0.9999999999999999, 1]
// quantile interval (all three): [0.9999999999999999, 1]; x/10, y/10: the same results
```
With nsamples 499, seed 3: 1 of 499 replicates is below 1, 0 above, 498 equal 1; the interval is [0.8000, 0.8073]. No 95 % interval of a
bootstrap distribution with 498 of 499 values at 1 can lie wholly at 0.80. Cause: p = #(B < estimate)/kept = 1/499 gives z0 = -2.9, that is, "the
estimate is at the top of its distribution", where it is its median. Before, about half of the ties fell below by rounding, so that z0 was near 0 by
accident. Seeds 1 to 20 (default nsamples): 14 of 20 intervals exclude the estimate.

Simulation (mc3.mjs), n = 30, true slope 1, values 5 to 35 rounded to whole numbers, nominal 95 %:

| | data sets | covers 1 | excludes the estimate |
|---|---|---|---|
| PaBa new | 770 | 507 (66 %) | 263 |
| PaBa old | 770 | 653 (85 %) | 117 |
| PaBa, ties counted half | 770 | 770 | 0 |
| PaBa quantile | 770 | 770 | 0 |
| TS new / old / ties half | 711 | 437 / 570 / 711 | 274 / 141 / 0 |

Counting ties as half below (#(B < th) + #(B = th)/2, ties by `settle`) is the usual rule for a discrete bootstrap distribution, is the same in every
unit, and extends the line already there for "all replicates equal" (p = kept / 2). PBequi is affected too (mc2.mjs). Deming, LinReg: not (no ties).

## O2 (ca1.mjs, ev.mjs)
```js
const d={M:[2.1,3.4,1.9,4.2,3.3,5.1,2.8,4.6,3.9,5.4,2.5,4.8],pre:[1,2.2,1.4,2.9,1.1,3,2.4,2,2.6,3.5,.9,3.3],X:[0,1,0,1,0,1,0,1,0,1,0,1],
 G:["a","a","a","a","a","a","b","b","b","b","b","b"],C:[3,1,4,1,5,9,2,6,5,3,5,8],Y:[3,5.1,2.2,6.3,4.4,7,3.1,6.6,5,7.7,3.6,6.1]};
const s=t=>N.sobelTest(N.lm("I(M - pre) ~ X",d),N.lm("Y ~ X + I(M - pre) + "+t,d),{treat:"X",mediator:"I(M - pre)"});
s("pre * G").b;           // 1.460947
s("G + G:pre");           // error: the term 'G:pre' besides 'I(M - pre)'     old, mid: b 1.460947
s("C + pre").b;           // 1.677984
s("I(C - pre) + C");      // error: the term 'I(C - pre)' besides ...          old, mid: b 1.677984
```
Each pair spans one column space, so the fits, the coefficient of I(M - pre) and its standard error are equal, and dY/dM (pre, C, G held) is that
coefficient at every row (checked by differences of predict). One spelling cannot have a single effect and the other none. `G + G:pre` is the usual
spelling for one slope per group. Also refused now with a single dY/dM: `I(pre*C) + C`, and with I(w/h^2) `I(h*A) + A`; `X:pre`, `I(X*pre)` without
pre are refused by sobelTest too. Cause: `own` holds pre only when "pre" is itself a term; a column that no M-free reading distinguishes from M is taken for M.

## O3 (cb3.mjs)
```js
new Set([1,2]).forEach((...a)=>console.log(N.pnorm(...a)));
// new, mid: TypeError "pnorm: the options must be an object, such as { mean: 1 }, not the number 1 ..."; old: 0.8413, 0.9772
new Set([3,7]).forEach((...a)=>N.poissonTest(...a));            // the same error; old answers as poissonTest(3), poissonTest(7)
const a=[1.2,3.4,2.2],b=[2.1,3.3,4.7]; new Set([[a,b],[b,a]]).forEach((...z)=>N.bartlettTest(...z));  // error; old answers
```
Right value: f(x) alone, as the array and Map forms give. `holds` tests own properties, which a Set has none of; a Set calls with (v, v, set), so
`object instanceof Set && Object.is(key, value) && object.has(value)` is the missing case. Listed by cb3.mjs: 69 functions that were right in old.
Older, same cause: `new Set([a, b]).forEach(tTest)` is the two-sample test of a against itself, p = 1, without a warning (wilcoxTest, cohensD, hedgesG,
kruskalTest and others the same). And `new Map([["b", p]]).forEach(pAdjust)` takes the key as the method (as in old).

## O4, O5 (pp.mjs, pp2.mjs, ev.mjs)
```js
N.powerPropTest({n:10,p1:.95,power:.8}).p2  // 0.39634, warning "No p2 in [p1, 1] ..."
N.powerPropTest({n:10,p1:.96,power:.8})     // Error: no sign change found in 1000 iterations  (old the same)
N.powerPropTest({n:10,p1:.97,power:.8}).p2  // 0.42876, no warning
N.powerPropTest({n:10,p1:.96,p2:.4099}).power // 0.80337: a p2 with power 0.8 exists near 0.41
```
The error comes from solveFor before the new search starts (call it in a try). Others: n 100, p2 .02, power .3 (p1 near 0.06); n 100, one-sided, p2 .08,
power .9 (0.23). In 6000 random calls with sigLevel 0.05 and power 0.8 or 0.9: 25 such errors; 23 more errors of the same text where no root
exists, where the new text "No p2 in [0, 1] ..." is documented. O5: 756 roots on the other side without the warning (689 of them for p1), 623 with it.
No root returned was wrong beyond R's tolerance, none lay outside [0, 1], and no root on the proper side was missed.

## O6 (ev.mjs)
`s("M:G").b` = 0.355498; with M + 10 in the data 0.355222: dY/dM differs by group, and the value depends on the origin. `s("M:G + G")` is refused.

## O7 (ca3.mjs)
`simSlopes(lm("y ~ I(x - c)*z + x + c", d), d, {pred:"I(x - c)", modx:"z"})` against `... + c + x`: -0.0006, -0.0165, -0.0325 and 0.4974, 0.4815, 0.4656
at z = 1, 2, 3. Both formulas have one column space; the coefficient depends on which of x and c is dropped. With both in the formula no column can
change alone; mid's error was right here, while it was wrong for `I(x - z)*z + x` with moderator z (now 0.5247, 0.4459, 0.3670, equal to the direct slope).

## O8 (eq.mjs), suspected
1000 whole-number data sets with good agreement, n 15, 30, 60: an infinite limit in 493 (new, mid) against 285 (old); PaBa: none of 500. One with n = 30
(first lines of eq.mjs): slope limits 0.8333-1.1667 (old 0.75-1.25), intercept -Inf to Inf (old -10.3 to 16.3). The hunk is not in this round's diff: the ties
are now exact, and the intercept's covariance is 0/0 when all points above (or below) the line lie on one line. I have no independent value; it is documented
as undefined, but half of such data give no interval.

# Tested without a fault
- mcreg: about 3200 random data sets (whole numbers, 1 and 2 decimals, n 5 to 200, good and poor agreement; 8 methods, 4 interval methods, 4 bootstrap
  intervals): new = old for whole numbers and decimals except BCa (O1), the ties of the Passing-Bablok family (earlier rounds, see O8) and bootstrap-t limits of 1e11 and more in old, now infinite;
  the same with x1000 and as whole numbers, except weighted Deming with poor agreement, whose iteration does not settle (older). No new error. The new warning
  appeared only with resamples of covariance 0 (15 or fewer pairs, at most 4 of 150 left out).
- ckmeans: 74000 samples; brute force for n <= 9 (cost, and the documented rule among ties), units x1000, 1/3, 1e-6, 1e6, origins 2000 and 45000, weights, zeros
  among them, both criteria, three methods: no fault; continuous data as old. The k chosen for whole numbers can differ from old where partitions tie (documented).
- simSlopes, johnsonNeyman: 70 formulas against differences of predict: equal, or refused where the slope varies (but O7; x:log(c) is refused, as in mid).
- moderatedMediation, mediate: 10 formula pairs, both methods, against direct g-computation.
- polr, multinom, betareg, lm, glm: 5 formulas x 7 kinds of new data, also after JSON.stringify/parse of the fit.
- "" against null and NaN in 47 numeric new-data entries; predictRmaMv with missing cells (1, 2, redundant, constant, nearly collinear moderators, robust, CR2).
- pf, qf at huge df (symmetry pf(q,m,n) = 1 - pf(1/q,n,m), the chi-squared limit, both thresholds, round trips); pf, pgamma, qgamma, ppois, dpois, qpois, gammainc on
  ordinary values: bit for bit as before, identities to 1e-13.
- rqSummary boot: 1000 fits, exact and noisy, origins to 1e6: 0 only for exact data. The small differences from old at origins of 45000 and more are of an earlier round.
- map, forEach of arrays, Map.forEach for the htest functions: as f(x), or the error that old gives too (`[a, b].map(tTest)` is an error in both).

# Not reached
R's values (no R); the default 999 samples of nested bootstraps; mcreg with options.errorRatio other than 1 or slopeMeasure "tangent"; callbacks of fisherTest
(8 x 4 tables run for more than 8 s in old and new alike); qcc's own limits beyond cusum and ewma; ansariTest, readSav, report() (not in this diff).
