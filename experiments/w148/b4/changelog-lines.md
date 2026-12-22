### Added
- `coxphResiduals`: the types `"martingale"`, `"deviance"`, `"schoenfeld"`, `"scaledsch"` and `"partial"` (survival's `residuals.coxph`), with strata, case weights (`weighted`), Efron's and Breslow's ties, counting-process data, offsets and factor terms (a column per term for `"partial"`); compared with R in `test/coxphResid2.test.ts` (80 cases).
- `coxph`: `ties: "exact"`, the exact (discrete-time, conditional logistic) partial likelihood, with strata, offsets and counting-process data; case weights and the robust variance are errors, as in R. The score, dfbeta, Schoenfeld and scaled Schoenfeld residuals, `coxZph` and a frailty term are errors with it (R has none of them either, except `cox.zph`). `test/coxphExact.test.ts`.
- `concordance`: Harrell's concordance of a survival time with a score, or of a Cox fit with its linear predictor, with the pair counts, the variance (infinitesimal jackknife) and the standard error; weights, strata and `reverse`. `test/concordance.test.ts`.
- `survfitCoxph`: the option `scale` (R's `summary.survfit(scale = )`): `time`, `median` and the times of `at` are divided by it.
- `survreg`: `cluster` (a `cluster()` term in the formula) and `robust`: the robust sandwich variance (`var`, with the model-based one as `naiveVar`, `usedRobust`, `nCluster`) and the table's standard errors, z and p. `test/survregCluster.test.ts`.
- `survfit` with `id`: the result's `nId` (R's `n.id`), which the summary table has in place of `n.max`.

### Changed
- `survfit` with `id`: the table's column `n.max` is `n.id` (the number of subjects of each curve), as R's.

### Fixed

### Differences
- D0621 and D0834 rewritten for what is now supported; D1007 removed (resolved); D1581 added (`coxph` exact: the iteration count from a far `init`).
