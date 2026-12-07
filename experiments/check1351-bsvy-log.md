# 1.35.1 P3: survey's svyglm (fuzz1351-tests-Bsvy) (2026-12-05, session 56)

New experiment of the tests area's group B (p3v-done.ja.md listed svyglm as not started). x86_64 R
(`rstats-oracle-amd64:4.6.2`) by standard input, black-box only (clean room). 372 cases, R about 46 s.

## Design

- svyglm(y ~ x1 + x2, design = svydesign(ids = ~1, weights = ~w, data), family) and summary's coefficient table,
  vcov, dispersion, deviances, df.residual, converged. weights default: the design without weights (R warns "No weights
  or probabilities supplied, assuming equal probability" when the design is made; the test passes weights of 1 and
  adds that warning). family.family, quasi's family.variance, and a power link (link.power and family.link.power are
  both R's family object's link power(p): svyglm has no link argument; one at a time). epsilon, maxit (its levels <0 and
  0 marked error in the factors table: one row each, R's "maximum number of iterations must be > 0").
- Data by the family's kind (as the gee experiment), the axes on x1 (and y: constant, offset, outlier for the gaussian
  kind, separation), the weights' axes (weights0, weightsExtreme, weightsFrac; forbidden with weights default).
- fn-map entry: R's family.family, family.variance, family.link.power and link.power are the export's nested keys
  (camelOptions would make familyFamily etc., which reach no key: 923 pairs counted uncovered until mapped).

## Chronology

1. quasi(variance = variance) in a helper: quasi reads its argument unevaluated, so R saw the variance "variance" (126
   errors). quasi_of writes each variance out; rerun.
2. maxit 0 and below were 140 of 367 cases (R errors): the two levels marked error in the factors table (one row
   each); arrays regenerated; rerun (372 cases).
3. Differences, all of known or decided kinds:
   - D0732: the quasi family is not available in svyglm.
   - NEW-reg-54 (decided earlier for geeglm, GlmOptions.link's TSDoc): a power link with a family other than quasi is
     an error; R's family functions take any link object (the R values: experiments/fuzz1351-tests-Bsvy.json, every
     family gives values for some powers). glm itself is unchanged.
   - D0401's kind (as geeglm's): maxit in (0, 1) is an error (glm runs the integer part); R's 1:0.5 runs one iteration.
   - NEW-Bsvy-1 (deliberate, new): a sampling weight of 0 is an error; survey fits without the row and counts it in n.
   - D0517 (R's glm.fit warning: no convergence or separation), D0975 (a constant response), D0733 (x1 near 1e±300).
   - NEW-Bsvy-2 (design, for the owner to decide): with a missing x1 or y the test passes the complete rows; survey's
     design keeps every row in its n, so R's standard errors are sqrt(n² / (n² − 1)) larger (case 357: n = 16 with one
     missing, 16/15 against 15/14). rStats.js's svyglm has no rows with missing values to keep (matrix input).
4. Result: every difference known, newBySet 1 / 0 / 0. Coverage: pairs 0.

## Differences database (proposals)

- NEW-Bsvy-1 (deliberate) (en) "A sampling weight of 0 (an infinite inverse probability) is an error in svyglm; survey
  fits without that row but counts it in n." (ja) 「標本の重み 0 (逆確率が無限大) は svyglm で誤り。survey はその行を
  除いて当てはめるが n には数える。」
- NEW-Bsvy-2 (design, pending) (en) "svyglm takes complete rows only; survey's design keeps the rows with a missing
  value in n (the factor n / (n − 1)), so with m rows missing its variances are (n + m)(n − 1) / ((n + m − 1) n) times
  rStats.js's on the complete rows." (ja) 「svyglm は欠測のない行だけを受ける。survey の設計は欠測のある行も n に数える
  (n / (n − 1) の係数) ので、分散が少し大きい。」
- D0401's kind for svyglm's maxit in (0, 1), NEW-reg-54 for svyglm: add svyglm to those entries.
