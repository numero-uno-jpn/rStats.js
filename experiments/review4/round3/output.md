# output: review of diff/output.diff

Scripts are in r11/output/ (`common.mjs` loads new, mid, old). Run with `fnm exec --using=v24.19.0 -- node <script>`.

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| O1 | htest/mcreg.ts:1490 | `tBoot`: a resample whose standard error is set to 0 gives 0/0 = NaN, and one such resample in 199 makes the whole call throw "missing values and NaN's not allowed" (PaBa, TS with nestedbootstrap; rarely WLinReg) | confirmed | high (ordinary one-decimal data, a new error) | new in 1.49.2, third round (mid and old give finite intervals) |
| O2 | multivariate/ckmeans.ts:381 | unweighted data over a range of k: the mean of equal values is their sum / count, so a cluster of equal decimals has a variance of 1e-33, a BIC about 190 too high, and too many clusters (6 or 9 for 1) | confirmed | high | older, incomplete repair (repaired for weight 0 only) |
| O3 | causal/mediationProcedures.ts:145-155 (`carries`) | mediator or treatment a call of several columns, `I(M - C)`: `I(X * M)`, `I(M * G)` are no longer seen as interactions, though `X:M`, `M:G` (the same model) are errors; `X:M` passes too when C is no term (sobelTest). The value returned depends on the origin of X or G | confirmed | medium | mid is right (error); old is wrong: a repair lost again |
| O4 | models/polr.ts:995, multinom.ts:633, betareg.ts:732 | `blankCells` without the fit's data: with `I(g == "")` in the formula, and "" a value of g in the fit, new data with "" give NaN | confirmed | medium | new, third round (mid right; old right for multinom and betareg, polr refused the call) |
| O5 | multivariate/lda.ts, multivariate/princomp.ts, smoothing/ppr.ts:355, models/competingRisks.ts:1000, models/survreg.ts:1757 (newX), models/survfitCoxph.ts (arrays), smoothing spline `xout` | "" alone in new data is still 0 (or an error of its own) in ldaPredict, princompPredict, pprPredict, predictCrr (cov1, cov2), survregPredict({ newX }), survfitCoxph(time, status, x, { newdata }), spline({ xout }); null gives NaN | confirmed | medium | incomplete |
| O6 | htest/mcreg.ts:1467 | `BCa`: `v < th` counts replicates equal to the estimate but for rounding, so the interval depends on the unit | confirmed | medium | older (same class as the tBoot repair) |
| O7 | htest/mcreg.ts (resample, Deming) | a resample with covariance 0 is dropped in whole units, in decimals its slope is about 1e16: se 3.7e15 | confirmed | medium | older (same class) |
| O8 | meta/rmaRobust.ts:453 | predictRmaMv: one missing cell in newmods (null, NaN, now "" too) stops the call with "Need to specify 'newmods' argument"; predictRma gives NaN for that row only | confirmed | medium (wrong error) | older for null; for "" new (old took it as 0) |
| O9 | causal/moderation.ts:171-178 | simSlopes, johnsonNeyman: an aliased term (coefficient NaN) counts as reading the predictor: `y ~ I(x - z) * z + x` is an error | confirmed | low | new in 1.49.2 (old right, mid error) |
| O10 | distributions/f.ts:310 | pf(q, 1e19, 1e12, { logP }) for q < 1e-16 is -Infinity (q - 1 has lost q), and qf of such log probabilities is wrong | confirmed | low | new, third round |
| O11 | descriptive/qcc.ts:759 | cusum, ewma: `newsizes: [""]` alone is taken as a size, null as missing | confirmed | low | incomplete |
| O12 | models/rq.ts:1179 | rqSummary boot: the zero rule does not know the origin: a line with x near 45000 in tenths has a slope SE of 1.6e-12, a p of 0.708 for NaN | confirmed | low | incomplete |
| O13 | htest/tTest.ts, wilcoxTest.ts | tTest, wilcoxTest as the callback of Map.forEach (value, "a", map): error "'y' must be a numeric sample" | confirmed | low | new in 1.49.2 (old right, mid error) |
| O14 | htest/power.ts:397 | powerPropTest p1 (p2) unknown, n about 3, power about 0.001: p1 = 1.015, p2 = -0.03, without a warning | confirmed | low | older |

## Evidence

**O1** (`evidence.mjs`, `d2.mjs`, `d3.mjs`)

    x=[5.1,5.5,5.4,5.2,4.8,6.3,5.9,5.4,5.9,7.6,6.7,6,4.8,6.3,4.6,6.3,6.1,5.2,5.2,6.5]
    y=[5.3,5.8,5.7,5.3,4.8,6.3,5.9,5.6,6.2,7.4,6.9,6.4,4.8,6.1,4.4,6.5,6.1,5.5,5.4,6.8]
    setSeed(2); mcreg(x,y,{methodReg:"PaBa",methodCi:"nestedbootstrap",methodBootstrapCi:"tBoot",nsamples:199,nnested:25})
    new: "missing values and NaN's not allowed if 'na.rm' is FALSE"
    mid: intercept [-0.471, 1.716], slope [0.741, 1.124];  old: [-0.414, 1.698], [0.744, 1.119]

Exactly 1 of the 199 replicates has a slope standard error below 1e-13, and its slope is the estimate: 0/0. That
replicate says nothing about the limits, the other 198 give them (bootTTOST leaves such a replicate out). Random
one-decimal data: n = 40, TS: 6 of 12 calls throw; n = 80, PaBa 1 of 3, TS 2 of 4; n = 6-15: PaBa 31 and TS 33 of about
40 calls where 1.49.1 gave finite limits. Whole numbers already threw this in 1.49.1; the repair carried it to decimals.

**O2** (`evidence.mjs`, `k2.mjs`, `k3.mjs`)

    c=[15,8,16,23,10,29,27,22,26,27,21,15,12,18,27,12,12,21,23,30,22,15,21,15,29]
    ckmeans(c).centers.length            1
    ckmeans(c.map(v=>v/10)).centers.length  6   (new, mid and old)
    BIC less the change of unit, k = 5, 6:  whole -186.7, -189.5; tenths -186.7, +7.2

Why 1 is right: a density in tenths is 10 times the one in whole units, so every BIC moves by 2 n log 10 and the choice
cannot change (differences-from-r.md D1396 states this too). k = 1..5 obey; from k = 6 on a cluster is of equal values.
Its variance is 0 and takes the rule d^2/36; in tenths `s / c` differs from the value by an ulp and the variance is 1e-33.
4000 random samples (rounded normal, n 8-37, default k): another number of clusters in 69. The centre is taken "from the
first value" in `stats`, which the weighted branch of `bic` uses; the unweighted branch computes its own.

**O3** (`h4.mjs`, `h1.mjs`): mediator model `I(M - C) ~ X + C`, sobelTest, treat X, mediator I(M - C).

| outcome model | new, X 0/1 | new, X coded 1/2 | new, G + 3 | mid |
|---|---|---|---|---|
| Y ~ X + C + I(M - C) + X:M | error | error | error | error |
| Y ~ X + C + I(M - C) + I(X * M) | 0.498, p 3e-4 | -0.419, p 0.11 | 0.498 | error |
| Y ~ X + C + G + I(M - C) + I(M * G) | 0.842 | 0.842 | 0.414 | error |
| Y ~ X + I(M - C) + X:M (M model without C) | 0.527 | 0.425 | 0.527 | error |

An indirect effect of X (one step from control to treated) cannot depend on whether the groups are coded 0/1 or 1/2, nor
on the origin of a covariate; the sign changes here. Rows 1 and 2 are one model. mediationMonteCarlo: the same for
I(M * G); it and moderatedMediation stop for I(X * M) by another check, but moderatedMediation passes I(M * G).
The treatment side too: `M ~ I(dose/wt) + wt + G + I(dose * G)` passes, `dose:G` is an error (h1.mjs D2, D3).

**O4** (`ev2.mjs`, `a4.mjs`)

    g=["","b",...], betareg('f ~ v + I(g == "")') : the fit's own prediction of row 1 is 0.2081; the same row as newdata
    { v: [1], g: [""] } gives NaN in new, 0.2081 in mid and old. multinom and polr alike.

The right value is the fit's own for the identical row. lm, glm, clm, gee, glmer, coxph give it (they pass the data).

**O5** (`a1.mjs`, `a4.mjs`): e.g. `princompPredict(princomp(X), [["",""]])` = [[-5.74, -1.13]], the scores of (0, 0);
`[[null,null]]` = [[NaN, NaN]]. `ldaPredict(f, { newdata: [["",""]] })` gives class "c", with null null; with one predictor
`[""]` is an error. `pprPredict` 2.70 against NaN; `predictCrr` finite incidences against NaN; `survregPredict` 1.09
against NaN; `survfitCoxph` 0.961 against NaN; `spline([1,2,3,4],[1,4,9,2],{ xout: [""] })` 14 against NaN. An empty cell
is no 0, and with a number beside it these functions do give NaN.

**O6, O7** (`d3.mjs`): both coordinates times a constant, same seed: slope limits must be the same, intercept limits scale.
TS BCa, x=[1,2,3,1,5,3,3,3], y=[3,2,6,3,6,5,4,4], seed 1, 999 samples: slope [0.5, 2.414] for units 1, 2, 0.5, and
[0.5, 2.000] for 0.1. Deming Student, x=[5,4,4,5,2,5,1], y=[5,7,7,7,2,8,1], seed 218, 99 samples: slope se 1.456 for units
1 and 2, 3.65e15 for 0.1 and 2.74e15 for 0.3. new = mid = old.

**O8** (`p1.mjs`): newmods [[null,null],[1,1]]: predictRma [NaN, 0.8958], predictRmaMv the error, although newmods is given.

**O9** (`h3.mjs`): y ~ I(x - z) * z + x: x is dropped as x = I(x - z) + z. Without x the fit is the same and simSlopes gives
[-2.065, 2.160, 6.384]; old gives that with x too; new stops: "depends on 'x', 'z' itself through the term 'x'".

**O10** (`g0.mjs`): pf(1e-17, 1e19, 1e12, { logP: true }): new -Infinity, mid -1.1513e20. The latter is right: the lower
tail is about (df1/2) (log q + const), and mid moves by -(5e18) log 10 = -1.1513e19 for each factor of 10 in q, as from
1e-15 (-9.2103e19) to 1e-16 (-1.0362e20). qf(-3e21, 1e19, 1e12, { logP: true }): new 5.6e-17, mid 2.65e-268 (pf of it -3e21).

**O11** `b1.mjs`; **O12** `l1.mjs`; **O13** `i2.mjs`; **O14** `g1.mjs` (n = 3.24, p2 = 0.9506, sigLevel = 3.57e-4, power 0.00123:
p1 = 1.0154, while p1 = 0.779 has that power).

## Tested without a fault

- "" against null, all, one, single row, numeric, factor (with and without level ""), factor(num), offset, logical, group:
  lm, glm, glmNb, geeglm, polr, clm, clmm, multinom, betareg, rq, rqPredictInterval, lmer, glmer, simulateLmer, survreg and
  coxph formulas, nls, naiveBayes; matrices and vectors in predict, glmPredict (newoffset), predictionBandData, predictRma,
  predictSmoothSpline, predictBasis, predictArima, glmnet, loess; ordinary new data equal to 1.49.1 (rq: last bit).
- qcc (all types, newsizes), cusum, ewma, mqcc (T2, T2.single) with new data, typed arrays.
- bootTTOST: 8454 random small samples (one, two, pooled, paired, rmCorrection, Glass; stud, basic, perc; EQU, MET; origins 0, 2000,
  45000) in units 1, 0.1, 1/3, 1e-6, 7, 2: p-values, standard errors and all limits agree. mid fails the same check.
- ansariTest: 154 samples with m = n of 260-290 and 1900 of 60-120 against all ratios (incremental statistic): new finds what mid finds.
  41000 small tied, negative, mixed, one-sided samples: new = mid. 8000 per group: 0.3-0.5 s, lognormal(3) 5.3 s, 230 MB.
- pf, qf: switches at 1e19 and 1e12 (jump of log P below 5e-9 at 35 sd), complement, reciprocal of the tails, round trip, Infinity.
- powerPropTest, powerTTest, powerAnovaTest: about 23000 round trips over every unknown, small and mirrored proportions; pwr functions.
- simSlopes, johnsonNeyman: 26 models; the errors other than O9 are right, the other slopes are b1 + b3 z.
- notOptions: every export as callback of map, mapValues, Map.forEach, with NaN and typed arrays: no callback that worked in mid fails;
  stray arguments with one, two and three data arguments are errors.
- report(): 14 tests x 3 alternatives, infinite by side and by data; format() of Fisher's test.
- readSav: 18 encodings x 5 contents in files made here. sammon: matrix and table alike.
- ckmeans with weight 0 and fixed k: 528000 samples against brute force, order of rows (other splits only at equal cost), equal values.

## Not reached

IBM/VAX .sav files and long strings; emmeans `at` with ""; mediate itself with calls of several columns (method "mediate");
accuracy of pf beyond continuity and identities (no high-precision reference); memory of the sampled step search at more than 8000.
Of 154 large ansariTest samples 31 return the end of the range where only one-step crossings exist, as in mid; not counted as a fault.
