# Block C1, 1.49.2

Order of work: items 1, 2 (commit), 3 (commit), 4 (commit), 5 (commits).

## Failures on the way
- residualScale gave Infinity with 0 residual degrees of freedom (degenerate134b-followups): guard added.
- A first fix of the level "" kept `model.levels` on the gee result and broke levels146Same: replaced by an override of the refit data.
- G10 (glmNb with `start`): the fix contradicted the R comparison fuzz1351-regression-glmnb (case glm.nb#60): reverted, open.
- clm grid weights came out 4 times small: clm scales its weights by a power of 2.
- poly of high degree: contrasts still not orthogonal because of the zeroing threshold.
- rank intervals with covariance: an error for se "rank" contradicted fuzz1351-regression-rq: dropped, only the default changed.
- backSpline derivative check between knots refused splines R takes (rest133splines, fuzz): dropped, F-item open.
- periodicSpline: a pivot threshold refused a well posed system with knots near 0: replaced by a check that the solution passes through the data.
- mle: a warning for convergence code != 0 gave 60 differences from R in fuzz1351-regression-mle: dropped.

## Items
- M1, M3, M5 fixed. M2 = G2, M4 = G7. M6 (lsMeans, lmerAnova KR, ranova, glmerAnova at extreme scales): open, mixed-model files.
- models-lm M4, M5, M6 and again F4-F14 as listed fixed (F9/M7: block A).
- G2-G9 fixed (G1: block A). G10 open (above).
- emm: fixed as in bugs.json; again E8 / stage2 E5 and stage2 E2 done by block A. S1 (poly max.degree or `at` on a factor covariate) and S2 (lmer prior weights in the grid): open, suspected, need R.
- robust, open: F6/again 6 (rq "fn" Cholesky), again 3 (absolute rank tolerance of the rank intervals), F12 (SSlogis on decreasing data), S1 (weight 0 in the MAD), S2/again 13 (nlsConfint port bounds), S3 (rqAnova without intercept), F5/again 5 partly ("no feasible restricted basis" remains for y = 0..3 cases), F for backSpline between knots.
- outside the block: rnegbin(theta = Infinity) returns NaN.

No R was run; expected values are exact solutions (all vertices for rq), closed forms or the same fit at an ordinary scale.
