# Q20: the minimum of lmer's criterion, the profiles of confintLmer and confintGlmer

Source: src/models/mixedGlobal.ts (rewritten), mixedCondensed.ts and mixedProfile.ts (new), lmer.ts, glmer.ts, mixedConfint.ts.

## How it works now
- Each term's columns and X are put on orthogonal bases (mean square 1), so that nothing depends on origins and units. With one grouping factor the
  criterion is evaluated by Householder steps within the groups (no cross-products); otherwise by the sparse deviance.
- growthOfCriterion: does y lie in the span of X and the random effects that grow, and is their rank below n? The error is given only where that holds and the
  criterion at theta = 1e4 is below the minimum found. Removed: BOUNDARY_START, FURTHER_LIMIT, PLATEAU_RISE, RESCALED_START, startsOfTerms.
- One scalar random effect: a proof by chords and tangents. Several parameters: some tens of points, descents from the lowest.
- A profile's point: the same search with the parameter held. The limit found is searched again, and looked for again if a lower minimum turns up there or if the
  profile there is below the level.

## What went wrong on the way
- "Unbounded is always the error" contradicted fixtures of R (krprep#18, emmeans-new#832, four of w148-post), where lme4 returns the local minimum. Hence the comparison at 1e4.
  This departs from the brief: open for the maintainer.
- y in the span was tested at theta 1e6: a level whose covariate is near 0 throughout was missed (now 1e8).
- A limit of confintGlmer lay at a jump of the profile found by following one minimum (set 5/46): "below the level" is now a reason to look again.
- A correlation of -1 was taken for a standard deviation of 0 (set 6/84); lme4's start was missing among a point's starts of confintLmer (set 13/142).
- The estimate depended on the unit of y next to the boundary and beside an extrapolated intercept (rstats-fuzz lmer#294, #533): minimised again on the bases.

## Checks (scripts in this folder; lib.mjs names the bundles)
See the final report of the block for the numbers. big.mjs: lmer against the criterion of lib.mjs. prof2.mjs: confintLmer against an independent likelihood. glim.mjs:
confintGlmer against a constrained minimisation of the Laplace deviance. bits.mjs: ordinary data against 1.49.1. prof.mjs, tgl.mjs: times.

## Left
- Several variance parameters: no proof. On sets of 8 to 21 rows (t3.mjs of round 3, seeds 1 and 2: 1706 fits) the dense search finds a lower point in 4 fits, and 1.49.1 is lower in 4;
  the new fit is lower than 1.49.1's in 14 of the 851 of seed 2.
- t1.mjs of round 3 (seed 1, 3376 fits of one scalar effect, covariates 1000 +- 1e-4 among them): 3 errors where the criterion has a minimum and 1 fit above it, all with such covariates or not looked into.
  (err324.json was one: a column that the QR of X takes to be collinear made the response NaN; repaired.)
- A criterion that falls to a finite limit has the same message as one without bound.
