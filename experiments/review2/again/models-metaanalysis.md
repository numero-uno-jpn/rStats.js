# models-metaanalysis: second reading

Paths are lib/src/models/. Scripts m1-m10.mjs in this folder.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | metaAnalysis.ts:723-746 | rma REML/ML: Fisher scoring that did not converge returns tau2 with no error or warning | confirmed | medium |
| F2 | metaAnalysis.ts:1042-1120 | escalc RR/OR/RD/PETO accept negative cells (also from n1i < ai); negative variance returned | confirmed | medium |
| F3 | influenceMeasures.ts:123-128 | lmDfbetas/Dffits/Covratio/Influence$sigma wrong digits, then NaN, for tiny responses (sum of squares underflows) | confirmed | medium |
| F4 | metaAnalysis.ts:1586-1668 | confintRma of an EE/FE fit: estimate column I^2 = 0, H^2 = 1, though the fit reports I2 56.7, H2 2.31 | confirmed | medium |
| F5 | metaAnalysis.ts:484 (guard at 1345) | rma EE/FE with a zero variance: all NaN, warnings [] | confirmed | medium |
| F6 | metaAnalysis.ts:1033-1041 | escalc ZCOR r = +-1 (SMD with sd 0 too) returns +-Inf, not NA with the "Recoded" warning as the other measures | confirmed | low |
| F7 | influenceMeasures.ts:422 | isInfluential.dfbetas is false where dfbetas is NaN; the doc says null | confirmed | low |
| F8 | metaAnalysis.ts:118 vs 1091 | EscalcOptions.drop00 documented "default true"; the default is false | confirmed | low |
| S1 | metaAnalysis.ts:1809 | regtest of a fit ignores the fit's level (always 95 unless given) | suspected | low |
| S2 | metaAnalysis.ts:1880 | regtest refits a fit without its `control` (not stored on the result) | suspected | low |

Data used below: y=[0.1,-0.3,0.55,0.8,-0.1,0.4,0.95,0.2], v=[0.04,0.09,0.02,0.11,0.05,0.03,0.2,0.07].

**F1** `rma(y,v,{control:{stepadj:5,maxiter:50}})` -> tau2 0.18307, warnings []. Expected: an error or warning; the REML maximum is 0.06499 (my own maximisation, and the default call). `{maxiter:0,tau2Init:7}` gives 7. Cause: the loop falls through to `return tau2`. test/fuzz135-meta.test.ts:335 records that R errors "Fisher scoring algorithm did not converge"; that test's reason assumes the returned value is the maximum, which it need not be. D0806 covers only the stopping rule.

**F2** `escalc("RD",{ai:[5],bi:[-2],ci:[3],di:[4]})` -> yi 1.238, vi -0.3354. `escalc("RR",{ai:[12],n1i:[10],ci:[3],n2i:[10]})` -> yi 1.386, vi 0.2167, no warning (12 events of 10). `OR` with ai=-1 gives NaN. Expected: an error, as the counts path (IRR, PLO) throws "One or more counts are negative." No such check in the table path.

**F3** `x=[1,2,3,4,10], y=[1.1,1.9,3.2,3.9,7]*s`, `lmDffits(lm(x,y))[4]`: s=1 -> -15.132; s=1e-161 -> -11.254; s=1e-162 -> NaN. These are unitless, so must not change. lmDfbetas, lmCovratio, lmInfluence().sigma, lmInfluenceMeasures likewise; glm(gaussian) on the same data is right. Cause: `Number.isFinite(ss) ? Math.sqrt(ss/d) : <rescaled>` takes the plain branch when ss underflows (0 or subnormal); only overflow is handled.

**F4** `confintRma(rma(y,v,{method:"EE"}))` -> rows: tau^2 0 [0.0004, 0.663], tau 0, I^2 estimate 0 [82.8, 92.9], H^2 estimate 1 [1.008, 14.0]. The estimates lie outside their own intervals and contradict object.I2/H2. Expected: the error type "HT" already gives ("Model does not contain a random-effects component."), for QP and PL too. Cause: only the HT branch checks EE/FE; transform(object.tau2 = 0).

**F5** `rma([1,2,3],[0,.1,.2],{method:"EE"})` -> beta NaN, se NaN, QE NaN, warnings []. Expected: an error naming the zero variance (or the limit, beta 1, se 0). Cause: weights = minVariance / z = 0/0. Line 1345 excludes EE/FE from the zero-variance error.

**F6** `escalc("ZCOR",{ri:[1,-1,.5],ni:[10,10,10]})` -> yi [Inf,-Inf,0.549], vi 1/7, warnings []. `escalc("SMD",{m1i:[1],sd1i:[0],n1i:[5],m2i:[0],sd2i:[0],n2i:[5]})` -> yi Inf, vi Inf, no "Recoded to NAs". The 2x2 and count paths recode (comment at 1.34.1, BUG-meta-7).

**F7** `lmInfluenceMeasures(lm([1,2,3],[1,3,2]))` -> dfbetas all NaN, isInfluential.dfbetas all false (dffit and covRatio flags are null).

**F8** `escalc("OR",{ai:[0],bi:[10],ci:[0],di:[12]})` -> yi 0.174, vi 4.18 (not dropped).

**S1** `regtest(rma(y,v,{level:90}))` gives the 95% limits [-0.759, 0.918]; regtest(y,v,{level:90}) gives [-0.624, 0.783]. Documented "default 95", so only a suspicion.

## Coverage
Read completely: metaAnalysis.ts, influenceMeasures.ts, lmInfluence.ts, coeftest.ts, sandwich.ts, estimable.ts.

Run against independent calculations (agreed):
- rma: REML, ML, PM, DL, HE, HS, HSk (with and without a moderator), EB=PM, SJ, PMM, GENQ=DL/HE, knha se, QE, unit change with reordering, five forms of mods.
- confintRma: QP, PL, GENQ (identity checks). escalc: RR, OR, RD, PETO by hand. predictRma: factor moderator. regtest: model "lm" by hand.
- All lm influence functions against leave-one-out refits (weights, a zero weight; exclude padding looked at). glm influence: poisson by formula; gaussian against lm at scales 1, 1e8, 1e+-200.
- vcovHC: all types (weighted lm), HC3 (gamma, binomial). vcovCL: HC0-HC3 (weighted lm, gamma, binomial), two-way HC1. coeftest/coefci: aliased, matrix and result input, poisson/negbin standard errors.
- estimable: through predict on one aliased fit.

Not covered: GENQM and HT values against an independent source; R2 of EE fits and of user weights; rma at extreme scales; vcovHC with omega or sandwich:false; vcovCL multi0 and fix; regtest predictors other than sei.

Known patterns, not pursued: escalc unknown `to` is taken as no correction.

Confirmed: high 0, medium 5, low 3.
