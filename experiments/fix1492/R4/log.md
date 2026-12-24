# Block R4 (M1 to M6 of the review of rmaMv, round 7)

- M1 fixed. One rule: tau2 and the range of a spatial term have a largest value (setLargest): the range 1e7 times the largest distance (sqrt(1e7) for SPGAU and SPRAT, whose tau2 grows with
  its square), tau2 1e11 / sum(1 / v_i), but between 1e3 and 1e8 times the spread of the estimates. With REML and an intercept the likelihood approaches its limit like 1 / tau2, and its rounding
  error grows like tau2 * EPSILON * sum(1 / v_i): no value of tau2 gives both where v is tiny.
  - Tried: 1e6 times the distance: 5e-6 below the limit at one data set. 1e10 / sum(1 / v_i): 0.13 below the limit for SPGAU with v = 1e-5 and a spread of 0.3; with 1e11 0.013.
  - Tried on paper, not made: the likelihood of contrasts, exact at any tau2. The coefficients, W and M that predict and robust read would still be lost at tau2 = 1e14.
  - Where the search ended in the flat part depended on rounding: the end is moved to the largest range, or that of the largest tau2, where the likelihood is as high (1e-6).
  - R (trend.R, trend.txt): metafor stops at tau2 6.5e6 or does not converge; for SPLIN it gives a range of 12.7 of the 11 between the ends. The likelihood of SPLIN is the same from the largest
    distance on, so rStats.js gives that distance.
  - Reported against the independent likelihood at the same components: at most 1.5e-7 apart (it was 1 to 4).
- M2 fixed by the same: `widen` ends at the largest value; above the cut there is Infinity. The lower limit of such a fit is sought from its own scale (it was 1e-4 off with a tolerance relative to tau2 = 1e6).
- M3 fixed: the full search also at the first value above 0; and at every value where one other component is left (a SPLIN profile, ML, seed 11 of profiles.mjs with a trend, was 0.66 short between two searched values).
  Open: with more components a second maximum that is the higher one only between two searched values is missed (2 of about 1600 points; id+GEN, seed 730022, 0.09). Tried: every 3rd value: 2 to 3 times slower and
  the same two missed; every value: 5 to 8 times slower. Described in the TSDoc.
- M4 fixed: scattered starts, some at the edges, also for terms with several variances and one correlation. 12 or 25 of them, or none at the edges, missed one to three of the six examples; 50 find all.
- M5: 70004 and a new one (60021, 0.020 short) fixed: three ranges between those of the grid are looked at. 50027 (0.0023) stays; described in the TSDoc.
- M6 fixed: limits of tau2 (6001, 5011) by M2. UN: the scoring after a search that has already found the maximum ran 1000 steps without a gain; now at most 100.
- Lower limit of sigma2, seed 1020: 0.0429 (0.0449), where the profile is at the cut, by the change for M5.

## Checks (fits.mjs, profiles.mjs, invariance.mjs; NOW and BEFORE are bundles)
- fits against own.mjs: about 1000 with a spatial term (half with a trend, half beside another term), 524 with HCS, HAR, UN, GEN: with the last code none more than 1e-5 below.
- limits: about 640 against refits with the component fixed: none off by more than 1e-4. Profile points: about 1600, two short (above).
- rows in another order, y * 1000 and coordinates * 1000: 221 problems: ll 1.2e-7, tau2 4e-4 (relative), standard errors 5e-5.
- UN with and without fixed correlations against the version before: 409 fits, no lower likelihood.

## Milliseconds before / now
- fits: spatial with a trend 580 / 234 on average, without 260 / 150; HCS, HAR k = 60: 110 / 150, k = 300: 1700 / 1800; GEN k = 60: 50 / 180, k = 300: 490 / 730
- profiles (20 values): one spatial term 170 to 530 / 490 to 710; beside another term as before
- limits of tau2: 6001 35000 / 1100; 5011 51000 / 3600. UN with 5 of 6 correlations fixed (seed 32): 3800 / 800
- 60035 HCS+CS: 2500 / 4700 (a higher maximum is found, and the search repeated)
