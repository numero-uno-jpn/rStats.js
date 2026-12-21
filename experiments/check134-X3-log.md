# 1.34.0 X3: degenerate data against R (log, in time order)

Task (briefs/check-2026-12.ja.md, X3): add the axis "data that is degenerate" to the edge-case checks and compare the
exported tests, models and fits with R on it. Each experiment `experiments/degenerate134-<area>.R` records, for every
call, R's value (numbers as "%.17g" strings, "NA", "NaN", "Inf"), its warnings, or its error; it passes
`node scripts/r-experiment-check.mjs` and runs on x86_64 R 4.6.2 (`rstats-oracle-amd64:4.6.2`, `--network none`,
`LANGUAGE=en`), output saved as `experiments/degenerate134-<area>.json`. The experiments are copied unchanged to
`oracle/_degenerate134-<area>.R`; `oracle/degenerate134.R` runs them and keeps their output in
`test/fixtures/degenerate134.json` (the pattern of oracle/rest133.R), read by `test/degenerate134-<area>.test.ts` through
`test/helpers/degenerate.ts` (an error where R errors; R's values and warnings where R gives a value; each difference
listed with its reason, and a listed difference that no longer differs fails). R's and GPL packages' sources were not
read (help pages and the output of exported functions only).

## 1. lm and glm (experiments/degenerate134-lmglm.R)

lm (`y ~ x`): constant response (2.5 and 0), constant predictor, exact fits (6 and 3 points), n = p, n = 3, a binary
predictor; intercept only with n = 1 and 2; a leverage of 1 (a level with one row); weight on two rows; a factor with one
level; a level without rows. For each: summary (coefficients, table, sigma, R², F), confint, predict (prediction
interval, se), anova, and the influence measures (hat, rstandard, rstudent, Cook, dffits, covratio, dfbeta, dfbetas).
glm: perfect and quasi separation, all successes, all-zero counts, one non-zero count, a Gaussian exact fit, a constant
Gamma response, a constant predictor, n = p (binomial, poisson), a group of zero counts, one observation (binomial and
poisson): fit and summary, influence and residuals, predict (link and response with se), confint (profile), anova
(Chisq).

First run: 47 calls differed. Sorted:
- **Bug, fixed**: `anova` of an lm with 0 residual degrees of freedom gave F = 0 (the term's SS over the residual mean
  square rss / 0 = Inf from double-double rounding residue) with p NaN; R: F NaN. Now F NaN when rdf = 0
  (src/models/anovaSequential.ts; other fits unchanged).
- **Bug, fixed**: `lmDfbetas` (and glm's for estimated dispersions) gave 0 for rows of leverage 1 also without residual
  degrees of freedom (n = p, one observation, weight on p rows), where s and sigma(i) are 0 / 0; R NaN. Now NaN there,
  0 otherwise as before (D0893) (src/models/influenceMeasures.ts).
- Documented already: anova of exact fits (D0119), one residual df (D0892, D0823), glm on separated data (D0104,
  D0517: coefficients 2.6e-6 apart, hat values of the separated rows 1e-30 against R's 2e-5 from its clamped mu.eta,
  rStats.js's own separation warning), glmConfint NaN where R's grid gives artifacts or R fails (D0470), deviance
  residuals without residual df (D0102), the gaussian exact fit's AIC (D0517; here Gamma).
- New, recorded as known (proposed entries in the report): an exact lm fit's summary and influence measures are ratios
  of rounding residue (R 1e-16 or exact 0, rStats.js 1e-32: e.g. rstandard NaN in R and 3.16 in rStats.js for y = x on
  3 points; both warn in summary only); `confint` has no warnings (R: summary's "essentially perfect fit", qt's "NaNs
  produced" with 0 df); `predict` with 0 df NaN limits without "NaNs produced"; an exact Gamma fit's glmConfint gives
  limits of rounding residue (R fails).
- **Reported, not fixed** (glm's IRLS core): the working residual of a row fitted at mu = 1 - 3e-18 (quasi separation,
  y = 0,0,0,1,1,1 on x = 1,2,3,3,4,5, row 6): rStats.js 34.6, R 1 (true value 1/mu = 1): y - mu cancels in double
  where mu.eta is 3e-18; R clamps mu and mu.eta at eps. Fix idea: for the binomial links take 1 - mu from the link's
  complement (plogis(-eta)) where mu > 1/2.
After the fixes and the listed reasons: all 80 calls agree or are listed.

## 2. Other regression fits (experiments/degenerate134-models2.R)

rlm, rq (nid; rStats.js has no se = "iid", R's iid calls are recorded but not compared), nls, polr, clm, multinom,
geeglm, glmnet, betareg, tobit, TukeyHSD, loglm (cases in the script's header).

- First run hung for more than 9 minutes (no output, 100 % CPU); I stopped my container (`docker kill`), added a 60 s
  `setTimeLimit` per call and progress messages on stderr. The rerun finished in about 3 minutes, so the hang was most
  likely the first run overlapping a second copy started by my sequential runner (the old background task kept running
  after the kill and wrote an empty JSON). Second rerun: stdout had "Re-fitting to get fitted values" lines before the
  JSON (polr), so run() now captures what the fits print and sends it to stderr.
- Note: the data called "ordinary" for polr, clm and multinom is in fact completely separated (a below 2.5, b in 3..4,
  c from 5); kept under its name.
- **Fixed**: `rlmSummary`/`rlmVcov` with n = p gave standard errors of Inf (score2 / 0); R NA. Now NaN.
- **Fixed**: `geeglm` with AR-1 and clusters of one gave alpha = -0.987 (the grid search's first point, the loss being
  0 everywhere without pairs); geepack 0. Now 0 (as exchangeable already did).
- **Fixed**: `polr`'s warning for a dropped column was "design appears to be rank-deficient, so dropping some coefs:
  x"; R's text has no names. Now R's text (test/polr.test.ts updated; multinom keeps its own warning, D0741, as R's
  multinom does not drop columns).
- **Fixed**: `glmnet` binomial (0/1) or multinomial with a class of 1 or 0 observations: R's error "one multinomial or
  binomial class has 1 or 0 observations; not allowed" (rStats.js fitted with the "fewer than 8" warning); poisson with
  all counts 0: an error (R does not converge and returns an empty model with two warnings).
- **Fixed**: `betareg` with a constant response returned precision 2.5e32 and z = -4e15 without a warning (R fails in
  summary). Now an error (the precision has no finite estimate).
- Reported (not fixed): polr and clm on separated data return huge coefficients without a warning (R: polr warns from
  glm.fit's start, clm "Hessian is numerically singular"); multinom warns (D0743). tobit with one uncensored
  observation (unbounded likelihood) stops at iteration 7 without a warning (R warns that it ran out of iterations;
  R reaches a higher log-likelihood). glmnet with a constant column throws (R: coefficient 0). rq with n = 3: R warns
  "Solution may be nonunique" and its nid standard errors are twice rStats.js's.
- Recorded as known: rlm n = 3 (neither converges; maxit 20 vs 1000), nls on zero-residual data (R fails), polr with
  an empty response level (throws), multinom with a constant column (D0741), geeglm with one exchangeable cluster or
  a constant response (throws), glmnet separated at a small lambda (flat direction, 1e-3), TukeyHSD with all values
  equal (R's p from residue) or no residual df (throws).

## 3. Survival (experiments/degenerate134-survival.R)

coxph (efron, breslow; rStats.js has no "exact", R's calls not compared), cox.zph, survfit (KM; R's std.err is on the
log scale, rStats.js's stdErr on the survival scale: compared as stdErr / surv, Inf where surv = 0), survdiff, survreg
(weibull, exponential, lognormal).
- **Fixed**: `survdiff` with no events gave p NaN without R's warning "NaNs produced"; now with it (handler too).
- Known: survdiff with all at risk failing at once (D0382); survreg without events throws (R returns where it
  stopped); coxph's Wald test of a fit whose only coefficient is aliased (R NULL, rStats.js 0).
- Everything else (no events, one event, ties, monotone likelihood with R's warning, two observations, an event at the
  last time with the three confidence types) agrees with R.

## 4. Time series (experiments/degenerate134-ts.R)

Constant, one spike, exact line; 1-3 observations; all zeros (cases in the header).
- **Fixed**: `kpssPValue` (and so `kpssTest`) gave p = 0.01 for a statistic of NaN (a series fitted exactly: the
  constant series), i.e. rejected stationarity; now NaN.
- **Fixed**: `ar` (Yule-Walker, Burg) on a series without variance returned a fit; R's error "zero-variance series".
- **Fixed**: `stl` with robustness on a constant series with one spike gave NaN for every component: after a few
  passes the robustness weights of a whole cycle-subseries are 0 and the loess divided by 0. experiments/
  degenerate134-probe1.R recorded R's weights and components after 1 to 4 outer passes; rStats.js agreed (1e-15) up to
  the pass where a window's weights are all 0. Four candidates for that window's value were tried against R's pass 4
  (0; the unweighted loess; the window's mean; the value of the nearest point): the nearest point's value agrees to
  4e-15 (the others are 1.2 to 1.6 off); with it the default 15 passes agree with R too. Applied in loessAt.
- Known: HoltWinters on an exactly fitted series (R's L-BFGS-B fails and keeps 0.3 with a warning), ets on a constant
  (D0814), stl robust on exact fits (D0814), kpss on a constant (R's statistic is noise), AR(1) on an exact line
  (rStats.js reaches a higher likelihood).

## 5. Descriptive (experiments/degenerate134-descriptive.R)

mean, median, sd, var, mad, IQR, fivenum, quantile (types 7, 6), skewness and kurtosis (DescTools Skew/Kurt methods 3
and 1), CoefVar, MeanAD, Gmean, bw.nrd0, bw.nrd, density, hist, boxplot.stats, ecdf, scale, cor (3 methods), cov on one,
two, constant and empty data; weights all 0; Gmean with 0 and a negative value; qcc charts (xbar, R, S, xbar.one, p, c)
without spread, cusum, ewma, process.capability. The first run printed process.capability's report before the JSON
(and `plot = FALSE` is not its argument): run() now captures printed output; rerun.
- All agree except: scale of an empty matrix (no columns in an array of rows) and Cpm with sd 0 on target (rStats.js
  Inf, R NaN from its 0/0 form). Both known.

## 6. Multivariate and smoothing (experiments/degenerate134-mvsmooth.R)

prcomp, princomp, cancor, lda, kmeans, hclust, cmdscale, factanal, mahalanobis, cov2cor, cov.wt, isoMDS;
smooth.spline, loess, lowess, supsmu, isoreg, ksmooth, runmed, smooth, smoothEnds, interpSpline.
- **Fixed**: `princomp(cor = TRUE)` with a constant column returned sdev (1.34, 1, 0.44: the constant's variance was
  rounding residue, then 1 after cov2cor); R's error. Now the error also when a column's values are all equal.
- **Fixed**: `lda` with identical group means returned no discriminant (empty svd and scaling); R's error "group
  means are numerically identical".
- Known: smooth.spline on a constant (flat GCV), loess's warnings for few points (not given), loess with a constant x
  (R NaN, rStats.js the mean), supsmu with all x tied (D0816), smoothEnds with k > n (R's accidents; probe1).

## 7. Hypothesis tests (experiments/degenerate134-htest.R)

t.test, wilcox.test, chisq.test, fisher.test, cor.test (3 methods), kruskal, friedman, quade, CochranQTest, fligner,
bartlett, oneway.test (Welch and pooled), shapiro, ks.test with ties, var.test, mcnemar, binom, prop (one and two),
poisson (one and two), ansari, mood, mantelhaen, JonckheereTerpstraTest, pairwise.t.test on degenerate data.
- **Fixed**: `moodTest` with all values tied gave Z = 5.06, p = 4e-7 (the scores' rounding residue over a variance of
  residue); R NaN. Now Z and p NaN when every score is equal.
- **Fixed**: `propTest` with no successes (or only successes) in every group returned X² 0 and p 1; R NaN (expected
  counts 0). Now an error, as propTrendTest's (#319).
- Known: t.test with all differences 0 (rStats.js throws), cor.test on an exact line (r = 1, t Inf), Welch with one
  constant group (D0080), pooled variance 0 in oneway (throws; R Inf) and pairwise.t.test (throws; R p 0), ks.test's
  asymptotic series (D0114), var.test of two constants and mcnemar without discordant pairs (throw; R NaN), JT with all
  ties (D0075: variance 0, p NaN; DescTools p 1), fisher's interval within R's uniroot tolerance (tol 2e-5).

## 8. Mixed models and meta-analysis (experiments/degenerate134-mixmeta.R)

lmer (one group, groups of one, exact fit by random intercepts, constant response, two groups), glmer (a group without
events, separation, all counts 0), rma (REML, DL, HE, PM; one and two studies, a variance of 0, equal effects, equal
variances), metabin without events (IV and MH RD), metaprop GLMM with 0 and all events (rStats.js metapropGlmm),
metaprop PRAW with 0 events, metacor with r = 1 and n = 3.
- **Fixed**: `rma(method = "DL")` with one study gave NaN everywhere (tau2 0 / 0); metafor tau2 0. Now 0.
- **Fixed**: `metacor` (ZCOR) with a correlation of 1 left the study out silently (k 2, a finite pooled value); R pools
  it to Inf. Now a RangeError (TSDoc updated).
- Known: lmer whose random intercepts fit exactly (REML unbounded; R warns, rStats.js returns theta 0 silently: reported),
  lmer constant (D0548), glmer separation (throws), a flat glmer likelihood (0.5 %), rma with a variance of 0 for
  REML/HE (throws; metafor fits with a warning), PM (D0666), metaprop GLMM without events or with all (throws), metacor
  n = 3 (throws).

## 9. Follow-up functions (experiments/degenerate134-followups.R)

geeVcov, geePredict, geeAnova, geeQIC (clusters of one; one cluster: its sandwich and Wald statistic are rounding
residue in R, not compared), polrVcov/Confint/Predict with a dropped column (R's confint fails), multinomVcov/Confint/
Predict (two levels; a constant column), glmnetCoef/Predict with only constant columns (both error), cvGlmnet
leave-one-out (R's grouped warning agrees; cvm at lambda 0.1 0.4 % apart: a flat direction of two collinear columns),
betaregPredict/Residuals on three observations, survregPredict with one event. Found: **survregPredict's default type
is "lp", R's predict.survreg's is "response"** (not documented; not changed: compatibility; reported).

## 10. Oracle and fixture

The nine experiments (lmglm, models2, survival, ts, descriptive, mvsmooth, htest, mixmeta, followups; probe1 stays an
experiment only) are copied unchanged to oracle/_degenerate134-*.R (they pass the clean-room check; oracle/
degenerate134.R itself uses system2 as oracle/rest133.R does) and run by `npm run oracle -- degenerate134`; the
fixture's documents are identical to the experiments' outputs (checked with JSON.stringify).
