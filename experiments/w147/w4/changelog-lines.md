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
- `contrast`: `reverse` now reverses trt.vs.ctrl, trt.vs.ctrl1, trt.vs.ctrlk and dunnett (the control minus each
  treatment), consec (each level minus the next) and mean_chg (the changes negated), as emmeans; it was ignored there.
  `simple = "each"` gives the simple contrasts of each variable within the levels of the others, bound into one grid
  as emmeans' data frame of its list of them ("." in the columns a part has none of; each part keeps its families and
  adjustment, and the summaries list the notes of only some parts after "The following messages apply only to some
  rows:"); it gave an empty table. A name in `simple` that is not a variable of the grid (`"all"` too) is an error (it
  gave an empty table).
- `emtrends`: the trends of the ordinal probability modes (cum.prob, exc.prob, prob, mean.class; clm, clmm, polr) and
  of a clm with a scale model in every mode are the difference quotients of the mode's values, with the delta-method
  standard errors from their Jacobians, as emmeans (they were 0 with standard errors 0); `regrid` other than
  "response" gives the trends of the values on that scale, as emmeans (it was an error), and "identity" is "response".
- `emmTest` with `joint: true`: a group with non-estimable rows is tested on its estimable part, with the note "e",
  as emmeans and `jointTests` (it was NaN, "nonEst").
- `emmeans`, `refGrid` and the other grids: a covariate kept as a factor (`covKeep`) takes part in the detection of
  nesting from the data, as emmeans (`x %in% (A*B)` for a covariate whose values each occur with one combination);
  the summaries say "Results are averaged over the levels of: 1 nuisance factors" and "Degrees-of-freedom method:
  user-specified" as emmeans.
- `rmaMh` and `rmaPeto` take `bi` or `n1i` and `di` or `n2i` independently, as metafor (a mixed form was an error);
  `rma`'s EB estimator no longer bounds its root by `control.tau2Max` (PM's and PMM's bound in metafor; a root beyond
  it gave NaN); `metabias` defaults to the Harbord test for the odds ratio when `counts` are given, as meta (Egger
  before).
- Differences from R: D1536 (`glmer` fits where lme4's penalised IRLS ends in NaN), D1537 (`survfitCoxph`'s
  `at.stdErr` is the standard error of the cumulative hazard; R's `summary(fit, times)` gives that of the survival),
  D1538 (emmeans' emtrends adds the offset argument to the trends), D1539 to D1545 (emmeans: contrast's reverse with
  pairwise, regrid "identity", the contrasts not supported (exclude/include with interaction contrasts, simple as a
  list, combine), the df of a joint test, the mean of the class probabilities, joint_tests' errors, the static offset
  column), D1546 (netmeta's reference group when none is given), D1548 (emmeans' emtrends of a clm with a scale model
  in the latent, linear.predictor and mean.class modes are not the difference quotients of its own emmeans;
  rStats.js's are).
