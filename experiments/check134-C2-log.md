# check134-C2: R's warnings in the results group C left (1.34.0, group C2)

The log of the R experiments of group C2 of the 1.34.0 work (item S2 of briefs/check-2026-12/1-src.ja.md, continuing
group C: experiments/check134-C-log.md): which warnings R and the packages give in the functions whose results still
had no `warnings` (briefs/check-2026-12/C-done.ja.md, 2.6), found from the help pages and from R's output on inputs
designed to trigger them. In time order, failed attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R
4.6.2) with `--network none`; every script passed `node scripts/r-experiment-check.mjs` first.

## 1. causal (check134-C2-causal.R)

Matching's Match (ties = FALSE, replace = FALSE, as rStats.js's match), cobalt's bal.tab on a Match and on weightit
objects (ATE, ATT, ATC, ATO), WeightIt's summary, interactions' sim_slopes and johnson_neyman (lm, binomial glm, HC3, an
interval that cannot be found, a two-valued moderator, given moderator values), on ordinary and designed data
(constant covariates, a covariate constant within the controls, a binary and a factor covariate, extreme weights, a
caliper that drops every unit, more treated than controls, ties, M = 0.5). The first run took 25 s.

Warnings found:

- Match, replace = FALSE: `replace==FALSE, but there are more (weighted) control obs than treated obs.  Some control
  obs will not be matched.  You may want to estimate ATT instead.` (ATE, 5 treated, 7 controls); `replace==FALSE, but
  there are more (weighted) control obs than treated obs.  Some obs will be dropped.  You may want to estimate ATC
  instead` (ATC, the same data; no final period); `replace==FALSE, but there are more (weighted) treated obs than
  control obs.  Some treated obs will not be matched.  You may want to estimate ATC instead.` (ATT and ATE with 6
  treated and 2 controls). Not for ATT with more controls, nor M = 2 or 3 when the controls are fewer than M per
  treated unit.
- Match with a caliper that leaves no pair: the known `'Match' object contains no valid matches ...` (already in
  rStats.js). bal.tab of such a Match object is an error (`The supplied <Match> object contains no valid matches.`).
- Match with M = 0.5: `User set 'M' to less than 1.  Resetting to the default which is 1.` (rStats.js: an error, as
  documented).

No warning from bal.tab (any case, also the constant and zero-variance covariates), summary of weightit objects
(also with extreme weights: the extreme weights warning belongs to weightit, which rStats.js already gives),
sim_slopes and johnson_neyman (also when the interval cannot be found and for the glm).

## 2. causal, follow-up (check134-C2-causal2.R)

When Match's warning on the sizes comes (two groups of 6 and 2, swapped, and equal groups of 3 and 3), each estimand:

- treated > controls: ATT and ATE give the "treated" text; ATC none.
- controls > treated: ATE gives the "control ... ATT" text, ATC the "Some obs will be dropped" text; ATT none.
- equal: none. M = 2 with 3 treated and 3 controls, or 3 treated and 3 controls with M = 2: none (the counts, not M,
  decide). A logical Tr: the same.
- with a caliper that leaves no pair: the size warning first, then the one of no valid matches.

Done in rStats.js: `match` gives these texts (counts of the groups), then the one of no valid matches, and passes them
to the handler (it did not before). The other causal results get `warnings`: those of the fits or objects given
(`balTab` those of `match`/`weightit`, `weightSummary` of the weightit result, `simSlopes`, `johnsonNeyman`,
`sobelTest`, `mediationMonteCarlo` and `moderatedMediation` of the models), with the HC3 covariance's warnings (sandwich's
hat values close to 1) where `robust`/`robustSE` asks for it, and with `moderatedMediation(method: "mediate")` those of
its two mediate runs (now made through `unreported`, so that only moderatedMediation passes them). mediate keeps the
HC3 covariance's warnings in its result (they went to the handler under "vcovHC" before and were not in the result).

## 3. glmnet (check134-C2-glmnet.R)

glmnet 5.1 (recorded in the JSON). Binomial y with 7 and 8 of 20 in a class (also swapped, as a factor, with weights 2, 0.5
and 3 for the small class), one observation in a class, a multinomial class of 7 and of 4, gaussian and poisson;
cv.glmnet with type.measure "auc" on folds of 12, 10 and 8 (equal), 59 observations in 6 folds, unequal folds of mean
15 with one of 9, a fold with one class; gaussian folds of 2 (grouped and not) and of 3; the binomial and multinomial
fits of the folds with small classes.

- glmnet: `one multinomial or binomial class has fewer than 8  observations; dangerous ground` (two spaces) when a
  class has fewer than 8 observations, counted without the weights (7 with weights 2: warns; 8 with weights 0.5: not).
  One observation in a class: an error (`... has 1 or 0 observations; not allowed`).
- cv.glmnet: `Too few (< 10) observations per fold for type.measure='auc' in cv.lognet; changed to
  type.measure='deviance'. Alternatively, use smaller value for nfolds` when the mean per fold is below 10 (40 / 5 and
  59 / 6 warn; the unequal folds of mean 15 with one fold of 9 do not, nor the fold with one class); `Option
  grouped=FALSE enforced in cv.glmnet, since < 3 observations per fold` for folds of 2 (not with grouped = FALSE given,
  not for folds of 3); the folds' fits repeat glmnet's small-class warning (4 folds: 4 times).
- gaussian and poisson: none. (glmnet's non-convergence warning `from glmnet C++ code (error code -k); Convergence for
  kth lambda value not reached ...` was seen in experiments/regression18-glmnet.json.)

## 4. glmnet, follow-up (check134-C2-glmnet2.R)

R's AUC where rStats.js changed to the deviance before 1.34.0 (one fold with one class; unequal folds with one under
10): R gives AUC values (0.5, 0.597, ... and 0.520, 0.676, ...) without a warning. rStats.js's AUC on the unequal folds
(computed by removing its condition, a probe outside the repository) was 1 − 0.4232 = 0.577 at the first lambda, not
R's 0.520 (R's grouped AUC is weighted differently), and the paths have other lengths (R 45 and 52 lambdas, rStats.js
58 and 61). So the old rule was kept for those folds (deviance, now without a warning of rStats.js's own text) and
only R's warning, with R's condition and text, replaces rStats.js's text.

Done in rStats.js: glmnet's small-class warning (binomial with 0/1 responses, multinomial), cvGlmnet's warnings (the
fit's, the folds' fits', R's AUC text and condition, grouped set to false below 3 per fold), and both pass them to the
handler (they did not). rStats.js keeps the whole path where R stops at a lambda that did not converge (`converged`):
no warning there.

## 5. numerical functions, stats4, sample sizes, summaries (check134-C2-misc.R)

The first version named `pwr` (cohen.ES), not allowed by the checker: removed (cohen.ES is a table of constants). The
first run's JSON was preceded by confint's `Profiling...` lines on stdout: kept apart in check134-C2-misc.txt.

- stats4: summary of a fit whose variance is negative (−(p − 2)² on [0, 1] with L-BFGS-B: vcov −0.5): `NaNs produced`;
  its profile: `NaNs produced`; its confint: `NaNs produced`, `collapsing to unique 'x' values` and the error `need at
  least two non-NA values to interpolate`. On the two-parameter Poisson fit the profile and confint gave `NaNs produced`
  three times: those of the minus log-likelihood itself (dpois of a negative mean), which a JavaScript function cannot
  give. Ordinary fits and a fit at a bound: none.
- uniroot: `_NOT_ converged in 3 iterations` with maxiter 3; none for infinite or missing values of f at the ends or
  inside, nor with extendInt (an error when the extension fails: `no sign change found in 5 iterations`).
- optimize (missing and infinite values of f) and integrate (stop.on.error = FALSE with subdivisions, divergence and
  roundoff): none.
- ssizeCT (also RR 1, p 0, power near 1), timepoints (also beyond the data), coxme's anova (two fits, one fit, nested),
  BTabilities and qvcalc (citations, a separated design, a matrix), anova of loess fits, qcc.overdispersion.test
  (also all zeros), tsdiag (arima, StructTS), spec.ar (a short series; a constant: an error), spectrum (constant,
  short, spans, method ar), summary of free1way fits (each test), power.free1way.test: none.
- anova.rq: the warnings in the same expression came from the fits (`Solution may be nonunique`) and from anova's
  covariance (`8 non-positive fis`, then an error): separated in misc2.

## 6. follow-up (check134-C2-misc2.R, check134-C2-misc3.R)

- uniroot: the warning when Brent's method uses maxiter iterations: maxiter 1 to 5 warn (`_NOT_ converged in 1
  iteration`, singular), 6 to 8 do not (6 iterations needed); iter is maxiter. With extendInt the count in the text is
  Brent's (yes, maxiter 4, tol 1e-300: iter 8, init.it 4, the text "4 iterations"); with upX the iterations of the
  extension are not counted against maxiter (maxiter 9: init.it 9, iter 15, no warning).
- anova.rq, the fits made before the call: anova gives no warning of its own on ordinary fits (joint, separate,
  nested); with ties or n = 20 and three taus it gives `8 non-positive fis` / `2 non-positive fis` (as summary.rq with
  se = "nid") and then the error `singular matrix in 'backsolve'`.

rStats.js on the same inputs (a probe outside the repository): uniroot's root, iter and estim.prec equal R's for every
maxiter; mleSummary's standard error NaN; rqAnova on the n = 20 fit gives `3 non-positive fis` and `2 non-positive fis`
(its summary the same; R stops after `2 non-positive fis`); rq on the ties gives neither R's `Solution may be
nonunique` nor the fis warning (not changed here: rq's fit).

Done: uniroot's warning (UnirootResult.warnings), mleSummary and mleConfint's `NaNs produced` for a negative variance
(mleProfile passes it to the handler: an array has no `warnings`), rqAnova's fis warnings with the fits', `[]` or the
fit's warnings for the others; integrate and optimize keep no `warnings` (R gives none).

## 7. timeROC family (check134-C2-roc.R, check134-C2-roc2.R)

experiments/tdroc119-edge.json (1.19.0) had recorded the warnings of timeROC, compare, confint and survivalROC on
degenerate data: none, except SeSpPPVNPV with iid and a cutpoint above or below every marker: `no non-missing arguments
to max; returning -Inf` and `NAs introduced by coercion to integer range`.

- roc: SeSpPPVNPV with iid gives these two warnings for every cutpoint (also 0, the largest and the smallest marker)
  with one time (5), not with two times (5, 10); without iid none; with competing risks the same. compare (also
  adjusted), confint, plotAUCcurve (null device; with the interval and the band), plotAUCcurveDiff, timeROC with
  competing risks and its confint, survivalROC (NNE, also a tiny span): none.
- roc2: with iid, times (0, 5) and (0.5, 5) warn (the first time has no case: every T is at least 1), (5) warns (R
  makes it (0, 5)), (5, 10) does not; without censoring the same; timeROC with iid and those times: none.

Done: seSpPPVNPV gives the two warnings with iid when there is a single time (R adds 0) or a time without cases; the
other results of the family `[]` (or those of the fits).

## 8. metafor (check134-C2-rma.R)

confint (QP and PL) and predict (also predtype "Riley") of rma fits on ordinary, homogeneous (tau² 0), very
heterogeneous data, two and three studies, a moderator, a common-effect fit (confint: an error); predict, confint and
profile of rma.mv fits (nested; unstructured, rho and tau²): no warning anywhere. emmeans(emmprep(fit)) inside the loop
failed (`object of type 'environment' is not subsettable`: emmprep needs the fit's data in its environment); the
emmprep calls of experiments/meta127-misc1.R (no warnings recorded there) are taken instead. The earlier warnings
`The var-cov matrix appears to be not positive definite in cluster ...` of experiments/meta127-mv2.json did not come
back with profile or confint of the unstructured fit here.

## 9. emmeans (no new script)

experiments/emmeans123-*.json and emmeans124-*.json (13 scripts, every call's warnings recorded) have no warning except
`Negative variance estimate obtained!` for a covariate × 1e300, where rStats.js's standard errors are finite (not the
same condition); experiments/ordinal125-emm1.json and meta127-misc1.json none. So the grids and summaries keep the
fit's warnings and give none of their own; emmeans's notes stay messages (`notes`, `messages`).

## 10. the handler (no R)

A scan of the exported functions (the TypeScript compiler's API over src/entries, run outside the repository) for
results with `warnings` that never reach `reported`/`reportWarnings`, and for those that reach it only under another
function's name (an inner public call not made through `unreported`). Fixed: match, medpolish, cmdscale, dist, hclust,
kmeans, lda (also CV), bs, ns, predictBasis, modelTables, replications, grubbsTest, rqSummary, glmnet, cvGlmnet, free1way
(did not pass theirs); clogit (coxph's name), ppr (smoothSpline's), survfit with a coxph fit (survfitCoxph's) and with
a formula (the frame's warnings were left out), survfitCoxph with a fit (passed the fit's again), pacf (acf's), and the
inner calls of mediate (vcovHC), simSlopes/johnsonNeyman (vcovHC), moderatedMediation (mediate, vcovHC), confintLmer
(lmer), clmm, constrOptim, polr, mle, rmaGlmm (optim; rmaGlmm also glm, glmSummary, glmer, escalc), rmaMh (escalc), btm
(glm, glmSummary), geeAnova (geeglm), rmst2, cuminc, crr (survfit), ciAuc, rocTest, powerRocTest (auc, varRoc, covRoc),
regtest (rma), boxTest, tsdiag (acf, boxTest), holtWinters (decompose), sammon, isoMDS (cmdscale), coxmeAnova (its
refits), kenwardRoger (lmer) and emmeans's grid (kenwardRoger, glmSummary, polrVcov), specAr (ar), spectrum (specAr),
forecast (stlm), timeROC (survfitCoxph); power.ts and mle.ts call uniroot's body. The tests whose results are always
`[]` (tTest, binomTest, kruskalTest, TukeyHSD, survdiff, ...) need no handler call.
