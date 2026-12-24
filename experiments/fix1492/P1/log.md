# Block P1 (O1 to O7 of experiments/review4/ordinal.md): log, in order of time

- search.mjs, rand.mjs: the fit at an origin c (100, 2000, 45000, 2.46e6), unit (1e-6 to 1e4) and offset constant (3, 1000)
  against the fit at the origin. bits.mjs: 441 fits on ordinary data, before and after, compared to the bit.
- One rule for the coordinates (src/models/ordinalBasis.ts): columns are centred one by one as before; where the share of a
  column that is left after the constant and the columns before it is small, the fit is made on the residuals of the columns on
  each other, Q = (X - m) T, T upper triangular. The bound follows from how the fit uses the Hessian: clm (exact derivatives)
  1e-3, clmm (numerical Hessian, steps 1e-3) 0.1, polr (stops at a small score) 0.1. It replaces clmm's "1000 half-ranges".
  In clm the nominal and location columns are taken together (one space), the scale columns apart (0.1, only if centred).
- One rule for a constant in an offset: it goes into the thresholds when it is above 8 (the latent scale has unit spread) or a
  scale covariate is centred.
- O1, cause: with centred scale covariates the offset enters times exp(-kappa), so that its CONSTANT was taken as information
  on zeta, (offset x centre)^2, and the unscaled Hessian looked singular. The constant is taken out. What a non-constant
  offset tells about zeta is real (with one, the likelihood does depend on the origin of the scale covariate: the scale at
  z = 0 is 1 and the offset has the coefficient 1), so singularity is judged after a parameter whose information is above the
  number of cases is brought back to it. Scaling every parameter to a unit diagonal was not done: it hides the vanishing
  information of separated data (code 1 there is wanted). fixed.
- O2, cause: the null basis was made of the design without the constant. The column [1] is added, as for clm and polr. fixed.
- O3 fixed (bound above). Found with it: the search could stop with a gradient of 1 to 4 after two Newton steps
  (seed 2, nAGQ = 5, z + 100: log-likelihood 4e-6 below the maximum): further steps while the last was above 1e-5; and a
  variance that ends near 0 but not at it is tried at 0 (seed 3, (z|s): code 1 where the origin gave the bound). fixed.
- O4 fixed. Also polr: standard errors 1e-5 off at +2000, 2e-4 at +2.46e6, "score did not converge" for some, profile limits
  NaN from +45000. clm: predictions, profile limits, slices, condH, clmConvergence and emmeans go through the basis.
  First tried for the profiles: holding the coefficient as an offset from the last fit's values; there is no likelihood a
  standard error away for a coefficient at the origin of a far covariate. The others now start where the covariance takes them.
  First version of the scale products: "sca.z:hv" had the lower limit 0.018 (z + 500) for -0.0134: a Newton run that had not
  converged; the scale columns are on the basis whenever they are centred. -0.0134 at every origin now.
- O5 fixed: the null basis from the rows of positive weight, as lm and glm.
- O6 fixed: the order at the nominal value 0 is asked in the centred coordinates (a positive factor apart).
- O7: the documentation was wrong, the code is kept. Tried: the thresholds of the rows alone, the only rule that does not
  depend on the origin. It gives -3 to 17 cases of fuzz1351-regression-ordinal (part clm) where R gives 0. Until the owner
  prefers it, the rule stays "out of order at 0 AND at a row", and the TSDoc of clm says which part depends on the origin:
  only a fit whose thresholds do cross at a row of the data.
- Code -1 at +2.46e6 with units of 1e4: the gradient in R's parameters stays above 1e-6 at the maximum by rounding; that in
  the coordinates of the fit is asked too. fixed.
- First run of the 96 test files concerned: 1 failure of 1867, fix1492-review-cat C4 (a refit with the offset 13873 x and the scale
  ~ z + 100: log-likelihood -961079, code -2). wide.mjs: with such offsets (5000 to 50000 times x) about half of 12 seeds failed before
  as after this block, which seeds is chance; C4's seed had been one that converged. The cause is R's start (scale 1 at the
  centre) for an offset of that spread: a search that stops short of a maximum is started again where the offset has the spread of the latent scale.
  12 of 12 now; fits that had converged keep their bits. The test was not edited. (z not centred: still code -2, as before; no
  scale coefficient makes such an offset fit there.) fixed.

Not changed, by the definition of the model or by R's rules:
- Without a non-constant offset the likelihood, zeta, predictions and emmeans do not depend on the origin of a scale covariate, but
  the location coefficients are those at its value 0 and carry exp(kappa); their Wald tests (clmSummary, clmAnova) do depend on it.
- z + I(z^2) with z at 45000: the square is dropped as aliased by R's rank rule (1e-7 of the column's norm, BUG-reg-8), as in lm
  (coefficient NaN, log-likelihood 5 lower). polr (R's rule 1e-11) keeps it at 45000 and drops it at 2.46e6.
- polr's emmeans: standard errors to about 1e-5 at 2.46e6 (from the covariance in R's parameters; clm's is in the fit's).
- open (older, not in the items): clm, clmm and polr keep the column of a cell whose rows all have weight 0 (code 1 and NaN standard
  errors for clm and clmm, a standard error of 1e8 for polr). R (weight0-cell.R, .txt): polr drops the column with its rank
  message; clm and clmm keep it and stop with "Model failed to converge" (-1). Judging the columns on the rows of positive
  weight was tried in the three and gave the fits without the rows; taken back, since no item asks for it.
- Several local maxima with a scale model on 40 rows (seed 86): the origin found the lower one (-43.387), +2000 the higher (-42.516).
- multinom (older remark): not looked at.

Results: rand.mjs, 2000 random models a seed, agreement to 2e-5 (log-likelihood, code, predictions, emmeans, last coefficient's z):
seed 6 before 529 of 1904 apart, after 17; seeds 7 and 8 after 15 of 1904 and 9 of 1907. Those left: code -3 at one origin and 0 at another
(O7's rule), 40 rows with separated nominal models or two maxima, polr's emmeans standard errors at 2.46e6 (2e-5 to 5e-5).
bits.mjs: 441 ordinary fits identical but for `scale = ~ year` (year about 2010: 1e-9 and less for the fit, profile limits to 3e-7)
and one confint that was an error. test/fix1492-p1-ordinal.test.ts: 22 of its first 22 tests failed on ff4389a14. The 98 files that call the changed code: all pass.
