- `rq` (method "br"), and through it `rqSummary` "nid"/"ker"/"boot", `rqPredict`, `rqPredictInterval`, `rqAnova`: with a covariate far from 0 (a calendar year) or nearly parallel columns the simplex could stop at a vertex that is not the minimum, without a warning (check loss 152.1 for 135.6). The vertex is now checked and the search goes on.
- `survfit` / `survfitCoxph` with a product of a covariate far from 0 and a 0/1 column: curves of 1 or NaN standard errors; now those of the model.
- `predictCrr` with a covariate far from 0: 0 or 1; now the incidence of the model.
- `clmPredict`, `fitted values`, `emmeans`, `clmSlice` of a `clm` with a scale covariate far from 0 (dates): probabilities 0, NaN means and standard errors; now those of the model.
- `clmConvergence` with a covariate far from 0 or in large or small units: error "computationally singular"; now the diagnostics.
- `clmScaleTest` with a covariate at 2.46e6: NaN row; now the test.
- `rqSummary` (se "rank"): with a covariate far from 0 the slopes' limits are those found about its midrange, and tied
  data no longer stop with "no feasible restricted basis" (except rarely at very far origins).
- `survreg`: a product term with a covariate far from 0 (x * z with x a date) is estimated instead of NaN.
- `clmm`: with such a product term the fit is that of the covariate about its midrange (it stopped short of the maximum).
- `clm`: a scale covariate a few ranges from 0 (112 to 150) no longer gives "Hessian is numerically singular" and NaN
  standard errors.
