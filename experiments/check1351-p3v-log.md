# 1.35.1 P3v: the tests area's group B, the rest (effect sizes, TOST, TOSTER's t tests, sample sizes)

Base e392d661 (checked), later dd78b2a8 (the design document only). R by standard input, x86_64 R
(`rstats-oracle-amd64:4.6.2`, `--network none --memory 1200m`, containers `p3v-*`). Comparisons with
`FUZZ_FROM_EXPERIMENTS=1`. No R or package source read: R's output only (and getNamespaceExports for the checker's
lists). In time order, the misses kept.

## 0. The checker

scripts/r-experiment-check.mjs: effectsize and equivalence (the integrator's decision of 2026-12-05) and survRM2 (asked
later the same day) added as the earlier packages were: the package names, their exported functions from
getNamespaceExports (effectsize 1.0.3, equivalence 0.8.2, survRM2 1.0.4) without effectsize's internal `.es_aov_*` and
without `phi` (experiments/check1351-p2i-expsmooth-probe1.R has it as a string on a line that resolves strings);
nnt, oddsratio, riskratio and standardize were listed already. Every experiments/*.R passes; test/rExperimentCheck
passes.

## 1. effectsize and equivalence (fuzz1351-tests-Bes)

1. cohens_d, hedges_g (two samples or one; ci NULL as an extra factor), tost, eta/omega/epsilon_squared of six models
   (anova(lm) of two crossed factors, one factor, the lm fit, car's Anova 2 and 3 with sum contrasts, aov with
   Error(id/W)). First run: 44 kinds.
2. effectsize reports by message() and warning(): recorded apart (messages a field not compared: rStats.js returns
   warnings only). The warnings of fitting the model (aov's "Error() model is singular", anova's perfect fit) were lost
   in the first record: probe experiments/check1351-p3v-aovsing1.R showed R does warn "Error() model is singular" with
   one missing response (as rStats.js); recorded with the model's warnings first, the difference went away.
3. generalized given as one name was recorded as a string: passed as an array in the test (R's character vector).
4. Fixes: (a) cohensD/hedgesG of constant samples with an interval threw uniroot's "lower < upper is not fulfilled"; now
   ±Inf (NaN at mu) with NA limits but the open side of a one-sided interval (R's pattern, also for a NaN d: R's
   cohens_d gives Inf on the open side there). (b) etaSquared of one term with generalized: named Eta2_generalized as
   effectsize (the value is eta squared). (c) The effect sizes of an lm fit carried summary.lm's and anova's warnings;
   effectsize gives summary.aov's ("essentially perfect fit for ‘1’") only: probe experiments/check1351-p3v-anovaperfect1.R
   (anova warns at rss < 1e-10 of the uncentred fitted sum of squares, as rStats.js's anova) and
   experiments/check1351-p3v-fixes1.R (eta_fit_perfect, omega_fit_offset).
5. Known with checks: too few observations (R NA), ci = 0 (effectsize lets 0 through), squares out of the doubles
   (D0275, D0343), the offset 1e8 case (exact d by BigInt sums: R 1.2e-6 to 1.5e-5 off), effectsize's optim limits
   (D0126, checked by pt/pf at the limits, or |t| above 37.62), J(1) = 0 times an infinity, tost's level and margin
   errors (D0496), t.test's underflow (D0266), the response below 1e-12 of its size and exact fits (D0119, D0975), car's
   sqrt(eps) (D0458), F infinite (NEW-Bes-3).
6. Seeds 1352101-03, then 04-05 (new kinds of known causes: D0126 at huge t, NEW-Bes-1 for hedges_g, NEW-Bes-2 for
   cohens_d with adjust), then 06.

## 2. TOSTER's t_TOST and tsum_TOST (fuzz1351-tests-Btt)

1. First run 45 kinds, most of mu: D0498 says TOSTER uses mu inconsistently; the test gives rStats.js's results in
   TOSTER's conventions by calls with mu (or alpha) set so (bound tests and raw interval of the difference, two-sample
   SMD of the difference plus mu, paired SMD of the difference, 1 - alpha intervals of the one-sample t/z SMD).
   tsum_TOST differs from t_TOST: its SMD is of the difference itself in every design, its nct/goulet limits from the
   t of the difference minus mu.
2. Fix: tsumTOST's method names are TOSTER's tsum_TOST's ("One-sample t-test", "Two Sample t-test" without the leading
   space; R's records: 64 one-sample, 22 pooled).
3. TOSTER's MET note follows its own bound tests: rebuilt in the test as for wilcoxTOST.
4. An "exact t from BigInt moments" check for the 1e8 offset failed: case 379's exact Welch t is -0.48245 and both R and
   rStats.js give -0.49908 (the means' rounding): kept as ill-conditioned for both (NEW-Btt-1), checked by the spread
   below 1e-12 of the means.
5. Seeds 1352201-03, 04 (one kind of a known cause: goulet with mu for paired t_TOST), 05: none outside the KNOWN.
6. optionsCombined left out of tTOST's and tsumTOST's axes: the bounds are required, so every case has two options.

## 3. epiR and clinfun (fuzz1351-tests-Bss)

1. epiR's arguments have no defaults: those at the default level get rStats.js's defaults (not recorded). epiR solves
   for exactly one of n and power: both given or both NA are its error ("object 'n.total' not found", "object 'rval'
   not found"): forbidden in the factors file. epi.ssequb, ssequc, ssninfb, ssninfc have no sided.test, ssninfb,
   ninfc, sssupb, sssupc no type (exempt).
2. Fix: a given total n is kept (control rounded up, treatment the rest: 500 with r = 2 gives 333 and 167, rStats.js
   gave 334 and 167), and the power takes r times the rounded control group (formula search: 0.365291 of
   epi.sssupc(20, 21, 10, 5, n = 20, r = 2) only with a treatment group of 14; fractional sizes 0.3538 and the reported
   13 0.3593 refuted). Continuous noninferiority and superiority then agree.
3. Known: D0658-D0661 (equivalence power, equality with unequal allocation, epi.ssequc's equality error, binary power
   with unequal allocation, the last extended to epi.ssninfb), levels outside (0, 1) and r <= 0 (NEW-Bss-1), totals too
   small (NEW-Bss-2), solved sizes' rounding (NEW-Bss-3, the comment in sampleSize.ts), epi.ssequc's equality rounding
   unresolved (probe experiments/check1351-p3v-epiequc1.R: R's fractional sizes are the normal formula's; rounded,
   768.29 gives 770 and the others the ceiling, with r = 0.5 the treatment group r times the rounded control, 1177.5).
4. ph2simon: no difference (40 cases; nmax below the feasible size and below 1 are R's errors, compared).
5. Seeds 1352301-05: the last one no kind at all.

## 4. power.free1way.test (fuzz1351-tests-Bpf)

R's power comes from nsim simulated data sets; session 52 (experiments/rest133-log.md section 9) did not find their
stream, so the arrays compare R's errors and the fields that do not rest on the simulation (the significance level, the
shifts and the size given); nsim 10 to keep the run short.

## 5. Influence diagnostics (fuzz1351-tests-Binf)

1. lm.influence, dfbeta, influence.measures of lm and glm (binomial, poisson, gaussian, Gamma), the axes on lm's response
   and glm's x1, designs with numbers or a three-level factor.
2. Fix: glmInfluence's sigma and wt.res of a gaussian fit were those of the response scaled by 2^-k (scaledView): 8
   times smaller than R's for a response of about 10 (seed 1352701, the first case without any axis). Scaled back by
   coefScale (2^k; 1 for lm and the other families, which are not scaled).
3. Known: D0275, D0975/D0892 (exact fits, one residual df), D0893 (leverage 1), D0517 (separation), D0104 (rStats.js's
   separation warning, seed 1352703), NEW-Binf-1 (x1 of 1e8 plus a few units), NEW-Binf-2 (constant x1: R fails).
4. Seeds 1352701-05: 04 and 05 none outside the KNOWN.

## 6. Model selection (fuzz1351-tests-Bsel): recorded, test skipped

89 kinds before sorting. Leads: R uses scale as the dispersion of glm fits in add1/drop1/step (the LRT halved for scale
2; rStats.js ignores scale for glm as its TSDoc says), scale < 0 (rStats.js's error, R's value), steps in (0, 1) (R
makes no move), "LRT" for lm (R's error), the glm.fit warnings of the start fit, and kinds of the known causes.

## 4 (continued). power.free1way.test

1. The first array solved for n in half its rows: R ran out of memory (1.2 GB, exit 137 after 19 minutes), searching n
   for tiny or zero shifts. n fixed at 20 (a given power solves for the shift).
2. Fixes: a mu of another length than 1 or the number of shifts was recycled (R: "non-conformable arrays"); n, delta
   and power all given ignored the power (R: "exactly one of 'n', 'delta', 'power', and 'sig.level' must be NULL").
3. Known: D0947 (R's bracketing), NEW-Bpf-1 (strata_ratio 0), NEW-Bpf-2 (R's result without delta), NEW-Bpf-3 (a power
   below sig.level one-sided: rStats.js searches positive shifts only). Seeds 1352601-03: 02 and 03 no kind.

## 1 (continued). Seed 1352106 of fuzz1351-tests-Bes

Stopped after 36 minutes in epsilon_squared (the five-seed run had taken 7747 s: a case of effectsize is very slow under
emulation); the arrays are back at five seeds.
