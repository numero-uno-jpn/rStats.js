# models2: verification of the entries the earlier reviewers left open
Scripts in this folder (m*.mjs meta, s*.mjs survival, c*.mjs Cox, v*.mjs multivariate, t*.mjs time series, a1/b1 sandwich and causal, r1/z repros). Library: stage1/lib/rstats.mjs.

## Findings
| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| N1 | meta/rmaMv.ts:938, 1180 | rmaMv with struct UN, HCS, HAR can stop well short of the (RE)ML maximum, no warning | confirmed | high |
| N2 | models/survival.ts:820, 823, 837 | survfit with robust variance (default for non-integer weights), ctype 2, stype 1: stdErr is multiplied by S twice, limits too narrow | confirmed | high |
| N3 | meta/metaextra.ts:434, 604 | metainf, metacum, trimfill drop nullEffect: p-values test H0 = 0 (logit 0 = 0.5) | confirmed | high |
| N4 | meta/* | unknown option strings silently select another method | confirmed | medium |
| N5 | models/competingRisks.ts:781, 821-843 | crr time grows about n^4: 2.9 s at n = 500, 45 s at n = 1000 | confirmed | medium |
| N6 | timeseries/forecastArima.ts:162 | boxCoxLambda(method "loglik") cannot return 0 for some `lower` | confirmed | medium |
| N7 | timeseries/forecastUtils.ts:313 | bizdays, monthdays, easter: a frequency other than 12 or 4 is treated as quarterly | confirmed | medium |
| N8 | timeseries/forecastUtils.ts:754 | findfrequency gives 1 for data times 1e160 or 1e-160 | confirmed | medium |
| N9 | models/coxphResiduals.ts | dfbetas and scaledsch wrong (Infinity, NaN, numbers) for a covariate times 1e+-200 | confirmed | medium |
| N10 | meta/metaextra.ts:523 | baujat ignores the studlab of the fit (returns "1","2",...) | confirmed | low |
| N11 | meta/netmeta.ts:503 | netconnection accepts vectors of unequal length (netposet ragged rows too) | confirmed | low |
| N12 | multivariate/ca.ts:479 | caCoord without dim always fails ("subscript out of bounds") on ca(..., {nd: 2}) of a table with 3 dimensions | suspected (may be R's) | low |
| N13 | timeseries/forecastUtils.ts (HOLIDAYS "New York") | NYSE closings of 2018-12-05 and 2025-01-09 not in the list (252 and 251 days; the exchange had 251 and 250) | suspected (R's list not known) | low |

## Details
N1. y, v, mod in r1.mjs (50 rows, 10 studies, 5 arms).
`rmaMv(y,v,{data,mods:"~ mod",random:["~ arm | st","~ 1 | obs"],struct:"UN"})` REML ll -55.548, sigma2 0.054, no warning.
The same with `control:{tau2Init:[1,1,1,1,1],sigma2Init:[.05]}` ll -53.893, sigma2 0. Unrounded data (m4.mjs): -62.02 against -53.69; the better solution was recomputed with my own REML formula and its G is positive semidefinite.
HCS: default -66.035 with tau2[4] = 0; fixing tau2[4] = 0.03 (others held) gives -65.866. HAR: -65.865 against -65.594. 3-level UN on 60 random data sets (m5.mjs): 9 short, worst 0.12. Cause: the scoring stops at the boundary (singular G for UN; a tau^2 at 0, where rho*sqrt(tau_a tau_b) has an infinite slope), and only one start is used. GEN, CAR, CS, DIAG and the spatial structures passed (SPLIN short by at most 9e-4).

N2. `survfit([2,3,5,6,7,9],[1,1,0,1,1,0],{weights:[1.5,.7,1.2,.9,1.1,.6], ctype:2})` stdErr[0] 0.1549, lower[0] 0.500.
With ctype 1: 0.2065, 0.437. ctype does not change a stype-1 curve, so the infinitesimal jackknife se of S is the same: 0.2065 (numeric derivative in the case weights, s5.mjs; se of log S 0.2753). D0633 says log limits use the KM influence and stdErr is on the survival scale. Cause: robustS is already survival-scale; line 820 uses it as the log-scale se and lines 823, 837 multiply by S again.

N3. `m = metamean([20,30,40,25],[5.1,5.4,4.9,5.2],[1,1.2,.8,1.1],{nullEffect:5})`; m p.random 0.377; `metacum(m,{pooled:"random"}).pval.at(-1)` 0; `trimfill(m).meta["pval.random"]` 0. The last metacum step pools all studies, so must equal 0.377. For metaprop, m's p is NaN (no null) but metacum gives 1e-10 and trimfill 2e-13 (test of p = 0.5). Cause: nullTE is not passed to metaCore.

N4. Accepted: pairwise sm "or" (gives the risk difference -0.3); netrank smallValues "undesir" or "good" (ranked as "desirable", i.e. reversed for the abbreviation); metabin sm "or", method "Inv"; metainc, metacont, metarate, metaprop, metacor, metamean sm in the wrong case or unknown; metagen methodRandomCi "hk", methodTauCi "qp"; metainf pooled "Random"; trimfill side "L"; rmaMv and rmaGlmm test "knha". Expected an error, as for method/struct in rmaMv (m7.mjs).

N5. `crr(time,status,X)` with 2 covariates: n 500 2888 ms, n 1000 45210 ms. `t.filter(...)` for the number of failures at a time and `idx.filter(...)` for the risk set sit inside the loops over subjects and times; counting once per time removes a factor n. Numbers are right (jackknife within 3 %).

N6. lower -0.7: `lower + 0.05*14` = 1.1e-16, not 0, so `v**lam/lam` is about 1e16 and the profile likelihood is rounding noise. r1.mjs: default lower gives 0, `{method:"loglik",lower:-0.7}` gives -0.05 on the same series (11 of 300 searches off by 0.05 in t2/t3 type data).

N7. `bizdays({frequency:1,startYear:2024,n:3})` [61,61,61]; `monthdays` [91,90,90]; same for 2, 7, 52. Expected an error (only monthly and quarterly; the code types frequency 12|4).

N8. A monthly series: findfrequency(x) 12, findfrequency(x*1e160) 1, x*1e-160 1 (1e150 gives 12).

N9. coxph on x*1e200: var[0][0] underflows to 0 (stdErr is still 1.09e-201); dfbetas first element Infinity, scaledsch 3.7e-201 where 7.17e-201 is implied by the unscaled fit. x*1e-200: scaledsch NaN.

N10. `baujat(metagen([.1,.5,.2],[.1,.2,.3],{studlab:["x","y","z"]})).studlab` -> ["1","2","3"].
N11. `netconnection(["A","B"],["B","C"],["s1"])` k 1, m 2; `netposet([[.9,.8],[.5]])` returns zeros.
N12. v2.mjs.

Not findings, for information: structTS BSM/trend can end in a local maximum (0.6 in log-likelihood on one of 12 series; from another `init`), probably as R. predictArima(fit, {nAhead:3}) returns empty vectors (wrong type for nAhead).

## Every entry of the list
| entry | result |
|---|---|
| surv: Gray's variance by hand | verified by null simulation (1500 runs): mean statistic 1.06/1 (K=2), 2.01/2 (K=3), size .054-.059 (mc se .0056) |
| surv: stratified Gray score | same, strata confounded with group: mean 1.07/1, 2.01/2 (rho 1), size .060, .043 |
| surv: crr sandwich with censoring (and cengroup) | jackknife n=400: ratio 0.97-0.98 |
| surv: predictCrr with tf | brute weighted baseline: 6e-17; score 1e-7 |
| surv: rmst2 adjusted sandwich | own IPCW + censoring-martingale code, 50 sets: rel 7e-15 |
| surv: survfit strata+id robust | numeric IJ, 100 sets: stype 1 ctype 1 8e-10; ctype 2 fault N2 |
| surv: tmerge counts | brute classification, 200 sets: all equal, tdc values too |
| (found on the way) crr timing | fault N5 |
| cox: frailty reml/df/aic | own penalised Newton: coef, df 4e-13; REML fixed point 2e-12; df target 6e-14; no better AIC near theta |
| cox: coxZph transforms km, identity, log, rank, and terms | own score tests, 30 sets: 7e-10 |
| cox: scaledsch, partial | formulas: 0 |
| cox: extreme scales | coefficients, coxZph, survfitCoxph fine; fault N9 |
| cox: timing | coxph 52 ms, coxZph 1.3 s at n = 8000 |
| cox: emmeans on Cox | linfct/SE consistent with bhat, cov at the mean of x; centring convention not checkable without R: open |
| cox: coxme | covered by another reviewer (models-coxme-glmnet); not repeated |
| causal: mediationMonteCarlo | 4e5 draws against delta moments: within mc error |
| causal: johnsonNeyman | 150 sets: |t| at bounds = critical value to 6e-13; inside/outside pattern and "failed" consistent |
| causal: doc examples | all run |
| causal: comparison with R, "subset" | open (no R); no subset option |
| ts: kalmanLike/Run/Smooth/Forecast, makeArima | exact Gaussian conditioning with missing values: 4e-13; d=1 forecasts exact; Rossignol = Gardner on a test |
| ts: armaAcf (and pacf), armaToMa, acf2Ar, arimaSim | own recursions: 2e-14 |
| ts: structTS, tsSmooth, tsdiag | level: same optimum as exact differenced likelihood, smoother 9e-7; tsdiag 2e-16; trend/BSM local optima (note); tsSmooth for trend/BSM and tsdiag of an arima fit: open |
| ts: scale tests | adf, pp, kpss, ndiffs, nsdiffs, stl, acf, ar, arima, ets, boxCoxLambda invariant at 1e+-200; fault N8; specPgram and holtWinters SSE overflow (unrepresentable) |
| ts: boxCoxLambda numerics | guerrero against grid (excess cv 7e-6); loglik fault N6 |
| ts: optim / stl nsdiffs / decompose helpers | exercised through arima, structTS, nsdiffs, stl scale checks; no separate identity check |
| ts: comparison with R | open |
| ts: unit-root, PO tables | size under the null, 3000 runs, n=100: adf .053, pp .061, po .034 (2 series), .052 (3); close to nominal |
| ts: KPSS table, kpssStatistic, kpssPValue | statistic by definition 1e-15; size .039, .045 |
| ts: OCSB table | power check only (P(D=1) .93, .92 under a seasonal unit root); table values open |
| ts: tapers / normalisation | white noise mean spectrum 3.93-4.02 for var 4 (6 settings); raw periodogram = DFT 2e-15 |
| ts: calendar holiday rules | yearly counts against remembered calendars; faults N7, N13 |
| ts: forecast() on fitted objects | equals predictAr, predictHoltWinters, predictArima, forecastEts (stlm object: open) |
| mv: caCoord | 10 map types by formula: 0; N12 |
| mv: covWt, cov2cor | 4e-15 or better |
| mv: varimax, promax | orthogonal, no better rotation found, factor variances 1: 9e-16 |
| mv: princompPredict/Summary | equals scores / sdev: 6e-17 |
| mv: hclust linkages | 8 methods, members, merge and order, 80 sets: 5e-16 |
| mv: manova | projections, Pillai/Wilks/HL with F and df 4e-15; Roy 1e-15 |
| mv: doc examples | princomp, naiveBayes, classIntervals, silhouette, ckmeans run |
| meta: netsplit, netleague, netmeasures, netconnection, netposet | refits without direct evidence, BFS, 60 networks: 2e-14; N11; netleague upper (direct) triangle not compared |
| meta: rmaPeto | formulas: 3e-15 |
| meta: profileRmaMv, predictRmaMv | profile = fixed-value fits; pred/se/pi formulas exact (newmods; CS and HCS) |
| meta: metabin | Peto exact; other sm/method paths not recomputed: partly open |
| meta: metacont (MD, ROM), metainc, metacor, metamean, metarate, metaprop | own DL pooling, 60 sets: 7e-16; SMD, IRD, PFT, PRAW, PLN, IR/IRS/IRFT TEs open |
| meta: metabias, trimfill, baujat, ranktest | Egger, Begg, Duval-Tweedie L0, Baujat by hand: 3e-15; Thompson, Harbord, Peters open; N10 |
| meta: metainf, metacum | direct pooling 2e-16; fault N3 |
| meta: genq (GENQ, GENQM, interval) | moment equation 1e-10; median and interval by Monte Carlo (40000): within error |
| meta: rmaMv spatial, GEN, UN, CAR, HCS, HAR | own REML: values and beta 1e-15; fault N1 |
| meta: unknown-option and unequal-length sweep | faults N4, N11 (pairwise arm columns not run: open) |
| metaanalysis: userWeightedFit | formulas 9e-16 |
| metaanalysis: coefci | 5e-15 |
| metaanalysis: vcovCL HC2/HC3 (lm, weights) | own cluster adjustment: 2e-13 (glm open) |
| metaanalysis: clustered/HC at extreme scales | invariant (variances beyond the double range give 0/Inf) |

Read in part: metagen, metaother, metabin, metaextra, ranktest, netmeta, competingRisks (crr), survSplit (tmerge), rmst2, frailty, kalman (makeArima), forecastDispatch, forecastUtils (calendar), forecastArima (tests, Box-Cox). No file claimed as read completely.

Confirmed: high 3, medium 6, low 2. Suspected: 2.
