# W1 numerics (1.47.0): the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from dd0b8ce94. Scratch TypeScript runs with
`experiments/w147/w1num/run.sh <file.mts>` (esbuild bundle into $TMPDIR, Node 24). High-precision references with
`uv run --with mpmath python3 -I <file.py>` (mpmath only; no R source).

## 1. glmConfint with the prior weights scaled by s (2026-12-18)

- Reproduced (c1-confint.mts, the 9-row poisson of experiments/w147/w1/01-batch section 6): s = 1 fine; s = 1e-10
  lower [-113.5, NaN], upper [NaN, 15.49]; s = 1e100, 1e300, 1e-300 all NaN. R errors for 1e-10 and 1e100.
- Analysis: the deviance of every fit is s times that of the weights / s, the estimated dispersion too (signed root
  unchanged, so Gamma and quasi limits are invariant); a fixed dispersion of 1 makes the signed root sqrt(s) times
  that of weights / s. For s = 1e100 the cutoff needs a deviance change of 3.84 next to a deviance of 1.5e100 (no
  resolution): in units of the normalised profile the cutoff is 1.96e-50, below #179's C0 = 2^-9, so the
  interpolated inverse profile (the existing small-level path) gives the limits (= the estimate to double precision).
- Fix: weightExponent (even m, the largest weight in [1, 4), only where it is outside 2^+-20 so that ordinary fits
  are computed as before, m bounded to keep the smallest weight normal); the profile with the weights 2^-m w; the
  cutoffs times 2^(-m/2) under a fixed dispersion (exact), tiny path when the scaled cutoff is below C0.
- s = 1e-10 then: the cutoff in normalised units is 2.6e5 (deviance change 6.6e10; the intercept's limit near
  -8.7e8, the slope's near 1e8). c1-profile.mts: past an intercept of about -100 the restricted fits fail or
  "converge" to points that are no maximum (fitted means 1e-44 .. 1e10: rows of tiny weight and huge working response
  cancel in the Householder step, as in R's dqrdc2-based fit), deviances jump (3.7e10, 5147, 1.3e11 at -116, -116.7,
  -117), and uniroot ended at a jump: -116.7.
- Tried: a score check of every accepted fit (|sum W r x| / sum |W r x|, then the Newton decrement / |D|) to reject
  such fits. Measured on the 13 glmConfint test files: thousands of accepted fits with relative score ~1 and huge
  Newton decrements (separated binomial fits, flat profiles) in passing tests: not usable as a general criterion.
- Tried: re-evaluating z at the root (|z(root) - c| <= 1e-6 |c|). In the same tests 36 accepted roots fail it
  (fuzz135-models, degenerate134-models: separated cauchit/cloglog/binomial, exact fits with se 1e-17, z(root) = 0 or
  far from c; zStat depends on the start of the last fit so a far-out root is path-dependent). Those are compared with
  R (zl/zu to 1e-3) or listed as known; changing them was out of scope. Kept the check only where zScale > 0 (weights
  below 2^-20 under a fixed dispersion: the new regime, which gave garbage or NaN before).
  FINDING for the maintainer: those 36 roots are not roots of the profile (z(root) off the cutoff by 1e-6 .. 100%).
- Closed forms (c1-closed.py/.txt, mpmath 1300 digits) for intercept-only fits: poisson y = 1..4,
  20 s (e^t - 1 - t) = c^2; binomial y = 0,1,0,1, +-2 acosh(exp(c^2 / 8s)). Results (c1-closed.mts): poisson 1e100,
  1e300 = log 2.5 to 2 ulp; 1e7 to 1.7e-14 (tiny path, 1e-10 of the offset); 1e-10 upper 22.29226159558821 (exact to
  the last digit), lower NaN (true -1.92e9: exp(b) = 0); 1e-300 upper 690.0419385522117 exact, lower NaN (-1.9e299).
  binomial 1e100: +-1.95996398430e-50 vs 1.95996398454e-50 (1.2e-10, tiny path). Gamma: unchanged for s = 1e-300 ..
  1e300 (last bits). 9-row poisson 1e100: lower = upper = the converged estimate; 1e-10: all NaN (were -116.7 etc.).
  Rao: the same (c1-rao.mts). quasipoisson invariant.
- Tests: test/glmConfint.test.ts (3 cases). Related test files pass (13 files). Differences D1495 (r-fails).

## 2. nls and geeglm: the rows of weight 0 (D1447, D1448)

- R probe 02-zero-weights.R (nls default/port/plinear, na.exclude/omit; geeglm gaussian and poisson): R's nls keeps
  the row of weight 0 in residuals() and fitted() (its fitted value at x), weights() has the 0, nobs 9 and df 6 without
  it, summary's residuals and pearson residuals are weighted (0 there). geepack: fitted, linear.predictors, response and
  working residuals at the row; its default residuals are Pearson, 0 at weight 0. (A first probe with an exponential
  model did not converge in R; switched to a + b x^c.)
- nls: residuals, fitted, y, weights and rows now per row of the model frame (weight 0 included: evaluated at the
  estimates, .lin times the basis for plinear, NaN if the expression throws); nobs and dfResidual unchanged (positive
  rows). The profile (nlsConfint) works on the rows of positive weight (estimationRows); nlsAnova compares rows and
  weights as before. ZERO_WEIGHT_ROWS kept for dataUsage ("zeroWeight"); its padding branch in naResid no longer
  applies to nls.
- geeglm: the rows of weight 0 get mu, eta, y - mu and Pearson 0 (x through the same powers of 2 and centring as the
  fitted columns). Matches geepack to 1e-15.
- Tests: naaction143review (the nls case updated from NaN to R's values; new geeglm and nls cases). 29 nls/gee test
  files pass. D1447 and D1448 rewritten, classification matched.

## 3. aovEz: factor names that are not syntactic (`__proto__`)

- Reproduced (c3-proto.mts): with a between factor `__proto__` (an own column, Object.create(null) data) aovEz
  failed with "invalid formula: unexpected '_'" (the formula parser takes syntactic names only); the bdata assignment
  `bdata[b] = ...` set the prototype instead of a column.
- R probe 03-aovez-names.R: afex accepts `__proto__`, "my grp", "_g", "1g", "g-h" and backquotes them in the row
  names (`` `__proto__` ``, "`__proto__`:t"); the F and p are those of the syntactic name.
- Fix: factorAliases: a name that is not syntactic (formulaExpr's NAME, R's reserved words) gets an alias `.f1`,
  `.f2`, ... (none of the factors' names) in the between data, the within cells, the formulas, contrasts and levels;
  the term labels are displayed back in R's backquotes (backquote and backslash escaped). Data frames built with
  Object.fromEntries (own properties, `__proto__` safe). `observed` given by a factor's name is compared with its
  displayed name. Syntactic names: no change (the same labels).
- Tests: test/aovEz.test.ts (names __proto__, space, _, digit, -; between only; a within factor "time point"):
  tables equal to the syntactic name's, row names as afex's. 14 aovEz test files pass.

## 4. D1364: an error ratio that is not positive (mcreg)

- The fixture's cases with error.ratio -1 / 0 use mcr's default method PaBa (and the bootstrap): both ignored the ratio;
  D1364's text ("both return Deming fits") did not describe them. mcreg already stopped for Deming and WDeming.
- R probe 04-error-ratio.R: mcr stops for Deming, WDeming and LinReg ("error.ratio > 0 is not TRUE"; -1 fails the
  check >= 0 first) and ignores the ratio for PaBa.
- Fix: a given errorRatio that is not positive and finite (NaN, null included) is an error with every method.
  The agree fuzz test's KNOWN reason rewritten (the cases: R's value, rStats.js's error). test/mcreg.test.ts: every
  method. D1364 rewritten (design-choice, D0401's rule).

## 5. The "rStats.js's limitation" differences

### D1000 (lmer, a response nearly fitted by the random effects)
- Already fitted since 1.35.1 (check1351Fixes-emmixed: theta in (1800, 1850)); degenerate134b still listed lmer.near
  as "rStats.js's minimiser fails". Without the KNOWN entry: theta 1825.66349 vs R 1825.66787, no warnings vs R's
  two convergence warnings. c5-near.mts: the REML criterion at ours -28.56107810861318, at R's -28.561078108593506
  (ours 2e-11 lower: R stopped short). KNOWN reason and D1000 rewritten (r-inaccurate).

### D1095 (lmer, a random slope on a constant near 4e-306)
- The model is not identified (a random slope on a constant column repeats the random intercept). R probe
  05-const-slope.R: lme4 returns ridge points with "unable to evaluate scaled gradient" and "Hessian is numerically
  singular" (x = 1: REML 19.908997; x = 2^-1000 and 4e-306: 19.909008; the intercept-only model 19.908999).
- Found on the way (c5-tiny2.mts): with a random-effects column of 2^-1000 (θ minimised on Z rescaled) the solution at
  θ̂ was computed in the data's units, where Z'Z underflows next to θ² of 1e600: the REML criterion 19.56 for 19.909
  (constant x), the ML deviance 71.13 for 19.80; with a varying x 19.90277 for 19.90467; the slope's SD Infinity and
  its correlation 0 for -1 (c5-tiny3.mts). Fixed: where a Z column is beyond 2^±500, profiledDeviance at θ̂ on Z
  rescaled (zColumnsScaled, shared with the minimiser), b scaled back; varCorr from the rows' norms. Ordinary fits:
  unchanged (the same code path). 45 lmer/mixed test files pass.
- The constant 4e-306 case still stops with the overflow error (θ of the ridge point near 2^1015, squares overflow in
  the data's units where lmerTest, confint and predict work); a varying x near 4e-306 is fitted; a column near 1e300
  is still the error (the data-unit check). D1095 and the KNOWN reason rewritten; test/lmerEdgeScale.test.ts.

### D1102 (glmer on a few binary rows)
- c5-glmer.mts on the mixed fixture's smallN binomial glmer cases (104, 98 fit): the 6 failures ("did not converge");
  c5-sep.mts: glm on their fixed part (with and without S) warns "the data may be separated" with coefficients near
  ±20 in every one; the emmeans-new fixture's 8 glmer smallN cases: 4 fail, all separated likewise. There is no
  finite maximum; lme4 returns its stopping point. Not a limitation of the minimiser: D1102 rewritten
  (design-choice) and the KNOWN reasons (mixed-post, fuzzMixedNew, emmeans-new). The bootstrap replicates' refits
  were not checked one by one (stated in REFIT_FAILS). Not changed: the error message.

### D1110 (emmeans, a covariate at 1e8 + x)
- Not fixed: the grid's covariance comes from each model as an explicit matrix (vcov), and l'Vl cancels (1e16 times
  the variances); a fix needs the models to hand emmeans their covariance in a centred basis (or the R factor), for
  every model type. The entry already states it precisely (R loses digits there too); left as it is.

### D1120 (pmvt in two dimensions)
- New bivariateT in mvtProbabilityN (finite df, k = 2, |rho| < 1): E[Phi2(aS, bS; rho)] over t = log S by dqagse
  (epsrel 1e-13) on the range where the density of log S is within e^-745 of its peak, divided by the quadrature of
  the density alone (no constant; its terms of size nu log nu cancel). Applies to pmvt, qmvt and emmeans's mvt
  adjustment in two dimensions (mvtnorm computes those exactly too).
- mpmath references c5-bvt.py (orthants by Sheppard's integral, the outer integral on log S): every case agrees to
  1e-16 .. 5e-9 (negative rho: pbvnorm's absolute 1e-24). R (06-pmvt.R) is off: 3.9397688e-11 for 3.9397709e-11,
  2.29e-16 for 2.19e-16 (rho -0.8), and 1e-13 .. 6e-12 relative with df 1e5 .. 1e6 (five fuzz cases now flagged:
  a new KNOWN reason in fuzzDistributionsMisc, D1120 rewritten r-inaccurate; D1119's rStats.js value updated).
- Found: pmvt's TSDoc example said "≈ 0.8807"; the value is 0.872810465108267 (R 0.87281046510826743, a Monte Carlo
  check 0.87278 ± 0.00017): the example corrected.
- The lattice rule with maxpts 64..100 is no longer used in two dimensions; the old KNOWN (D1120) removed.

## 6. Older numerical items

### (a) sqrt(variance()) outside sd()
- grep: Math.sqrt(variance( in mediationProcedures (twoValues), moderation (simSlopes), polycor (two), effectSize,
  tostExtra, tTOST (two), rocTest; svyglm's is a family variance function. polycor 146, effectSize, tTOST work on data
  scaled by scaleToUnit already; polycor 671 on codes 1..k; rocTest on differences of AUCs; tostExtra on scaled
  bootstrap estimates: none can overflow. mediationProcedures and moderation take the raw moderator: replaced by
  standardDeviation (the same bits where the variance is normal). Tried a test with W near 1e200: simSlopes stops
  first with "the model's coefficient covariance is out of the double range" (the X:W coefficient's variance is
  subnormal there), so the overflow cannot be reached through the public functions; no test added, the change is
  for robustness only (no user-visible change: no CHANGELOG line).

### (b) gamma for |x| > 33
- Measured first (c6-gamma.py: mpmath at 50 digits on 616 doubles; c6-gamma.mts): already within 2 ulp for x > 33
  (since 1.35.1's double-double exponent; the "1e-14" of the plan is the state before it) and within 4 ulp for x < -33.
- stirf now wholly in double-double (ddExp of the exponent, a double-double sqrt(2 pi n), ddMul) and the reflection
  pi / (q |sin pi z| Gamma(q)) in double-double: x > 33: 409 of 410 exact, 1 at 1 ulp; x < -33: at most 2 ulp
  (sinpi's own rounding). Cost: 1.3 us a call (ddExp's series). Tests: test/special.test.ts (13 points, 1 or 2 ulp).

### (c) Bessel functions at large orders
- Timings (c6-bessel.mts, c6-bessel2.mts): I and K fast everywhere; J and Y slow (time ∝ nu) just below the turning
  point where the results are out of range (besselY(0.9e8, 1e8) 2.1 s, besselJ 0.5 s; nu 1e6: 21 ms, 5 ms) and
  above it where x - nu is large (the continued fraction: x = 2e6, nu = 1e6: 168 ms; x = 1e7: 1.5 s; documented in
  besselJ's TSDoc).
- Fixed the first: largeOrder decides below the turning point with Kapteyn's inequality J <= exp(-v (a - tanh a))
  (J = 0 when that exponent exceeds 746) and Debye's leading term for Y (log > 711 and v a^3 > 1000): those cases now
  take microseconds. c6-bessel3.mts: the same output before and after at 28 points around the switch (nu 1500 to 1e6,
  v (a - tanh a) from 700 to 800, J, Y and the reflected orders).
- Not done: the oscillatory region x > nu at large nu (would need Debye's expansion with the phase nu (tan b - b) in
  double-double and an Airy-type expansion near the turning point; documented, R-like results already) and values
  just below the turning point that are representable (besselY(0.9997e8, 1e8): 2.1 s, a recurrence of nu steps).
  besselY's TSDoc updated.

### (d) the exact Wilcoxon distribution with m = n >= 510
- Ours (c6-wilcox.mts): m = n = 600 is a RangeError from s = 150438 on (about 4.9 sd below the centre) at once;
  m = n = 500 and 510 work (0.4 to 0.8 s).
- R probe 07-wilcox600.R: pwilcox(170000, 600, 600) is NaN with "NaNs produced" after 343 s (R 4.6.2, the container
  at 1.2 GB); the probe was stopped during the second call. R does not fall back either (wilcox.test uses the normal
  approximation by default for n >= 50, as wilcoxTest does).
- Not changed: a stable algorithm near the centre was not found in the time (Harding's passes amplify the rounding
  above each pass's centre; the q-Pascal recurrence needs m times the range in memory, 0.9 GB here; FFT of the
  generating function loses the relative accuracy of the smaller entries; exact BigInt or modular passes are 1e8 to
  4e9 operations). The RangeError (with wilcoxTest's "use exact: false") is kept; D0208 now records R's NaN.

## 7. The model matrix of a factor with 300 levels on 3000 rows

- c7-mm.mts: modelMatrix itself 29 ms; lm("y ~ f + x") 5.0 s. CPU profile: the double-double Householder QR
  (ddLeastSquaresMulti) 80% (its reflect 56%, ddMul 19%, the garbage collector 15%), the double QR (linpackQR) 6%.
  The intercept's reflection fills every column in, so the indicator columns' sparsity cannot be used without
  another pivot order (other results).
- First try: the kernels as functions writing module-level variables (no arrays): slower (7.3 s).
- Then: the columns held as Float64Array high and low parts and the loops of the dot product and the update written
  out with the operations of ddMul, ddAdd and ddSub in the same order (the non-finite branches as there): 2.84 s.
  c7-same.mts hashes the coefficients, residuals, effects and anova tables of 10 fits (300 levels; a covariate of
  1e8 + x, 1e-150 x, 1e150 x, 1e12 + x; weights; interactions): the same hash before and after (bit-identical).
  With double-double switched off (RSTATS_PRECISION=double) the old code runs unchanged.

## The whole suite (Node 24, at e6752ec50)

- 1149 files, 13502 tests, 611 s: 2 failed. differences.test (D1495 unreviewed): set reviewed (b29928d92), the file
  passes. warningInventory.test (WA6): experiments/w147/a/warning-catalog-supplement.json points at
  src/models/glmnet.ts line 1156 for FEW_IN_CLASS, now line 1160 since the glmnet fix 7aa4911e6 of the base
  (dd0b8ce94), not this branch: left for the maintainer (a one-line ledger correction).
