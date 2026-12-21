# The 102 functions silent near the ends of the range (session 68, 2026-12-10)

The audit of invariance of 1.40.2 (test/helpers/metamorphic.ts, experiments/edgeall-log.md) listed 102 functions that
gave a NaN or a wrong number without an error when the data were scaled to near 2^±1000
(experiments/edgeall-scale-silent.txt). This is the survey before any fix (the user's decision, 2026-12-10): each
function is put in one of
- F: a false alarm of the audit (an option in the units of the data that the audit leaves unscaled; an absolute
  tolerance or step by design, as R's),
- O: the true answer itself leaves the range of doubles (NaN or 0 where Infinity or an underflow is honest),
- W: a real error: a number that is representable (or scale-free: a ratio, a correlation, a df, a p value) comes out
  wrong or NaN without an error.
W is then checked against R. No code of src/ is changed in this survey.

How a case is reproduced: the findings of the earlier runs (the audit's JSONL, kept in the session's scratch) give the
case's index; the case is taken out of the fixture into a FUZZ_CASES_FILE and its test file run with
FUZZ_METAMORPHIC_KIND=scale (one file at a time, 600 s). Causes are found with small probes calling src/ directly.

## 1. G12 and G13 (options in absolute units), in time order

- ewma (qcc): `std.dev` 1.872 is in the units of the data but not scaled by the audit (only `center` is): at 2^-600
  the data are 1e-173 and no point is beyond the limits. **F**.
- mqcc: `cov` (the covariance of the process) unscaled, as ewma's std.dev. **F**.
- t_TOST: the bounds (`eqb` 0.5, raw) are absolute. **F** (the translation check already leaves it out).
- wilcox_TOST: the bounds -1 and 0.5 absolute. **F**.
- hessian (numDeriv, Richardson): the function is fixed, the point x scaled by 2^600; the steps (`d`, `zero.tol` 0.5)
  are relative or absolute by design and the function's values overflow there. jacobian (`simple`, `eps` 1e-10
  absolute): x + 1e-10 rounds to x at 1e180. **F** (numerical differentiation of a fixed function is not scale
  covariant, in R neither).
- nlm: `gradtol`, `steptol`, `typsize`, `fscale` are absolute; at 2^-600 the gradient is below gradtol at the start
  (code 1). **F**.
- bal.tab: the standardised difference of x1 changes between the scales 2^-12 and 2^-16 (not near 2^-600): cobalt's
  absolute threshold, an SD below sqrt(eps) in the covariate's own units is replaced by the whole sample's
  (src/causal/balance.ts:223, commented as R's; the propensity fit is exact at every scale). **F**.
- rma.mv (tests-metamv): yi and vi are not data keys of the audit; only the moderator xm in `data` is scaled, so the
  slope goes as s^-1 and, with yi near 1e149, leaves the range at 2^-600; its zval (Inf/Inf) is NaN. **O** (the ratio
  is representable, its parts are not).
- predict.rma.mv, confint.rma.mv (tests-Cmvpost): `data` holds yi, vi and xm, and the audit scales vi as s, not s^2,
  and leaves `newmods` unscaled: a different model at each scale; the moderate-scale rule was a coincidence (all yi
  equal). With vi scaled by s^2 (probe p3) the prediction is exact at 2^600. **F**. A side note, not a finding of the
  audit: on that coincidental model (yi all 3.7e29, vi 2.8e-121, tau2 from rounding noise 6e21) predict with
  `robust` gave 1.556 yi while the fit's own beta gives yi exactly: the robust refit is ill conditioned there.

## 2. What the findings say before any rerun (time series, log links)

- Kalman (KalmanLike, KalmanRun, KalmanSmooth): `mod`'s h, V, P, Pn and a are in the units of the data (variances
  and states) but not data keys of the audit, so a different model at each scale. **F**; KalmanRun's s^2 numbers at
  +600 (expected Infinity, got NaN): **O**.
- BoxCox (lambda given), ets, stlm, auto.arima and Arima with `lambda` (0.5, 2, "auto"): (x^λ - 1)/λ is not scale
  covariant (the -1/λ term; Guerrero's λ is scale free, the transform is not). At 2^-600 the transformed data are
  -1/λ plus nothing, so sigma2 is 0 or -0.5 appears: **F** (as R's).
- predict.Arima with `sigma2` 2 given: an absolute variance. **F**. convolve at +600: **O**. tsdiag at +600 (the
  standardised residuals 0, the acf NaN: the variance overflows): **O** (the ratio representable, its parts not).
- The log-link fits (emmeans on a poisson glm, geeglm, step and coeftest on a poisson glm): the intercept sticks at
  -27.302585 = log(0.1) - 25. Probe p4: glm(poisson) on y·2^-100 runs its 25 iterations from mustart = y + 0.1,
  each lowering eta by about 1, and stops **with the warning** "glm.fit: algorithm did not converge" (the audit drops
  warnings). Not silent. R (rstats-oracle 4.6.2, same data): stops at iteration 22 at -24.30 with converged TRUE and
  no warning (its criterion |dev - devold| / (|dev| + 0.1) has an absolute 0.1, met once the deviance is tiny):
  R is silently wrong there, rStats.js warns. **F (warned)**; geeglm to be checked for its warning.
- geeglm (probe p5): at y·2^-600 it warns "glm.fit: algorithm did not converge" and "geeglm did not converge in 200
  iterations" (-227.3 = log(0.1) - 25 - 200). **F (warned)**.

## 3. Reruns with the data's ends nearer (FUZZ_METAMORPHIC_LIMIT 500 and 250)

The audit takes the data's largest to near 2^1000 and smallest to near 2^-1000, where any sum of squares overflows or
underflows. To tell that (O) from other causes, the 486 cases with a silent finding (41 experiments) were rerun with
the ends at 2^±500 (squares in the range) and 2^±250 (fourth powers in the range): a new option of the audit,
`FUZZ_METAMORPHIC_LIMIT` (test/helpers/metamorphic.ts; the default 1000 is the old run). A finding whose exponent is
beyond ±600 there belongs to a case whose base data are already near 1e±300 (the 1.35.1 axis): the base answer is
the doubtful one, and those were compared with R in 1.35.1; they are set aside.

Silent at 2^±1000 only (fine at 2^±250, so a sum of squares or a higher power leaving the range): **O** for
regrid, simulate.lmer, summary/anova.glmerMod, contest, confint.lmer, summary.princomp, cancor, cmdscale, sammon,
isoMDS, cv.glmnet, predict.glmnet, scale_test, confint/summary/vcov.polr, summary/vcov.rlm, tobit, loess,
predict.loess, anova.loess, ppr, predict.ppr, interpSpline, polySpline, predict.spline, Anova, eta/omega/epsilon_squared,
lm.influence, influence.measures, glm.dfbetas, extractAIC, stepAIC, rma.mv, confint.rma.mv, arima, predict.Arima,
arima0, tsdiag, findfrequency, forecast.stlm, convolve, se.contrast (auto.arima and stlm are F by their lambda; spline by its
unscaled xmin; the geeglm three are Fw).

Still silent at 2^±250 with moderate base data, and not explained above:
- coxme, predict.coxme, anova.coxme (probes p6 to p8, coxme1.R): **W**. Not the covariate (its scale n / mean|x - x̄|
  is scale free; x alone scaled by 2^-40 gives the same fit) but the **time**: at time·2^-22 (times near 1e-8) the
  null log-likelihood itself changes (-6.068 to -6.916). src/models/tiedTimes.ts `mergeTiedTimes` merges times whose
  gap is below sqrt(eps) absolutely or relative to the mean time, as R's survival (aeqSurv, timefix): R's coxph and
  survfit give the same -6.916 and 5 distinct event times there (so coxph is right to do it; times 1e-9 apart near 1
  merge in R too). But **R's coxme does not**: the same data at time·2^-24, 2^-40, 2^-245 give R's base fit (variance
  67.5, IPL -3.717) unchanged, while rStats.js's coxme goes from IPL -3.701 to -7.460 without a warning. So rStats.js's
  coxme differs from R's on times below about 1e-7 (a time measured in years for events seconds apart, for one).
- The cases still silent at 2^±250 were then narrowed to those whose base data lie within 2^±250 (the others are the
  1.35.1 axis near 1e±300: vcovAdj's case 29 had x near 5.7e294). Among them: drop1, add1, step, glm.influence,
  glm.dfbeta, glm.influence.measures, coeftest, the emmeans rates and joint_tests case 35 are all poisson fits (the
  warned non-convergence above); rlm's `init` is in absolute units; the nls self-start functions evaluate the model at
  fixed parameters p with x scaled (Asym 10 is a saturated value, not a covariant one); forecast.Arima's "seasonal"
  fit has lambda 0.5; Kalman, BoxCox, ets, Arima as in section 2. All **F**.
- summary.tobit (probe p9): **W**. The fit itself is exact at every scale, but the z of the row Log(scale) stays at
  -7.446 (p 9.6e-14) for any scale beyond 2^±30. src/models/tobit.ts fits y / 2^e when the largest |y| is beyond
  2^±30 (survreg's iterations fail near 1e-150) and `unscale` takes the result back with "z and p unchanged"; for the
  coefficients that holds, but Log(scale)'s value gains log s while its se does not change, so its z (value / se) and
  p change too. So a tobit on y above about 1e9 (money, counts of cells) or below 1e-9 reports a wrong z and p for
  Log(scale) (the coefficients' rows are right). Fix: recompute that row's z and p after unscaling.
- alias: values below 1e-12 in absolute value are set to 0 (src/models/aovTables.ts:586); R's alias gives 0 for a
  complete alias of 1e-14 too (probe 4). **F**.
- backSpline: the audit scales a spline object's knots but not its values and derivatives, an inconsistent spline.
  **F**. spline (interp): `xmin` 3.5 unscaled. **F**.
- summary.emmGrid on the probit fit (probe p10): the base data are separated (coefficients NaN, R's warning); counts
  times 2^60 or more give "non-finite coefficients at iteration 1" and "algorithm did not converge". **Fw**.
- joint_tests on lm(y ~ A * B + x) (probe p11): its "(confounded)" rows change already at 2^20 in rStats.js; in R
  (probe 3) the same data give errors from solve() at 2^20, a false nesting and an error at 2^40: a degenerate design
  (6 rows), unstable in R too. **F** (with the poisson cases Fw).
- summary.tobit in R (probe 2): R's survreg gives no summary from 2^±31 ("This model has zero rank"), so there is no
  R value to compare; rStats.js's estimates are right there and only Log(scale)'s z and p are wrong (on the side where
  the response is divided internally: at 2^31 z -7.446 for 172.3).

## 4. Result

All 102 classified in experiments/scalesilent-classes.txt (checked against edgeall-scale-silent.txt by a diff):
30 F, 18 Fw (warned), 50 O, 4 W.

W (real errors of rStats.js, both reachable with ordinary data):
1. coxme, predict.coxme, anova.coxme: times below about 1e-7 (or close times whose gap is below 1.5e-8) are merged as
   ties by the absolute sqrt(eps) of mergeTiedTimes, which is right for coxph and survfit (R's survival does the same)
   but R's coxme does not merge: the fit changes without a warning. Fix candidate: coxme without the absolute part of
   the merge (R's coxme keeps times apart; whether it merges relatively close times is to be checked in R first).
2. summary.tobit: Log(scale)'s z and p after the internal rescaling (largest |y| beyond 2^30, about 1.07e9). Fix:
   z = value / se and its p recomputed in unscale (src/models/tobit.ts).

O (50): a sum of squares or a higher power leaves the range only when the data are near 1e±300; R mostly the same
(not checked one by one). If wanted, the remedy is the one rStats.js already uses in places (divide by a power of 2
near the data's size and scale back exactly) or a clear error, as the 43 functions that already stop.

F and Fw (48): nothing to fix in rStats.js. The audit itself could learn: vi and other variances in `data` (s^2),
std.dev, cov, sigma2, xmin, init, newmods, Kalman's mod, spline objects' coefficients, and dropping warned results.
R is silently wrong where rStats.js warns for the poisson fits (glm stops at -24.30 with converged TRUE).

## 5. The two W fixed (the user's decision, 2026-12-10)

- coxme: before changing it, R's handling of close times (scalesilent-probe5-coxme-ties.R): right-censored, a time
  4 ulp, 1e-9 or 1e-6 above a tied one is a distinct time in R's coxme (coxph merges all three), and the times times
  1e-9 give the unscaled fit; (start, stop], a start 4 ulp or 1e-9 below another subject's stop is apart from it too,
  and the times times 2^-40 give the same fit. A first try of the (start, stop] probe passed the data through
  jsonlite with 15 digits, and R's null log-likelihood differed from rStats.js's by 0.06: the printed data were not
  the same doubles (sums of tenths, 0.30000000000000004); with the data written once and read by both (part 2) they
  agree. A copy of src/ without the merge gave R's null log-likelihoods in all four variants. Fixed: coxme takes the
  times as given (src/models/coxme.ts, the merge and its import removed; the TSDoc says so). Its integrated
  log-likelihoods are R's or higher (R's inner iterations stop earlier, as D1404).
- tobit: `unscale` recomputes Log(scale)'s z (value / se) and p (2 pnorm(-|z|)), as survreg's own scaling already did
  (survreg.ts). At y·2^31 z is 172.3 (25.2486 / 0.1465) for -7.446 before.
- Tests: test/scalesilent.test.ts (coxme's times scaled by 2^±40 and 2^-24, R's null log-likelihoods of the four
  (start, stop] variants; tobit's Log(scale) z beyond 2^30 and the coefficients' rows). All three fail on the old
  code. The 19 test files that use coxme or tobit pass (333 tests).

## 6. The audit taught its false alarms (session 69, 2026-12-10; the user's decision "2-3")

test/helpers/metamorphic.ts now handles the false alarms of sections 1 to 4 (its head says how):
- options in the units of the data: `std.dev`, `eqb`, `low_eqbound`, `high_eqbound` (not with eqbound_type "SMD") as
  widths; `xmin`, `xmax`, `newmods` as locations; `sigma2` and `cov` (a matrix object too) scaled by the square of the
  scale and not moved (VARIANCE_OPTS);
- variances in the data (`vi`, `variance(s)`): scaled by the square, not moved (VARIANCE_DATA, NOT_MOVED);
- input keys `fitted`, `forecast` and `test` are data (accuracy's y was scaled without its fitted values: a new false
  alarm found while checking, accuracy's residual ACF1 "wrong" at 2^±250);
- a case with `init` or `start`, or a Box-Cox lambda other than 0 and 1 (also forecast.Arima's "seasonal" fit), is not
  scaled (scaleSkip); hessian, jacobian, nlm, alias, bal.tab, the self-start models, backSpline and the Kalman
  functions are left out of the scale check (LEFT_OUT kind "scale");
- a scale at which a number of the input leaves the range or becomes subnormal (a variance at 2^±1200) is skipped,
  and cases whose base data are beyond 2^±900 (the 1.35.1 axis) are not scaled;
- a finding whose scaled answer gave a warning the base did not carries `warned` (Fw is no longer silent).

Checked by running the scale audit (FUZZ_METAMORPHIC_KIND=scale, N 30) before and after on the 22 experiments with an
F or Fw function: every F function of scalesilent-classes.txt is gone (ewma, mqcc, spline's xmin, rlm's init,
predict.Arima's sigma2, predict/confint.rma.mv, the lambda functions, the TOST bounds, the left-out ones); the Fw
findings carry `warned`. With FUZZ_METAMORPHIC_LIMIT=250 what remains silent is joint_tests.new's one lm case (the
confounded rows depend on the scale in R too, section 2). Silent findings left at the default limit are O (a sum of
squares near 2^±1000: lm.influence, summary.rlm, tsdiag, CV, spline (now O, its xmin scaled), drop1 and add1's lm
cases, ...), recorded as D1405.
