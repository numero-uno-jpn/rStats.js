# How R's ANOVA helpers, splines functions, ppr, medpolish, line and free1way behave (1.33.0, draft)

Behaviour of R 4.6.2 (x86_64) found in `experiments/rest133-log.md` (sections in brackets). Clean room: help pages, papers
and exported functions' output only. Draft for the owner's decisions.

## What rStats.js has already

- `aov` (formula, Error strata via `aovStrataFit`: tables only), `aovSummary`, `anova`, `lm` with `LmFormulaResult`
  (`effects`, `x`, `qr`, `assign`, `termLabels`, `coefNames`, `rows`, weights): enough to build `proj`, `model.tables`,
  `se.contrast`, `alias`, `dummy.coef` on top. `AovStrataFit` has no projections: they must be added (the strata's
  orthogonal projectors).
- The bases of `bs` / `ns` exist inside the formula code: `splineBasis`, `bsplineValues` in `src/models/formulaExpr.ts`
  (exported but internal), verified to 1e-15 in 1.22.0 (including predictions with the fitted knots). Standalone `bs` / `ns`
  need only a public wrapper with R's attributes, `df`/`knots` rules, the warnings and `predict`. No `splineDesign`,
  `interpSpline`, `periodicSpline`, `backSpline`, `polySpline` anywhere. `src/numerics/interp.ts` has `spline`/`splinefun`
  (stats' splines, not the same objects).
- `supsmu` is in `src/timeseries/stl.ts` (doc: "Tied x are not handled as R does"); no `smoothSpline` yet (both belong to
  1.30.0). **ppr depends on both and on a different internal smoother (see below).**
- `polr`, `clm` (links logit, probit, cloglog, loglog, cauchit), `optim`, `kruskalTest`, `friedmanTest`, `wilcoxTest`,
  `mantelhaenTest`, `mcnemarTest` for free1way's cross-checks. Nothing called medpolish, line, free1way.
- `docs/r-functions.md` lists none of the functions of this version.

## ANOVA helpers (log 1, 2)

Proposed API (camelCase, on the existing fits): `modelTables(fit, { type?: "effects" | "means", se?, cterms? })`,
`seContrast(fit, contrast, { coef?, data? })`, `proj(fit, { onedf?, unweightedScale? })`,
`replications(formulaOrData, data?)`, `alias(fitOrFormula, { complete?, partial?, partialPattern? }, data?)`,
`dummyCoef(fit, { useNa? })`.

Rules (all verified exact):
- `proj`: columns "(Intercept)", terms, "Residuals" (onedf: coefficient names, aliased columns dropped); row sums = y;
  column sums of squares = sequential SS; strata: one matrix per stratum; weights: columns scaled by sqrt(w), unweighted
  scale divides by it; NA rows dropped.
- `modelTables`: balanced: effects = the term's projection cell means; effects se = sigma / sqrt(r); means se of
  differences = sigma sqrt(2 / r). Unbalanced: effects = cell means of the sequential projection; means = cell means of
  (grand mean + projections of the term and its margins); no se, message "Design is unbalanced - use se.contrast() for
  se's". Strata: effects tables with the se of the stratum where the term lives; means se: warning "SEs for type 'means'
  are not yet implemented".
- `seContrast`: sigma sqrt(w' H w), H the hat matrix, w the contrast on observations (list form: coef_k / n_k on cell k,
  default coef the first Helmert contrast (-1, 1)); in strata sigma_s |w|^2 / |P_s w| in the stratum of the contrast.
  Weighted: sigma_w |Q' w| with the weighted sigma and Q.
- `alias`: Complete = R11^-1 R12 of the pivoted QR; Partial = strict upper triangle of cov2cor(vcov); omitted when empty;
  returns numbers (R prints Complete as fractions).
- `replications`: vector if balanced else a list of count tables; formula all terms, data frame main terms.
- `dummyCoef`: per term over original levels, aliased = 0 (NA with useNa).

Errors/warnings to keep: see log 1.1, 1.5, 1.6, 2.1.

## Splines (log 3)

Proposed API: `bs(x, { df?, knots?, degree?, intercept?, boundaryKnots?, warnOutside? })` and `ns(x, {...})` returning
`{ basis, knots, boundaryKnots, degree, intercept, colnames, warnings }` plus `predictBasis(obj, newx)`;
`splineDesign(knots, x, { ord?, derivs?, outerOk? })`; `interpSpline(x, y, { bSpline? })`, `periodicSpline(x, y, { period?,
ord?, knots? })`, `backSpline(spline)`, `polySpline(spline)`, `predictSpline(spline, x, { deriv? })`, `splineKnots`,
`splineOrder`. Facts: log 3.1 to 3.6 (exact structure of the representations: npolySpline Taylor table, nbSpline knots by
reflection and coefficients from the natural conditions, pbSpline knots by wrapping).

## ppr (log 5)

Deterministic, but R's smoother is SMART's own (not supsmu, not smooth.spline) and the optimiser path is chaotic on ties
and awkward data. A port from Friedman (1984) alone cannot be expected to match to 1e-6.

## medpolish and line (log 4)

`medpolish(x, { eps?, maxiter?, naRm?, traceIter? })` returning `{ overall, row, col, residuals, name, trace, converged }`;
`line(x, y?, { iter? })` returning `{ coefficients, fitted, residuals }`. line's rule is fully found (log 4.2).

## free1way (log 6)

Proposed API: `free1way(y, groups, { blocks?, event?, weights?, link?, mu?, nbins?, exact? })` or formula form, a table form;
`summary(fit, { test, alternative })`, `coef(fit, { what })`, `confint(fit, { test, level, what, parm })`, `vcov`, `logLik`.
Model, statistics and equivalences: log 6.1 to 6.6 (everything verified for uncensored data; censored without ties of events
and censorings verified). Reuse: `optim`/`polr` machinery for the profile fit; `wilcoxTest`, `kruskalTest`, `friedmanTest`,
`mantelhaenTest`, `mcnemarTest` as test oracles.

## Choices (to be decided by the owner)

1. **model.tables with weights.** R accepts silently (help: not supported) and returns tables unlike the unweighted ones.
   Recommended: error "weighted aov is not supported".
2. **Unbalanced se.** R: none plus a message. Recommended: as R (message in `warnings`).
3. **Covariates in model.tables.** R warns "non-factors ignored: x", then printing crashes. Recommended: the warning, tables
   for the factors, no crash.
4. **proj with a zero weight.** R errors obscurely. Recommended: zero rows for zero-weight observations (as lm handles them).
5. **dummy.coef of a multi-column numeric term (poly).** R shows an incomplete table. Recommended: all columns.
6. **bs degree.** R truncates a non-integer degree, errors below 1. Recommended: as R.
7. **ns with knots outside the boundary knots.** R: "NA/NaN/Inf in foreign function call". Recommended: a clear error.
8. **splineDesign negative derivs** (silently 0 in R). Recommended: error.
9. **sparse = TRUE.** No Matrix in rStats.js. Recommended: leave out (dense only).
10. **interpSpline `period`** (ignored by R) and **`ord` != 4** (R fails). Recommended: error "use periodicSpline" and "only
    cubic splines".
11. **interpSpline at x scale 1e8 / 1e-8** (R fails). Recommended: scale-free implementation (map x to [0, 1]); not imitated.
12. **backSpline.** Interior pieces known; end-piece rule not derived; decreasing input gives garbage in R. Options: (a)
    implement the interior Hermite pieces and the empirical sign rule for the ends (matches 12 datasets), (b) exact Hermite
    inverse everywhere (documented difference), (c) leave out. Recommended: (a) with a follow-up of designed probes before
    release, decreasing splines handled correctly (documented difference).
13. **ppr.** Options: (a) leave out; (b) implement from Friedman (1984) with the smoothers of 1.30.0 and document that
    results agree only roughly (gof within a few percent on tie-free data), no fixtures at 1e-6. Recommended: (a) leave out
    of 1.33.0 (state in the docs); revisit after 1.30.0.
14. **ppr nterms > max.terms** (R returns an inconsistent fit). Recommended (if implemented): error.
15. **medpolish maxiter = 0** (R runs two passes through `1:0`). Recommended: zero iterations with the warning, or error;
    not imitated.
16. **medpolish NA with naRm = FALSE.** R's error text comes from the convergence test. Recommended: a clear error.
17. **line with Inf and heavy ties.** R keeps Inf in the medians and returns -Inf/Inf slope when xL = xR. Recommended: as R
    (documented), NaN where R gives NaN.
18. **line iter < 1 or NA** (R: median(y), slope 0). Recommended: error "iter must be a positive integer".
19. **free1way separation / non-finite estimates.** R reports a finite huge coefficient (47.8, se 1e5). Recommended:
    `Infinity` (or NaN se) with a warning "the estimate is not finite".
20. **free1way fractional and negative weights.** R fails on fractional. Recommended: support fractional, error on negative.
21. **free1way Monte Carlo (`B > 0`).** The stream's use is unknown. Recommended: not stream-matched (document), or leave out.
22. **free1way with Inf in y.** R: "'breaks' are not unique". Recommended: a clear error.
23. **free1way censored ties of events and censorings.** Convention not found. Recommended: implement the no-ties rule, and
    for ties use the standard convention (censored after events) with a documented possible difference until probed.

## Scope questions

- **Order of work** (cheapest first): line, medpolish; bs/ns public wrappers; splineDesign, interpSpline, polySpline,
  periodicSpline, knots/order; proj, replications, dummyCoef, alias; modelTables, seContrast (strata + efficiencies need the
  stratum projectors); backSpline (after probes); free1way last.
- **free1way is the largest part** (about 1 to 2 versions' worth of a normal item): fit + 4 tests + intervals by inversion
  + transforms + strata + censoring. Cost of including: profile Newton with many nuisance thetas (use the Hessian structure,
  block-diagonal), root finding for the Permutation/Rao/LRT intervals, an exact permutation distribution (2 samples).
  Could be split: free1way (uncensored, asymptotic tests, Wald/LRT/Rao/Perm intervals) first; censoring, exact, B, Jeffreys,
  power.free1way.test / rfree1way later.
- **Power functions** (`power.free1way.test`, `rfree1way`): leave out (RNG, simulation-based).
- **Sparse, plot methods, formula method of interpSpline, `xyVector` class:** leave out (plain objects with x, y).
- **ppr:** leave out (Choice 13).

## Rough size

Easy: line, medpolish, bs/ns, splineDesign, interpSpline, polySpline, periodicSpline, replications, proj, dummyCoef,
alias (about 11 small functions). Medium: modelTables, seContrast with strata and efficiencies, backSpline. Hard: free1way
(about 8 functions/methods). ppr: infeasible to match.

## Decisions (2026-12-01)

The owner delegated the decisions to Claude, each reviewed one by one. As recommended, except 13 and 21 and the power
functions (the owner's decision of 2026-12-01 was to support all of R's functions of the plan):

1. model.tables with weights: an error.  2. Unbalanced: no se, the message in `warnings`.  3. Covariates: R's warning,
the factors' tables.  4. proj with a zero weight: zero rows.  5. dummy.coef of poly: all columns.  6. bs degree: as R.
7. ns with knots outside: a clear error.  8. Negative derivs: an error.  9. sparse: left out (dense only).
10. interpSpline period / ord != 4: errors.  11. interpSpline: scale-free.  12. backSpline: (a), with designed probes of
the end pieces before release; decreasing splines handled correctly (documented).
13. **ppr: implemented** from Friedman (1984) with 1.30.0's smoothers, documented as agreeing with R only roughly (R's
SMART is chaotic on data with ties: its gof changes by 40% when the rows are reversed); tested by properties and by gof
within a few percent of R's on tie-free data. Done after 1.30.0's supsmu fix.
14. ppr nterms > max.terms: an error.  15. medpolish maxiter = 0: zero iterations with the warning.  16. NA with
naRm = FALSE: a clear error.  17. line with Inf and ties: as R.  18. line iter < 1: an error.  19. free1way separation:
Infinity with a warning.  20. Fractional weights supported, negative an error.
21. **free1way B > 0 (Monte Carlo): implemented**; its use of the stream probed first; if not found, rStats.js's own
draws documented as not R's stream.
22. Inf in y: a clear error.  23. Censored ties: the standard convention (censored after events), documented, probed
further before release.

Scope: order of work as proposed (line, medpolish, bs/ns, the spline objects, the ANOVA helpers, backSpline, free1way,
ppr). free1way in two steps within 1.33.0 (uncensored asymptotic first; then censoring, exact, Monte Carlo, Jeffreys).
`power.free1way.test` and `rfree1way` included (their streams probed; if not found, own draws documented). Sparse
output, plot methods and the formula method of interpSpline left out.
