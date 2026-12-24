# output.diff, round 5: report

Run all scripts from r19/ with `fnm exec --using=v24.19.0 -- node output/<file>.mjs`.

| id | file:line | finding | status | severity | origin |
|---|---|---|---|---|---|
| O1 | src/causal/effectOf.ts `effectOf`, order of `carriers` (`rises`) | mediator/predictor `I(pre - M)`, `I(pre + M)`, `I(C + M)`, `I(log(pre) - log(M))` beside the covariate `pre`: the effect is taken through the COVARIATE; b, its sign and p are wrong, no warning (sobelTest, mediationMonteCarlo, moderatedMediation, simSlopes) | confirmed | high | new; old and mid right |
| O2 | src/causal/mediationProcedures.ts `checkEffects` (direct), `moderatedMediation` (`treatY`) | treatment inside the mediator (`pre` -> `I(M - pre)`): the direct effect holds M instead of the mediator, so indirect + direct is not the total | confirmed | high | new; old right; mid refused in mediationMonteCarlo, right in moderatedMediation |
| O3 | src/models/clm.ts `steadyLimits` | clmConfint with a scale model: a limit at a local maximum of the profile, no warning; an interval that wrongly excludes 0 | confirmed | high | O3a new (mid right, old threw); O3b incomplete (old, mid wrong too) |
| O4 | same | the warning "the profile of g jumps at the ... limit" with a finite limit where the statistic is smooth or flat below the level | confirmed | medium | new |
| O5 | src/causal/effectOf.ts `effectWeights` | `log(W)` or `I(1/W)` of the moderator anywhere in the model: a well-defined slope is refused with an untrue reason | confirmed | medium | new for `I(M - pre) * W + M + log(W)`; incomplete for the others |
| O6 | src/causal/mediationProcedures.ts | `offset(0.3 * M)` in the outcome model is not counted in b, though the effect is documented as "the change of the fitted function" | confirmed | medium | older |
| O7 | src/htest/power.ts | p1 = 1 (solve p2) or p2 = 0 (solve p1) is an error although a proportion on the other side has the power; for every other known proportion that one is returned with a warning | confirmed | low | older / incomplete |
| O8 | src/models/rq.ts `rankSigns` | rank limits of (y, tau) and (-y, 1 - tau) still differ in about 2-3 % of whole-number data (mid 16-26 %) | confirmed | low | incomplete |
| O9 | src/internal/sampleForm.ts (ksTest) | `ksTest(x, "pnorm")` lost the hint of mid ("give the function itself, not its name") | confirmed | low | new (message only) |
| O10 | many | `f(x, null)`: raw "Cannot read properties of null" in 315 of the calls tried | confirmed | low | older |

## O1 (evidence1.mjs, id.mjs, ss1.mjs, mm1.mjs)
40 rows, X 0/1, pre a covariate, D = pre - M as a data column.
`sobelTest(lm("I(pre - M) ~ X + pre"), lm("Y ~ X + I(pre - M) + pre"), {treat:"X", mediator:"I(pre - M)"})`

| | b | a*b | a*b + c |
|---|---|---|---|
| old, mid | -0.4504 | -1.8853 | -1.2802 |
| new | **0.4000** | **1.6745** | **2.2796** |
| new, the same column as D | -0.4504 | -1.8853 | -1.2802 |

Why -0.4504 is right: with the same covariates in the three least-squares models, a*b + c equals the coefficient of X in `Y ~ X + pre` exactly; `lm` gives -1.2802. Also the same numbers in a data column D give -0.4504, `I(M + pre)` gives 0.4504 and `I(pre + M)` 0.4000 in new.mjs: the answer depends on the order of a sum. simSlopes: D gives -0.3777 -0.3887 -0.3996, `I(pre - M)` gives 0.4819 0.4709 0.4600. moderatedMediation (mm1.mjs): 3.5694/2.1761 for D, 2.2865/1.2455 for the call. id.mjs: in 15 mediators x random covariates every failure of the identity is of this kind; the same cause refuses `I(pre - M)` and `I(pre/M)` beside `pre:G`, where mid gives the right number.
Cause: carriers in which the column increases come first, in the order in which they are written, also where that one is a covariate and another carrier leaves all other columns alone. A carrier with which no other column changes should come first; for the mediator the covariates of the mediator model tell which is held.

## O2 (evidence1.mjs, ef1.mjs)
`mediationMonteCarlo(lm("I(M - pre) ~ pre"), lm("Y ~ pre + I(M - pre)"), {treat:"pre", mediator:"I(M - pre)"})`: total 0.3982 (new), 0.8001 (old), an error (mid). `lm("Y ~ pre")` has 0.8001, and `mediate` on E = M - pre as a column gives 0.8001. The direct effect holds the mediator, so c is the coefficient of pre; new subtracts b. moderatedMediation (mm3.mjs, `Y ~ pre + I(M - pre)*W`): total -7.65 (new), -0.20 (old, mid, and new with the column E = M - pre).

## O3 (clm4.mjs, clm5.mjs; data clmcase.json, clmcase2.json)
Own likelihood, minimised from 7 starts; at the fit it equals the library's logLik to 1e-12. The own minimum is an upper bound of the true one, so an LR below 3.8415 at a "limit" proves that it is none.
- O3a, clmcase2.json, `clm("y ~ x + g", d, {scale:"~ g", link:"probit"})`, n = 20: lower limit of x new **0.0746**, LR there 2.196; mid -0.587947, LR 3.8414. LR at 0 is 2.288: 0 belongs to the interval. No warning for x. old throws.
- O3b, clmcase.json, `scale:"~ x"`, n = 20: upper limit of g new 4.0399 (LR 2.389), old and mid 4.5596 (LR 2.802); LR reaches 3.84 near 5.95. No warning.
In clm2/clm7 (n = 20 to 40) about 1 % of the finite limits.

## O4 (clm2.mjs, clm7.mjs)
clmcase2.json: g gets -99.03 "jumps at the lower limit", LR 3.700 just before, at and after it: no jump, and below the level (mid: NaN with a warning). Another, n = 40 (`clm7.mjs 733`): x upper 9.793 "jumps", LR 3.446, 3.465, 3.484 around it.

## O5 (mm2.mjs)
W in 1..5. `simSlopes(lm("Y ~ I(M - pre) * W + M + log(W)"), ..., {pred:"I(M - pre)", modx:"W"})`: new "the slope of 'I(M - pre)' depends on 'M', 'pre' itself through the term 'M': the model has no single slope"; old and mid give the coefficient. Without `log(W)` new gives a value, and log(W) does not change with the predictor. The same with `Y ~ I(M - pre) + pre + M*W + log(W)`, and moderatedMediation with `I(X*W) + log(W)` or `+ I(1/W)`. Cause: the weights are taken at W = 0 and 1, where log(W) is -Infinity, and `effectWeights` checks every column, also those that do not change.

## O6 (evidence1.mjs)
`Y ~ X + M + pre + offset(0.3 * M)`: b 0.1504 in all three versions; the prediction rises by 0.4504 per unit of M, which is also b of the model without the offset. simSlopes refuses such an offset.

## O7 (pw3.mjs)
`powerPropTest({n:20, p1:1, power:.8})` is an error; `{n:20, p2:1, power:.8}` gives p1 0.68786, and the power is symmetric in p1 and p2, so p2 = 0.68786 answers the first. The message is true for [p1, 1]; the documentation promises an error only if no proportion in [0, 1] has the power.

## O8 (rq2.mjs 8)
Estimates equal up to sign, limits not: whole numbers, new 7/346, 8/383, 11/352, 11/390 (tau .9, .5, .1, .25).

## Tested without a fault
- mcreg BCa: 40 combinations of grid and method (mc1), estimate never outside in new (old up to 9 of 52); continuous data as mid; the same in every common unit (2583 runs, mc5); exchange of x and y better than old; time for n = 120. Coverage of the slope 0.91 to 1.00 (old 0.86 to 0.98), about 480 data sets each (mc3): conservative on coarse grids.
- mediate BCa: 246 of 249 as old, the other 3 were NaN and are the single value now.
- sobelTest for a mediator M of one column: 27000 random formulas of 40 terms against predictions at M + 1: no wrong b, no missed interaction. Missing rows, weights, glm, HC3, names such as `constructor`. n = 20000: 0.3 s.
- powerPropTest for p1, p2: 60000 random calls against a grid of roots: all in [0, 1], on the proper side where there is a root, warnings right, precision as old (R's tolerance).
- Argument checks: every public function up to `pp...` with 7 inputs through map, Array.from, forEach of Array, Map and Set, undefined, null, {} and frozen {}, against mid and old; functions after that only partly. Nothing correct is newly refused.
- rq rank limits: continuous data as old; row order and sign of x right. rma redundant columns: 39 of 9349 differ from mid; the 5 read are repairs.

## Not reached
clmm restarts, rq "lost" designs beyond a year squared, isoreg, the translations (read only), powerPropTest's other unknowns beyond a comparison with old (changes there come from earlier rounds), mcreg for n above 120.
