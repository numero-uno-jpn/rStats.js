# Block F2 (numerics, optim, linalg, special, internal), from 3c8f5cbda

Each test file was run against the unfixed source before the fix and failed: fix1492-num-optim 20 of 21 failed (the
21st, -x without bound, is a guard and passed), fix1492-num-numerics 7 of 7, fix1492-linalg-review 9 of 9,
fix1492-special-review 8 of 9 (besselY at nu = 1e-10 was within the loose tolerance already), fix1492-internal-invert
2 of 2, fix1492-internal-usage 1 of 1.

## items
- optim: nlminb small objective, ABNORMAL as success, non-finite domain, runaway guard: fixed (a second search; `improve`).
- nlm curvatures, 1e+-200, NaN line search: fixed. BFGS/CG rejected point, CG par/value, writing functions: fixed.
- monoH.FC, splinefun NaN deriv 3, splinefunH empty, barylag, grad, polyroot: fixed.
- eigen graded and tiny blocks, prcomp scale, kappa invZ, chol tolerance (confirmed against R, F2/chol-tol.R), svd 3 x 0: fixed.
- digamma, besselY: fixed. invert.ts stuck: fixed.
- dataUsage seTE = 0: fixed in internal/dataUsage.ts.
- ksTest(x, "pnorm") (internal report P5): src/htest, not this block.
- checkOptions with non-objects, wrong lengths (typsize, scale, parscale, lower, upper), unknown option strings: block G.
- open: nlminb of ((x - 3e10) / 1e10)^2 from 1 returns 1 (the central difference is 0 there: 9 to the last bit); not
  in the report's table. CG/BFGS leave a point as before where the failed search's values are finite.

## failures on the way
- nlminb restart after the runaway guard failed from x = 1.34e10 with unit steps; done with scale = 1 / |par|.
- The first threshold for a better second result (relTol |obj|) replaced results of exact fits (1e-18 -> 0); now also
  above 1e-12 of the objective at the start.
- A wrong gradient can end with an accepted step without progress, not ABNORMAL: the probe covers both.
- nlm's rescue changed R's result for steptol 0.01 (options134): only for steptol <= 1e-6.
- The invert.ts change first broke two steep cases (qchisq at df 6e234) and 6 fuzz qgamma cases: the bisection is now
  only where the residual is flat over 1e-9 of x.
- digamma with r += 1 from -0.75 changed last bits of a quarter of negative arguments: from -0.99 only.

## results that change against 3c8f5cbda / 1.49.1 (random inputs: F2/bits-*.mjs)
- nlm 199 of 1500, nlminb 34, nlminbBox 21 of 1500: none with a larger objective (larger by 1e-9 relative). Old nlm
  results were often code 3 far from the minimum.
- CG 56 of 1500: par now has the returned value (old: 55 did not).
- eigen, schur, expm, prcomp, kappa, svd, polyroot: 0 of 4000. chol(pivot) 25 of 4000: rank by LAPACK's tolerance.
- digamma: 78 of 20000, within 0.01 of a pole's far side, by at most 2.4e-13 (the new value is the accurate one).
- besselY, qgamma, qbeta, qt, noncentral quantiles: 0 differences. qf 400 of 60000: none with a larger residual;
  264 returned 1 before.
- cmpA/bits2.mjs (reg, surv, clm, calls) against the build of 3c8f5cbda: 0 differing lines. (Against 1.49.1 the other
  blocks' changes are included, so 3c8f5cbda was used.)

## for others
- test/unknownOptions.test.ts "are what the script writes": fails at 3c8f5cbda already (scripts/option-keys.mjs would
  drop hand-placed imports inside generated blocks of src/timeseries: autoArima, forecastDispatch, forecastSimple,
  holtWinters, spectrum, statsTs, tseries). Move those imports above the generated blocks.
- ksTest(x, "pnorm") runs a two-sample test on the characters (htest).
- metagen (src/meta) needs no change for the dataUsage fix.
- D0106 in differences: add CG's par/value; new difference for monoH.FC (differences.md here).
