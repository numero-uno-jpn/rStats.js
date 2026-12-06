# 1.35.1 P3: coxme, its predictions and anova (fuzz1351-mixed-coxme) — recorded, sorted, one fix (2026-12-06, session 58)

New experiment for three of the mixed area's functions not yet compared: coxme, coxmePredict, coxmeAnova. x86_64 R by
standard input, black-box only; a trial run in arm64 R first (about 5 s).

## Experiment

- Survival times from a proportional hazards model with a group frailty (groups S, items I, factor A, covariate x),
  censored at random; forms x + (1 | S), A + x + (1 | S), x + (1 | S) + (1 | I). R's optimiser of the variances
  tightened (optpar BFGS, reltol 1e-13, as experiments/survival126-coxme1.R).
- coxme: ties, weights (column w or numbers), contrasts (coxme has no contrasts argument: R's A is given the contrasts
  attribute contr.sum; rStats.js's option), vfixed and vinit (0.5 and 0.3 per term), sparse (off: R's c(1e6, 0.02),
  rStats.js's false; given c(5, 0.5)), control.iterMax (R's coxme.control(iter.max)). predict: lp or risk. anova: one
  fit, the fit against coxme without its first fixed term, or against coxph of the fixed part.
- Seeds 1354401-1354403, each level alone from 1354431; largeN one case per function (n = 2000 in 50 groups, which is
  also the default sparse approximation). 186 cases.

## Trial and error

1. R's anova of several fits read the formulas from the calls ("object of type 'symbol' is not subsettable" for a
   formula in a variable): the fits are made by do.call with the formula and data themselves.
2. "unused argument (contrasts = ...)": coxme has none; A's contrasts attribute instead.
3. The record of anova's table had a column loglik and the fit's loglik under the same name: the fit's is fitLoglik.
4. R warns "For numerical accuracy, eps (tolerance for an inner loop) should be < the relative tol of optim" for the
   experiment's tightened optimiser: left out by the test (prepareR), not the call's.
5. n: R's fit$n is (events, rows).

## Probes

- probe 1 (case 72's data): R's iter.max -1 is an error ("Invalid value for iterations"), 0.5 is 0, 0 leaves beta at 0
  (PPL -44.27331073) with the variance of the converged fit (0.2218), 1 warns "Ran out of iterations and did not
  converge" (beta 0.2237), from 5 on converged. rStats.js before: -1 accepted, 0.5 as 1, 0 gave the variance 0 (the
  limit applied to the search over the variances too), its own warning. Fixed (below); after: -1 an error, 0 and 0.5
  beta 0 with R's PPL to all digits, 1 R's warning with beta 0.2110 (R starts its final fit from its first coxph
  fit's coefficients: not followed), from 5 on as without the option.
- probe 2 (cases 70, 183, 26): with the sparse approximation R's IPL at a given variance is off from rStats.js's by up
  to 2e-7 relative (R's inner Newton with the sparse information stops at its tolerance; R's IPL also changes with the
  variance where rStats.js's is flat to 1e-10); with sparse off both agree to all printed digits (-90.5978924644,
  -10319.0911907).

## Fix

- coxme's control.iterMax is R's iter.max: an error below 0 (R's message), truncated to an integer, and the limit of
  the final fit's Newton-Raphson iterations at the estimated variances, started from 0; the search over the variances
  runs its inner iterations to convergence (it was limited too). R's warning "Ran out of iterations and did not
  converge" when the final fit stops at a positive limit. Without the option nothing changes. TSDoc of the option
  rewritten. Regression test test/check1351Fixes-mcoxme.test.ts (probe 1's values).

## Sorting: 38 kinds, all known (newBySet 0 / 0 / 0); the test is on (13 s)

- D0864, D0865: rStats.js's IPL higher (R stops before the maximum even at reltol 1e-13, or at a small positive variance
  where the maximum is at 0), or the same IPL and a higher PPL (R's inner Newton stopped short).
- D0864, D0866 (probe 2): the sparse approximation's tolerance.
- D0351's kind: x at 1e-300: R's inner Cox fit warns "Loglik converged before variable"; the numbers agree.
- NEW-mcoxme-1 (design, probe 1): iterMax 0 to 4: R's search runs a fixed count of inner iterations and its final fit
  starts from its coxph fit.
- NEW-mcoxme-2 (r-fails): "No starting estimate was successful" (weights near 1e8), "missing value where TRUE/FALSE
  needed"; rStats.js fits.
- NEW-mcoxme-3 (rStats.js's limitation, P4): x at 1e300 or 1e-300 with an outlier or few distinct values: rStats.js's
  penalized information is numerically singular, with a message that blames large case weights; R fits with its
  warning that a coefficient may be infinite.
- design: the contrasts of a factor not in the formula: rStats.js warns as lm and glm do; coxme has no such argument.

Proposed entries (P6): NEW-mcoxme-1 to 3; CHANGELOG: coxme's control.iterMax now follows R's iter.max (an error below
0, truncated, the final fit only). P4: NEW-mcoxme-3 (the fit, or at least a message that does not blame the weights).

## P4 (session 60, 2026-12-06): NEW-mcoxme-3

- The failing case (57 of the experiment: x constant near 6e-306 but for one outlier) is not about the scale: x times
  2^1010 or 2^1015 fails the same. It is a partial likelihood monotone in x (R: "Loglik converged before variable 2 ;
  coefficient may be infinite.", beta -2.2e305). A binary x whose x = 1 subjects all fail first, in ordinary units,
  failed too ("the penalized information is numerically singular").
- Probe 2 (`check1351-mcoxme-probe2.{R,txt}`, x86_64 R): R's coxme returns such fits with that warning, beta 24.13
  (binary x; 2.41e301 for x times 1e-300), vcov 7.5e8; with iter.max 5 "Ran out of iterations" (beta 14.1).
- rStats.js: the inner Newton's steps in that direction stay near 1 in the scaled β̃ (they do not shrink) while the
  PPL stops changing; they ran on to β̃ near 100 (the limit of 100 iterations), where the direction's information is
  below the rounding. The variance search's criterion evaluations hit the same singular factors.
- A first rule in every inner fit (stop where the PPL's relative change is below 1e-8 while the steps do not shrink)
  changed an unrelated fit (case 16, weights near 1e8 and an outlier: its PPL near 1e9). Kept instead only where a fit's
  factor is singular (innerFit: the first fit unchanged otherwise, then a second from 0 with that rule; kept when it
  flags a fixed effect and its factor is not singular): every other fit of the experiment is bit for bit the same.
- Case 111 (8 rows, an A level separated): no factor singular at the end, the fit converged at β̃ 17.8 with a
  standard error 4e7 and no warning. A second rule for the warning only: |β̃| above 5 with a standard error above
  100 |β̃| (in the experiment's fits: the separated ones 180 to 2e6 times, the rest at most 2 times or |β̃| below 2).
- Results: case 57's A1 -0.4420274167 (R -0.44202741832), IPL to 1e-9, the same warning; the binary x: beta 20.1, IPL
  -33.269159 (R -33.269178, rStats.js's variance 0.00873 for R's 0.00999 at R's other stopping point), the same
  warning. The KNOWN entry NEW-mcoxme-3 is now "both stop on the way to infinity" (the same warning and variables,
  the IPL within 1e-6). Case 48 (weights near 1e8 with ties: the information 1e16 times the penalty's) stays an error
  in rStats.js, R's IPL NaN: split off as NEW-mcoxme-4 (design). test/check1351Fixes-mcoxme.test.ts; coxme's TSDoc
  has a sentence (the Japanese API's translation in P6).
- P6: NEW-mcoxme-3 (both: the stopping point of an infinite coefficient), NEW-mcoxme-4; CHANGELOG: coxme fits a
  separated fixed effect with R's warning (was an error).
