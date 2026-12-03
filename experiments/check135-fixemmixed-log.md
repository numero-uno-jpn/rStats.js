# check135-fixemmixed: the fixes of the emmeans and mixed-model errors (1.34.1)

The log of the fixes of BUG-emmixed-1 to 16 (briefs/check-1.35/emmixed-done.ja.md) found by experiments/fuzz135-emmixed.R,
in time order, failed attempts included. The R runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, emmeans 2.0.4,
lme4 2.0.6) with `--network none --memory 1200m`. Only the output of exported functions and the help page of
emtrends (printed with `print(help("emtrends", package = "emmeans", help_type = "text"))` from a script that passed
scripts/r-experiment-check.mjs) were looked at; no source of R or of the packages. The report is
briefs/check-1.35/fix-emmixed-done.ja.md.

## 0. The start (2026-12-03)

- Base: dev/check-1.35 at 8038340c. `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts` passed
  before any change (198 s with FUZZ_DUMP): 302 of 985 cases differ, all known.
- A checker for single cases (the test's CALLS and KNOWN bundled with esbuild, vitest aliased to a stub; in the job's
  temporary directory, not kept) printed the differences of given cases, and a second one R's annotations against
  rStats.js's.

## 1. The mixed models

- BUG-6 (lmer fails with x near 1000): reproduced with case 492 of the first run ("the minimisation of the criterion
  over theta did not converge"). The intercept and x = 1000 + N(0, 1) are nearly collinear: R_X loses about six digits
  to cancellation, and the criterion's gradient is noisy above the convergence tolerance. Fix: θ is minimised with X
  replaced by an orthonormal basis Q of its columns (Householder QR): the ML deviance depends on the column space only,
  the REML criterion shifts by the constant log det(R'R), so the minimiser is the same, for any shift or scale of the
  columns (in the end only for nearly collinear columns: section 4). The results are then computed at θ̂ with X itself. Case 492: θ 1.0889096397 (R 1.0889098, x − 1000 in
  rStats.js 1.0889096397), REML criterion 19.192340476 (R 19.19234).
  - The cases of the fuzz with x near 1000 now fit. Two of them (anova.lmerModLmerTest#647, emmeans.lmer#841) differ
    from lme4 at the flat optimum: θ 4e-5 apart (#647) or 0 against lme4's 2.8e-11 (#841). The criterion in the
    orthonormal basis is lower at rStats.js's θ (by 3.5e-11 and 2.5e-12), while the one with X itself is higher by
    9e-10 and 2.4e-9: the rounding of the ill-conditioned X. Known as D0542 (lme4 stops short on a flat criterion).
- BUG-15 (y ~ x + (x || S) stops at θ (0, 0.1165)): the grid of the REML criterion over θ showed two local minima,
  (0, 0.1165) at 119.927 and (1.032, 0.300) at 119.833. The boundary point is a local minimum of its own (the
  derivative in θ1 is positive just inside), so it is not "a point that is not a minimum".
  - First attempt: in the restarts, a removed term put back at its starting values (every element free). Did not help:
    the minimisation works on Z with its columns divided by powers of 2 (θ of x times 8 here), and from (1, 0.93) in
    those units it went back to the boundary.
  - From the start θ = (1, 1) in the units of the data (lme4's start) the local minimisation reaches lme4's minimum.
    Fix: when the minimiser has a diagonal element 0 and the columns of Z were rescaled, the minimisation is repeated
    from lme4's start and kept if lower by more than 1e-8 relative (as the restarts); a failure there leaves the
    first. The first attempt was removed (src/models/mixedMinimiser.ts is unchanged).
- BUG-13 (emmeans of an lmer fit with a dropped column): the grid's rows were in the kept columns only, so the empty
  cell had a prediction. Fix: for a rank-deficient fit (lme4's message "fixed-effect model matrix is rank deficient"),
  the emmeans model is in all the columns (the dropped ones with coefficient 0 and variance 0), the rows from the
  predictions' full model matrix (mixedFixedRows now also returns it), the null basis of X as lm's; the df functions
  take the rows in the kept columns.
- BUG-14 (glmer on separated data): reproduced with data of my own (a level of A with every response 0): probit gives
  fixed effects of −1e151 with NaN standard errors and no warning, logit and cloglog the error "pwrssUpdate did not
  converge in (maxit) iterations". Probe 1, item 2 (lme4 on such data): probit −6.30 (SE 836), logit −28.7 (SE 6.4e5,
  lme4's warnings), cloglog −33.2, logLik −14.7025 to −14.7058. Fix (partial): a warning when the fitted means are 0 or
  1 to double precision (binomial) or 0 (poisson), or a fixed effect is not finite. The fit of the probe data: logLik
  −14.7025276 (lme4 −14.7025285). Not fixed: the logit and cloglog errors (in the initial penalised IRLS), the NaN
  standard errors of the finite coefficients. No glmer case of the fuzz gets the warning.

## 2. emmeans

- BUG-1 (`regrid` ignored): buildGrid applies regrid() to the grid at its end (after `nuisance`), so emmeans, refGrid
  and jointTests average the back-transformed predictions (first by an import of regrid in emmGrid.ts, then by a hook:
  section 4). emtrends keeps its own handling of `regrid`.
  - Then most regrid cases agreed; the others had NaN standard errors for every row: BUG-8.
  - BUG-8: regrid's D of a non-estimable row was muEta(NaN) = NaN, and the NaN reached every row through the products
    of the scaled covariance. Fix: D 0 for those rows.
  - emmeans.glm#219 (Gamma, regrid = "log", R NA with df NA): a negative mean of the inverse link has no log; R makes
    the row NA (its standard error and df too). Fix: a row whose new estimate or derivative is not finite is
    non-estimable.
  - contrast.glm#263 (Gamma inverse, regrid = "response", weights "flat"): R's estimates NaN with finite standard
    errors. Probe 1, item 3: R's ref_grid(regrid = "response") is NaN in every row, and its back-transformed
    predictions (type = "response") of the three cells without data are Inf where rStats.js has 1/η (−7.04, −3.30,
    −2.21: η negative). R treats a negative η of the inverse link as Inf; rStats.js does not imitate it: NEW-fixemmixed-1.
- BUG-3 (the note "contrasts are still on the ... scale"): given with every type, after the averaging note (the fuzz:
  type link and response, R's order).
  - A contrast of a single mean (no contrasts at all, D0848) of a log or logit scale: R notes "still on the log scale"
    instead of "Results are given on the log (not the response) scale": the empty contrast grid now gets the note.
- BUG-4 (the annotation of the adjustment), in two steps:
  - First rule (from the fuzz only): each row's count (the estimable rows of its family; NaN for a non-estimable row),
    "varying" when they differ. All the fuzz's annotations agreed, but test/emmeans124.test.ts failed: with nested
    factors (families of 3 and 2 means without non-estimable rows) R says "for comparing a family of 2 estimates",
    "bonferroni method for 2 estimates", "mvt method for 1 tests": the last family's.
  - Final rule: the annotation is given when a family has more than one row (non-estimable rows included), scheffe's
    only when a family has a rank above 1; its count is the last family's estimable rows (at least 1; tukey: the means
    it compares); "varying" when there are several families and one of them has a non-estimable row or no row. Every
    annotation of the fuzz and of emmeans124 agrees.
- BUG-5 (the averaging note): the variables averaged over with more than one value (factors, and covariates given
  several values in `at`; not a factor given one level).
- BUG-7 (del.eff of a single mean): its coefficients NaN (R NA).
- BUG-10 (the column `null`): only where the back-transformed null is not 0 (or `null` given).
- BUG-11: regrid to a new scale names the back-transformed estimate "response".
- BUG-12 (flat weights): first attempt, a mean whose cells all lack data averaged equally: emmeans.glm#243,
  contrast.glm#276 and regrid#406 then differed (R NA where the mean averages over cells without data). Final: a row
  that is not averaged (no variable averaged over) is its prediction; a mean over cells without data stays NaN.
- BUG-2 (emtrends with max.degree > 1):
  - First step: one row per degree (the degrees were averaged). The linear trends then differed from R's by about
    h times the curvature: the points were not R's.
  - The help page: "the coefficients of (x − x0)^degree based on interpolating over the degree + 1 fitted values
    centered at x0 and spaced h apart". Probe 1, item 1 (a cubic model, the linear functions of each degree): for
    max.degree 4 the linear trend is the divided difference over x0 − h, x0, for max.degree 3 over x0, x0 + h; the
    quadratic over x0 − h, x0, x0 + h in both. So t = j − ⌊D/2⌋ (j = 0..D) and the trend of degree m over the m + 1
    points from j = ⌊(D − m)/2⌋ (the middle entry, the lower of two, of its column of the difference table). The
    probe's trends agree to 1e-10 (R's quartic of the cubic, 1.5e-12, is its rounding).
  - The differences are taken by the difference table at the steps actually taken: a column linear in the variable
    then has exactly its slope and higher differences exactly 0. R's trends of degrees above the model's are rounding
    noise in some cases (1e-24 with standard error 3e-23, and t ratios of that noise; emtrends#430, #458) and exactly 0
    in others: NEW-fixemmixed-2.
  - "degree" is a `by` variable after the others (R's columns: the means' variables, the by variables, degree; the
    families per degree), unless specs or by name it (test/emmeans123.test.ts: specs "~ degree | G"). With specs "~ 1"
    the column "1" stays. With nesting, the grouping factors that emmeans carries along come before degree
    (emtrends#454).
- BUG-9 (jointTests of y ~ A + B + A:x): the term's contrasts use the levels of a factor themselves (identity) where
  the term without that factor is not a term of the model (covariates keep their differences; at least one variable
  does): A:x has every slope, df1 = the number of levels of A. A first version looked the terms up in the model's own
  list and broke the multivariate terms of manova (G:rep.meas); it uses the list with them.
  - Probe 1, item 4: y ~ x + A:x (x 1, x:A 2), y ~ B + A:B (B 1, B:A 4) and y ~ A + B + A:x (A 2, B 1, A:x 3) agree.
    y ~ A:x does not: R tests A (2), x (1) and A:x (2), rStats.js A:x (3). Not settled (two experiments).
- BUG-16 (jointTests with an empty cell): each term's test is on the estimable part of the span of its contrasts
  (the combinations c'L with (c'L / scale) · n = 0 for the null basis), not only its estimable rows. joint_tests#353
  (A, A:B, A:C, A:B:C with 1 df each, note e) and joint_tests.lmer#896 agree with R's rows; R's "(confounded)" row is
  still not offered (D0843). joint_tests#350 (x near 1000): R takes A's means as estimable (3 df), rStats.js 1 df
  (D0839).

## 3. Kenward-Roger

- After the change of BUG-6, test/degenerate134b-emmeans.test.ts failed: lmer(y ~ B + (1 | g)) with two groups per
  level, the KR df of one mean 1.86 instead of 2 (R 2.000000000000001). θ was the same to 1e-15; evaluating
  kenwardRogerAt at θ ± 1e-15 gave 2, 1.86 or NaN. For one row (ℓ = 1) A1 = A2 = A in exact arithmetic and the
  formula reduces to 2 / A; its factors 1 − A2/ℓ and 1 − c2 B both vanish where A = 1. Fix: ℓ = 1 gives 2 / A2.

## 4. The whole test suite

- The first run of `npx vitest run` (besides the fuzz135 tests, which read the fixture without the environment
  variable, and test/differences.test.ts, of the database being edited) failed in three of mine:
  - test/issue09.test.ts and test/issue11.test.ts compare lmer's σ bit for bit ("leaves ... as before"): the minimisation
    in the orthonormal basis moved it by one unit in the last place. The basis is now used only when the columns are
    nearly collinear: some |R_kk| of the QR of X below 1e-2 of its column's norm (independent of the columns' units; an
    intercept with 1000 + N(0, 1) gives 1e-3). Other fits are unchanged bit for bit.
  - test/unknownOptions.test.ts: `scripts/option-keys.mjs` would have rewritten the generated key lists of
    src/models/emmeans.ts and src/plot/emmeans.ts (emtrends' keys in another order). The cause was the import of
    regrid() in emmGrid.ts (a cycle with emmeans.ts changed the order in which the type checker resolves the option
    types; checked by removing the import). The cycle is replaced by a hook: emmeans.ts sets `gridHooks.regrid` when it
    is loaded, and buildGrid calls it.

## 5. The final comparison

- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts` passes: 188 of 985 cases differ (302
  before), all known; the counts per reason in the report.
- test/fix135-emmixed.test.ts: the fixed cases against R's recorded values (fuzz cases and probe 1).
