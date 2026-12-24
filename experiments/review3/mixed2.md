# mixed2: lmerTest, lmerAnova, Kenward-Roger, prediction, simulation, bootstrap, confint, step (1.49.2)

| id | file:line | what | status | severity | new/old |
|---|---|---|---|---|---|
| X1 | lmerHypotheses.ts `doolittleUnit` (DOOLITTLE_ZERO), used by typeI and typeII | Type I (and Type II of a contained term) is wrong for a covariate whose mean is > ~1000 times its sd (year 2018..2022, dates): the test silently becomes another hypothesis. 1.49.2 fixed only Type III | confirmed | high | older; sibling of a 1.49.2 fix |
| X2 | lmerStep.ts `refitInputs`, `lmOf` | `ranova`, `lmerStep` of a REML fit with `scale(x)` / `poly(x, k)` and a dropped row: the reduced models evaluate the call on the used rows only, the fit on all rows; the REML likelihoods are of different X, so the LRT is shifted (even negative) | confirmed | high | older |
| X3 | lmerHypotheses.ts typeI/typeII `crossprod(desc.x)` | weighted fit: Type I uses the unweighted X'X; at theta = 0 it is not lm's weighted sequential F, and rows of weight 0 change the F | confirmed | medium | older |
| X4 | mixedSimulate.ts `simulateLmer` (`w = newdata === undefined ? ...`) | newdata with the fit's weights column: weights ignored, every residual drawn with sigma (without newdata sigma/sqrt(w); simulateGlmer reads the column) | confirmed | medium | older |
| X5 | lmerTest.ts `fTestOf`, `krFTest` (RANK_TOLERANCE) | joint F of `lmerContest`: coefficients of units differing by > ~1e4 lose a df silently (numDF 1 for 2) | confirmed | medium | older |
| X6 | lmerHypotheses.ts typeIII `zapsmall(L0)` | covariate constant within one factor level and of size > ~1e8 (epoch seconds): rows `t`, `t:f` of `y ~ t*f` become NaN; from 1e6 Type II of t is wrong too (X1) | confirmed | low | older |
| X7 | lmerStep.ts `lsMeans` | a call as factor, `y ~ factor(n) + x + (1\|g)`: error "'factor(n)' is not a variable of the grid" with the default `which` | confirmed | low (error) | not compared |

Scripts: a1, a2, b8 (X1, X6); b1, b2, b11 (X2); b6, b10 (X3); b2 (X4, X5); b7 (X7).

## X1
12 groups, years 2018..2022, `lmerAnova(lmer("y ~ year + dose + (1|g)", d), { type: "I" })` (a2.mjs, b8.mjs):
- year as it is: F = 3.82 (p 0.056), 13.82; the same with 1.49.1.
- year - 2000, - 2010, - 2015 or - 2018: F = 68.16 (p 1.2e-10), 13.82.
Why 68.16 is right: Type I of `year` compares the models ~ 1 and ~ year; with an intercept their column spaces do not change when a constant is subtracted from year. 3.82 is the Type II/III F of year (year adjusted for dose; shown by a1.mjs, where the wrong Type I equals the Type II row: 49.47 at mean 0 and 2000, 7.15 at 20000 and 46000).
Cause: the cross product is scaled to unit diagonal and a pivot < 1e-6 counts as 0. The pivot of x after the intercept is about var(x)/mean(x)^2 = 2/2020^2 = 4.9e-7. The columns of X are already of full rank there (aliased ones are dropped), so no pivot is truly 0. Type II of a contained term: `y ~ x*h + z`, x: 6.99 at mean 0 and 2000, 5.30 at 20000 and 46000 (h contained terms likewise).
R: lmerTest is documented (D0384) to compare with 1e-6 in the units of the data; the pivot there is the sum of squares 120, so I expect R to be right here (not run). The scaling to unit diagonal brought this in.

## X2
40 rows, y missing in row 5, x = 60 there; `y ~ scale(x) + (1|g)`, REML, theta = 0 at the estimate (b11.mjs):
- ranova: logLik -54.7411 and -56.8459, LRT 4.2096, p 0.040. With the scaled column given as data (`sx`, same fit, same fixef and logLik): LRT 0, p 1. With the row removed first: LRT 0, p 1. ML: LRT 0.
- Right value: the fit has theta = 0, so it is the lm; both REML likelihoods are equal and the LRT is 0. The error is exactly 2 log(sd of all x / sd of the used x) = 4.209623, from log det X'X of two different X.
- `poly(x, 2)`: LRT 11.94, p 0.00055 for 0, p 1. `lmerStep` therefore keeps (1|g) (final `y ~ scale(x) + (1 | g)`; `y ~ scale(x)` with the row removed).
- Between lmer fits too (no lm): with (1|g) + (1|h) both LRT are 4.2096. In b1.mjs, with 5 ordinary missing y, the LRT of (1|h) is -0.037; a LRT of nested models cannot be negative.
Same in 1.49.1. ML fits are right.

## X3
`y ~ x + a + (1|g)`, weights .2/1/8, data with theta = 0 (b10.mjs). The model is then the weighted lm, and Type I of x is (RSS(1) - RSS(x))/s^2 by weighted least squares:
seed 1: lmerAnova 63.98, right 69.58 (by hand from the two RSS; = anova(lm)); seed 2: 59.47 / 54.48; seed 3: 60.15 / 66.87. The last term (a) agrees.
Weight 0 (b6.mjs): 8 rows of weight 0 against the rows removed: Type I x 3.097 / 3.154, a 1.093 / 0.991; Type II x 3.233 / 3.327; Type III equal. Rows of weight 0 are not in the likelihood. R: unknown; may do the same. Not in differences-from-r.md.

## X4
lmer with weights "w" (1, 100), sigma 1.024, useU: true, 4000 simulations: sd of rows 1, 2 = 1.009, 0.104 without newdata; 1.009, 1.040 with newdata = the fit's data. Right: sigma/sqrt(w) = 1.024, 0.102, as D1568 says of the model. simulateGlmer (Gamma) gives 0.972, 0.096 both ways.

## X5
`y ~ a + b + (1|g)`, b with sd 50000: `lmerContest(fit, [[0,1,0],[0,0,1]])`: F 16.74, numDF 1, p 1.4e-4; with b/50000: F 10.15, numDF 2, p 1.9e-4. The hypothesis a = b = 0 is the same and has rank 2. No warning (it is given only for rhs != 0). Kenward-Roger: 16.19/1 against 9.94/2. The tolerance sqrt(eps) is applied to L V L' unscaled; scaled to unit diagonal the test would not depend on units. The code says the tolerance is lmerTest's; R not run.

## X6
`y ~ t*f + (1|g)`, t constant in level c. F of t:f 0.4058 for t + 0, 1e3, 1e6 (invariant, as it must be: highest term); NaN for t and t:f at t + 1.7e9 and + 1.7e12, no message. The aliased column makes entries of size 1.7e9 in the matrix that zapsmall rounds to 7 digits of its largest entry, so the 1s become 0. Type II of t: 49.09, 49.09, 26.65 (1e6), 27.28 (1e8).

## Read and tested without a fault
- Read: the code of all 13 files and mixedDerivatives.ts (most doc comments of the exported functions skipped); mixed2.diff except the hunks that only change generated option keys.
- kenwardRoger: vcovAdj, W, ddf, F scaling against a dense implementation of the paper's formulas (random slope + crossed intercept, with and without weights): equal to 8 digits or more. Weighted fits, Satterthwaite and KR, against the unweighted fit of the whitened data.
- Prediction and its standard errors against dense mixed-model equations (weights, offset column, crossed terms, new level, reForm all / part / none, randomOnly); scale, poly, I, factor(g), offset(log(e)), `||`, nesting, contr.sum in newdata; naAction "exclude" in predict, simulate, bootMer, confint boot, glmerSummary.
- Profile limits: LR at every limit by an independent likelihood and minimiser, 5 data sets with correlations inside and at +-1 (the 1.49.2 change): 3.8415, or below it where the limit is the boundary. Fixed-effect limits of lmer (weighted too) and glmer by refits with an offset: 3.8415.
- The other 1.49.2 changes: Type III by QR (treatment, sum, Helmert contrasts, missing cell, mean 46000); weights in simulateGlmer; stand-in for rows of weight 0; lmerStep's lm table against drop1.
- simulateLmer's covariances; ranova with weights and offset; glmerAnova's last-term Wald test (binomial, poisson; R_X's covariance, so not equal for binomial) and against glm; lsMeans of an interaction by hand.

## Not reached
- Responses at extreme scales (1e-80, 1e155; the changed lmerTest and lmerStep hunks were read only); nAGQ > 1 profiles; semiparametric bootstrap with weights; newparams; mixedControl's checks; mixedSubset beyond reading; bootstrap interval types basic and norm; profiles of terms with 3 or more columns.
