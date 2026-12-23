# models-mixed-1 (lmer, glmer and helpers)

| id | file:line (lib/src/models) | summary | status | severity |
|---|---|---|---|---|
| F1 | glmer.ts:568, 633 | glmer's start is theta = 1 in the units of the data; changing the unit of a random-slope covariate gives theta = all 0 (singular), logLik 24 units lower, or "did not converge" | confirmed | high |
| F2 | mixedMinimiser.ts:499-538 | lmer/glmer can return a non-global local minimum on the boundary; `start` reaches a lower one | confirmed | low (D0543 says it is not a global optimiser) |
| F3 | glmerDeviance.ts:173-181, 450-458 | binomial identity link: a row of weight 0 whose fitted probability leaves [0,1] makes the fit fail | confirmed | low |

## F1
Run: `repro1.mjs` (data in glmer91.json, n = 50, 6 groups).
Call: glmer("y ~ x + (z|g)", {..., z: z*s}, {family:"inverse.gaussian", link:"log", weights, offset})
Output:
- s = 1:     logLik -105.236, theta [0.823, 0.470, 1.710]
- s = 0.1:   logLik -129.314, theta [0, 0, 0], singular message only
- s = 0.001: the same as 0.1
Expected: -105.236 for every s, with theta_2 and theta_3 divided by s: the same model (a start at [0.8, 470, 1710] gives it for s = 0.001). An independent dense Laplace computation gives 210.47 (deviance) at that point and 258.63 at theta = 0 (higher between them, 261.1 at 0.1 of the way): theta = 0 is only a local minimum.
Cause: the minimisation is on Z with columns divided by powers of 2, but its start is toScaled(s.theta), theta = 1 in the units of the data (theta' = 0.002 for s = 0.001), from where it falls to 0. start theta [1,0,1000] also ends at 0. lmer starts at theta' = 1 and tries the other start when on the boundary (lmer.ts:366-383); glmer does neither (theta' = 1 only when the initial PIRLS fails).
Frequency (random binomial/poisson/Gamma/inverse.gaussian, n = 30, x times 1, 0.01, 100): inverse.gaussian log differed by scale in 5 of 78 sets (seed 559: -34.820 at 0.01 and 100 against -33.890 at 1; others "did not converge" at 100), Gamma log 1 of 78 ("did not converge"), binomial and poisson 0. (s1.mjs)
Note: whether lme4 (which also starts at theta = 1) lands there too is not known; the fault shown is that the estimate depends on the unit and is far from the optimum, against "the exact minimiser".

## F2
lmer (repro2.mjs, n = 12): lmer("y ~ x + A + (1|g/h)", d, {REML:false})
-> theta [1.958, 0], deviance 37.196; with start [0,1] -> theta [0, 3.137], deviance 36.839 (dense recomputation agrees). Expected the latter. Cause: restarts only remove a whole term from the current minimum (from g = 0, removing h:g starts at theta = 0 and stays). 1 of about 750 random fits.
glmer (g3.mjs 166): Gamma inverse, y ~ x + (x||g), weights: default theta [0.377, 0], logLik -55.468; with start [0.290, 0.557] -> logLik -55.453. 1 of about 250 fits.
D0543 says "not a global optimiser" but speaks of three or more terms; here there are two.

## F3
w1.mjs: 60 rows, binomial, identity link; add one row of weight 0 with x = 1.3 (fitted 0.26 + 0.40x > 1 at some nodes or modes).
nAGQ 1 -> Error "PIRLS loop resulted in NaN value"; x up to 1.2 -> results identical to those without the row; with nAGQ 9 and x = 1.3 also an error. Expected: the fit without the row (weight 0 carries no information).
Cause: fam.devResid(y, mu, 0) is NaN outside the range and is summed for weight-0 rows (and turned into +Infinity at quadrature nodes).

## Coverage
Read completely: lmer.ts, glmer.ts, mixedDeviance.ts, glmerDeviance.ts, mixedStructure.ts, mixedMinimiser.ts, glmerGradient.ts, mixedDerivatives.ts, glmerFamily.ts, glmerStructure.ts; also mixedSubset.ts, part of mixedControl.ts and glmFamily.ts (familyAic, prepareResponse).
Run and compared independently:
- lmer: 750 random fits against a dense likelihood (nested, crossed, slopes, weights incl. 0, offset, REML/ML): criterion, beta, sigma, optimum. 250 fits: row order, level names, units, subset, residual identity, lmerPredict.
- glmer: about 250 fits against a dense Laplace computation (all families, several links, cbind, weights, offset); nAGQ 25 against numeric integration (41 sets, vcov included; identity link too noisy numerically to judge); row order, units, subset, missing values, glmerPredict (40+ sets).
- mixedDerivatives through lmerSummary's Satterthwaite df: 45 fits against numeric Hessian and Jacobians, no difference.
- Degenerate inputs: all weights 0 in a level (error "not positive definite"), extreme weights and response, p = 0.
No fault found in mixedDeviance.ts, mixedStructure.ts, glmerGradient.ts, mixedDerivatives.ts, glmerFamily.ts, glmerStructure.ts, lmer.ts (beyond F2).
Not covered: control options one by one, contrasts and levels options with independent checks, glmer etastart, the extreme-scale branches (2^±500) of lmer, the functions built on the fits (other reviewers' parts).

Confirmed: 1 high, 0 medium, 2 low.
