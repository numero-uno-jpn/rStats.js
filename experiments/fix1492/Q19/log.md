# Q19: rmaMv, its profiles and limits (review 4, round 5, meta: F1 to F5), time order

Node 24. `mid` is the code before this block, `old` 1.49.1 (the review's bundles). The bundles are not kept.

1. Points of a profile made from the full search of rmaMv with the component fixed, neighbours as further starts. Right, but far too slow with a range: so Newton steps from differences of the gradient (`settle`) and one search over the range (`rangeSearch`) used by the fit and by the full search of a profile; between points with the full search the curve is followed from both sides and searched again where the two differ.
2. Found on the way: a point followed from the nearest known point could stay on a lower branch; after a full search finds a higher one the earlier points are forgotten.
3. F2: the largest least eigenvalue over the free pairs (a concave problem) decides (`innermost`). First version moved free pairs by 0.1 % and refused sets that leave one matrix: a second attempt without that.
4. F4: 8 scattered starts were too few (seeds 75, 78), 40 found all; screened from three times as many, 25 steps each, then the best five to the end.
5. Fit of 300 points with SPEXP: 68 s for the two fits of a test with a limit of 60 s; fewer ranges in blocks above 100: 14 s against 9 s before.
6. SPLIN + HAR, seed 108: 0.021 below: a kink at 0.5 between two points of the grid. Kinks above the grid are tried now.
7. SPLIN + DIAG, seed 3000: 0.028 below at a profile point: the maximum at an infinite range, and a variance of 0 that the slope by its square root (0 there) never left. Ranges far beyond the distances, and one try above 0.
8. SPEXP, SPSPH, seeds 7002, 7061: upper limit of the range 1.9e300: Infinity where the profile no longer changes.
9. bits: the faster gradient changed the last bits of ordinary fits: they use the old one now (`quick`).
10. t1 seed 80, reported by the script as different from `mid`: higher by 0.0204 (-19.6138 against -19.6342), an improvement.
11. SPLIN + HCS, seed 9522 of the same list: 0.228 below (a kink at 4.1 with the correlation at its least value). The starts with each range are now spread over 26 ranges, distances among them, the variances and the whole of the correlations, screened by the likelihood, the best climbed from (at a kink with the range kept): found. Then 55 new fits beside HCS, HAR, UN, GEN, DIAG and AR (seeds 11000.. and 12000..): none short.

Items: F1 fixed; F2 fixed; F3 fixed; F4 fixed; F5 fixed but for the case below; time fixed (see below).

Open: test/rmamv135.test.ts, "SPEXP: the profile's default range ...": 2 of its 20 values of metafor's profile of tau2 (0.0825, 0.0956) are not the maximum: -18.3196, -17.4320 against -18.2749, -17.4065 at the range 0. rmaMv with tau2 fixed gave the higher values before this block too, so the profile and the fit disagreed. The test is left as it is and fails; the other 18 values agree to 2e-12.

Open: lim.mjs, seed 9504 with the list SPLIN+HCS,SPSPH+UN,SPGAU+GEN,SPLIN+AR,SPSPH+DIAG,SPLIN+HAR (SPLIN beside HCS, 16 estimates, 8 components, ML): the fit is at the range 0.4, -15.1898; the maximum is a kink at 5.2, -15.1301 (0.060 below; 1.49.1 is 0.17 lower still). The variances of HCS there are another branch, which the scan over the range does not carry. Sweeping the range also from the next best starts did not find it and took 1.5 to 2 times as long: taken out again; nor do the spread starts of 11. rmaMv with the range fixed at 5.2 finds it.
