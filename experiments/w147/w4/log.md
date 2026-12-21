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

## 6. meta (2026-12-18)

- 08a-help-meta.R: the help pages (metainf and metacum take the settings of the meta object, their `...` ignored;
  trimfill's default method takes method.tau and the levels; metabias's default test is Harbord for the odds ratio of a
  binary outcome, Egger otherwise; rma.uni's control: tau2.init, threshold, maxiter, stepadj for Fisher scoring,
  tol and tau2.max for PM, PMM and GENQM).
- fuzz1351-gaps-meta (559 cases, 21 min in R; the first run stopped at netmeta, a sample size below 0 in the
  experiment, fixed): metainf and metacum (R: the settings in metagen; rStats.js: its options of the steps on a
  default metagen fit), trimfill's default method with n.iter.max, metabias of a metabin fit with the counts,
  null.effect of metaprop, metamean and metarate, netmeta's reference.group (B, lower case, C, "", Z), rma's control,
  rma.mh and rma.peto with n1i, n2i (also mixed with bi, di), slab, rma.mv with three random terms (~ 1 | esid,
  ~ inner | study, ~ inner2 | lab: sigma2, tau2 and rho, gamma2 and phi) with btt, slab and control, predict.rma's
  predtype "default", ranktest's sei, regtest's predictors, ret.fit and level.
- Fixed in src: rmaMh and rmaPeto take bi or n1i and di or n2i independently (the mixed forms were an error);
  rma's EB no longer bounds its root search by control.tau2Max (NaN where the root lay beyond; metafor's EB is Fisher
  scoring, tau2.max is PM's); metabias's default test is Harbord where counts are given and m.sm is "OR", as meta
  (Egger always before).
- Known: the differences of metainf, metacum, trimfill, null.effect, predict.rma and regtest come only with the
  iterative estimators (REML, ML, EB, PM): counted by estimator, DL, HE, HS and SJ never differ (D0806, D0666, D0829:
  meta passes no tight control here; fuzz135-meta did). rma.mv: nlminb's non-convergence (D1340) and its early stops
  (D0874). netmeta stores the first treatment as reference.group when none is given: new D1546 (design-choice).
- UNRESOLVED-W4-7 (1 experiment): trimfill stopped by n.iter.max = 1: the filled studies differ (the converged ones
  agree).

## 7. emm (2026-12-18)

- 09a-help-emmeans.R, 10a-help-contrast-methods.R: ref_grid's arguments (mult.names, cov.keep as names or numbers,
  nuisance and wt.nuis, counterfactuals), the contrast methods' arguments (reverse only for tukey, trt.vs.ctrl and
  its variants, consec, mean_chg).
- fuzz1351-gaps-emm (1920 cases, 12 min in R, run twice: the first lacked the offset column of the fits with an offset
  argument and B of the scale models): emmeans, emtrends, ref_grid and joint_tests on lm (cov.reduce, cov.keep, at,
  df, nuisance, wt.nuis, by, weights, counterfactuals, sigma and bias.adjust), poisson glm with an offset term or
  argument (offset), binomial and poisson glm (regrid, type), manova (mult.names, mult.levs), a nested factor
  (nesting as a string or a record), clm with and without a scale model (every mode, rescale), lmer (lmer.df);
  contrast and pairs (interaction with every method, by, simple, exclude, include, reverse, adjust, ref), summary,
  confint and test (every spelling of side, null, delta, df, cross.adjust, joint, level, adjust), regrid's transform.
- e1-emm-case.mts prints R's and rStats.js's tables of a case column by column. Fixed in src:
  - the summaries' notes: "Results are averaged over the levels of: 1 nuisance factors" (the nuisance factors
    counted, as emmeans) and "Degrees-of-freedom method: user-specified" where a df is given;
  - a covariate kept as a factor (cov.keep) takes part in the data's rule of nesting, its nests restricted to the
    data's combinations (emmeans: "x %in% (A*B)"; the grid of 288 rows was R's 48), the nuisance factors left out of
    that detection (y ~ A + B + x, nuisance B, cov.keep x: R's means; a nuisance factor that is a factor's nest stays
    an error, test/emmeans124edge.test.ts);
  - contrast's reverse for trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk, dunnett, consec and mean_chg as emmeans
    (10-contrast-reverse.R: control minus treatment, each level minus the next, the mean changes negated; it was
    ignored). pairwise and revpairwise keep rStats.js's reversal, which R's contrast ignores: D1539;
  - simple = "each" (and "all", or a name that is not a variable) is an error (it gave an empty table): D1541;
  - emtrends of the ordinal probability modes and of a clm with a scale model is an error (it gave trends of 0 with
    standard errors 0: the regridded grid's rows are the identity): D1541, and the computation in Remaining;
  - emmTest(joint: true) tests a group with non-estimable rows on its estimable part (note "e", as emmeans and
    jointTests; it was NaN, note "nonEst").
- 11-emtrends-offset.R: emmeans' emtrends adds the offset argument to the trends (lm and poisson, with and without an
  offset term): D1538 (r-bug, suspected). Other new entries: D1540 (regrid "identity" is rStats.js's name of
  "response"; R errors), D1542 (test(joint) ignores df in R), D1543 (the mean of the class probabilities over the
  classes: SE rounding residue, R 0, rStats.js NaN), D1544 (R's joint_tests stops with regrid, the probability
  modes and nesting), D1545 (R's ref_grid summary column .static.offset.).
- UNRESOLVED (1 experiment each, e1-emm-case.mts): W4-2 joint tests of clm fits in the linear.predictor and
  probability modes and of fits with a scale model ("(confounded)" against R's "cut", F statistics); W4-3 emmeans
  of a clm with a scale model averaged over the scale model's factor (up to 3%; the reference grid itself agrees);
  W4-4 jointTests with counterfactuals (one term against R's three or four; an error with nuisance) and with cov.keep
  (R's note "d"); W4-5 jointTests of a fit with an offset argument (rStats.js's "linearly dependent rows need null =
  0 (and no offsets)"; R's "Irregular reference grid" with the offset option); W4-6 emtrends of a covariate kept as a
  factor (R NA with by, rStats.js the slope; rStats.js NaN with nuisance or weights).

## 8. simple = "each" and the emtrends of the ordinal modes (2026-12-18, the user's decision; base 136d94723)

8.1 contrast's simple = "each". Probe 12 (12-contrast-simple-each.R/.txt; help text of contrast in
  scratch/w4/help-emm.txt): emmeans returns an emm_list, one grid per variable ("simple contrasts for A", ...), each
  with by = the other variables; summary() gives a list (summary_eml) whose data frame binds the parts: the by columns
  of all parts in order of appearance (B, A; with three variables B, C, A), then the label columns (contrast, or
  A_pairwise and B_pairwise for interaction contrasts), "." in the columns a part has none of, the rows part by part.
  Each part keeps its own families and adjustment (tukey within B for the part of A; the part of B, one contrast per
  family, unadjusted); the printed data frame lists the notes common to all parts, then "The following messages apply
  only to some rows:" with "* <note>" (its mesg attribute is empty; the fuzz cases recorded none). With one variable
  the plain summary with its notes. combine = TRUE: one family, bonferroni by default, tukey changed to sidak. A list
  for simple: the same parts in the list's order. simple = "all": not documented; R treats it as a name that is not
  a variable (by all the variables: "(nothing)" rows).
  Implemented: contrast with simple "each" (no variable named "each") makes each variable's simple contrasts and
  binds them (bindSimple, src/models/emmeans.ts) with the rows of each part in EmmGrid.simpleParts (@internal); the
  summaries take each part's by groups in order as families (familyGroups, without the empty combinations of the
  by columns) and the annotation of the adjustment per part: notes the same in every part stay as they are, the others
  go after "The following messages apply only to some rows:". "all" or any other name not in the grid: the error
  "'<name>' in 'simple' is not a variable of the grid" (R's empty table not imitated). combine and a list for simple
  not implemented (Remaining). Probe 14 (14-contrast-simple-each-values.R/.txt, deterministic data): pairs, eff,
  trt.vs.ctrl with holm, interaction, confint, three variables, one variable: every column to 1e-9 and the printed
  notes equal (test/emmeansSimpleEach.test.ts). fuzz1351-gaps-emm: the 14 cases with "each" not listed before agree
  but for (a) the mesg (R's list keeps none: skipped for those cases), (b) exclude 1 / include c(1, 3) where the part
  of B (two levels) has fewer than two levels or a position out of range: R's "(nothing)" rows, rStats.js's error
  (D0847, 1.24.0), (c) one mvt case whose tolerance was not applied (R records no mvt note: the tolerance now also
  where adjust is "mvt").
8.2 emtrends of the ordinal modes. The regridded ordinal grid keeps the Jacobian of its values in the model's
  coefficients (EmmGrid.valueBase: those coefficients, their covariance and the Jacobian; ordinalGrid), and regrid()
  keeps D times the rows (through the grid's own Jacobian when it has one). emtrends makes each shifted grid linear in
  the model's coefficients at its values (linearAtValues: rows L = linfct x Jacobian, offsets value - L b) and then
  goes on as before: the divided differences are those of the values, the covariance the delta method's, maxDegree
  works. The same mechanism gives regrid other than "response" (the grids built with the regrid; "identity" taken as
  "response", D1540): the old error of E4 (debug144) gone, its test rewritten (log and sqrt of a poisson fit; logit of
  counts NaN as R).
  fuzz1351-gaps-emm: every emtrends.regrid case agrees with R (sqrt, log, logit, probit, cloglog, response; NaN where
  R's are); emtrends.mode of the plain clm agrees in every mode (cum.prob, exc.prob, mean.class; prob 0 within 1e-15).
  The clm with a scale model differs in latent (the default), linear.predictor and mean.class (R's mean.class trends
  -22.7, 32.4, -28.2 with SE 18 to 65).
  Probe 13 (13-emtrends-clm-scale.R/.txt, case 361's data; 13b-...-365 the same on case 365's): R's emtrends against
  the difference quotient of R's own emmeans at x0 and x0 + h (at), by A and by A * B. cum.prob, exc.prob, prob: R's
  trends are the quotients, and rStats.js's equal them. latent, linear.predictor, mean.class: R's trends are not
  (mean.class -22.7 against -0.0033; in latent and linear.predictor every level of B gets the trend at b1; R's note
  "averaged over the levels of: x"). rStats.js's trends equal the quotients of its own emmeans in every mode, by A and
  by A * B (e3-emtrends-scale.mts), and those equal R's quotients except linear.predictor by A, the mean over B: R's
  quotient is that of the latent mode negated (R's emmeans of linear.predictor averaged over the scale model's factor
  divides by the averaged scale), rStats.js's the mean of the two levels' (0.006848 = (0.003919 + 0.009776) / 2; R
  0.006190). That is the mechanism of UNRESOLVED-W4-3 for linear.predictor (narrowed, not changed: 2 experiments).
  New D1548 (r-bug, suspected: R's emtrends of a clm with a scale model is not the quotient of its own emmeans).
  Probe 15 (15-emtrends-polr-clmm.R/.txt, case 331's data with S = s1..s6; polr fails on A * x there, so A + x):
  polr and clmm in every mode agree to 4e-6 (the fits' own agreement, latent's too), prob 0 within 3e-12; the clm with
  maxDegree 2: trends to 3e-9, the degree-2 standard errors to 6e-6 (divided differences over h^2 of the Jacobians;
  rStats.js's Jacobians are analytic; not pursued). test/emtrendsOrdinalModes.test.ts (polr, clmm, maxDegree 2, and
  the quotient property of the scale model in every mode).
8.3 D1541 rewritten: exclude/include with interaction contrasts, simple as a list, combine (not supported); the form
  of simple = "each" (one grid as R's data frame of its list) and "all" (an error). The KNOWN of gaps-emm:
  emtrends.regrid "identity" under D1540; emtrends.mode of the scaled clm (latent, linear.predictor, mean.class, and
  prob for its note) under D1548.

## Judgement wanted (recommendations)

1. D1537: survfitCoxph's `at.stdErr` (times given) stays the standard error of the cumulative hazard, as its TSDoc and
   the curves' stdErr; R's summary(fit, times) gives that of the survival. Recommended: keep, documented (changing it
   would change a documented field); the alternative is R's (stdErr times surv).
2. D1539: contrast's `reverse` with pairwise and revpairwise reverses them (R's contrast ignores it there).
   Recommended: keep (as pairs; documented).
3. D1542: emmTest(joint) uses a given df as df2 (R's test(joint = TRUE) ignores df). Recommended: keep.
4. D1540: regrid "identity" accepted as "response" (R errors). Recommended: keep.
5. D1546: netmeta's referenceGroup stays null when none is given (R stores the first treatment). Recommended: keep.
6. Behaviour changes made to match R (to confirm): metabias's default test Harbord for the odds ratio with counts
   (was Egger); contrast's reverse for trt.vs.ctrl*, dunnett, consec, mean_chg (was ignored); coxZph's names of the
   user's groups of a formula fit; emmTest(joint)'s estimable part (was NaN); rma's EB without tau2Max.
7. simple = "each" and emtrends of the ordinal probability modes are errors now; recommended next: implement them
   (Remaining 1 and 2) rather than leave the errors.

Decision (the user, 2026-12-18; closed): 1 to 6 as recommended (D1537, D1539, D1542, D1540 and D1546 stay as they
are; the behaviour changes made to match R stay). 7: implement simple = "each" (and "all") and the emtrends of the
ordinal probability modes now (section 8).

## Remaining (not done here: implementations of tens of lines)

1. [done, section 8] emtrends of the ordinal probability modes and of clm fits with a scale model: the difference quotients of the
   values (the regridded grid's estimates) with the Jacobians of both grids (ordinalRowsFor's jac) for the
   covariance; the grid would need to keep its Jacobian (src/models/emmGrid.ts ordinalGrid).
2. [done, section 8; "all" stays an error, emmeans does not document it] contrast and pairs with simple = "each" / "all": emmeans binds the simple contrasts of each variable into one
   table, "." in the columns of the other variables.
3. exclude and include with interaction contrasts (D1541; emmeans applies them to each variable's contrasts, a
   variable left with fewer than two levels giving "(nothing)" rows: the exclude/include code of the plain contrasts
   per variable, not the mechanism of section 8); emtrends with regrid other than "response" [done, section 8].
5. (section 8) contrast's simple as a list of sets of variables and combine = TRUE (one family, bonferroni by
   default, tukey changed to sidak with emmeans' note; probe 12).
4. The unresolved items W4-1 to W4-7 above (glmer's PIRLS with the inverse link through 0; joint tests and averaging
   of ordinal fits; jointTests with counterfactuals and with an offset argument; emtrends of a kept covariate;
   trimfill stopped by n.iter.max).

## New warnings, errors and notes (for the catalogue, W10)

- Warning, coxph (and survfitCoxph): "For numerical accuracy, tolerance should be < eps" (control.tolerChol >=
  control.eps), as R's coxph.control.
- Warning, survreg: "Rayleigh has a fixed scale, user specified value ignored" (a scale > 0 with dist "rayleigh").
- Error, contrast and pairs: `contrast: '<name>' in 'simple' is not a variable of the grid` (also for "all").
  (Section 8: `simple = "each" is not supported` and the emtrends error of the ordinal modes, both added earlier in
  W4, are gone.)
- Error, emtrends: `emtrends: 'regrid' is not supported with 'maxDegree' above 1` (was `'regrid' "response" is not
  supported with ...`, now for every regrid); `'regrid' must be "response" ...` gone (section 8).
- Note of the summaries of contrast's simple = "each": "The following messages apply only to some rows:", then
  "* <note>" for each note of only some parts.
- Notes of the summaries (emmSummary and the others): "Results are averaged over the levels of: <k> nuisance
  factors[, ...]" (in place of the nuisance factors' names); "Degrees-of-freedom method: user-specified" (a df given);
  emmTest(joint): "e: df1 reduced due to non-estimability" with the note "e" (in place of "nonEst: not estimable").
- Gone: emmTest(joint)'s note "nonEst" and its message "nonEst: not estimable".

## Counts (2026-12-18)

- todo.json at 40ca9219b: functions 1, options 236, values 265. Now: 0, 0, 0 (pairs and triples rewritten, not in
  scope). Exempt (briefs/check-1.35.1/exempt.json, with their reasons): 4 options, chisqTest nMinus1 and survreg
  confLevel (rStats.js's own), glmRstandard dispersion (R's rstandard.glm has none), survfitCoxph confLevel (no effect
  on the curves, R has none).
- Six experiments in the new area gaps: 4450 cases (htest 668, models 713, mixed 189, surv 401, meta 559, emm 1920).

## The whole suite (Node 24, no environment variables, at the commit after 0f22353c2)

- 1158 files passed, 1 skipped; 13572 tests passed, 36 skipped (10 min 34 s). The gaps fixture made from the six
  experiments of this branch (fuzz-fixture-check: all six the same), todo.json written by --write-todo from the
  fixtures. Node 22 and Linux not run here.

## The whole suite after section 8 (Node 24, no environment variables)

- 1160 files passed, 1 skipped; 13602 tests passed, 36 skipped (10 min 55 s). No fixture remade (the gaps-emm cases
  already held R's values; the new fixed tests read probes 14 and 15). TSDoc changed (ContrastOptions.simple,
  contrast, emtrends): r-index unchanged; api-ja-extract: 1 untranslated (EmmGrid.nuisance, as before), stale 3 -> 5
  (contrast#summary and emtrends#summary new; ContrastOptions.simple was stale already); docs/ja/api reverted.
  Node 22 and Linux not run here.
