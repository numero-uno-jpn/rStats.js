# Formula extension: transformations, poly, scale, splines, offset, factor, the dot and Surv formulas (1.22.0)

Reference basis: the documentation of R 4.6.2's stats (`formula`, `terms.formula`, `model.frame`, `model.matrix`,
`poly`, `scale`, `offset`, `makepredictcall`, `predict.lm`), splines 4.6.2 (`ns`, `bs`, `splineDesign`) and survival
3.8.12 (`Surv`, `strata`, `cluster`, `coxph`, `survfit.formula`, `survfit.coxph`, `survreg`, `cox.zph`), and the
books they cite (de Boor's A Practical Guide to Splines for the B-spline bases; Chambers and Hastie's Statistical
Models in S for formulas and safe prediction). R 4.6.2 public-call results (x86_64) in `experiments/formula122-*.R`,
every attempt (the failed ones too) in `experiments/formula122-log.md` (cited as "log n"), summaries on Issue #572.
No R or package source was consulted.

## Scope (decided by the user, 2026-11-29: all as recommended)

- **Formula functions in every formula entry point** (about 20: `lm`, `glm`, `aov`, `lmer`, `glmer`, `multinom`,
  `polr`, `rlm`, `rq`, `geeglm`, `tobit`, `betareg`, `manova`, `lda`, `step` and the functions that refit, the
  formula tests, ...): `log()`, `log2()`, `log10()`, `log1p()`, `exp()`, `sqrt()`, `abs()`, `I()` arithmetic,
  transformed responses, `poly()` (orthogonal and raw), `scale()`, `ns()`, `bs()`, `offset()`, `factor()` and the dot,
  with predictions on new data that reuse the fitted bases (safe prediction).
- **Formula interfaces for survival:** `coxph`, `survfit`, `survreg` and `coxZph` with `Surv(time, status) ~ ...`,
  `strata()` and `cluster()`.
- **Docs:** a table of R code patterns and their rStats.js form; the first chapter of the analysis guide (comparing
  groups), English and Japanese.

## What R does (log 1-3)

**Term labels and coefficient names (log 2.1-2.2).** A call in a term is labelled as R deparses it: spaces around
binary `+`, `-`, `*`, the comparisons and `=` of named arguments, after commas; none around `/` and `^`, none inside
parentheses; numbers as R prints them (`1e3` → `1000`, `0.50` → `0.5`); strings in double quotes. A factor or
logical term appends the level (`factor(cyl)6`, `I(x > 6)TRUE`); a multi-column term appends the column name
(`poly(x, 2)1`, `ns(x, df = 3)2`); interactions join with `:` (`log(x):gb`). `x^2` without `I()` is the formula
operator.

**Responses (log 2.3).** Any of the calls, `I()` or bare arithmetic (`y / 10`, labelled `y/10`) on the left; the
model frame's first column is named by the label.

**Values a transformation cannot take (log 2.4).** An infinite value in a predictor (log 0) stops the fit with
"NA/NaN/Inf in 'x'"; NaN (log −1, sqrt −1) warns "NaNs produced" and the row is dropped as missing. In predictions on
new data: −Inf and NaN with the warning, no error.

**factor() (log 2.5).** Numeric levels sorted as numbers; character columns give the same fit with or without
factor(); `levels =` sets the order (and the reference level); a level not seen in the fit is an error in predict
("factor factor(cyl) has new level 5").

**The dot (log 2.6).** All columns of the data except the variables of the left-hand side; variables used on the
right-hand side are not removed (`y ~ . + log(x)` keeps x; a variable used only in `offset()` stays in the dot).
`. - z`, `.^2`, `. * g` expand as if the columns were written out.

**offset() (log 2.7).** In the formula and as the argument: the same fit; both are evaluated on new data in
predict; several offsets and the argument add; not a coefficient; in lm subtracted before the fit and added back in
fitted and predicted values; `y ~ offset(o)` fits the intercept only.

**poly() (log 1.1).** Orthogonal polynomials by the three-term recurrence; kept for prediction: `coefs = (alpha,
norm2)` (alpha of length degree; norm2 of length degree + 2, starting 1 and n). `raw = TRUE`: the powers. Two
variables: the products of the per-variable bases up to total degree, columns "1.0", "2.0", "0.1", "1.1", "0.2".
Errors: degree ≥ the number of unique points; missing values.

**scale() (log 1.2).** Centre = mean, scale = √(Σ v² / (n − 1)) of the centred values v (the sd), or of x itself
with `center = FALSE` (16.68 in log 1.2, exact); a
constant column has scale 0 (NaN values, no warning); `center`/`scale` may be FALSE or numbers.

**ns() and bs() (log 1.3-1.4).** Interior knots at the equally spaced type-7 quantiles of x, their number df − 1 −
intercept (ns) or df − degree − intercept (bs); boundary knots at the range unless given. ns is linear beyond the
boundary knots; bs extrapolates its pieces and warns "some 'x' values beyond boundary knots may cause
ill-conditioned bases". The bases (log 4, all within 1e-15): bs = the B-splines of order degree + 1 on the knots with each boundary
knot repeated degree + 1 times (first column dropped without intercept), continued beyond the boundary by the
boundary piece; ns = the cubic B-splines times columns 3.. of the Householder QR (LINPACK's signs) of the k × 2
matrix of second derivatives at the boundary knots, linear beyond them; poly = the three-term recurrence with alpha
and norm2, the same recurrence on new x for prediction.

**Safe prediction (log 1.5-1.6).** `poly`, `scale`, `ns` and `bs` written as a term (or inside an interaction) reuse
the fitted parameters on new data. Nested inside another call (`I(scale(x)^2)`, `log(poly(...))`), R recomputes them
from the new data, which gives different predictions (log 1.6: with scale, exact). See choice 2.

**Surv formulas (log 3).** Status 0/1, 1/2 (2 = event when all values are 1 or 2), logical, or an expression
(`status == 2`); named arguments `time`, `time2`, `event`; three arguments for counting-process data.
- coxph: `strata()` removes the stratifying variables from the coefficients, keeps the label `strata(sex)`; several
  variables cross; an interaction with a stratum is named `age:strata(sex)sex=2`. `cluster()` is dropped from the
  term labels, gives the robust variance with `naive.var`, and equals the argument `cluster =`.
- survfit: strata named `sex=1`; with two variables `sex=1, ph.ecog=0` (only the combinations present, in the order
  of the first variable then the second); `strata(sex)` gives `strata(sex)=sex=1` and `factor(sex)` gives
  `factor(sex)=1`. On a Cox fit with new data: one curve per row; with strata, one per stratum.
- survreg: `strata()` gives one scale per stratum, named `sex=1`; the stratifying variable may also be a term;
  `cluster()` the robust variance and naive.var.
- cox.zph: one row per term (a factor one row with its df, `poly(age, 2)` one row with df 2, `terms = FALSE` one
  per coefficient), then GLOBAL; no row for strata.

# Choices (decided by the user, 2026-11-29: all as recommended)

1. **The language accepted inside a formula.** Proposed: the calls listed in the scope (and `Surv`, `strata`,
   `cluster`), with arguments that are column names, numbers, strings, `TRUE`/`FALSE`, `c(...)` of those, and the
   operators `+ - * / ^ %% %/%`, comparisons, `&`, `|`, `!` inside `I()`, the arguments of the calls and the left-hand
   side. Named arguments: `poly(x, degree, raw)`, `scale(x, center, scale)`, `ns(x, df, knots, intercept,
   Boundary.knots)`, `bs(x, df, knots, degree, intercept, Boundary.knots)`, `factor(x, levels)`, `log(x, base)`.
   Anything else is an error that names the call (R would evaluate any function; rStats.js has no evaluator for
   arbitrary code). Alternative: a smaller set (no comparisons and logical operators).
2. **Nested calls in predictions** (`I(scale(x)^2)`, `log(scale(x))`, `exp(poly(x, 2))` ...). R recomputes the
   inner call from the new data (log 1.6), which makes the prediction depend on the other rows of the new data.
   Decided: **safe everywhere** — every `poly`, `scale`, `ns`, `bs` keeps its fitted parameters wherever it
   appears; listed in "Departures from R" with the example. Alternative: as R.
3. **Term labels and coefficient names.** Proposed: R's deparse form (normalised spacing, R's printing of numbers),
   so that names match R's output and R scripts that index coefficients by name port as written. Alternative: the
   text as typed.
4. **Infinite and NaN values made by a transformation.** Proposed: as R — an infinite value in a predictor or the
   response is an error (rStats.js's message, naming the term), NaN rows are dropped as missing with a warning; in
   predictions −Inf and NaN are returned. Alternative: drop infinite rows too, with a warning.
5. **survfit stratum names.** Proposed: as R, including `strata(sex)=sex=1` and `factor(sex)=1`, so that names
   compare with R. Alternative: always `sex=1`.
6. **The entry points for survival.** Proposed: overloads like glm's — `coxph(formula, data, options)`,
   `survfit(formula, data, options)` (and `survfit(coxFit, { newdata })` for a Cox fit from a formula),
   `survreg(formula, data, options)`; `coxZph` takes either fit. The array forms stay. Alternative: new names
   (`coxphFormula`, ...).
7. **Predictions on new data.** Proposed: every formula fit that already predicts takes new data with the
   transformed terms (lm, glm, multinom, polr, rlm, rq, geeglm, betareg, tobit, lda, mixed models, coxph, survreg);
   factor levels unseen in the fit are an error as R.

# Departures from R (R's errors are not imitated; the user, 2026-11-27)

1. **Nested calls are safe** (choice 2): `I(scale(x)^2)`, `log(poly(x, 2))` and the like reuse the fitted parameters
   in predictions; R recomputes them from the new data (log 1.6).
2. **Scales and a common value** (log 5.1, 6.1-6.2): poly, scale, ns and bs give the same coefficients and predictions
   for x × 1e±300 and 1e15 + x as for x, in every entry point; R fails (errors, NA, NaN) or loses digits there. The
   knots and scale's centre are differences from the smallest x (kept with it in the state).
3. **New data without a variable of the formula** is an error ("object 'x' not found"); R takes the variable of the
   fit from the formula's environment (log 5.6).
4. **A knot beyond the boundary knots** in bs(): the fitted values are R's, the coefficients are of another basis of
   the same space (log 5.4).
5. **survreg with cluster()** is an error (the robust variance of survreg is not implemented); **survfit on a Cox fit
   with strata or counting-process data** is an error (survfitCoxph supports neither). **aggregate()** takes plain
   columns only (it is not a model). **offset()** is an error in the fits that do not take an offset (lmer, rlm, rq,
   multinom, betareg, tobit, manova); lm, glm, glmer and survreg take it (geeglm and polr read `offset(column)` as
   before).

# Implementation (2026-11-29)

- `src/models/formulaExpr.ts`: the expression language of calls (parser, R's deparse, evaluator), poly, scale, ns, bs,
  factor and their state (by the call's label).
- `src/models/formula.ts`: a call is one token (its label the variable's name), a response may be a call or
  arithmetic, `offset()` is a variable but not a term, `.` leaves out every variable of the response.
- `src/models/modelMatrix.ts` (`design`, `evaluateCalls`): the calls evaluated on all rows of the data, variables of
  several columns (`matrix` frame variables), the offset, the infinite values of calls as R's error, the state for
  predictions (`formulaState`: a prediction reuses it).
- `src/models/formulaPredict.ts`: the model matrix of new data for a fit (lm, glm, coxph, survreg), and the state kept
  with the fits that rebuild their own designs (multinom, polr, betareg, rq, geeglm; lmer and glmer recompute it
  from their snapshot).
- `src/models/survivalFormula.ts`: Surv(), strata(), cluster(), the names of strata and of survfit's groups.

# Edge-case plan (from the start; every published function on every axis)

Scales 1e±300 and a common value 1e15 in x for poly (orthogonality), scale, ns, bs; ties and few unique values (poly
degree, bs knots that coincide); n = 1, 2, 3; zero variance (scale 0, poly); collinear bases (poly with ns of the
same x); missing values in x, in an offset, in the response; NaN and ±Inf made by log, sqrt; new data outside the
boundary knots, with one row, with a new level, with a missing column; weights with each call; the dot with every
column used, with no column left, with character and logical columns; offsets with zero and negative values (log);
Surv with all censored, one event, ties, empty strata, one stratum, a cluster of one, counting process with
intervals of zero length; large n (1e5 rows) for the bases and the survival formulas.
