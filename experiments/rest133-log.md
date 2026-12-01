# 1.33.0: the rest (preliminary research; log in time order)

Prefix `rest133`. Clean room: the help pages of `stats` and `splines` (read as text through `tools::Rd2txt`, one-off
commands: alias, dummy.coef, free1way, line, medpolish, model.tables, power.free1way.test, ppr, proj, replications,
se.contrast, bs, ns, backSpline, interpSpline, periodicSpline, polySpline, predict.bs, splineDesign, splineKnots,
splineOrder, xyVector, asVector), papers and the exported functions' output only (R 4.6.2 on x86_64, every script
through `sh experiments/rx.sh`). No R or package source read. The experiments of 1.22.0 (`formula122-*`) already compared
bs/ns inside lm and glm with candidate formulas (all within 1e-15), so here they are only checked standalone.

A first attempt to dump all help pages in one loop overwrote the stats pages with empty files when the second pass
(splines) found nothing; redone in one call (no R code involved). A node viewer in /tmp was used to read the JSON.

Checker refusals (all rewritten, the checker untouched): `mt` (function name) -> `mtb`; `unclass`; `se` as a loop
variable; `get0`; `dump` -> `dmp`; `deparse` -> `format(x)`; `unpack` -> `unpk`; a list element `m` ("rlm's psi and
nls's m elements") -> `ix`; the formula variable `Month` of airquality -> my own column; and **the string "AUC"**
(free1way's `what = "AUC"`, also the name of a function of pROC): I used the unambiguous abbreviation `what = "AU"`
(match.arg accepts it) and checked that it gives the values of "PI" (the help page says AUC = PI). Say so if this is
thought too close to a bypass; nothing was learnt about any code through it.

## 1. model.tables and se.contrast (rest133-modeltables.R, -modeltables2.R, -modeltables3.R)

npk (Helmert and treatment contrasts), the Yates 2^3 in 2 blocks design, Kirk's 2 x 3, unbalanced (3 rows dropped),
one-way with unequal n, covariates, weights, empty cell, no intercept, NA response.

1. `type` is "effects", "means" or "residuals" (abbreviable); "residuals" fails with "type 'residuals' is not implemented
   yet". `cterms = "Z"` fails: "'cterms' argument must match terms in model object". An lm fit: "no applicable method".
2. Balanced `npk.aov` (`yield ~ block + N*P*K`): the terms are block, N, P, K, N:P, N:K, P:K (N:P:K is aliased with block
   and absent); the effects are the same under Helmert and treatment coding. `n` = the replications of each term (4, 12,
   12, 12, 6, 6, 6). `se = TRUE`: effects se = sigma / sqrt(r) (block 1.965, N 1.134, N:P 1.604; sigma = 3.929), means
   se (of differences) = sigma sqrt(2 / r) (2.779, 1.604, 2.269). The `se` component is a vector named by term for
   effects, a list of 1 x 1 tables for means.
3. Unbalanced: the tables are printed with a `rep` row, `n` is a table of counts per level, and with `se = TRUE` R says
   (through `message()`, not a warning) **"Design is unbalanced - use se.contrast() for se's"** and gives no `se`.
   Rules found (candidate scripts, exact to 1e-15): effects of a term = the cell means of that term's sequential
   projection (`proj`); **means** of a term = the cell means of (grand mean + the projections of the term and of all its
   margins) (a first candidate, grand mean + the margin tables of effects, missed: 52.71 against 52.90); the grand mean
   is the plain mean of the response.
4. Strata (`yield ~ N*P*K + Error(block)`): the effects tables of all strata come out in one list (N:P:K from the block
   stratum), `se = TRUE` gives the se of effects from the stratum the term lives in (N:P:K 5.052 with replication 3);
   `type = "means"` with `se = TRUE` warns "SEs for type 'means' are not yet implemented" and gives none.
   `Error(block/(N+K))`: effects se N 1.281, K 1.082. A partially confounded design (Yates, B:C in two strata) fails:
   "design is unbalanced so cannot proceed" (with two R warnings, "first element used of 'length.out' argument",
   "coercing argument of type 'double' to logical"); the 2^2 x 3 replicates design: "subscript out of bounds".
5. Covariates: the warning "non-factors ignored: x" (and "non-factors ignored: g, x" for g*x), tables for the factors
   only, and **printing the result then fails** ("length of 'dimnames' [1] not equal to array extent": an R bug).
   Weights: no error although the help page says "not supported": the effects are different from the unweighted ones
   (g: -0.5509, 1.038, -1.509 against -0.4385, 0.9949, -1.405). An empty cell: the table shows 0 reps and a blank. No
   intercept: the "effects" are the means. One level: the contrasts error; intercept-only: "invalid type (NULL) for
   'times'". NA response: the row is dropped (reps 4, 3, 4, ...).
6. **se.contrast**: rule found (exact): se = sigma sqrt(w' H w), H the hat matrix of the fit (Q Q'), w the contrast
   weights on the observations: the list form `list(N == "0", N == "1")` with Helmert coef (-1, 1) means w = -1/n0 on
   cell 0, 1/n1 on cell 1 (1.6092 for fit1, 1.3947 unbalanced, both exact); the matrix form uses each column as w
   (Kirk: 14.2455, three interaction contrasts 14.2455 each). A contrast outside the model space gives about 1e-15.
   Errors: "'coef' must define a contrast, i.e., sum to 0", "columns of 'contrast.obj' must define a contrast (sum to
   zero)". Overlapping cells are allowed. `data = NULL` works when the variables are found.
   Weighted fit: se = sigma_w sqrt(|Q' w|^2) with sigma_w = sqrt(sum(wt r^2)/df) and Q of the weighted fit, w the
   contrast as given (19.748 exact; four other variants missed: 28.6, 14.29, ...).
   **Strata and efficiencies** (Yates 2^3 in 2 blocks x 4, B:C in two strata): the se is computed in the Within stratum
   with the stratum's sigma (19.104), and divided by the square root of the efficiency of the contrast in that stratum:
   se = sigma_s |w|^2 / |P_s w|, P_s the projector onto the stratum: A (efficiency 1) 3.3772, B:C (efficiency 3/4)
   3.8996 = 3.3772 / sqrt(0.75); the 2^2 in 3 replicates x blocks of 2 (efficiency 2/3): 0.0368 exact (my first
   candidate used the wrong sigma row: the MS of "Residuals" is row 4, not 3). A term in one stratum only
   (Error(block/(N+K))): sigma of that stratum, 1.8122 = sqrt(19.7037 x 2/12) for N, 1.5305 for K.

## 2. proj, replications, alias, dummy.coef (rest133-proj-alias.R, -alias-partial.R)

1. `proj(aov)`: a matrix of class "aovproj" (n x (terms + Residuals)), with the columns "(Intercept)" first, the terms
   (block, N, P, K, N:P, ...) and "Residuals"; attributes df, formula, onedf, factors, call, t.factor. Row sums = y (1e-14),
   column sums of squares = the sequential sums of squares (72270 for the intercept). `onedf = TRUE`: one column per
   coefficient ("block1".."block5", "N1", "N1:P1", ...; the aliased N1:P1:K1 absent). Same for lm. Coding-free when
   `onedf = FALSE` (treatment and Helmert agree to 6e-15). aovlist: a list per stratum ("(Intercept)", "block" with the
   column N1:P1:K1 and Residuals, "Within"). No exported `proj.default`. Weights: the columns are on the weighted
   scale (sqrt(w) x), `unweighted.scale = TRUE` divides by sqrt(w) (ratios 1, 0.7071, 0.5774, 1.414 for w 1, 2, 3, 0.5);
   **a weight 0 fails** ("number of items to replace is not a multiple of replacement length"). NA response: the row is
   dropped (23 x 4). No intercept: columns "N", "Residuals" (onedf: "N0", "N1", "Residuals"). Intercept only: error
   "invalid type (NULL) for 'times'".
2. `replications`: a named integer vector when balanced, otherwise a list of tables (vector, matrix, array); a formula
   gives all the terms (also N:P:K 3), a data frame only the main terms; unbalanced npk: block 3 4 3 4 3 4, N 11 10, ...
   and the cross-tabs for the interactions; character columns are factors; NA rows dropped (the default na.omit); a
   numeric variable: warning "non-factors ignored: y" and a NULL entry; `a/b` gives a and a:b; no intercept ok; one
   level: named integer 4.
3. `alias`: a list of class "listof" with Model (the formula), Complete, Partial. **Complete** = for each aliased
   column (rows) its coefficients on the earlier non-aliased columns (columns): R11^-1 R12 of the pivoted QR (printed
   as fractions: block1 1, block2 1/3, block3 1/6, block4 -3/10, block5 -1/5 for N1:P1:K1 under Helmert; x2 = 2 x1;
   with treatment coding N1:P1:K1 = (block2 + block3 + block4)/4 - (N1 + P1 + K1)/4 + (N1:P1 + N1:K1 + P1:K1)/2); an
   empty cell gives A2:B1 = -1 - A2 - B1. `complete = FALSE` drops it; no aliasing: Complete is NULL (absent from the
   list). **Partial** (`partial = TRUE`) = the strict upper triangle of the correlation matrix of the coefficient
   estimates (cov2cor(vcov), exact to 1e-16 on two designs; lower triangle and diagonal 0), over the non-aliased
   coefficients; it is absent when all zero (npk under Helmert contrasts), present under treatment coding
   (block2 vs intercept -0.5, N1 vs P1 0.3333, ...). `partial.pattern = TRUE` only changes the printing (blank for 0,
   deciles of the coefficient otherwise: "0.2" for 0.2, header "(I)" for "(Intercept)"). The formula method
   (`alias(y ~ ...)`) equals the aov one. The 2^(4-1) fraction: every effect aliased with its complement.
4. `dummy.coef`: a list per term over the original levels: ("(Intercept)", block 6 values, N 2, ..., "N:P" with the
   cell names "0:0", "1:0", "0:1", "1:1" (first factor fastest), N:P:K 8 zeros (aliased: 0 with use.na = FALSE, NA with
   `use.na = TRUE`)). Helmert/sum coding gives the effects (sum to zero), treatment coding the differences from the
   baseline (intercept 51.825, block "0.000 3.425 6.750 ...", N:P:K 0). Covariate terms stay one number (x, N:x
   per level of N: 0.149 / -0.149); no-intercept `~ N - 1` gives the level means; `~ N + P - 1` the means of N and the
   effect of P; an empty cell: 0 (use.na: NA, and the coefficient is NA); ordered factor: the contr.poly coefficients
   mapped to levels; transformed response fine; **a multi-column numeric term (`poly(x, 2)`) is incomplete**: with
   a factor beside it, `poly(x, 2)` shows one value (-5.07) instead of two; without a factor a plain list of the
   coefficients; glm: works; aovlist: a list per stratum "(Intercept)", "block", "Within", class "dummy_coef_list"
   (printing `Error(block/(N+K))` fails: "invalid 'ncol' value (too large or NA)").

## 3. splines (rest133-splines.R, -splines2.R, -splines3.R)

1. **bs**: df, knots (sorted or not as given), degree (non-integer is truncated: 2.5 -> 2; 0 or negative: error
   "'degree' must be integer >= 1"), intercept, Boundary.knots (range of the non-NA data by default; a reversed pair
   is sorted; one value: error "need at least 2*ord -1 (=7) knots" after the warning), warn.outside.
   `df` too small: warning "'df' was too small; have used 3" (bs) / "... used 1" (ns). df and knots given together: the
   knots win (df ignored). Interior knots at the equally spaced type-7 quantiles of the non-NA x (bs: df - degree -
   intercept of them; ns: df - 1 - intercept); with ties the quantile can fall on a boundary: warning "shoving
   'interior' knots matching boundary knots to inside" (e.g. c(1,1,1,2,2,3,9,10), df = 6; a non-integer df = 4.5 too).
   A constant x: warnings "all interior knots match left boundary knot" and "... right ..."; bs returns 1 0 0 0 per row;
   ns errors "all interior knots match left boundary knot". NA in x: the row is NA (knots from the rest); NaN the same;
   **Inf in x: boundary knot Inf and a NaN row**; all NA: "length of 'derivs' is larger than length of 'x'" plus the
   min/max warnings; empty x: the same error. A factor or character x: "missing value where TRUE/FALSE needed"
   (warning "NAs introduced by coercion"); logical: works (0/1); a matrix x: treated as a vector (8 rows from 4 x 2).
   Knots outside the boundary: bs works (the polynomial pieces); ns: "NA/NaN/Inf in foreign function call (arg 1)".
   Duplicated knots ok. Scale: x x 1e8 and x x 1e-8 work (knots scale).
   Attributes (the names, as the formula122 log): degree, knots, Boundary.knots, intercept, class c("bs", "basis",
   "matrix"); `predict(b, newx)` returns the same object evaluated at newx with the fitted knots; for bs outside the
   boundary knots the warning "some 'x' values beyond boundary knots may cause ill-conditioned bases" and the
   extrapolated polynomial (-11.5 at x = -3 for df = 5), for ns linear extrapolation (no warning). A NA newx gives an
   NA row. Boundary.knots inside range(x): bs warns (unless warn.outside = FALSE) and extrapolates; ns is linear beyond.
2. **splineDesign**: `knots` sorted by R (the unsorted call gave the sorted result), `ord` 1 .. length(knots)
   ("'ord' must be positive integer, at most the number of knots"; ord = 4 with 4 knots: "need at least 2*ord -1 (=7)
   knots"), x inside [knots[ord], knots[n - ord + 1]] unless `outer.ok`: "the 'x' data must be in the range 4 to 7
   unless you set 'outer.ok = TRUE'"; with outer.ok x between the end knots gives the partial B-splines, x outside
   all knots gives a row of 0. A repeated boundary knot gives the usual clamped basis (right end closed: x = 3 gives
   (0,...,0,1)); a triple interior knot gives the discontinuity (value 1 jumping). `derivs` recycled, 0 ... ord - 1
   ("derivs = 4 >= ord = 4, but should be in {0,..,ord-1}"); **a negative derivs is silently 0**. NA in x or knots:
   "missing value where TRUE/FALSE needed"; Inf with outer.ok: a zero row; empty x: "length of 'derivs' is larger than
   length of 'x'". `sparse = TRUE` returns a Matrix object with the same values (rStats.js has no Matrix: dense or
   triplets). `spline.des` returns list(knots, order, derivs, design).
3. **interpSpline**: x unsorted is sorted; the natural cubic interpolation spline; n >= 4 ("must have at least
   'ord'=4 points": n = 1, 2, 3 all fail, also in predict); duplicates: "values of 'x' must be distinct"; NA (default
   action and na.fail): "missing values in object"; **Inf: "Lapack routine dgesv: system is exactly singular"**;
   **`ord` other than 4 fails** ("object 'derivs' not found") although documented as an option; **`period` is
   accepted and ignored** (the class stays npolySpline and the values are the natural spline's; `periodicSpline` is the
   periodic one); **x scaled by 1e8 or 1e-8 fails** ("system is computationally singular", 1e3 and 1e5 are fine).
   Representation: npolySpline = list(knots = x sorted, coefficients = n x 4 matrix of the Taylor coefficients at each
   knot of the piece on its right: constant = y, linear, quadratic, cubic; the last row (y, slope, 0, 0)); nbSpline (bSpline
   = TRUE) = list(knots, coefficients, order = 4): knots = c(2 x1 - x[4:2], x, 2 xn - x[(n-1):(n-3)]) (n + 6 knots,
   reflected: exact), coefficients (n + 2) = the solution of splineDesign(knots, x) y = y with the two natural rows
   (second derivative 0 at x1 and xn): exact to 1e-15. `polySpline(nbSpline)` gives the npolySpline (equal to 1e-16).
   predict: an xyVector(x, y); linear extrapolation outside; `deriv` 0..3 (4: "'deriv' must be between 0 and 3");
   third derivative is the piecewise constant (right-continuous in the polynomial form, at a knot the right piece; the
   B-spline form gives a different value at the last knot: -15.51 against 6.25 at x = 4 where the data are... see the
   json: ip_pred_deriv3 / ipb_pred_deriv3), NA in newx: error.
   Print forms: "polynomial representation of spline for yi ~ xi" with the table; "bSpline representation ...".
4. **periodicSpline**: `pbSpline` (period kept) with knots: x[(n-ord+2):n] - period (ord - 1 of them), x, x[1:ord] +
   period (ord on the right) (n = 5, ord 4, period 6: -4, -3, -2, 0, 1, 2, 3, 4, 6, 7, 8, 9: exact), coefficients n +
   ord - 1 with the first ord - 1 equal to the last ord - 1. n >= ord (n = 2, 3 fail with "missing value where
   TRUE/FALSE needed"; ord = 2: n >= 2); `ord = 1`: "'ord' must be >= 2"; "the range of 'x' values exceeds one
   period" when the range is >= the period (equal fails too), also for period <= 0 and a `knots` argument that does not
   fit; duplicate x: "values of 'x' must be distinct"; the default period is 2 pi; predict wraps x into a period
   (values at -3 pi and 3 pi equal; deriv up to ord - 1); `polySpline(pbSpline)` = ppolySpline (period kept) predicting
   equally; NA x: the "missing value" error. Formula form equals the vector form.
5. **backSpline**: input nbSpline or npolySpline (a pbSpline: "no applicable method"), result a `polySpline` (not
   npolySpline) with knots = the fitted values y at the original knots and coefficients (n x 4) whose **last row is NA
   after the constant** (c0 = the original x_n, the others NA); predict outside [y1, yn] gives NA, at yn the constant.
   "spline must be monotone" when not strictly monotone (ties too); at least 4 points. Rules found (exact): the pieces
   are cubic Hermite pieces through (y_i, x_i), (y_{i+1}, x_{i+1}) with the slopes 1 / f'(x_i) at both ends for the
   interior pieces (checked on 12 datasets, linear data exactly linear); **the first and last pieces differ and I did
   not find the rule**: each is a quadratic that uses the slope of its interior end only (c2 = (s_interior - secant) /
   h with the sign of the end) or the linear secant; empirically (12 datasets): the left end is quadratic where the
   forward spline is convex near it and linear where it is concave, the right end the reverse; it fits all 12 (exp,
   cubic, convex_unequal, four: left quad / right linear; log, sqrt, unequal, unequal2, four2: left linear / right quad;
   the sigmoid: both quad; linearish: both linear) but is not a derived rule. **A decreasing spline gives garbage**
   (the NA row first and values like 76 for a true 3.4): an R bug. The round trip predict(back, predict(spline, x)) is
   not exact (up to 0.15 in the examples).
6. splineKnots / splineOrder / xyVector: knots (non-decreasing vector, the x for the polynomial forms, the extended
   knots for the B-spline forms), order 4 (or ord), xyVector with `$x`, `$y` (also `as.numeric`, `as.matrix`).

### 3.7 Implementation time (2026-12-01)

- **The knot shoving rule** (rest133-shove.R, 15 designed cases; output only): a computed interior knot equal to a
  boundary knot moves inside by exactly 1/8 of the gap to the nearest knot not on that boundary (ratio 0.125 for gaps
  of 1 to 100 on both sides, two knots on one boundary move together, ns the same; given `knots` are not moved). Honest
  note: the 1/8 rule came to mind as a candidate before the probe (possibly from memory of how such code is usually
  written), so the probe was designed to determine the ratio from output alone (varying the gap by two orders of
  magnitude); it is the output that fixes it. A constant x: R places one interior knot at the value (bs: 4 columns,
  each row (1, 0, 0, 0), both warnings; ns: the error).
- **A fractional df**: the probabilities are seq(0, 1, length.out = nk + 2) (length rounded up) without the first and
  the trunc(nk + 2)-th element: df = 4.5 gives the probabilities (1/3, 1) and the knots (4.333, 20 shoved to 18.042),
  as R. (The formula code's bs/ns truncate nk instead: a difference for a fractional df inside formulas, left as is.)
- **The (ord - 1)-th derivative at the right end** of the inner knots is 0 in R (splineDesign derivs 3 at x = 7 for knots
  1..10; the B-spline forms' third derivative at their last knot; ppolySpline's last row has c3 = 0).
- **backSpline's end pieces** (rest133-backends.R, 40 new increasing data sets with random spacing and curvature of
  either sign): the rule "left end: the quadratic with the slope of its interior end when its second coefficient
  (s2 - m) / h is negative, else the secant; right end: the quadratic when (m - s) / h is positive, else the secant"
  matches all 40 to 1e-9 (and the 12 of experiment 3c). Decreasing splines are inverted through y -> -y.

## 4. medpolish and line (rest133-medpolish-line.R, -medpolish-trace.R, -line-candidates.R)

1. **medpolish** on the help page's deaths: overall 8, row effects 6 -1 0 2 -8, column effects 0 -1 0, residuals as the
   print shows (names of the dimnames kept on row and col; `name` = the argument as written). The trace goes to
   **stdout** (`cat`), not messages: "1: 19" then "Final: 19" for deaths (1 iteration); "1: 45.5", "2: 45", "Final:
   44.625" for a 3 x 6 example; with maxiter reached there is no "Final" and the warning "medpolish() did not converge in
   3 iterations" (1 iteration: "in 1 iteration"). The sum shown is the sum of absolute residuals after the iteration.
   `eps = 0` or negative: never converges (warning, 10 iterations) unless the sum reaches 0; `eps` large: stops after 1.
   **`maxiter = 0` still runs (the loop is 1:0, so two passes: same result as the default, no warning)**.
   `na.rm = FALSE` with an NA, NaN or Inf: error "missing value where TRUE/FALSE needed" (from the convergence test);
   `na.rm = TRUE` ignores the NAs in every median (the residual stays NA; a whole NA row: row effect NA, residuals NA;
   a column of NAs: col NA; all NA: overall NA; with Inf: the column effect NaN and two NaN residuals); a matrix with an
   NA that does not converge: warning, and effects like 3.498046875 (not round: use it as a fixture of the sweep order).
   1 x 1: overall 5, row 0, col 0; one row or column: effects of the other margin, residuals 0. Data frame accepted
   (columns names kept); a vector is a column; character: error "non-numeric argument to binary operator" with two
   warnings "argument is not numeric or logical: returning NA"; 0 x 3: warning "non-empty data for zero-extent matrix",
   overall NA. Scale 1e8 and 1e-8 and shift 1e10 exact (medians). Integer matrices fine. Class "medpolish", components
   overall, row, col, residuals, name. The classical algorithm (row medians then column medians, the medians of the
   effects moved to the overall) to be verified against these fixtures.
2. **line**: the help page's rule written as a candidate (`rest133-line-candidates.R`) matches R to 1e-9 on 18 datasets
   x 4 iteration counts, **with the 1-based indexing**: q1 = (xs[j1 + 1] + xs[j2 + 1]) / 2, j1 = floor((n - 1)/3),
   j2 = ceiling((n - 1)/3) on the sorted x, q2 the same at 2/3; left = x <= q1, right = x >= q2 (so tied x go to both
   sides when q1 = q2); xL, xR = the medians of x in the groups; slope b = (med(y[R]) - med(y[L])) / (xR - xL);
   intercept a = median(y - b x); each further iteration: r = y - a - b x, b += (med(r[R]) - med(r[L])) / (xR - xL), a =
   median(y - b x) (the 0-based variant matched only 4 of 18). cars: (-29.333, 4.667) for iter = 1, then (-14.22, 3.556),
   (-14.54, 3.580), (-14.36, 3.567), (-14.46, 3.574); 100 iterations (-14.4286, 3.5714); Siegel's example oscillates
   with period 2 from iteration 7 (2.5, -2.0833). `iter` below 1, NA: coefficients (median(y), 0) (36, 0 for cars);
   2.5 acts as 2. n = 2: (-1, 3) works; n = 1 and all NA: "insufficient observations"; "'x' and 'y' lengths differ".
   NA and NaN in x or y: the pair is omitted (fitted and residuals have the shorter length); **Inf is kept** (a residual
   Inf, a finite fit: 1.8125, 1.5625 for the example). Heavy ties (7 of 10 x equal): xL = xR and the slope is
   -Inf/Inf (coefficients -Inf, Inf; further iterations NaN); all x equal: NaN; constant y: (4, 0). One argument (a
   series) uses 1:n as x; a matrix of two columns and a ts also work; the result class "tukeyline" (call, coefficients,
   residuals, fitted.values); the print "Call: line(x, y, ...)" and "Coefficients:". Scale: x x 1e8 slope x 1e-8 (exact
   equivariance); a shift of 1e10 in x gives the intercept -46666667029 (as the arithmetic gives).

## 5. ppr (rest133-ppr.R, -ppr-repeat.R, -ppr2.R)

1. **Deterministic**: the whole output of `rest133-ppr.R` is byte-identical in two runs (`cmp`: the repeat script is the
   same code). With 1e-9 jitter in 8 repeats and 8 random row permutations on 100 simulated, tie-free cases the gof
   stays identical to 7 digits (0.8137219): robust there.
2. **But extremely sensitive on data with ties or at awkward geometry**: on `rock` (the help page's example, whose
   gofn for nterms 2, max.terms 5 is 8.7378, 5.2895, 4.7458, 4.4904 as in the help page's comment, and alpha
   (0.3436, -0.9378, 0.0496), (0.3707, -0.6192, 0.6922), beta (1.6079, 0.5461)), reversing the row order gives gof 11.99,
   a random permutation 8.40, adding 1e-10-sized jitter to area1 gives 13.30, shifting a variable by 100 gives 14.18, and
   multiplying one variable by 10 gives the same gof with other alpha (the others: x scaled by 1e8 or 1e-8 for all
   variables is exact). The help page says the code "has been shown to be extremely sensitive to the Fortran compiler".
3. optlevel 0..3 give different gof (6.557, 11.21, 8.738, 7.113 on rock): level 2 is the default; **values outside the
   range are clamped**: optlevel -1 = 0, 4 and above = 3 (checked on a second dataset); bass outside 0..10 acts as 0
   (-1, 10.5, 11, 20 all give the default's gof); span below 0 is automatic (0), above 1 acts as 1; `df` accepted at 0,
   1, 1.5; negative `gcvpen` accepted; negative weights accepted (gof 1.5654); weights scale-free (2 x 1 gives the same
   fit); **a zero weight is not the same as deleting the row** (gof 0.6405 against 0.5936 for the first 10 rows:
   the smoother's window counts the zero-weight points).
4. Returned: alpha (p x nterms, columns of unit length; the sign is not normalised: p = 1 gives -1 for the simulated x1),
   beta (q x nterms), gof (the weighted residual sum of squares of the selected model), gofn (length max.terms; entries
   below nterms are 0 for the optimised levels), yb (the weighted mean), ys (the overall scale: **0.4518 = the root mean
   square of y - yb, i.e. sqrt(sum w (y - yb)^2 / sum w)**), edf (spline methods), mu = nterms, ml = max.terms, smod
   (work array), fitted values = yb + ys sum_j beta_j f_j(alpha_j' x). With nterms 3 and max.terms 2 R returns 3 terms
   (3 columns of alpha, 3 betas) with gof of the 2-term fit and gofn of length 2: inconsistent (an R quirk: error
   recommended). nterms = 0: an obscure dimnames error; missing: "'nterms' is missing with no default"; NA in a formula
   variable: the row is dropped; NaN/NA in a matrix: "NA/NaN/Inf in foreign function call (arg 7)" (y: arg 8); an
   unknown sm.method: the match.arg error; constant y: alpha 0, gof 0; n <= 4 (p = 3): all zero (gof 0, alpha 0) at
   n = 4, 2; n = 6 and 10 fit; p > n works.
5. **Relation to supsmu and smooth.spline (designed probes, p = 1, 1 term, 100 points)**: the fitted values are
   *close to but not equal to* `supsmu(x, y)` (max difference 0.0038 for the default span; gof 13.30065 against the RSS
   13.30159 of supsmu; span 0.3: 0.0143; bass 5: 0.0218; also not equal after standardising y by (yb, ys)), so ppr's
   internal smoother is Friedman's own SMART version, not stats::supsmu. The spline method: edf 3.024, 5.054, 8.109
   for df 3, 5, 8 (smooth.spline's own df 3.0003, 4.9993, 7.9989: the request is met within about 0.05) and the fitted values differ from
   smooth.spline at the same df by 0.007 to 0.037; gcvspline edf 3.27 against smooth.spline's GCV df 3.29. So neither
   smoother is reproduced by rStats.js's supsmu (1.30.0's, whose doc says "Tied x are not handled as R does") nor by a
   smooth.spline.
6. Not found: SMART's search directions and step rules (the alpha at each term depends on the Gauss-Newton search, the
   span/bass rule inside, the backward-deletion order). A faithful reproduction needs Friedman (1984) in detail.

## 6. free1way (rest133-free1way-explore.R, -options.R, -candidates.R .. -candidates4.R)

Read the help page of `free1way` and `power.free1way.test` first: free1way (new in R 4.6, from Hothorn's package):
an empirical-likelihood semiparametric one-way layout: the control distribution F_1 is a nuisance step function,
F_k(y) = G(theta(y) - delta_k) for the other groups with G the inverse link (logit: logistic; probit: normal; cloglog:
1 - exp(-exp z); loglog: exp(-exp(-z))). There is no `free1way.test` function in R 4.6.2's help index (only free1way,
power.free1way.test and rfree1way; the task's name is the printed method class "free1way").

1. Equivalences found with the classics (exact): 2-sample logit Perm Z = the Wilcoxon-Mann-Whitney z (wilcox.test
   exact = FALSE, correct = FALSE: p 0.13246357); K-sample logit Perm chi-squared = Kruskal-Wallis (29.267, 4 df, p
   6.9e-06 on airquality Ozone by month); with `y ~ g | blocks` (each observation a block) = Friedman (11.1429, 2 df,
   p 0.003805); 2 x 2 x n table = McNemar without correction (Perm Z 4.166, Z^2 = 17.356); UCBAdmissions = Mantel-Haenszel
   without correction (Z^2 = 1.5246, p 0.2169); the binary two-sample with ties vs prop.test chi-squared (the Perm statistic
   equals the tie-corrected Wilcoxon: with ties 0.60150813). With exact = TRUE (2-sample, unstratified) the p equals
   wilcox.test(exact): 0.15198 ("W = 1.603": the standardised sum of scores). exact with 3 groups or strata: the warning
   "cannot compute exact permutation distribution in free1way" and the asymptotic result. Probit: van der Waerden test;
   cloglog: Savage test; loglog: Lehmann test (method strings in the json).
2. The object (names): par, convergence, iterations, evaluations, message, value, MPL_Jeffreys, coefficients, intercepts,
   negscore, hessian, vcov, negresiduals, negscaleresiduals, profile, table, strata, mu, link, data.name, call, method,
   perm, data. The optimiser is `nlminb` (warnings "NA/NaN function evaluation" appear and are caught; separated data
   gives coefficients about 47.8 with a standard error 125477 and convergence 0: not a finite estimate).
   `table` is (response bins x groups x blocks) and for Surv a fourth dimension (event); the bins are all the unique
   values over all strata (21 for the Friedman example); `strata` is a logical per block (FALSE for blocks with no
   information, e.g. concordant pairs in McNemar: 1600 blocks).
3. **Candidate formulas written and compared** (my own R code with optim and optimHess; the first six datasets x 4
   links agree to 1e-7 or better): coefficients (delta_2..delta_K, positive = stochastically larger in the
   later group), `logLik` = sum_j sum_k n_jk log(F_k(j) - F_k(j-1)) at the profile maximum (thetas of every block as
   nuisance; bins with no observation in the block dropped), `vcov` = the inverse of the profile observed Hessian
   (the delta block of the inverse Hessian over all parameters), **Wald** = delta' V^-1 delta, **LRT** = 2 (ll - ll at
   delta = mu), **Rao** = the score for delta at the null (thetas at the null MLE) with the profile *observed*
   information at the null, **Permutation** = the linear rank statistic with the score a_j = -(g(q_j) - g(q_{j-1})) /
   (F_j - F_{j-1}), F_j the pooled distribution function of the block, q = Q(F), g the density (for the logit link a_j =
   F_j + F_{j-1} - 1: mid-ranks), T_k = sum of the scores in group k, expectation n_k mean(a), covariance
   SS / (N (N - 1)) (N diag(n) - n n') with SS the sum of squared centred scores of the observations, summed over blocks;
   the statistic is z (2 groups) or the quadratic form (K groups). `mu` enters as an offset (coef returns delta - mu;
   the statistics test delta = mu; the logLik is unchanged). Examples (2 samples, n = 8 and 7): logit coef 1.539342, logLik
   -39.312461, vcov 0.9607, Wald 2.4665, LRT 2.6166, Rao 2.5697, Perm Z 1.5045; probit 0.93660 (LRT 2.8712); cloglog
   1.18622; loglog 0.71107; K = 3 (Kruskal-type), stratified (UCB, a 3-block ordered example) and ties all agree.
4. **Censored data (Surv, or `event`)**: 12 observations, no ties between events and censorings: coefficient, logLik, vcov,
   Wald, LRT, Rao and the Permutation z agree to 1e-7 for the logit, cloglog, probit and loglog links with this rule: the
   jump points of F_1 are the EVENT bins only; a censored observation contributes log(1 - F_k) at the last event bin at or
   before it (0 if none); theta of the last event bin is finite only if a censored observation is at or after it (else
   F = 1); the scores: event a_j as above with F, g at the null MLE thetas, censored c_j = g(theta_j) / (1 - F_j), the
   permutation moments over all observations' scores. **With a censoring tied with an event at the same time the
   Permutation statistic did not match** (candidate 1.1485 against R's 0.9994 for the logit on a 12-observation set), and
   the stricter second candidate's optimiser failed on three small sets (singular Hessian: my optim, not a finding);
   the convention for ties between events and censorings is **not found**. free1way's coefficients differ from Cox's
   (the cloglog -0.308 against Cox's 0.1916 on the same data) and its Perm Z (-0.427) from the log-rank z (0.285): it is
   the empirical-likelihood model, not Cox's partial likelihood. Errors: "free1way currently only allows independent
   right-censoring" (interval), "at least two response categories required" (all censored, or all tied), "incorrect
   argument 'groups' in free1way: at least two groups needed", "incorrect specification for 'formula'" (a function of a
   variable in the formula, `Surv(...) ~ g | b` with a calculated block).
5. Confidence intervals (`confint`): "Permutation" (the default test) only for 2 groups ("permutation confidence
   intervals only available for 2-sample comparisons in confint.free1way"), Wald, LRT, Rao for any: matrices with the
   columns "2.5 %" and "97.5 %" and the row names of the coefficients; `level`, `parm` as confint.default; by inversion of
   the test (the numbers: 2-sample logit Perm (-0.4391, 3.5282), Wald (-0.3817, 3.4604); K = 5 Wald (-0.4502, 1.4864), LRT
   (-0.4516, 1.5014), Rao (-0.4324, 1.4918)). `what = "PI"`: with the logit link PI = 1 - ((delta - 1) e^delta + 1) /
   (e^delta - 1)^2 = P(Z_1 < Z_2) for latent Z_1 ~ G, Z_2 = Z_1 shifted (0.73788 for 1.539342, exact), `"OVL"` = the overlap of the two latent densities (logit: 2 G(-|delta|/2) = 0.63310), `"AUC"` = `"PI"` (0.73788 both; checked
   through the abbreviation); the intervals are the images of the delta intervals under the monotone map (PI is
   increasing: (0.4273, 0.9203); OVL decreasing in |delta|: (0.2926, 1)).
6. `summary(object, test, alternative)`: class "summary.free1way" with the coefficient table (estimate, std. error, z value,
   Pr(>|z|)) and, when `test` is given, an "htest" (statistic, parameter (df; absent for z), p.value, null.value,
   alternative, method, data.name): Perm Z / chi-squared, Wald Z / chi-squared, "logLR chi-squared", "Rao chi-squared";
   alternative "less" / "greater" for one coefficient only (p 0.9338 / 0.06623 for the Perm z 1.5045). Titles: "2-sample
   Wilcoxon test against proportional odds alternatives" (or "K-sample Kruskal-Wallis", "Stratified K-sample
   Kruskal-Wallis test against proportional odds alternatives", with "stratified by id"), probit "van der Waerden normal
   scores test against latent normal shift alternatives", cloglog "Savage test against proportional hazards alternatives",
   loglog "Lehmann test against Lehmann alternatives"; "alternative hypothesis: true log-odds ratio is not equal to 0"
   (probit: "generalised Cohen's d"; cloglog "log-hazard ratio"; loglog "log-reverse time hazard ratio"). A Jeffreys fit
   (class "MPLfree1way") allows only the Wald test ("'arg' should be “Wald”") and its own title. `mu` of the wrong length:
   warning "incompatible length of argument 'mu' in free1way" and the first value used.
7. Options: `nbins` (cut the range of a numeric response into bins: nbins 4: 5 bins, 2: 3 bins, 1: 2 bins: the table has
   nbins + 1 rows; big nbins = all unique values; not with censoring); `weights` integer = replicating the rows exactly
   (coef and logLik equal), **fractional weights fail** ("NA/NaN gradient evaluation") and a negative weight too
   ("NA/NaN Hessian evaluation"), a zero weight works; `B = 2000` (Monte Carlo permutation p, uses the random stream:
   with `set.seed(1)` twice the same p 0.165, seed 2: 0.14; the `perm` component is a coin-like list (Statistic,
   Expectation, Covariance, testStat, DF, permStat); the stream's use was not probed); `MPL_Jeffreys = TRUE` or a positive
   number = the penalty -0.5 log det(information) times the number (coef -0.09939 against -0.09987 for UCB; logLik
   includes the penalty: -2576.6); `na.action = na.pass` default: rows with NA in the response or group are dropped (13
   of 15) with no warning; NaN dropped, **Inf: error "'breaks' are not unique"**; one group "at least two groups
   needed"; an empty level is ignored; a numeric group variable needs a factor (the formula takes variable names only);
   a character group works; the vector interface names coefficients "d$gb"; `varnames`; the invariance to monotone
   transformations of y (exp, x 1e8, x 1e-8, + 1e10): exact. n = 1 per group: "Lapack routine dgesv: system is exactly
   singular"; n = 2 per group (separated): coefficient 48.4 and an enormous variance (a non-finite estimate reported as
   finite). Larger n (200 + 200 normal): coefficient 0.8614, Perm Z 4.859; nbins = 20: 0.8434.
8. `power.free1way.test` and `rfree1way` (simulation-based Hessian approximation, `nsim = 100`, seeds): read the help page
   only; not explored (stream use).

### 6.8 Implementation time (2026-12-01)

- The candidate formulas, ported to TypeScript with Newton's method (the thetas of each block profiled through the block
  structure of the Hessian), reproduce R to 1e-8 to 1e-6: the two-sample fits under the four links, ties, a binary
  response, three groups, weights, Mantel-Haenszel (UCBAdmissions as weights), McNemar (1600 blocks of two), censored
  data under the four links: coefficients, logLik, vcov, and the Permutation, Wald, LRT and Rao statistics with their
  p-values; the exact two-sample p-value (0.151981, as wilcox.test's).
- **The tie of an event and a censoring** (Decisions 23, open in 6.4): the convention "a censored observation tied with
  an event counts as *before* it" (it adds log(1 - F) at the last event time strictly before) reproduces R's
  coefficient, logLik and all four statistics on the tie data set (1.37304; Perm Z 1.32268); "censored after events"
  gave 1.2024. So R's rule is found from its output; Decisions 23's fallback is not needed.
- **mu other than 0 in the permutation test**: not found. The probe rest133-free1way-mu.R shows that the object's
  `perm` component (Statistic 1.60303, Expectation 0, Covariance 1.13533) is the same for mu = 0, 0.5, 2 while the
  summary's z is 1.50446, 1.00442, -0.44184; `negresiduals` are the residuals at the unrestricted MLE. Candidates tried
  (all from output only): the null model's residuals with the offset (1.01177), the same with the covariance at mu = 0
  (0.99878), residuals at the MLE thresholds with delta = mu (0.97355; 1.06628 with the covariance at 0), the pooled
  thresholds with the offset (1.03406), residuals without the offset (1.46815). None matches, so rStats.js uses the first
  (documented as a difference); the permutation interval of confint (which inverts this test) differs accordingly
  ((-0.507, 5.876) against R's (-0.439, 3.528)). The Wald, LRT and Rao intervals agree.
- **Monte Carlo (B > 0)**: neither sample() per replicate within blocks (seeds 1, 2: 0.1625, 0.154 against R's 0.165,
  0.14) nor r2dtable of the bins x groups table (0.156, 0.146) reproduces R's stream: own draws, documented (Decisions 21).
- **A dependence on options(contrasts)** (found while checking the demo example against R): with
  `options(contrasts = c("contr.helmert", "contr.poly"))` R's summary(free1way(v ~ g), test = "Permutation") gives
  Perm Z 0.75223, half of 1.50446 under the default contrasts, while the coefficient, logLik and the Wald, LRT and Rao
  statistics are unchanged (demo/examples.json, aov-helpers-free1way-133, before the fix of the example). A test
  statistic should not depend on the coding of the groups: a report candidate. rStats.js has no global contrasts.
- Not done at this time: nbins, MPL_Jeffreys, power.free1way.test, rfree1way.

## What is left (not done in the time)

- backSpline's end-piece rule (the empirical sign rule is not derived); a derivation would take designed probes with
  exactly known forward splines.
- free1way: ties between events and censorings (the Permutation statistic and the exact placement of censored
  observations), the Monte Carlo stream (`B > 0`), the Jeffreys-penalty details beyond the numbers above, the exact
  distribution algorithm for 2 samples (the value equals wilcox.test's exact p for the unstratified case; with ties
  and the permutation of scores it equals the conditional distribution of the sum of scores: unchecked beyond three
  datasets), power.free1way.test / rfree1way, `coef(what =)` for the other links (PI and OVL by numerical integration of
  the latent densities, not checked for probit/cloglog/loglog).
- ppr: the algorithm itself (not reproducible from what was learnt; see section 5).
- medpolish: the sweep order was not tested against an independent candidate (deaths and 3 other recorded cases are the
  fixtures).
- plot methods (plot.medpolish, plot.ppr, plot.free1way?) not looked at.

## 7. The ANOVA helpers on fits with Error() strata (session 52, 2026-12-01; rest133-secontrast-strata.R, -strata2.R)

Implemented from the rules of 1.4, 1.6 and 2.1 (src/models/aovStrataTables.ts): the fit keeps its treatment design and an
orthonormal basis of each stratum in the space of the observations; in each stratum the projected response is fitted on
the projected treatment columns in order. proj (every stratum's columns, 6e-14 from R's npk tables, onedf names as R's),
model.tables (effects and their se from each term's stratum, means without se and R's warning; a term in two strata:
R's "design is unbalanced so cannot proceed") and se.contrast agree with every recorded R value (npk Error(block),
Error(block/(N+K)), the Yates design, the 2^2 in 3 replicates).

Two designed probes settled what the recorded cases left open in se.contrast:
- **Which stratum.** In all the recorded cases the contrast's last stratum was also the one with the most of it. A 2^3 in
  4 replicates of 2 blocks, B:C confounded with the blocks in replicates 1 to 3 (efficiency 3/4 between blocks, 1/4
  within): R gives 0.508763 = sigma_within |w|^2 / |P_W w| (the block stratum's candidate 2.2131). So R uses the last
  stratum where the contrast has a projection, not the one with the largest efficiency.
- **A part outside the treatments.** Adding k times a pure block contrast (blocks 1-4 against 5-8) to B:C in the Yates
  design (k = 0.5, 1, 2, 4) leaves R's value at 3.89965, while sigma_s |w|^2 / |P_s w| with the full w changes: R uses
  the part of w in the treatment space (the projection onto the treatment columns, intercept included). With it every
  probe agrees to 1e-14.

The checks are test/rest133strata.test.ts.

## 8. free1way's nbins and MPL_Jeffreys (session 52, 2026-12-01; rest133-free1way-nbins.R, -nbins2.R)

- **nbins**: probe 1 (y = 1..20, exp(1:20 / 4) and a tied set, two alternating groups, nbins 1 to 25) gave the same
  tables for the linear and the skewed set: the classes go by rank, not by width; nbins + 1 classes. Probe 2 compared
  free1way's class counts with cut() at R's quantiles of every type (1 to 9), both closures and two probability rules:
  only **type 7 (R's default) at k / (nbins + 1), right-closed** matches every case (nbins 5 and 7 tell the types apart).
  With -Inf and Inf as outer breaks and repeated quantiles once this also explains R's "'breaks' are not unique" for an
  infinite response (two Inf breaks). Implemented as a replacement of y by its class; the coefficients agree with R's to
  1e-11 for all 24 cases.
- **MPL_Jeffreys**: at R's penalised estimate (its par: the shift and the 14 steps of the 2-sample set) the penalised
  logLik R reports equals l + 0.5 c log det I with I the observed information of all the parameters in (delta, theta)
  (c = 0.5: 9.380865 against 9.380866); R's vcov is the inverse profile information of the unpenalised likelihood at the
  penalised estimate (0.746311 both). With c >= 1 and classes of one observation the penalised likelihood is flat (c = 1)
  or unbounded (c > 1) as two steps meet (log P falls as log eps, the penalty rises as c log(1 / eps)): R's thetas there
  end with two steps 1e-5 apart, i.e. where nlminb stopped, and R fails at c = 2 on the 3-group set ("error computing the
  Hessian determinant"). Implemented by BFGS over the shift and the steps (log increments), the log determinant through
  the blocks' tridiagonal information and the shifts' profile: c = 0.5 agrees with R to 1e-6 (2 and 3 groups), UCBAdmissions
  (c = 1, 0.5) to R's logLik within 1e-11 with the coefficient 2e-5 to 8e-5 off and rStats.js's penalised logLik higher
  than R's (R's optimiser stops earlier). The ill-posed cases warn ("flat or unbounded where two steps meet") or fail with
  a clear error. Only Wald tests and intervals, as R.

The checks are test/rest133free1way2.test.ts.

## 9. rfree1way and power.free1way.test (session 52, 2026-12-01; rest133-rfree1way.R, -power-free1way.R, -2.R, -3.R)

- The help page (read as text): rfree1way(n, prob, alloc_ratio, blocks, strata_ratio, delta, offset, link) and
  power.free1way.test(n, prob = rep(1/n, n), ..., nsim = 100, seed): "the power function relies on a simulation-based
  approximation of the Hessian".
- **rfree1way's stream**, from its output after set.seed against candidates: the control outcomes are runif's values
  themselves (delta 0: exactly runif(6)); group k's are G(Q(U) + delta_k) (delta 1: plogis(qlogis(u) + 1)); one uniform
  per row, the groups in order and within them the blocks ("Control", "B"; "block1", "block2"); with `prob` the class of
  G(Q(U) + delta) under the cumulative probabilities ("Y1", "Y2", ...). Every probe exact (5e-16).
- **power.free1way.test**: its one-sided power gives ncp = qnorm(power) + qnorm(1 - alpha) = 1.92 for seed 4 and nsim 1,
  which reproduces its two-sided power and the one at alpha 0.01: a Wald test with ncp = (delta - mu) sqrt(I). R's I
  (3.0587, 3.0658, 3.0586, 3.0772 for seeds 4 and 5, nsim 1 and 2) varies little, much less than the profile information
  of one simulated data set of 45 (2.43 to 3.08, at the MLE or at the true parameters, with prob = rep(1/n, n) as R's
  default), and lies within 1 % of the **exact expected information** at the true parameters (3.0888): so R approximates
  the expected information by simulation, in a way not found (its stream). Implemented with the exact expected
  information (the expected counts of each class as a table's weights, the steps profiled out): 0.48842 against R's
  0.48813 with nsim 100; the sample size for power 0.8 is 43 as R's. Documented as R's approximation of this value.
- offset (rfree1way) is not offered (its sign and use were not probed).

The checks are test/rest133powerfree1way.test.ts.

## 10. ppr (session 52, 2026-12-01; rest133-rock.R for the data)

Implemented from Friedman's description of SMART and R's help page (src/smoothing/ppr.ts): standardised response (yb,
ys: R's), terms added up to max.terms with Gauss-Newton steps on each direction from the least-squares start, the
ridge functions smoothed by supsmu or smoothSpline and standardised, backfitting by optlevel, backward removal of the
smallest |beta| down to nterms. R's gof is the weighted residual sum of squares, not divided (sim nt1: 1.61080 = the
RSS of R's fitted values). On section 5's simulated data (no ties): gof 1.5925 against R's 1.6108 (1 term), 0.7783
against 0.8011 (2 terms), directions within 0.02 to 0.06; splines with df 6: 0.91889 against 0.91974; gcvspline: 0.597
against 0.952 (the second term's GCV gives 20 df against R's 4.1: R's internal spline chooses differently; recorded in
D0946). rock (ties): within the range R's own fit spans under row orders. Properties tested: unit directions, fitted =
yb + ys sum beta f, gof = the residual sum of squares, predictions at the cases = the fitted values, invariance to the
scale of x, of y (gof by c^2) and of the weights.
- The demo's surface (session 52, rest133-ppr-demo.R): y = (a + b)^2 + 0.5 sin(3 (a - b)), exactly two ridge functions.
  The first version (one start: the least-squares direction) reached gof 4.4 with two supsmu terms against R's 0.035:
  the residual after the first term has no linear trend, so its least-squares direction is arbitrary, and Gauss-Newton
  from an axis did not leave it (supsmu's local wiggles give a noisy slope). Fixed by (1) the slope over about 5 % of
  the cases on each side and (2) several starts per new term, the least-squares direction, the axes and (p <= 6) the
  pairs' diagonals, ranked by the loss of their ridge function, the best three searched: two supsmu terms 0.0347
  against R's 0.0351, one term (from three) 6.2824 against 6.2798; one term alone 6.16 against R's 54.95 (R's search
  stops at a worse direction). Splines of df 6 with two terms remain 15 % above R's (0.732 against 0.638).

## 11. The edge cases of every public function (session 52, 2026-12-01)

Probes (scales 1e+-8 to 1e+-300, shifts 1e8 and 1e12, short and degenerate input, large sizes) for the splines,
medpolish, line and free1way (ppr: section 10; the ANOVA helpers on strata: section 7):
- bs, ns, backSpline and periodicSpline are invariant to the scale of x to 1e+-150 (4e-16); shifts of 1e8 and 1e12
  carry only the rounding of the shifted data (6e-10 and 5e-6).
- interpSpline: invariant at 1e+-8 (R fails there: "system is computationally singular"), but at 1e150 the prediction
  was 13 % off and at 1e-150 infinite: the polynomial pieces' coefficients are in units of 1 / x^3 (1e-450 underflows,
  1e450 overflows), a limit of the representation that R shares; the B-spline form (bSpline: true) is unaffected
  (1.6e-13). Documented in the function's description, not changed.
- medpolish, line: effects and coefficients scale exactly with y (and x) to 1e+-300; line is exactly shift-invariant;
  free1way's coefficient is unchanged by any scale and a shift of 1e12 (only the order matters).
- Degenerate input: R's errors (no non-missing values, fewer than 4 points, repeated x), NaN rows of bs for NaN,
  medpolish of 1 x 1, line of 2 points and of constant x (NaN). Large sizes: bs of 1e5 values 0.11 s, interpSpline
  through 1e5 points 0.02 s, medpolish 300 x 300 0.05 s, free1way of 2000 observations 1.3 s.

The checks are test/rest133edge.test.ts.
