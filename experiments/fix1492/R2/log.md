# Block R2: clmConfint, r25 O4 to O7

Definition: a point of the profile is the best fit with the coefficient held; the limit is where the profile crosses the level, jumps it, or levels off below it.

- O4 fixed. The log of the Cauchy distribution is not concave, so a cauchit fit goes the way of the fits with several maxima (`oneMaximum`: another link without a scale part).
  Which starts find the best maximum (starts.mjs: own likelihood, 60 random starts as the reference, n 15 to 80, 5160 held values), missed by: the path from the estimates 75; the logit fit with
  the coefficient held 164; both 31; thresholds and slopes in proportion to b 440 of 1900 (useless); cloglog, loglog and logits of other scales add nothing; shifts of single parameters add nothing;
  both and the points 2, 4 and 8 standard errors of the logit fit from it along each parameter, the likeliest 8: 8. Taken.
- O5 fixed by the same starts. The check of a jump also searches its place again from the maximum found just inside.
- O6 fixed, cause in steadyNewton (clmCore): the threshold of a category that a group lacks had a curvature of 1e-159, so a unit of 1e79, in which the rounding of the other steps moved it to 5e49.
  A parameter whose curvature is below 1e-28 of the largest and that has nothing to gain stays where it is.
- O7 fixed. The short cut for more than 100 rows took the plain search's limit without a look for other maxima. It no longer does where a slope's limit is within a tenth of the interval's half width of 0.
- Also found: a scale coefficient whose profile has levelled off had a limit of 374 (e^374, no digits) with cauchit; now Infinity with the warning.
- A first version threw "the likelihood is 0 at the starting values" where the logit likelihood of a cauchit start underflows (check.mjs seed 200000 on); starts are chosen by the logit's own likelihood now.

## check.mjs: limits against own refits with the coefficient held (weights in 30 % of the sets)
- cauchit, no scale (some nominal), n 15 to 100, before 55 wrong of 1780; now 0 of 3972.
- all links, scale, nominal, both, n 25 to 150: 0 wrong of 2531 limits, 3 NaN with a warning; cauchit the same: 0 of 1178, 2 NaN.
- n = 15 to 100, all links, scale, nominal, both: 7 wrong of 4974 limits (seeds 36, 60, 136, 268, 468, 524, 200124), 15 NaN with a warning. The 7 all have n = 15 and a scale part; in 5 of them the fit itself is below the highest maximum (the scale of a group at 0): clm, not clmConfint.
- weights against rows written twice, order of the rows, missing row, units, origin (r25 clm8.mjs), seeds 0, 100000, 700000 on: 10799 limits equal, 1 NaN against Infinity (seed 700096, x + 2000). Before: 8 different in the first 5130.
- time.mjs, 27 models: every limit the same to the bit; logit and probit without a scale part as before; cauchit n = 40 3.5 -> 20 ms (nominal 546 -> 677, scale 59 -> 74), n = 300 and 2000 as before;
  one probit scale model with a limit near 0, n = 300, 39 -> 133 ms.
- Tests: the new file fails in all 4 on the code before; 73 files on clm, clmm, emmeans' ordinal modes, format and fuzz1351: 2255 passed. typecheck and spec:validate pass.

## Left
- NaN with a warning in small samples with a scale model (r25 p2 #387, the lower limits of gb and sca.gb), and a higher maximum missed at n = 15: said in the TSDoc.
- clm itself can return a lower maximum in such samples.
- The TSDoc of clmConfint has a new sentence: the Japanese API page is to be extracted again.
