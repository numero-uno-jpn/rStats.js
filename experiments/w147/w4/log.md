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
