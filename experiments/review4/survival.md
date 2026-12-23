# survival part, 1.49.2 (line numbers: lib/src/models)

| id | place | fault | status | severity | kind |
|---|---|---|---|---|---|
| S1 | survreg.ts:1833-1843 (se of survregPredict), 1599-1690 (V = T Vq T') | seFit of a model with x and x^2 (or x*x2) of a narrow covariate at 45000 is wrong without a warning (3-23 % with x +-15; 0 or 10 times too large with x +-3); point predictions right | confirmed | high | new for x+I(x^2), x*z+I(x^2) and x*x2 at +-15 (1.49.1: NaN); older for x*x2 at +-3 and origin 20000 |
| S2 | survreg.ts, `far` (centre > 1000 half ranges) | (x+I(x^2))*z and x*x2*z: coefficients NaN and lower loglik, no warning, in a gap of origins (about 200 to 1000 half ranges); below and above it the full model is fitted | confirmed | medium | incomplete |
| S3 | survreg.ts, start of the refit in residualised columns (`startQ`) | x*z*g + strata(s) at 45000: stops at iteration 0-8 with "Ran out of iterations", loglik below even the reduced model of 1.49.1; the same data at 0 or 20000 converges | confirmed | medium | new |
| S4 | survSplit.ts, tmerge, `vals` (Number(v)) | "" in a numeric value column of tdc, cumtdc, event, cumevent is read as 0, not as missing | confirmed | high | incomplete |
| S5 | survivalFormula.ts:329 (id), coxph.ts:967, survival.ts:502 | formula form with `id: "column"`: "" in a numeric id column is a subject of its own (coxph, survfit); null, and the same ids given as an array, drop the row | confirmed | medium | incomplete |
| S6 | survival.ts, survfitFormulaFit | formula form with `weights: "column"`: "" is the error "weights must contain numbers"; null drops the row, coxph and survreg take "" as missing | confirmed | low | incomplete |
| S7 | survSplit.ts | "" in the status column: error "the event must be numeric or logical"; null is kept as missing. "" in the times works now | confirmed | low | incomplete |
| S8 | coxphResiduals.ts:149 | collapse: true, formula fit with a numeric id: rows in the order 1, 10, 11, 12, 2, ...; cluster(id), the matrix form and collapse: ids give 1, 2, 3 | confirmed | low | older with start, new for right-censored fits |
| S9 | competingRisks.ts (inf as s2/s0 - mean^2) | crr with x and x^2, x +-15 at 45000: z off by up to 37 %; converged false in 5 of 8 | confirmed | medium | older |
| S10 | clogit.ts:237-330 (pivots after the new unit scaling) | exact, separated data, x*z with x far from 0: a coefficient becomes NaN at the last step without a warning, the others and the Wald statistic are not those of the fit (Wald 0.163 -> 2777 -> 2.9e8); 1.49.1 warned and gave 0.163 | confirmed | low | new |

Helpers: h.mjs (data generator, N = new, O = old). Run: `fnm exec --using=v24.19.0 -- node <file>`.

## S1 (repro.mjs, f1.mjs)
The model x + I(x^2) spans the same columns at any origin, so predictions and their standard errors cannot depend on it.
n = 100, x in [-15, 15], weibull, type "response", profiles -7.5, 0, 15:
- origin 0: se 1.34232, 1.64767, 3.85814
- origin 45000, 1.49.2: se 1.37886, 1.77227, 4.01130 (fit equal to 1e-9, loglik equal, warnings [])
- origin 45000, 1.49.1: NaN
Worst of 15 data sets (f1.mjs, relative error): +-3: 10 times, one se is 0 (right 1.8656); +-15: 0.23; +-60: 8.5e-4; +-365: 3e-6.
With cluster() too (c.mjs: 105.8 for 0.160). Why: r'Vr with V in the original coordinates (entries near 1e18 cancel).
The se of the predictions should be formed in the coordinates of the refit (V of Q, r'T).

## S2 (repro.mjs, e.mjs, s.mjs)
The loglik cannot depend on the origin. x in [-15, 15], (x+I(x^2))*z: loglik -192.72321 at 0, 2000, 20000, 45000;
at 5000 and 10000 -192.91223 with 2 NaN coefficients, no warning. x*x2*z: -190.31368 against -190.81981 likewise.
s.mjs, x in [-71, 107] (dates within half a year): NaN at 20000, 45000 and 80000 (-104.15034), full fit at 0, 2000, 100000 and
above (-103.17737); 149 of 150 data sets at 45000. The columns are not exact aliases (aliasedColumns does not name them).

## S3 (q.mjs, s.mjs end; data printed there)
Seed 165, n = 39, 23 events, weibull, x*z*g+strata(s): origin 0, 2000, 20000: loglik -65.16183, 9 iterations. Origin 45000:
-72.27542, iteration 0, warning; 1.49.1 -69.45609 (3 NaN). With `init` = the coefficients of origin 0 carried over, the same
call at 45000 gives -65.16183 in 1 iteration: the maximum is reachable, so the start is at fault (probably the least squares start from the
rank-deficient original columns, then carried to Q). Rate: 4 of 130 well-behaved stratified fits; none in 150 each of x*z, x*g.
Also: such a refit replaces the model although it did not converge and has a lower loglik.

## S4 (u.mjs)
tdc, id 1, times 3, 6, values 2 and "": new gives intervals 0-3, 3-6, 6-10 with NaN, 2, 0; with null 0-3, 3-10 with NaN, 2.
new-changes.md line 655 says "" in tmerge is missing now. Effect: 80 subjects, 8 blanks among 320 laboratory values, coxph on the result:
coefficient 0.686 (se 0.157) with "", 0.908 (0.184) with null. The times are right (cellNumber); the values are not.

## S5, S6, S7 (n.mjs, crr.mjs, u.mjs)
coxph("Surv(time,status)~x+z", d, {id: "id", robust: true}), one id "" of 24: n 24, 13 subjects, robust se 0.2423, 0.5600; null, or
{id: d.id}: n 23, 12 subjects, 0.2153, 0.5771. survfit formula: 24 rows against 23.

## S8 (k2.mjs)   ## S9 (crr.mjs)   ## S10 (v.mjs, end)
Seed 18: at 0, 2000 and 45000 1.49.1 gives Wald 0.1628, 0.1628, 0.1627 with "Ran out of iterations and did not converge". 1.49.2: 0.1628 with that
warning, then 2776.57 and 290898153 with coefficients (0.016, -21074, NaN), (0.016, -206651, NaN) and no warning. The likelihood does not
depend on the origin, so neither can the Wald test of all coefficients. 1 of 20 data sets.

## Tested without a fault
- survfit robust: se of S, H and rmean against numerical derivatives in each subject's weight (60 data sets; ctype, stype, start,
  id, weights varying within a subject, ties, groups, rmean individual/common/5): equal to 1e-6.
- coxph, survfitCoxph, residuals, coxZph: x*z, x*z*g, x^2, x*x2*z at 2000, 45000 and units 1e-6 to 1e6, Efron and Breslow, weights, strata,
  start-stop: curves and se equal to 1e-4 (coxph drops products at 1e6 with sd 1). init and iterMax 0 under rescaling.
- tt(): robust variance and rscore against a hand-made split with cluster(id); rsq against the plain fit.
- weighted deviance, dfbeta, score, martingale against duplicated rows (Breslow); collapse sums.
- frailty: theta = 0 against coxph; constant and collinear columns against the fit without them; origins and units.
- concordance against counting pairs (weights, strata, ties) and the coxph form.
- survreg/tobit: response times 2^+-310 to 2^600 (residuals, se, predictions, robust); (0, u] intervals; 22500 small fits
  against 1.49.1.
- crr: step halving with outliers, the faster loops and predictCrr against 1.49.1 and shifted origins; cuminc, survdiff, rmst2 unchanged.
- tmerge: numbers as 1.49.1, text = numbers recoded, cumevent against its definition (200 data sets).
- "", null, NaN, undefined against the row removed: 23 calls, every variable (rmst2 refuses missing values by design).

- naAction "exclude" (coxph, survreg with cluster, tobit), contrasts with newdata, covariates times 1e+-200 in coxphResiduals, weights times
  1e+-200 in se(rmean), concordance with a time censored at Infinity (v.mjs).

## Not reached
wording of messages (notOptions, checkOptionChoice), dataUsage, format of the results, the timing claim for crr.
