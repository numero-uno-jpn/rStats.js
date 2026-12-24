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

5. Review 7 (O1-O3): `stalls` looked only at the link and at the last iteration's `boundary` flag. Binomial with identity: 25-28 % of
   the restarted fits short of the maximum, log 5-6 %, and the answer changed with the order of the rows. Now a restarted fit is
   returned only when it converged and its last step was a full scoring step (`halved`), whatever the link; `stalls` is gone.
   Independent search again (7 families and links): 529 restarted fits, all at the maximum; the error stays for 514 of 521 binomial
   identity, 588 of 855 log, 264 of 725 poisson identity, 38 of 45 sqrt, 68 of 392 Gamma identity, 0 of Gamma and
   inverse.gaussian with their own links. Fits that 1.49.1 returned: unchanged.
6. O8 (moderatedMediation, an offset of X and a missing moderator) and O9 (pAdjust(p, null, "BH")).
