# W4: lines for CHANGELOG 1.47.0 (English; for the owner to place)

- Comparisons with R: every option and option value of the randomized comparisons' list that no comparison reached
  before (236 options, 265 values and naResid at the start of W4) is now compared on covering arrays, in a new area of
  experiments, `gaps` (experiments/fuzz1351-gaps-*.R, test/fuzz1351-gaps-*.test.ts, fixture
  test/fixtures/fuzz1351/gaps.json), or exempt with its reason (briefs/check-1.35.1/exempt.json).
- `coxph` (and `survfitCoxph`, which fits one): the warning "For numerical accuracy, tolerance should be < eps" where
  `control.tolerChol` is not below `control.eps`, as R's `coxph.control` (the fit goes on, as R's).
- `survreg`: a scale given with the `rayleigh` distribution gives R's warning "Rayleigh has a fixed scale, user
  specified value ignored", as the exponential distribution already did.
- `coxZph` of a fit from a formula with the user's `terms` groups: a group that is exactly the columns of one formula
  term is named by the term and a single column by its coefficient's name, as R names them (they were `g<k>` and
  `x<column>`, the names of a fit from arrays).
- Differences from R: D1536 (`glmer` fits where lme4's penalised IRLS ends in NaN), D1537 (`survfitCoxph`'s
  `at.stdErr` is the standard error of the cumulative hazard; R's `summary(fit, times)` gives that of the survival).
