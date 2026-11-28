# 1.22.0 (formula extension): the record of the trial and error

The clean-room evidence for how R's behaviour was found: every attempt in order, the failed ones too, with what each
showed. Nobody read the source of R or of the GPL packages; each finding comes from the documentation (the help pages)
and from the output of exported functions compared with candidate formulas written for these experiments (from the
help pages and the papers they cite). All runs: R 4.6.2 x86_64 (`rstats-oracle-amd64:4.6.2`, splines 4.6.2,
survival 3.8.12), scripts checked with `scripts/r-experiment-check.mjs`, which now allows the package splines and
lists the formula functions of stats and splines and survival's `Surv`, `survreg`, `cox.zph` and specials as
reference functions (they may only be called; the common words `scale`, `offset`, `strata`, `cluster` and `terms`
stay off the list because earlier experiments use them as variable names). Issue #572 has the summaries.

## Experiment 1: the bases of poly, scale, ns and bs, and safe prediction (2026-11-29)

`formula122-bases.R` → `formula122-bases.json`. First run refused by the checker: the string `"poly"` in
`paste0("poly", k)` (a list name) looked like a function named by a string; renamed to `"orth"`, no other change.
Data: 19 points (x from 4 to 25), new x = 2, 4, 10.5, 25, 30 (two outside the range).

1. **poly** keeps `coefs = list(alpha, norm2)` (alpha of length degree, norm2 of length degree + 2 starting 1, n) and
   `degree`; column names "1", "2", ...; raw = TRUE keeps only `degree`. Two variables (`poly(x, z, degree = 2)`)
   give the columns "1.0", "2.0", "0.1", "1.1", "0.2" (degrees of x and z), with `coefs` a list per variable.
   Errors: "'degree' must be less than number of unique points"; "missing values are not allowed in 'poly'".
2. **scale** keeps `scaled:center` and `scaled:scale` (only the one asked for with center or scale = FALSE; the
   given values when numbers are passed); a constant column gets scale 0 (values NaN), no warning.
3. **ns** with df = 3 (no intercept): interior knots at the 1/3 and 2/3 quantiles (12, 18), Boundary.knots = range,
   degree 3; df = 1: no interior knot; intercept = TRUE with df = 3: one knot at the median (15). **bs** with
   df = 3: no interior knot; df = 5: knots at 1/3 and 2/3; degree 2 with df = 4: two knots; intercept = TRUE with
   df = 4: no knot. So the number of interior knots is df − degree − intercept for bs and df − 1 − intercept for
   ns, placed at the equally spaced quantiles. With ties (1, 1, 1, 2, 2, 3, 9, 10), df = 5: knots 1.3333 and
   2.6667 = the type-7 quantiles at 1/3 and 2/3.
4. **predict on the basis** (`predict(ns(x), xnew)`): ns extrapolates beyond the boundary knots (values at x = 2 and
   30 not zero); bs warns "some 'x' values beyond boundary knots may cause ill-conditioned bases" and extrapolates
   the polynomial pieces.
5. **Safe prediction in lm and glm** (`predict(fit, newdata)`): for `poly(x, 2)` the predictions equal those of
   `poly(x, 2, raw = TRUE)` (the same column space, to 5e-14) and differ from refitting the basis on the new data
   alone (`poly2_manual`), so the fitted coefs are reused. `scale(x)`: predictions equal
   b0 + b1 (x − 15.105) / 6.118 with the fitted centre and scale (exact), not those of the new data. ns and bs: the
   fitted knots reused (bs warns for the new x outside the range). Coefficient names: "poly(x, 2)1",
   "poly(x, 2, raw = TRUE)1", "scale(x)", "ns(x, df = 3)1", "bs(x, knots = c(10, 15))1", "I(x^2)",
   "I((x - 10) * (x > 10))", "log(x)" (the call as written, R's deparse spacing).
6. **Not safe inside I():** `y ~ scale(x) + I(scale(x)^2)`: the term scale(x) uses the fitted centre and scale, but
   I(scale(x)^2) recomputes them from the new data: R's predictions equal b0 + b1 z + b2 w² with z from the fit and
   w = (x − mean(xnew)) / sd(xnew) (exact), while the safe answer (z for both) equals the poly(x, 2) predictions.
   So only a call that is itself a variable of the formula is remembered, not one nested in I(). A choice for
   the user: follow R, or make it safe (and document the difference).

## Experiment 2: transformations, I(), transformed responses, factor(), "." and offset() (2026-11-29)

`formula122-terms.R` → `formula122-terms.json` (passed the checker on the first run). 12 rows; new data of 2 rows.

1. **Term labels** are the call as R deparses it: spaces around `+`, `-` (binary), `*`, `>` and `=` of named
   arguments, after commas, none around `/` and `^`, none inside parentheses: `log(x+1)` → "log(x + 1)",
   `sqrt( z )` → "sqrt(z)", `exp(z/4)` → "exp(z/4)", `I(x*z)` → "I(x * z)", `I(x/2 + 1)`, `I(-x)`,
   `log(x, base = 2)`; numbers as R prints them (`1e3` → "1000", `0.50` → "0.5"); strings in double quotes
   (`factor(g, levels = c("c", "a", "b"))a`). A logical I() gets the level suffix: "I(x > 6)TRUE". Nested calls keep
   their label ("log(sqrt(x))", "I(log(x)^2)").
2. `x^2` without I() is the formula operator (the term x). Interactions with calls: "log(x):gb", "log(x):z".
3. **Responses:** `log(y)`, `I(y / 10)` (label "I(y/10)"), `y / 10` (label "y/10", the arithmetic is evaluated on
   the left-hand side) and `sqrt(cnt)` in glm; the model frame's first column is named by the label.
4. **Values a transformation cannot take:** `log(0)` in a predictor gives −Inf and the fit stops with
   "NA/NaN/Inf in 'x'"; `log(−1)` and `sqrt(−1)` warn "NaNs produced" and the row is dropped as missing (n = 11).
   In predict on new data, log(0) gives −Inf and log(−1) NaN (with the warning), no error.
5. **factor():** numeric levels sorted as numbers ("factor(cyl)6", "factor(cyl)8"); a character column gives the same
   fit with or without factor() (labels "factor(g)b" or "gb"); `levels =` sets the reference level; a level not
   seen in the fit: "factor factor(cyl) has new level 5".
6. **The dot** = every column of the data not used on the left-hand side: `log(y) ~ .` drops y, `I(y + x) ~ .` drops
   both y and x. `. - z`, `. + log(x)` (the call goes after the dot's terms), `.^2` and `. * g` expand as if the
   columns were written out (main effects, then the two-way terms in R's order). A variable used only inside
   offset() is **not** dropped from the dot (`cnt ~ . + offset(log(t))` with columns cnt, x, t gives terms x and t).
7. **offset():** in the formula (`offset(log(t))`) and as the argument (`offset = log(t)`) give the same fit, and
   predict on new data evaluates both on the new data (same predictions); the argument and an offset() term add
   (`offset(log(t))` with `offset = z` equals `offset(log(t)) + offset(z)`); offset() is not a coefficient; in lm,
   `offset(2 * z)` is subtracted before fitting and added back in fitted and predicted values; `cnt ~ offset(log(t))`
   fits only the intercept. predict type "response" applies the inverse link after adding the offset.

## Experiment 3: Surv() formulas in coxph, survfit, survreg and cox.zph (2026-11-29)

`formula122-surv.R` → `formula122-surv.json`. First run refused by the checker: my data frame `lu` matched the
reference function lu (Matrix); renamed `lng`, no other change. Data: survival's lung without missing ph.ecog and
inst (226 rows, 163 events), a character column grp (a, b, c in turn).

1. **Status codings:** `Surv(time, status)` with status 1/2, `Surv(time, status - 1)` (0/1) and
   `Surv(time, status == 2)` (logical) give the same fit (n 226, 163 events); named arguments `time =`, `event =`.
2. **coxph with strata():** no coefficient for the strata; term labels keep "strata(sex)"; `strata(sex, ph.ecog)`
   crosses the two; `age * strata(sex)` gives the coefficient "age:strata(sex)sex=2" (the stratum's level is
   "sex=2"). **cluster():** dropped from the term labels; the coefficients equal the fit without it, `var` is the
   robust (sandwich) variance and `naive.var` the model-based one; `cluster(inst)` in the formula equals the argument
   `cluster = inst` (same var); with strata() too, naive.var is kept.
3. factor() and character columns ("factor(ph.ecog)1", "grpb"), `log(age)` and `poly(age, 2)` ("poly(age, 2)1"),
   `Surv(time, status) ~ .` (the dot without time and status), ties = "breslow": as in lm. Counting-process data
   `Surv(tstart, time, status)` from survSplit at day 200 (369 rows): the same coefficients as the unsplit data
   (to 6e-15).
4. predict on new data: `type = "lp"` centres by the fitted means (as the array interface); with strata, a new row's
   sex picks its stratum.
5. **survfit:** `~ 1` one curve; `~ sex` strata named "sex=1", "sex=2"; `~ grp` "grp=a", ...; `~ sex + ph.ecog`
   the combinations that occur, named "sex=1, ph.ecog=0" (7 of 8: no sex=2, ph.ecog=3), in the order of the first
   variable, then the second; `~ strata(sex)` names "strata(sex)=sex=1"; `~ factor(sex)` names "factor(sex)=1".
   survfit on a Cox fit with newdata: one curve per row (184 times × 2); with strata: one curve per stratum
   ("sex=1", "sex=2").
6. **survreg:** `strata(sex)` gives one scale per stratum, named "sex=1", "sex=2" (0.810, 0.662), and may be used
   together with the term sex; `cluster(inst)` gives var (robust) and naive.var, including the log-scale row.
   predict on new data (type "quantile", p = 0.5) with strata: each row's stratum's scale.
7. **cox.zph:** rows are the terms and "GLOBAL" (columns chisq, df, p; transform "km" by default): factor(ph.ecog)
   one row with df 3 (terms = FALSE: one row per coefficient), poly(age, 2) one row "poly(age, 2)" with df 2,
   strata() no row. No warnings anywhere in this experiment.

## Experiment 4: the values of the bs, ns and poly bases against candidate formulas (2026-11-29)

`formula122-splines-check.mjs` (node; reads `formula122-bases.json`, no new R run). Candidates written from de Boor's
A Practical Guide to Splines (the B-spline recurrence and its derivatives), the help pages of bs, ns and poly, and
Kennedy and Gentle's Statistical Computing (the three-term recurrence). Every candidate matched on the first try:

1. **bs** = the B-splines of order degree + 1 on the knots (each boundary knot repeated degree + 1 times, the interior
   knots between; the last interval closed on the right), the first column dropped without intercept. Beyond the
   boundary: the Taylor expansion of order degree from the nearest boundary knot (= the boundary polynomial piece
   continued). Max abs difference ≤ 9e-16 on df 3, 5, given knots, degree 2, intercept, ties and new x (2 and 30).
2. **ns** = the cubic B-splines (first column dropped without intercept) times columns 3.. of Q, where Q is the
   Householder QR (LINPACK's sign convention: the reflector's leading element made the sign of the pivot) of the
   k × 2 matrix of the basis's second derivatives at the two boundary knots. Beyond the boundary: linear from the
   value and the first derivative at the boundary knot. Max abs difference ≤ 3e-16 on df 1, 3, given knots,
   intercept, given boundary knots and new x.
3. **poly** = p_0 = 1, p_1 = x − α_1, p_{d+1} = (x − α_{d+1}) p_d − (norm2_{d+1} / norm2_d) p_{d−1}, with
   α_{d+1} = Σ x p_d² / Σ p_d², norm2 = (1, n, Σ p_1², ...), columns p_d / √norm2_{d+1}; the same recurrence with the
   fitted α and norm2 on new x gives predict(poly). Basis ≤ 4e-16, α and norm2 relative ≤ 1e-15, predictions exact.

## Experiment 5: edge cases (2026-11-29)

`formula122-edge.R` → `formula122-edge.json` (passed the checker on the first run; the same cases are the fixture
`oracle/formula122edge.R` → `test/fixtures/formula122edge.json`). Compared with the implementation of
`src/models/formulaExpr.ts` (log 4's candidates):

1. **Scales.** R fails for x × 1e300 (poly: "NA/NaN/Inf in foreign function call"; scale: the coefficient NA; ns: other
   coefficients than at scale 1; bs: NaN predictions beyond the boundary) and for x × 1e-300 (poly: "0 (non-NA)
   cases", scale: "NA/NaN/Inf in 'x'", ns: the foreign-call error). The bases are invariant under x → a + b x (the
   orthonormal polynomials, the B-splines on mapped knots), so the first implementation's failures there were fixed
   by computing poly's recurrence on (x − mean) / max|x − mean| (coefs keep the centre and the scale) and the splines
   on (x − lo) / (hi − lo), and scale()'s root mean square with the values divided by their largest first: every
   basis at 1e±300 and at 1e15 + x now gives the coefficients and predictions of scale 1 (to 1e-12). R also loses
   digits at the common value 1e15: poly's predictions off by 4e-2, scale's intercept by 1e-2. Not imitated (the
   user's rule, 2026-11-27); in "Departures from R".
2. **Missing values.** R evaluates the calls on all the rows before dropping those with a missing value: with y
   missing in rows 1 and 19, poly's alpha and norm2 and ns's knots are those of all 19 x (the model frame's attribute
   shows them). The implementation does the same (evaluateCalls on the whole data). scale and ns leave out a missing
   x; poly errors.
3. **Names.** A one-column basis has no column suffix in the coefficient names (`poly(x, 1)`, `ns(x, df = 0)`), though
   the basis has the column name "1" (log 1.1): fixed in the implementation (it had "poly(x, 1)1").
4. **df too small:** ns(x, df = 0) warns "'df' was too small; have used 1", bs(x, df = 2) "... have used 3": as
   implemented. A knot beyond the boundary knots (bs(x, knots = c(10, 40)) with x in [4, 25]): R's fitted values are
   those of the knot vector as given (boundary knots repeated, interior knots between, not sorted) to 2e-15; R's
   coefficients are of another basis of that space (a first try that sorted the whole knot vector gave other fitted
   values: rejected). Recorded as a difference of the coefficients only.
5. **Small samples:** poly(x, 1) with n = 2 works; scale with n = 1 and constant x give "0 (non-NA) cases" (scale 0 or
   NaN makes every row NaN); poly of a constant: the unique-points error. Collinear bases: NA coefficients.
6. **New data:** a missing column: R silently takes the fit's variable from the formula's environment (a warning
   "'newdata' had 1 row but variables found have 19 rows" and 19 predictions); rStats.js has no environment: the error
   "object 'x' not found". A missing value predicts NA.
7. **The dot** with no column left gives the intercept only; `log(y) ~ . - x` too. **offset(log(0))**: R "NA/NaN/Inf in
   'y'"; an offset NA drops the row.
8. **Surv:** all censored: coefficient NA, loglik 0; one event: "Ran out of iterations and did not converge"; status
   1, 2, 3: not the 1/2 coding (a 3), so 0/1 with the 2s and 3s missing and R's warning "Invalid status value,
   converted to NA" (the first implementation stopped with an error: changed to R's); all 1: all events (0/1
   coding); a stratum or group of one row, clusters: as R.

## Experiment 6: the axes experiment 5 left out (2026-11-29)

`formula122-edge2.R` → `formula122-edge2.json` (first run refused by the checker: the strings "multinom", "polr",
"tobit", "coxph", "glmer", "lmer" named functions as the keys of my list of fits; renamed `k_mnom`, ..., no other
change; the fixture `oracle/formula122edge2.R` → `test/fixtures/formula122edge2.json`).

1. **Every entry point at the scales of x** (glm, multinom, polr, rlm, rq, geeglm, betareg, tobit, lmer, glmer, coxph,
   survreg, each with poly, ns, bs or scale of x): at x × 1e300 R fails in glm, polr, rlm, betareg, lmer, coxph
   ("NA/NaN/Inf in foreign function call", "non-conformable arguments"), drops the scale term in tobit and glmer
   (NA), and gives other coefficients in multinom, geeglm and survreg; at x × 1e-300 it fails in all but rq. rStats.js:
   the coefficients and predictions of scale 1 to 1e-14 in every entry point (the bases were made scale-free in
   experiment 5).
2. **1e15 + x** (x with two decimals): a first comparison with scale 1 differed by 1e-3, and so did R. Most of it is
   the data: 1e15 + x rounds x to the spacing of 1e15 (0.125). Compared with the rounded x at scale 1, glm, rlm,
   betareg, lmer and coxph agreed (to 7e-16) but multinom, rq, geeglm, tobit, glmer and survreg still differed (to 1e-2):
   the knots of ns and bs (type-7 quantiles) and scale's centre were computed as numbers near 1e15, rounded to 0.125.
   Fixed: the knots and the centre are computed and kept as differences from the smallest x (exact for nearby values),
   with the origin in the state; now every entry point equals the rounded data at scale 1 (to 1e-15).
3. **Arithmetic in I():** x² and exp(x) overflowing: R's "NA/NaN/Inf in 'x'" (as implemented); I(x − 1e15) of
   1e15 + x exact; log1p and expm1 of 1e-20 exact; 0.1 + 0.2 > 0.3 is TRUE (as R, the floating-point comparison); a
   power that is NaN everywhere: "0 (non-NA) cases". `%%` of 1e300 values: R warns "probable complete loss of
   accuracy in modulus" (once per value): added (once), when |x / y| exceeds 1 / epsilon.
4. **Predictions far outside the data** (fitted at scale 1, x = ±1e300, 1e150, 1e-300): as R, poly Inf, ns and scale
   finite (linear), bs NaN (its cubic piece overflows: Inf − Inf), log of a negative NaN with the warning.
5. **Weights of 1e300 and 1e-300** with poly in lm and ns in glm: R's coefficients and predictions.
6. **Survival:** times × 1e300 as R in coxph, survreg (the intercept shifts by log 1e300) and survfit; times × 1e-300:
   R's coxph and survfit merge the times (timefix's absolute tolerance, already documented for 1.4.0), and rStats.js
   does the same (unchanged). Covariates × 1e300 in coxph and survreg: R fails, rStats.js gives the scale-1 answer.
   survfit groups 1e15 and 1e15 + 1 are one level "g=1e+15", as R. A missing time: the calls learn from every row.
7. **factor()** of 0.1 + 0.2 and 0.3, -0 and 0, 1e15 and 1e15 + 1: one level each ("0.3", "0", "1e+15"), as R.
8. **A missing response** with calls in glm, multinom, rq and lmer: R's coefficients (the calls learn from every row).
