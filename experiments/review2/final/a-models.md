# Review of a.diff (linear and generalised models, formulas, ANOVA, marginal means, ordinal models)

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| A1 | src/models/nls.ts:285 | SSfpl on falling data: A and B exchanged, scal negative | confirmed | high | new |
| A2 | src/models/rlm.ts:582 | response mostly 0: 1000 steps and "failed to converge" where the old code converged | confirmed | medium | new |
| A3 | src/models/glmnet.ts:1360 | glmnetPredict(type "nonzero") of a fit with an offset is now an error | confirmed | medium | new |
| A4 | src/models/step.ts:557 | drop1 of an exact fit: F = 1, p = 0.5 for a term that changes nothing (was NaN) | confirmed | low | new |
| A5 | src/models/emmeans.ts:700 | "poly" contrasts, k >= 23: correct integer coefficients replaced by a unit vector | confirmed | low | new |
| A6 | src/models/gee.ts:1002 | geeSummary p-value 2 * (1 - pnorm) is exactly 0 for large z | confirmed | medium | older |
| A7 | src/models/polr.ts:1156 | polrConfint (profile) NaN for a covariate times 1e20 or more | confirmed | low | older |

## A1 (t1.mjs)
x = 1..10, y = 12 - (10 / (1 + exp((5 - x) / 1.2)) + noise): falls from 12 to 2. `nls("y ~ SSfpl(x, A, B, xmid, scal)", {x, y})`
old: A 12.0004, B 1.9804, xmid 4.9976, scal 1.2154. new: A 1.9804, B 12.0004, xmid 4.9976, scal -1.2154.
Right: the old one. The model is A + (B - A) / (1 + exp((xmid - x) / scal)); A is the asymptote at small x (12 here), which holds only for scal > 0. The two parameter sets give the same curve, so the fit is as good but the names are wrong.
Cause: initialValue("scal") takes the sign of the trend for every model. It is needed by SSlogis only; SSfpl expresses a fall by A > B.

## A2 (t2.mjs, t10.mjs)
`rlm("y ~ x", {x: 1..8, y: [0,2,0,0,0,5,0,0]})`
old: coefficients about 1e-14, 110 steps, converged. new: about 1e-32, 1000 steps, converged false, "'rlm' failed to converge in 1000 steps".
Random zero-inflated responses (n = 20): not converged 45 of 200 (old 4); n = 20 to 39: 67 of 200 (old 2). The same data plus 5 or 100: 4 and 4.
Right: 6 of 8 rows lie on the line 0, so the fit is that line. The tolerance is relative to each row's own size, max(|y|, |fitted|); where y = 0 that is the size of the rounding residue itself, so no such row counts as exact and the scale shrinks for ever.

## A3 (t1.mjs)
`glmnetPredict(glmnet(X, y, {offset, nlambda: 5}), X, {type: "nonzero"})`
old: [[], [1,2], [1,2], [1,2], [1,2]]. new: RangeError "the fit used an offset: give the offset of the rows of newx".
Right: the old one. The indices of the nonzero coefficients use neither newx nor an offset. The check stands before the "nonzero" branch (line 1365).

## A4 (t1.mjs)
`drop1(lm("y ~ g + h", d), d, {test: "F"})`, y = [0,0,1,1], g = a,a,b,b, h = u,v,u,v (both residual sums reported as 0)
old: h NaN, NaN; g Infinity, p 0. new: h F 1, p 0.5; g F 4.7e64, p 2.9e-33. With test "Chisq": h 1, p 0.317 (was NaN).
Right: h changes a residual sum of 0 by 0, so its ratio is 0/0. The logarithm branch is meant for sums out of range but is also taken for 0, where it compares rounding residues.

## A5 (t8.mjs, t9.mjs; exact integers by BigInt)
k = 23, degree 22 (coefficients are the alternating binomials C(22, i)): exact -90226.51197, old -90226.50999, new -0.0622. Same for k = 24 degree 23, k = 26 degrees 24 and 25.
t and p are unchanged; estimate and SE are on another scale than the documented smallest integers. For k = 20 to 26 other degrees that were wrong in the old version are now right.

## A6 (t9.mjs)
Wald 677.28 on 1 df: p = 0; pchisq(677.28, 1, upper tail) = 2.6e-149. 1 - pnorm(z) is 0 from about z = 8.3 on and loses digits before. 2 * pnorm(-|z|), as multinomSummary has it, is right.

## A7 (t10.mjs)
polr("yo ~ x") with x times 1e20 (also 1e50 to 1e200): limits NaN, NaN; times 1, 1e6, 1e10 and 1e-150: the same limits after rescaling. The profile is equivariant, so the limits exist; the Wald limits at 1e200 are right.
Likely cause (read, not tested by a change): the first distance is at least 1e-6, absolute, which is far more than the standard error here.
