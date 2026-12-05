# 1.35.1 P3s: the rest of the tests area's group A and the BTm functions (log)

Branch dev/check-1.35.1 on a39fb00c (checked), not committed. R 4.6.2 x86_64 in rstats-oracle-amd64:4.6.2
(`--network none --memory 1200m`), containers named p3s-*, R on standard input
(`cat experiments/fuzz1351-lib.R experiments/<file>.R | docker run -i ... Rscript --vanilla -`). Another agent (p3q)
shortens the comparison tests in the same tree at the same time. In time order, misses included.

## 0. The packages of the clean-room check

- polycor 0.8.2, lawstat 3.6, coin 1.4.6, car 3.1.5, BSDA 1.2.2 and epitools 0.5.10.1 are in both oracle images
  (requireNamespace TRUE). free1way is not a package: it is R 4.6's own `stats::free1way` (with rfree1way and
  power.free1way.test; `environmentName(environment(free1way))` is "stats"), so the free1way functions need nothing.
- scripts/r-experiment-check.mjs: the six packages added to ALLOWED_PACKAGES and their exported functions
  (getNamespaceExports less base/stats/utils/graphics/grDevices/methods, less coin's classes and method tables) to
  REFERENCE_FUNCTIONS. First try with every export: 29 violations in earlier experiments, from car's S (18 + 3
  strings), coin's exact (3 strings), covariance (1 string), size (1) and lawstat's cd (3, as pracma's cd). Those five
  left out; every experiments/*.R and experiments/repro/*.R passes.

## 1. polychor, polyserial, brunnerMunzelTest, lblTest, leveneTest, zTest, oddsRatio (fuzz1351-tests-htestA2)

- Factors (tests.json): largeN out of the sample axes of brunnerMunzelTest, leveneTest, zTest (one case outside the
  arrays, as p3n) with the sample forbidden combinations of polyserial; lblTest's axes constant, single, smallN,
  optionsCombined and oddsRatio's constant, smallN, optionsCombined (tables of counts have no NA, scale or outlier);
  the invalid-string levels of lblTest's alternative, leveneTest's center and oddsRatio's method made error levels
  (rep "nonsense"): the first run had them in the arrays and fuzz-coverage reported "values not in the key's type".
- The experiment: polychor on a table or two vectors (extra factors form, dims), polyserial (cats), brunner.munzel.test
  with alpha = 1 - confLevel (shift), lbl_test with scores = list(r, c) on a table with named dimnames (dims),
  car's leveneTest(y ~ g) (groups), z.test with sigma.y giving the two-sample test, oddsratio with the score method
  from epiR's epi.2by2 OR.strata.score (cells). One factor at a time (fz_single, as htestAmisc) and three z.test rows
  with sigma.x alone and an axis (the pairs single/scaleHuge/outlier x optionsCombined = no). R about 90 s.
- Seeds 1351201-03 first (no KNOWN): 747 cases, 27 kinds; new kinds 13 / 7 / 7.
  - zTest: data around 1e300 or 1e308 with sigma 0.5 gave z = +-Infinity for BSDA's finite z (the common scale of the
    data, the known SDs scaled into it, made the standard error underflow). Fixed: where the standard error is below
    the normal range, z from the standard error in the scale of the SDs alone, the power of 2 between put back
    (src/htest/aov.ts). The other z.test kinds: D0401 (sigma <= 0), D0275 (scale), BSDA's NA for the open end of a
    one-sided interval (NEW-htestA2-1; rStats.js's TSDoc already says so, and test/anova.test.ts lists it).
  - lblTest: one row with counts and row scores given, or a table of one row with column scores given: Suu was not 0
    in floating point (1e-32) and rStats.js returned Z 1.1e-16 or 0 instead of the error of the other such tables;
    coin gives -Inf with "The conditional covariance matrix has zero diagonal elements". Fixed: the scores of the rows
    (columns) with counts must differ, tested on the scores (src/htest/tableTests.ts). The rest: D0493.
  - polychor: a table of fewer than 2 rows and 2 columns: rStats.js warned of both; polycor stops at the rows (all 37
    such R records: the rows' warning only when both). Fixed (src/htest/polycor.ts). ML differences: D0133 (probe
    check1351-p3s-polychorml1: 2 x 2 table #25, R's ML -0.4227598 has a negative log-likelihood 1.4e-9 above rStats.js's
    -0.4227527, which a maximisation written in R reaches).
  - polyserial: D0296 (x around 1e300; also 1e-300, where R stops "function cannot be evaluated at initial
    parameters"), D0133, constant x (R stops after "the standard deviation is zero"; rStats.js rho NaN:
    NEW-htestA2-3), 3 values with ML and std.err where the correlation reaches 0.9999 (R's finite-difference Hessian
    singular, "dgesv": NEW-htestA2-4).
  - brunnerMunzelTest: a sample of one value after NA are dropped (D0436). leveneTest: D0275.
  - oddsRatio: D0061 (fisher), D0066 (midp), D0158 (midp errors), D0068 (score: epiR's 0.1% steps), epiR's
    epi.2by2 stopping on a table with an empty row or column or [[0, 150], [1, 1]] (NEW-htestA2-2).
- The KNOWN of the estimates (D0061, D0066, D0068, D0133) check that only those fields differ (the p-values agree),
  by calling rStats.js again (`only`).
- Seed 1351204 added with the arrays made again (the error levels): 1020 cases. Its new kinds outside KNOWN: 0. The
  one-factor-at-a-time cases brought one more kind: the two-step polychor near +-1 (tables with an almost empty row or
  column), rho 0.9754 for polycor's 0.9688. Probe check1351-p3s-polychor2s1: the likelihood in rho at the margins'
  thresholds is flat to 1e-13 relative over [0.9688, 0.9754] (953) and [-0.9947, -0.9914] (952); at 950 polycor's
  point is 3.6e-6 above rStats.js's in the negative log-likelihood (R warns "NaNs produced"). NEW-htestA2-5. And the
  score method's warnings are not compared (epiR is not epitools; rStats.js's chi-square warning).
- Regression tests test/check1351Fixes-p3s.test.ts (R's values: check1351-p3s-fixes1.{R,txt}). Existing tests of
  zTest, lblTest, polychor and polyserial (15 files, 451 tests, with fuzz135-htest) pass.
- exempt.json: 16 combos of zTest (sigmaX and sigmaY given with optionsCombined = no cannot be).

## 2. btm, btAbilities, qvcalc, worstErrors, countsToBinomial (fuzz1351-regression-btm)

- Factors (regression.json): the contests' axes na (a missing outcome), constant (player1 always wins), single (one
  contest), smallN (2 to 5 contests) and those of the player covariate x (scaleHuge, scaleTiny, pow2, offset, outlier;
  forbidden with the models without x in the spec); outcome, player1 and player2 required (their absence an error
  level). btAbilities, qvcalc and worstErrors have the axes of the fit they take; countsToBinomial constant, single,
  smallN. The experiment fits BTm (extra factor model: ~ .., ~ .. + home, ~ x[..], ~ x[..] + (1 | ..) at tol 1e-10
  as oracle/bradleyterry.R) and records BTabilities, qvcalc and worstErrors of each fit as cases of their own.
- First run: R's factors had all the players as levels, rStats.js's default levels are the players of the contests
  (its TSDoc): 40 kinds of "coefficients length 2 vs R 4". The experiment now gives R the played players, sorted, when
  levels are not given (and x of those players).
- Seeds 1351501-03: 253 cases; kinds (before the KNOWN) 11 / 7 / 5.
  - Saturation (probe check1351-p3s-btmsat1): BTm warns "Player ability saturated - equivalent to fitting separate
    abilities." in place of "Ability modelled by predictors but no random effects" when the covariates are at least the
    players of the contests less one (2 players and x; 3 players and x + z; not 3 players and x), also with (1 | ..),
    where it reports sigma 0.1 and the glm's coefficients. rStats.js had no such rule: the other warning, and a PQL fit
    with sigma 0.1027 for two players. Fixed (src/models/bradleyterry.ts): the warning, and with random effects the glm
    with sigma NaN (R's 0.1 is not a fit: NEW-btm-1).
  - qvcalc: Gauss-Newton on log q could not reach a quasi variance at or below 0: case 73 (four players, one pair with
    a missing outcome) stalled with q1 = 9e-12 and a sum of squares 0.0615 where qvcalc's 0.0994 gives 0.0581; others
    reached relative errors 1e-5 where qvcalc's (with a negative quasi variance, quasiSE NaN) are 3e-11. Fixed: after
    the log scale, Levenberg-Marquardt on q itself (in units of the largest, so that the scale 1e-300 of
    qccbt118Edge's test does not enter the Jacobian) over q_i + q_j > 0, a step taken only where the sum of squares
    falls. The first attempt (q from the start, unscaled) did not converge on fits with variances 1e-2 to 1e10, and
    the second (scaled per element by the log solution) did not move from the stall; the third (q in one common unit,
    from the log solution) reaches qvcalc's. TSDoc of qvcalc and QvcalcResult.quasiSE.
  - KNOWN: D0104 (separation: rStats.js warns, coefficients where each stopped; BTabilities' variances 0 in R and NaN
    here; R's BTabilities fails on them), D0104's kind where both fits stop at the iteration limit (home and cauchit,
    2 contests), NEW-btm-1 (saturated random fits: sigma 0.1, BTabilities with it, R fails where x is far from 1 or in
    qvcalc), NEW-btm-2 (countsToBinomial of one player: R stops "r > n and repeats.allowed=FALSE"), NEW-btm-3 (x around
    1e-292: R's se Inf; x around 1e+-300: R's BTabilities fails; x around 1e8: qvcalc's contrasts cancel), NEW-btm-5
    (qvcalc of the abilities of one covariate, a covariance of rank 1: R stops), NEW-btm-6 (levels given with players
    without contests: BTabilities' variance 0 in R, NaN here), D0786 (qvcalc's optimiser short, 1.5e-6).
- Seed 1351504 added: 319 cases; its new kinds outside KNOWN: 0.
- Regression tests test/check1351Fixes-p3s.test.ts (check1351-p3s-fixes2.{R,txt}). Existing tests of the BTm functions
  (bradleyterry, qccbt118Edge, resultWarnings134b, fuzz135-models) pass.

## 3. free1way, its summary and confint, rfree1way (fuzz1351-tests-htestA2fw), unfinished

- The first R run sat over 10 minutes on one row (k = 3, 60 values, MPL_Jeffreys 0.5, weights, exact): a probe with
  setTimeLimit showed MPL_Jeffreys alone past 30 s on 60 distinct values (an exact distribution with weights took 0.2 s).
  The experiment now gives MPL_Jeffreys rows 3 to 6 values per group and every free1way fit a 60 s limit. R about 25 min.
- rStats.js ran out of memory (vitest worker SIGABRT) on case 118: exact with a weight of 1e8 expanded the sample to
  1e8 values. Fixed: the total weight above 60 also gives "cannot compute exact permutation distribution in free1way"
  (as R's warning there). The largeN fits took 20 s each in rStats.js; the test shares one fit per data and options.
- 500 cases, 33 kinds before the KNOWN (17 / 9 / 5 by seed). Sorted: the permutation intervals (D0942: at R's upper
  limit 3.746 of case 266 rStats.js's Perm Z is -1.11). The rest listed in the report; the test is it.skip.
- fn-map.json: summary.free1way, confint.free1way (with free1way) and rfree1way's alloc_ratio and strata_ratio.
