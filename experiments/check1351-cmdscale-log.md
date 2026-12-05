# 1.35.1 small remnants: cmdscale's options (fuzz1351-multivariate-cmdscale) and fn-map — recorded and sorted (2026-12-06, session 59)

cmdscale had been compared only on the real data of fuzz135-realdata (k, add) and as the start of sammon and isoMDS:
its option xRet was the last key of /multivariate not compared. New experiment on covering arrays of k, add, xRet,
the form of the distances (dist or the square matrix, an extra factor) and the data axes of fuzz1351-multivariate-mds;
each level alone (fz_alone from 1351300); largeN (60 rows), one row and the scales 1e+-300 outside the arrays. x86_64 R
by standard input, black-box only. Seeds 1351011-1351013. 62 cases (13 R errors: k below 1, which the factors file
now marks as error levels, with the forbidden pair constant + ties of sammon's entry).

## Trial and error

1. A first run with the k levels below 1 unmarked: half the cases were R's error "'k' must be in {1, 2, ..  n - 1}"
   (rStats.js the same error). Marked as error levels (briefs/check-1.35.1/factors/multivariate.json) and run again.
2. The test's sign turning first passed R's option names (x.ret) to rStats.js, which refuses them, so nothing was
   turned: camelOptions as the other tests.

## Sorting: 3 kinds, all known; the test is on (0.5 s)

- D0691 (rounding), 8 cases: add with Euclidean distances: the theoretical Cailliez constant is 0, a multiple
  eigenvalue of the 2n x 2n problem, computed to about the square root of the rounding in both (R 1e-15 against
  rStats.js 2e-7; R 3e-6 against 0), so the points differ at 1e-8 relative; everything else agrees to 1e-6 normwise.
  Where the constant is not a rounding (0.3 to 3 times the distances, the pow2 cases) they agree to 1e-14.
- NEW-mv-25's kind (rounding), 2 cases: 3 rows with a constant column: the second eigenvalue is a rounding of 0
  (1e-27 or 2e-23 beside 2e-11 or 4e-8); R keeps one column where it is negative ("only 1 of the first 2 eigenvalues
  are > 0") and rStats.js a second column of about 1e-14 where it is positive, or both keep a second column of
  different roundings.
- NEW-mv-20's kind (r-fails, D0684, D0692), 2 cases: data near 1e300 (R: "infinite or missing values in 'x'") or
  1e-300 (R: every eigenvalue 0, no column); rStats.js keeps the scale.

xRet's matrix (with and without add, both forms) agrees with R's x to 1e-10 normwise wherever the case is not known.
Nothing fixed.

## fn-map (briefs/check-1.35.1/fn-map.json)

The coverage's "R options reaching no key" (30) were all of the map, none of the tests:
- BTabilities, qvcalc and worstErrors (fuzz1351-regression-btm) record BTm's options with each case: mapped to btm's
  keys (also btm, btAbilities, qvcalc).
- metareg and baujat (fuzz1351-tests-Cmeta) record metagen's method.tau: mapped to metagen/methodTau.
- coxme's control.iter.max was mapped to "control.iterMax", which the script prefixes with the list's key again
  ("control.control.iterMax"): now "iterMax".

Coverage after: no option reaching no key; /multivariate keys 1 -> 0, pairs 541 -> 164; mixed keys 13 -> 12.

Proposed entries (P6): none new (D0691, D0684 and D0692 cover the kinds; NEW-mv-25 and NEW-mv-20 extended to cmdscale).
