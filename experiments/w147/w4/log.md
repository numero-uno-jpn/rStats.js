# W4 (1.47.0): the options and values left uncovered by the randomized comparisons, the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from 40ca9219b. The list: briefs/check-1.35.1/todo.json at
40ca9219b, functions 1 (naResid), options 236, values 265 (pairs and triples not in scope). R probes NN-name.R / .txt
here, checked with scripts/r-experiment-check.mjs first; scratch TypeScript in scratch/w4 (not committed), run with an
esbuild bundle as experiments/w147/w3/run.sh. The experiments are a new area, `gaps`
(experiments/fuzz1351-gaps-<part>.R, fixture test/fixtures/fuzz1351/gaps.json): adding the cases to the existing
experiments would mean running their whole areas again for the fixtures (regression alone took 1 h 40 min in 1.35.1,
tests several hours), while the gaps area is made in minutes with `FUZZ1351_ONLY='^fuzz1351-gaps-' npm run oracle --
fuzz1351`. `scratch/w4/remaining.mjs` lists the items of the old todo.json still uncovered after
`node scripts/fuzz-coverage.mjs --from-experiments`.

## 1. The inventory (2026-12-18)

The 502 items by function and where they go (the experiment, or an exemption with its reason):

- **htest** (fuzz1351-gaps-htest): wilcoxTest tolRoot, correct 0 to 3; pairwiseWilcoxTest mu, paired, confLevel,
  tolRoot, correct 0 to 3; pairwiseTTest paired; chisqTest simulatePValue, B (nMinus1: rStats.js's own, exempt);
  fisherTest simulatePValue, B, midp (exact2x2's fisher.exact(midp = TRUE)).
- **models** (fuzz1351-gaps-models): lm weights, levels, intercept; aov weights, contrasts, levels; glm's family and
  link as strings (the fits so far passed family as an object, `family.family`), link.power, family.variance
  mu(1-mu); glmAnova, glmCooksDistance, glmPredict, glmRstandard dispersion; glmPredict newoffset; glmConfint parm;
  step and stepAIC scope; svyglm link, family.link and family as strings; factanal covmat, nObs, scores,
  control.lower, control.start; naResid.
- **mixed** (fuzz1351-gaps-mixed): lmer contrasts, levels; glmer weights, offset, start, contrasts, levels,
  start.theta, start.fixef, the families Gamma, gaussian, inverse.gaussian and their links; lmerAnova names, type 1 to
  3; lmerPredict randomOnly, type.
- **surv** (fuzz1351-gaps-surv): coxph tt, contrasts, init, control.*, strata, nocenter, cluster; coxZph terms,
  collapseTerms, global; crr cov2, tf, init, names; survfit newdata, times; survfitCoxph times, init, control.*,
  nocenter, confLevel, robust, ties; survreg contrasts, scale, init, df, parms, control.*, confLevel, type, time2,
  offset, strata, intercept, the distributions extreme, loggaussian, rayleigh, t; survregPredict newX, newStrata,
  newOffset, type linear and link.
- **meta** (fuzz1351-gaps-meta): metabias counts; metacum, metainf, trimfill methodRandomCi, methodTauCi, the levels,
  maxiter, methodTau's values; metamean, metaprop, metarate nullEffect; netmeta referenceGroup; rma control.*;
  rmaMh, rmaPeto n1i, n2i, slab; rmaMv btt, gamma2, phi, slab, control.*; predictRma predtype default; ranktest sei;
  regtest retFit, level, predictor's values.
- **emm** (fuzz1351-gaps-emm): emmeans, emtrends, refGrid, jointTests (the reference grid's options: covReduce,
  covKeep, nuisance, wtNuis, offset, df, multName, mode, rescale, nesting, multLevs, at, lmerDf, regrid, ...);
  contrast and pairs (by, reverse, interaction, simple, exclude, include, adjust, ref); emmConfint, emmSummary,
  emmTest (by, null, side's spellings, delta, df, crossAdjust, joint, level, adjust); regrid transform identity.

## 2. htest (2026-12-18)

- 01-htest-probe.R: R 4.6.2's wilcox.test takes correct 0 to 3 (the Edgeworth terms only without ties: with the
  probe's rounded data all equal to TRUE); tol.root -1 or 0 is "invalid 'tol' value" only where uniroot runs (the
  normal-approximation interval); chisq.test and fisher.test with simulate.p.value give a value for B = 0 (p = 1) and
  B = 0.5, "negative length vectors are not allowed" for B = -1; exact2x2's fisher.exact(midp = TRUE) as documented.
- 02a-help-wilcox.R: the help page (R 4.6.2): exact intervals with ties from the conditional distribution (Bauer
  1972); the Edgeworth terms only without ties.
- fuzz1351-gaps-htest (668 cases, 26 s in R): after the uniroot scale of fuzz135-htest for fisher.test and
  fisher.exact (D0061, D0069), three kinds left, each a known difference: the exact signed rank interval with ties or
  zeros (D0078: R's strict tail at the lower end; 4 cases, whatever `correct` is), B = 0 or 0.5 with
  simulate.p.value (D0590: rStats.js requires a positive integer; 8 cases). No change to src.
- chisqTest's nMinus1 exempt (rStats.js's own option, Campbell 2007; test/tableTests.test.ts).
- todo.json: options 236 -> 224, values 265 -> 257.

## 3. models (2026-12-18)

- 03a-help-models.R: the help pages of influence.measures (rstandard.glm has no dispersion argument; cooks.distance's
  glm method has), factanal (covmat, n.obs, start as a matrix of columns, control's lower; scores) and svyglm.
- fuzz1351-gaps-models (713 cases, 42 s in R): lm (formula form: weights an array or a column, levels with an empty
  or a missing level; matrix form: weights, intercept), aov (weights, contrasts, levels), glm with the family and the
  link as strings (20 family/link pairs, a power link, quasi's mu(1-mu), negative.binomial without theta as an error
  on both sides), anova of two glm fits, cooks.distance, predict (newoffset as the fit's offset evaluated in newdata)
  and confint (parm, 1-based in R), step and stepAIC with one formula as the scope, svyglm with the family and the
  link as strings or in the family object, factanal (covmat, n.obs, scores, lower, start), naresid.
- First run: two faults of the test (R's coef of an aov fit leaves out the aliased coefficients; the table's columns),
  rStats.js's own separation warning in step's path (D0104, left out as elsewhere). Then only known kinds: R's
  unconverged or separated glm fits (D0517, D0104: cauchit with weights, a separated quasibinomial fit), a negative
  dispersion (D0330: an error here; 39 cases of anova, cooks.distance, predict), confint on separated data (D0104,
  D1500) and R's spline through the profile (D0514: 1.7e-3 and 1.9e-3 standard errors, the test's tolerance 1e-3),
  svyglm's quasi family (D0732). No change to src.
- glmRstandard's dispersion exempt (R's rstandard.glm has none).
- todo.json: options 224 -> 200, values 257 -> 209, functions 1 -> 0 (naResid).

## 4. mixed (2026-12-18)

- fuzz1351-gaps-mixed (189 cases, 79 s in R): lmerTest's lmer with contrasts and levels (reversed, without the first
  level, with a level that does not occur), glmer of binomial (logit, cauchit), poisson (sqrt, identity), Gamma (log,
  inverse, identity), inverse.gaussian (1/mu^2, log) and gaussian (log, inverse) with weights and offset (arrays or
  columns), start (theta 0.8, fixef from glm), contrasts and levels; lmerTest's anova with type 1, 2, 3; lme4's
  comparison with model.names and refit; predict of lmer fits with random.only and type. The first run lost the
  weights column of the "string" cases (fixed in the experiment, run again).
- lmer, anova, predict: equal but one bobyqa warning of the ML refit (D0556) and one theta on the boundary (D0542).
- glmer: 72 of 99 cases differ. m1-glmer-cases.mts tabulates them (rStats.js's -2 log L minus R's per case):
  - R stops with "PIRLS loop resulted in NaN value" or "Downdated VtV is not positive definite" where rStats.js fits
    (Gamma inverse and identity, poisson identity, inverse.gaussian 1/mu^2, gaussian inverse): a step taking a mean
    out of range, halved by rStats.js. New D1536 (design-choice). Where both stop, both errors (messages differ).
  - rStats.js lower by more than 1e-8 relative (binomial logit and cauchit, gaussian log at theta 0 where lme4's is
    0.398, -11.9 in -2 log L): D0555, lme4 stops short.
  - rStats.js not lower, within 1e-5 relative (binomial cauchit, Gamma, inverse.gaussian log): 05-glmer-criterion.R
    (lme4's criterion by a refit started at each point with one evaluation, as check1351-mpost-probe3.R) differs by
    6e-8 to 9e-6 between the two points, while the same evaluation at lme4's own estimates is 1.4e-3 off its fit's
    value (case 95): the probe cannot tell them apart. m4-refit.mts: rStats.js reaches the same point from lme4's
    estimates, the case's start and its own (cases 95, 68, 98, 117, 35). D0555 says lme4's deviance takes its log
    determinant from the weights before PIRLS's last update (off by up to about 1e-5): the KNOWN cites it.
    (A probe with glmer(devFunOnly = TRUE) was written and refused by scripts/r-experiment-check.mjs; not run.)
  - rStats.js fails, R fits (3 cases): gaussian with the inverse link and an offset whose linear predictor crosses
    0. m2-ginv.mts and m3-ginv2.mts: rStats.js's PIRLS "did not converge" for nAGQ 0 and 1, from lme4's estimates
    too; glm's IRLS converges (eta from -0.45 to 0.95); without the offset glmer fits (theta 0). Left as
    UNRESOLVED-W4-1 (2 experiments): the fit there has means passing through infinity between rows.
- todo.json: options 200 -> 188, values 209 -> 195.

## 5. surv (2026-12-18)

- 04a-help-surv.R: coxph and survreg have no contrasts argument (the experiment sets the factor's contrasts on the
  column, which model.matrix follows); cox.zph's terms, singledf, global; crr's cov2 and tf; predict.survreg's types.
- fuzz1351-gaps-surv (401 cases, 31 s in R): coxph on arrays (init, coxph.control's eps, iter.max, toler.chol,
  toler.inf, timefix, nocenter, strata and cluster columns) and with a formula (tt: x log(t + 20) and x t; contrasts),
  cox.zph (terms, global, and rStats.js's explicit groups or collapseTerms), crr (cov2 with tf, init, names), survfit
  of a Cox fit with newdata and times, survfitCoxph on arrays (times, init, control, nocenter, robust, ties), survreg
  on arrays (right, left, interval, interval2; extreme, loggaussian, rayleigh, t with df or parms, lognormal;
  offset, strata, no intercept, a fixed scale, init, survreg.control) and with a formula (contrasts),
  survregPredict (newX, newStrata, newOffset; lp, linear, link, response). The first run had no explicit
  type = "right" (the value uncovered): a level added, run again (60 rows of survreg per seed).
- Differences, by kind:
  - 21 coxph and 7 survfitCoxph cases: R warns "For numerical accuracy, tolerance should be < eps". 06-coxph-control.R
    (designed: eps 1e-9, 1e-11, 2^-39, 1e-12 against toler.chol default, 1e-13, 2^-39, 1e-11, 1e-6): the warning
    exactly where toler.chol >= eps (equality too; toler.inf and iter.max 0 give none). Fixed: fitCoxph warns so
    (src/models/coxph.ts).
  - survreg with dist rayleigh and a scale: R warns "Rayleigh has a fixed scale, user specified value ignored".
    07-survreg-fixed-scale.R: as for exponential (already warned by rStats.js), for any scale > 0 (also the fixed
    value itself), with strata as well (then R's error). Fixed (src/models/survreg.ts).
  - cox.zph with the user's groups on a formula fit: rows "g2", "x4" where R names the terms "f", "x2". Fixed: a
    group that is exactly one formula term's columns is named by the term, a single column by its coefficient
    (src/models/coxzph.ts; the fits from arrays keep g<k> and x<column>).
  - survfit of a Cox fit read at times: std.err differs (up to 5x). 06-coxph-control.R (b): R's
    summary(survfit, times)$std.err is the curve's std.err (of the cumulative hazard) times the survival; rStats.js's
    at.stdErr is the curve's own, as its TSDoc says. New D1537 (design-choice); the KNOWN checks R's value against
    rStats.js's times R's survival to 1e-6. (Judgement wanted: see the end.)
  - survregPredict with newOffset: R's predict.survreg with newdata leaves the offset out: D0656 (known).
- Exempt: survfitCoxph's confLevel (the Cox fit's exp(coef) intervals, no effect on the curves; R has none) and
  survreg's confLevel (rStats.js's own, not used by the fit).
