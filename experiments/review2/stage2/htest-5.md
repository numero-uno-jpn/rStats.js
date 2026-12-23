# htest-5 review: mcreg, blandAltman, blandAltmanMore, iccPsych, agreement, effectSize, grubbs, fitDensity

Scripts are in this folder (e/f/i/j/m.mjs: ICC; b/c/d/l.mjs: densities; a.mjs: Passing-Bablok). stage1/lib/src/htest/ paths below.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| H5-1 | iccPsych.ts:299-338 | ICC with missing ratings: REML stuck on the boundary θ = 0, a variance component returned as 0 and absorbed by the residual | confirmed | high |
| H5-2 | fitDensity.ts:35-41, 89, 96 | smoothRoc "fitdistr" logistic/Cauchy fits depend on the units of the data; AUC 0.82 becomes 0.50 | confirmed | high |
| H5-3 | fitDensity.ts:88-99 | constant controls: Cauchy gives AUC NaN with no error, logistic an internal optim error | confirmed | low |
| H5-4 | mcreg.ts:1275-1280 | jackknife: a leave-one-out fit undefined gives NaN se and interval with no warning | confirmed | low |
| H5-5 | mcreg.ts:525, 926 | PaBa lower limit rule `j < 2e+1` returns [-Inf, Inf] ("so few points") where the rank limits exist | suspected | low |
| H5-6 | agreement.ts:355-365 | icc two-way agreement, unit "average": bounds are not the Spearman-Brown transform of the single bounds (copies irr) | suspected | low |

## H5-1 (high)
```
const N=NaN; ICC([[42,40,42],[56,54,55],[33,37,N],[49,48,49],[50,52,53],[56,55,56],[46,48,50],[59,60,63]])
```
Got variances {subject 67.14, rater 0, residual 2.358}; MSJ = MSE = 2.358, ICC1 = ICC2 = ICC3 = 0.96608, no warning.
Expected {65.98, 0.533, 1.864}: an independent dense-matrix REML (j.mjs) has criterion 113.922 there against 115.295 at the library's point. So MSE is 26 % too large and MSJ should be about 6.1. Same at any rescaling; on the transposed matrix the subject component is the one stuck at 0.
Frequency: 7 of 150 random data sets with 1-3 missing cells (f.mjs). With subject SD 10, noise 1e-6 and rater effects (0, .5, -.3), MSE is 0.165 and rater variance 0 (fixed-effects residual 4e-13).
Cause: the criterion depends on θ², so its derivative at θ = 0 is exactly 0. Once nlminb (start [1,1]) puts a θ at the bound it is stationary there, and the Newton filter (`t[d] === 0 && !(g[d] < 0)`, line 326) never frees it. Fix direction: restarts off the bound, or optimise/test in θ² at 0. Contradicts D1071 ("maximises the same REML criterion to about 1e-9").

## H5-2 (high)
```
ctr=[1.2,2.5,3.1,3.3,4,4.4,5.2,6.1,7.5,9]; cas=[3.5,4.8,5.5,6.6,7,7.9,8.8,9.9,11,14.5]
smoothRoc(roc([0 x10, 1 x10], [...ctr,...cas].map(v=>v*s)), {method:"fitdistr", densityControls:d, densityCases:d}).auc
```
| s | 1 | 1e-4 | 1e-6 | 1e-9 | 1e-12 | 1e4 |
|---|---|---|---|---|---|---|
| logistic | .8069 | .8067 | .8112 | .8167 | .8093 | .8092 |
| cauchy | .8232 | .7976 | .7976 | .5521 | .5000 | .8170 |
No warnings. The AUC does not depend on the units (normal, gamma, Weibull give the same value at every s).
The same optim call on the controls (d.mjs): Cauchy at s=1 gives loc 4.026, scale 1.316 (independent search agrees); at 1e-4 it returns the start values 4.2, 1.5; at 1e-9 scale 10.0 (the floor `max(iqr/2, 1e-8)`). Logistic: true 4.468/1.310, at 1e-9 the start 4.63/1.241. Also wrong, less so, at s = 100 (cauchy .8238).
Cause: BFGS on an unscaled location with optim's absolute finite-difference step 1e-3 (line 39; no parscale/ndeps), plus the absolute 1e-8 floor. Standardise x by median and IQR before fitting. Contradicts D1584 ("to the optimum of the likelihood").

## H5-3 (low)
Same call with controls all 3: densityControls "cauchy" returns auc NaN, no warning; "logistic" throws "non-finite value supplied by optim". normal, gamma, Weibull say "all equal". The check `need(s > 0, ...)` is missing for these two.

## H5-4 (low)
`mcreg([1,1,1,1,2],[1,2,1.5,1.2,3],{methodReg:"Deming",methodCi:"jackknife"})` gives slope {estimate 1.913, se NaN, confInt [NaN,NaN]}, warnings []. Leaving out the last point makes x constant; the bootstrap path warns and drops such samples, the jackknife path says nothing.

## H5-5 (suspected)
`mcreg([4,4,3,1,2,4,1,2],[4,3,3,6,5,4,7,5])`: [-Inf, Inf], "not defined for so few points"; the Passing-Bablok (1983) rank positions exist and give [-2, -0.5]. 29 such cases in 3000 small integer data sets (n 5-19). Probably mcr's rule, not listed in differences (D1069 covers PaBaLarge only). Point estimates matched the definition (ties, negative correlation) in all 3000.

## H5-6 (suspected)
6x4 Shrout-Fleiss example: single bounds [.0188, .7611], Spearman-Brown of them [.0711, .9272] (= ICC()'s ICC2k), icc unit "average" gives [.0394, .9286]. Line 355 puts k into the Satterthwaite coefficients of the average value. The ICC() doc comment mentions the disagreement; differences-from-r.md does not.

## One line each (patterns swept elsewhere)
- blandAltmanRepeated: null/NaN subject labels are grouped together as one subject (3 subjects from [1,1,2,2,null,null]).
- etaSquared: `generalized: "b"` (a string, not an array) is silently treated as `true` (no observed factor).
- cohensD/hedgesG: `paired: true` without y is silently the one-sample effect.

## Coverage
Read completely: all eight files. No other fault found in blandAltman, blandAltmanRegression, grubbs, kappa2/kappamFleiss, complete-data ICC, cronbachAlpha/partialR (read only), cohensD/eta/omega/epsilon (read; d interval continuous for large t).
Ran: mcreg (PaBa against definition; Deming/WDeming at scales 1e±8, 1e±200; Deming x/y swap), ICC, icc, smoothRoc fitdistr, cohensD, etaSquared, blandAltmanRepeated.
Not covered: helpers outside these files (nlminb, optim, pt/pf); simulation of Grubbs p-values (formula checked by reading only); mcreg bootstrap/BCa/equivariant analytical SE checked by reading only or not at all; blandAltman and kappa not run. My files have no percent/log-scale limits, decision-point bias, concordance coefficient, Krippendorff coefficient or Cramer's V.

Confirmed: high 2, medium 0, low 2.
