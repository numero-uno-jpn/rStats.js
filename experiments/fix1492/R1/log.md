# R1 (2026-12-24, main session): finding E of the random comparison (review4/fuzz5k), and the notes on loess

glm stopped with "no valid set of coefficients" where the maximum exists (Gamma/inverse with a response near 0; also poisson and binomial with
identity or log, inverse.gaussian). R does the same. The restart that glmAnova had (D1013) is now in `refit` of src/models/glm.ts, for glm, glmNb,
svyglm, glmAnova, glmConfint. Start: the constant predictor of the intercept-only fit projected on the columns, so that `x + g` and `0 + g + x`
start alike.

1. ../../review4/fuzz5k/glm-restart-writing.mjs, 7 families x 1500: 0 of the fits that 1.49.1 returned changed; of 388 Gamma/inverse errors none
   is left, the likelihood equations hold; x moved, x times 1000 and `0 + g + x1` give the same deviance.
2. First version, poisson/sqrt: 73 of 94 restarted fits that stopped at the boundary were short of the minimum of the deviance, by up to 15 %
   (search, glm-restart.mjs); with the other links 0 of 311, and 0 of 544 in the interior. Cause: the working weights stay finite at a mean of 0, so
   the halved steps stall. There the error stays (`stalls`).
3. glmNb: identity now returns the maximum (search: 2 log L -52.928288); sqrt keeps the error (first version: -49.62, the search -47.08).
4. Tests of glmer, glmerAnova and glmerSummary asked for a TypeError for `null` options: turned to the rule of 549e401bb (null is no options).
