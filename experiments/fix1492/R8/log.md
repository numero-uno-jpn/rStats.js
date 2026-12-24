# Block R8: M1 to M4 of review 9 (r26/mixed)

- M1 confirmed and fixed (src/models/mixedGlobal.ts, largePoints; lowerMinimum).
  - truth2.mjs: the lowest minimum from 120 random descents. At the missed minima both terms are nearly on a line (a variance matrix of rank 1), with ratios of 5 to 200, each on a line of its own; 1 row or fewer per random effect.
  - Tried without use: another round of the single-term rays from every minimum found (1 of 14 sets); every pair of the terms' lines (1 of 14); pairs of 5 to 12 directions exactly on a line at 1 to 4 sizes (2 or 3 of 14).
  - fam.mjs, the share of random starts that reach the minimum: exactly on lines 0 for most sets, large in every direction with a little beside the line 50 to 95 %. From exactly on a line a descent stays on it, so the start has to have a variance beside it.
  - The rule: for several terms and at most 1.5 rows per random effect, 4 descents from the lowest of the points where every term is at 24 along (1, +-1) and a tenth of that beside. Where one goes to infinity (y within reach of a line: the likelihood has no maximum there), 8 from size 6, where a local minimum is an estimate as before.
  - cmp.mjs, seeds not used before, each fit judged by the reviewer's dense criterion at its variances: (x|g)+(x|h), 5001 sets: above the lowest by 1e-3: new 53, mid 40, now 8 (9 to 15 rows); 2638 sets of 15 other formulas: new 2, mid 4, now 1 (7 rows, a point on the way to infinity in mid).
  - The sets of the report: 500142 71.2798, 400100 137.1470, 400093 127.6406, 20296 177.538. confintLmer of 400100: sigma [2.4698, 8.2959] ([16.91, 42.32] before).
  - time.mjs: 22 ordinary designs of 60 to 5000 rows 0.92 to 1.15 of new.mjs (under load; the rule does not apply to them). Sets of 6 to 60 rows with outliers, where it applies: 1.06 (other formulas) to 1.2 ((x|g)+(x|h)).
- M2 and M3 confirmed and fixed (src/models/mixedProfile.ts, heldApart in heldCoordinates). For terms of 3 and more columns the held effects are rows w of R^-1 in the orthogonal basis; the basis is turned so that its first one or two columns span them. The rows of the other columns are then free and do not depend on any origin, and what is left is the case of one or two columns, with the coordinates for a covariate far from 0 where the angle between the two effects is small. Centring the covariates was not needed, and would not do for the intercept's own.
  - c5.mjs, seed 5006: [-0.943776, 0.271057] at x, x + 10, x + 2000 and x + 45000, equal to 1e-11, 0.1 s each (98 s before at 2000); the reviewer's profile is on the level to 2e-9.
  - year.mjs: sd_year|g 1.0124636 at 2004.5 and 0, 1.9 s each (165 s and 1.7 s).
  - sh3.mjs, all variance parameters of (x+z|g) and (f|g), 97 sets (68 before the last change of the starts), 1358 limits against new.mjs at x: none differs by 1e-4; at x + 2000 and + 45000 none of those without the intercept differs.
  - ic.mjs, the correlations with the intercept, against new.mjs and in the other order of the columns (at x + 2000 and z + 300 too). The first version missed 4 limits in about 3500 that new.mjs had: the other effects were started only as they are at the estimate. Now they start in four directions of the size they have there, in the place of the 9 sizes of the held effects. 917 sets, 3668 limits: 1 differs, where new.mjs is wrong (own profile 0.05 below the level).
  - g3.mjs, glmer, 18 sets, binomial and poisson, x and x + 2000: the same limits as new.mjs at x.
  - same.mjs, terms of 1 and 2 columns: 363 of 364 limits the same bits, the other equal to 1e-5.
- M4 confirmed and fixed (src/models/lmer.ts, mlRefit; used by confintLmer and lmerAnova, which glmerAnova shares). drop1 is for lm and glm, step of lmer does not refit by ML: nothing to change.

## Left
- (x|g)+(x|h): 8 of 5001 sets still not at the lowest minimum known, most with 9 to 15 rows. It is a search, no proof.
- confintGlmer of three-column terms against an independent profile: only against new.mjs.
- The scripts import bundles (build.sh) and the reviewer's gen.mjs and ind.mjs by paths of that session.
- Tests: 168 files, 4114 tests, of all that import the mixed models or take their results, and the 3 heavy files; typecheck and spec:validate.
