# 1.42.1: a review of glm's core (log)

Branch dev/glm-1.42.1 from 87df143e (1.42.0). Entries in time order; dead ends kept.

## 1. The D0087 knowns of fuzz135-models, tightened (2026-12-11)

test/fuzz135-models.test.ts accepted every difference of a fit with "step size truncated" (rStats.js's halving, D0087)
in glm, residuals.glm, influence.glm, predict.glm and anova.glm (19 cases in the fixture), without checking that
rStats.js's fit is at least as good as R's. Only glm and anova.glm record R's deviance; for the other 10 cases R's glm
was refitted as experiments/fuzz135-models.R fits it (experiments/glm1421-gen1.mjs writes glm1421-probe1.R with the
cases' inputs; output glm1421-probe1.txt; it reproduces the recorded deviances of the 9 glm cases to the last digit).
rStats.js's side: experiments/glm1421-edge1.ts (bundled with esbuild, Node 24).

The knowns now require `truncNotWorse`: the halving warning and rStats.js's deviance <= R's + 1e-9 relative (R's
deviance from the case, or from the table R_DEVIANCE of probe 1 for residuals/influence/predict).

| case | function | family / link | rStats.js deviance | R deviance | R | kind |
|---|---|---|---|---|---|---|
| 1291 | glm | quasi(mu^3) / identity | 0.51867686455 (unconverged, "inner loop 3") | 0.51867677969 | unconverged, maxit 25 | 1.6e-7 relative above |
| 1619 | influence.glm | quasibinomial / cloglog | 46.719650389 (unconverged, "inner loop 3") | 46.719637083 | unconverged, maxit 25 | 2.8e-7 above |
| 1693 | predict.glm | binomial / logit (cbind) | 0.0056377546 (converged, iter 8) | 5.26e-10 | converged, iter 24 | far above (D1419's kind) |

The other 16 are at least as good (1687 Gamma/log within 1.7e-10 relative). Counts by family of the newly failing:
quasi 1, quasibinomial 1, binomial 1.

The other "R stops elsewhere" knowns of glm (D0104 separation, D0088/D0090/D0103 clamping, D1012 tiny units, D0090) were
surveyed the same way on the glm cases (which record R's deviance): all at least as good but two separated fits (861
poisson/log, 1170 quasibinomial/probit) whose deviances are 4e-10 and 6e-10, 1e-14 absolute above R's: both programs
drift towards deviance 0 on separated data and stop by the rule, so the iterate is arbitrary. Left under D0104 unchanged.

## 2. D1419 and the three new failures: causes (2026-12-11)

A temporary trace in irls (each iteration's deviance, the change, the halvings, the full step's deviance; removed after)
on the four cases; R's side by glm.control(trace = TRUE) (probe 2, glm1421-gen1.mjs with PROBE=2 TRACE=1).

**#545 of fuzz1351-regression-glmnb (D1419): not a halving problem, R's deviance is inaccurate.** rStats.js's deviance
wanders at 8.46954e-5 +- 1e-11 (relative) for 111 iterations, halvings on and off (an ill-conditioned fit: rounding of
the working response), and stops when one change happens to be 1.4e-15 relative, an iteration without a halving. Its
deviance at R's fitted values (experiments/glm1421-edge3.ts): by rStats.js's family 8.4695458e-5, ABOVE rStats.js's
8.4695421e-5; by the textbook formula 2 w (y log(y/mu) - (y + theta) log((y + theta)/(mu + theta))) in doubles
8.4667419527801924e-5, R's deviance to the last digit. The row of weight 1e8 has mu within 9e-9 of y = 1: its
contribution is 8e-12 accurately, -2.8e-8 by the textbook formula (the rounding of the log of a ratio near 1 times
2e8). So rStats.js's fit is the better one; D1419 rewritten as r-inaccurate, and its known in
test/fuzz1351-regression-glmnb.test.ts now checks exactly that (R's deviance below rStats.js's, the deviance at R's
fitted values by rStats.js's family not below it; helper devAtRFitted).

**#1291 (quasi mu^3 identity) and #1619 (quasibinomial cloglog): the failure exit of the halving returns the halved
iterate, worse than the previous one.** Both are at a noise floor (nearly collinear columns: coefficients +-107 and
+-232; the deviance's rounding is about 2e-6 relative, R's trace wanders the same way: 0.5186749 to 0.5186779 over
iterations 6 to 25). A full step "increases" the deviance by rounding, 25 halvings do not bring it below the previous
one by the rise (max(epsilon, 1e-10)), and rStats.js stops with "inner loop 3; cannot correct step size", reporting the
last halved coefficients, whose deviance (0.51867686, 46.719650) is above the previous iterate's (0.51867490,
46.719541) and above R's final one (0.51867678, 46.719637). Fix A: on that exit, go back to the previous iterate (the
least-squares step of the iteration was taken at its weights, so the QR reported stays consistent with it).

**#1693 (binomial logit, cbind, x2 + g:x1, separated): a rank drop.** Iterations 1 to 5 drift as on separated data
(intercept 1.1e10, deviance 0.0056). At iteration 6 the working weights of the separated rows underflow far enough that
the QR of the least-squares step aliases a column (rank 5 to 4); its coefficient goes to 0 and the full step moves to
another parametrisation (intercept -1.92) with deviance 0.0343 > 0.0056. rStats.js halved it 17, 25 and 18 times
(points between the two parametrisations, deviance decreasing by 1e-8 relative), and the change after the third fell
below epsilon: "converged" at 0.0056 without the separation warning. R accepts the step (trace: 0.0056, 0.0343, 0.0127,
0.0047, ... 5.3e-10, converged at iteration 24, rank 4). Fix B: no halving in an iteration whose rank fell below the
previous iteration's. With A and B: #1291 0.51867490 (R 0.51867678), #1619 46.719541 (R 46.719637), #1693 5.2572e-10
at iteration 24 with the separation warning (R 5.2573e-10, iteration 24).

**Alternative C (no convergence on the change of a halved step), tested and rejected.** With C (and without B), #1693
ends at maxit unconverged at 0.0056 (still far above R), #545 is unchanged (it stops on an unhalved step), and fits
that now converge at their noise floor after a halving (#851 poisson, #959, #1050, #1120 Gamma inverse, #1082 cauchit)
run to maxit and are reported unconverged where R reports convergence. C would not fix the cases and would make more
fits unconverged.

Decision (Choice 1 of oracle/glm1421-behaviour.md, for the user to confirm): A and B in src/models/glm.ts (irls).
The 10 glm test files (123 tests, fuzz135-models with the tightened knowns included) pass with them.
