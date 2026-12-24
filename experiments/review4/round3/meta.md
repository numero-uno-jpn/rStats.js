# Review of meta.diff (rStats.js 1.49.2, third round)

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| T1 | src/meta/rmaMv.ts `maximise` (1190) / starts (1464); rmaMvProfile.ts `refitAt` | UN with 3+ levels, GEN with 3+ columns, also as the second inner term: a refit starts at a "correlation matrix" that is not positive semi-definite and may stop there. Profile above the maximum of the likelihood, or NaN; confidence limits of a correlation wrong, no warning | confirmed | high | incomplete repair; old has the same cause but the right limit in the example, mid wrong |
| T2 | src/meta/rmaMvProfile.ts `refitAt` | UN with 3 levels: the profile is still not the highest over the other components; limits of tau2 too near | confirmed | medium | incomplete repair |
| T3 | src/meta/noncentralHypergeometric.ts `tableEnd`; conditionalMaximum.ts | rmaGlmm CM.EL: a study with an empty arm (range of one value) counts as a table at the lower end: tau2 = 1.1e12 instead of the "no finite maximum" error; a wrong or no message where moderators separate | confirmed | medium | new branch (old: error "singular matrix"; mid: tau2 2e5) |
| T4 | src/meta/rmaGlmm.ts `centredSearch` | CM.EL with calendar years as given: slope off by up to 0.4 % and 5 to 10 times slower than with year - 2010 | confirmed | low | incomplete repair (old far worse in one case, equal in others) |
| T5 | src/internal/newmods.ts:83 | vector newmods [null, 10] in a model of x and 2x: one NaN, not two predictions (NaN, value at 10) | confirmed | low | new (old right for rma; mid an error) |
| T6 | src/models/metaAnalysis.ts `independentColumnIndices` | x, x^2, x^3 and a rounded (x - c)^3 together: rma error, rmaMv keeps an extra coefficient or an error | confirmed | low | older |

## T1
`node ev_mv.mjs`, `node ev_mv2.mjs` (data in the file: 17 estimates, 6 studies, 3 outcomes; struct UN, ML).
confintRmaMv(f, {rho: 1}): new and mid ci.lb = 0.3018, old -1. Right: -1. Why: the library's own likelihood with all components
FIXED at tau2 (1e-12, 1.31351, 14.2574), rho (-1, -0.908874, 0.908874) is 0.901 below the maximum, inside the cut of 1.921,
so the bound -1 belongs to the interval; at rho1 = 0.3019 it is at most 0.048 below, so 0.3018 cannot be a limit.
profileRmaMv(f, {rho: 1, steps: [-.9,-.5,0,.302,.4455]}) minus llMax: NaN NaN NaN +3.0002 +0.4163. A profile cannot exceed the maximum.
Cause: rmaMv(..., {rho: [.302,null,null], control: {rhoInit, tau2Init of the fit}}) returns rho (.302, .914, .913), determinant -0.256:
the start itself, never checked by validG. The same through the public control argument.
Also without a start: rmaMv(..., {rho: [-.9,null,null]}) stops with "Final variance-covariance matrix not positive definite" (all versions),
although the point tau2 (.0132,1.2857,14.137), rho (-.9,-.6143,.8968) is valid with ll 0.780 below the maximum.
How often (v5.mjs, profile at 5 values of one correlation; above = more than 1e-3 over llMax): GEN with 3 columns 9 of 20 fits, UN as second
term 5 of 19. v4.mjs, UN with 3 levels: 4 of 13 above (over 1e-5), 6 of 13 with NaN. (NaN is right where no valid matrix exists; not separated.)

## T2
`node v3.mjs 6 50 UN 3.2,3.9 2`: 16 estimates, ML. tau2[3]: ci.ub 3.5855. At tau2[3] = 3.5855 the library's likelihood with the other components
fixed at tau2 (.0478457,.125502), rho (.607803,-.98005,-.753504) is 1.7470 below the maximum, not 1.9207; at 3.9 it is 1.9077 below.
So the limit is above 3.9 (old gave 3.9387). `node v3.mjs 48 50 UN 1.8 2`: ci.ub 1.6884, but at 1.8 only 1.8992 below.

## T3
`node ev_empty.mjs`: five sparse tables: error (no finite maximum). With a sixth study of 0 of 0 against 5 of 40: beta 265654, se 1.7e8,
tau2 1.0995e12 (= 2^40, the end of the grid), no warning. That table's conditional likelihood is 1 for every parameter,
so the maximum exists or not as without it: the same error is right. `c2.mjs`: with moderators, "singular matrix" instead of
the separation message, and "separate" where "do not determine" is right. Estimates of ordinary data with such a study are right.

## T4
`node c3.mjs`, seed 8 (14 studies, year + 3 groups): year slope 0.0836450 (ll -44.3140166168), with year - 2010 0.0835621
(ll -44.3140163841, higher; my own maximiser 0.0835621). 3.9 s against 0.64 s. g3.mjs seed 57: 1.50027 against 1.50363.

## T5
`node n1.mjs`, line "x,2x [null,10]": new NaN; old NaN 1.02875; [1,10] gives two predictions. The documented rule is agreement with
the redundancy; a missing value counts as agreement. (predictRmaMv with a null: "Need to specify 'newmods'", all versions.)

## T6
`node r5.mjs`, style1 (powers of x and one rounded power of x - c, as many distinct x as the powers can fit): the same counts in new and mid.

## Tested without a fault
- rmaGlmm CM.EL against an independent quadrature (g1.mjs): 295 general sets, 1307 rare-event sets, 50 sets with groups to 1500; tau 0 to 5;
  one or two coefficients: 980 fits, 680 errors; estimates, log-likelihood, SE, and errors exactly where no finite maximum. One SE 0.5 % off at tau2 = 868.
  A first run of this harness was void (one data set repeated through a shell quoting mistake) and is not counted.
- CM.EL with a covariate and a factor (g2b.mjs, 281 fits): unit, origin, row order, arms swapped, QE.Wld by its definition.
- Time: 10 x 50 49 ms (old 45), 15 x 300 250 ms (90), tau 2 304 ms (193), 10 x 1500 1.06 s (0.62).
- UM.FS, UM.RS, CM.AL, IRR (3 models), PLO, IRLN, ML and EE, a year and its square (g3.mjs): equal to centred and to old.
- profile and confint of rmaMv against my likelihood: two-level, CS, HCS, AR, HAR, CAR, ID, DIAG, HCS + second term, UN with 2 levels: no fault
  inside the allowed range of the correlation. (Steps below -1/(J-1) for CS, HCS give NaN or a value above llMax: older.)
- rma, 13 methods, units 1e-6 to 1e9 (r1.mjs, 243 sets): tau2, SE, interval, I2, H2, QE, QM, predictions. ML and REML differ by about 1e-3 between
  unit 1 and the others, from metafor's absolute threshold of 1e-5; the highest maximum on a grid found each time.
- Polynomials of years and days (r3.mjs), columns redundant up to rounding (r4.mjs, 300 sets x 12 kinds): none kept wrongly. A quartic of day numbers over 40 days still loses a column (not claimed).
- newmods as rows, vectors, formula, constant and redundant columns.
- metainf, metacum against metagen on the rows; metagen in units; metagen against rma (k2.mjs, 669 sets)..
- confintGlmer: 544 limits (m1.mjs, m2.mjs): own Laplace or AGQ (5, 9) profile at the quantile; intercept, slope, crossed terms; x, x + 14, x + 300, x + 2000.
- confintLmer (m4.mjs): slope, sigma, correlation and intercept limits consistent at x, x + 14, x + 300. One call 26 s (x + 14).

## Not reached
- metaSubgroup's numbers were computed without an error, not compared; trimfill only by one example in three units (t1.mjs).
- confintGlmer with weights, offset (only x against x + 300) or more than 10 groups per crossed term; slope terms with AGQ do not exist.
- UN with 4 levels, spatial structures, R matrices; netmeta (only the notOptions lines changed there); notOptions messages.
- limits of T1 by simulation of how often a published-size data set is affected.
