# Part c: hypothesis tests, power, ROC, descriptive, control charts, multivariate, linear algebra

| id | file:line | fault | status | severity | age |
|---|---|---|---|---|---|
| C1 | src/htest/free1way.ts:890-939 | exact permutation p is wrong when the statistic is 0 (group b's score sum equals its expectation): two-sided p below 1, one tail too small | confirmed | medium | older; the wrong tail is new (pValueExactTails) |
| C2 | src/htest/gsdesign.ts:213 | several narrow looks: 30x slower (0.9 s -> 30 s; 32 s for six looks) | confirmed | medium | new |
| C3 | src/htest/gsdesign.ts:213 | looks closer than about 1e-6: type I error still wrong (0.0319 for 0.025), no warning; the cap of 2000 panels does not resolve the law | confirmed | low | older, fix incomplete |
| C4 | src/multivariate/mjca.ts:331 | with `subsetcat`, `rowdist`/`rowinertia` run over all categories, not the subset: they sum to 2.0, inertiaT is 0.9533 | confirmed | low | older, fix incomplete |
| C5 | src/htest/sampleSize.ts:229 | superiority power at or above the margin still adds rejections in the wrong direction: jumps from alpha to 2 alpha at the margin | confirmed | low | older, fix incomplete |

## C1
`free1way([1,2,3,4,5], [..."abbba"], {exact: true}).perm`: pValueExact 0.8, tails [0.6, 0.4] (old: 0.8, no tails). Right: 1 and [0.6, 0.6].
Ranks of b are 2+3+4 = 9, the expectation 3*6/2 = 9, so every one of the 10 subsets is at least as extreme; wilcoxTest exact gives 1 and 0.6, `B: 2000` gives 1.
`free1way([1..7], [..."abbaaab"], {exact: true})`: 0.857 and [0.429, 0.571]; right 1 and [0.571, 0.571].
Cause: `centred` is about 1e-13 instead of 0, `obsDev` = 1e-4 on the 1e9 grid, `tol` = 1e-7, while the scores are rounded to integers (error up to 0.5 each). 34 of 600 random logit samples without ties (n 5 to 26) differ from the exact Wilcoxon p; the ones listed (the smallest n) all have centred = 0. `tol` should cover the rounding (about N/2 units, plus the 1e-7 relative part).

## C2
`gsdesignNormal([.5,.5001,.5002,.5003,1], .3, {sigLevel:.025, power:.9, alternative:"one.sided"})`: 0.88 s -> 29.8 s. With one more look: 1.4 -> 32.5 s. [.5,.50001,.50002,1]: 0.7 -> 17 s. The new values are right here (old ones were not). `maxWidth` puts up to 2000 panels of 16 nodes on the whole region at each look, and each node sums over the earlier nodes. Designs whose looks differ by more than about 0.1 % of the fraction do not take this path (equal bits, same time).

## C3
`gsdesignNormal([.5,.50000001,1], .3, {sigLevel:.025, power:.9, alternative:"one.sided"})`: last boundary 3.3035 (old) -> 1.8756 (new), drift 1.191 -> 3.042. Right: 1.9774 and 3.2530, those of [.5, 1], since look 2 adds nothing. Type I error of the returned boundaries by a one-dimensional integral over looks 1 and 3: 0.0319, not 0.025. Two-sided the drift is 3.5308 for 3.5292. The panels are (c-a)/2000 = 0.007 wide, 16 nodes each, wider apart than the conditional SD 1.4e-4. Looks this close could be merged, which would settle C2 as well.

## C4
50 rows, variables of 3, 4, 2 levels, `{lambda:"indicator", subsetcat:[1,2,4,5]}`: sum(rowinertia) = 2.000, inertiaT = 0.95333, sum(rowmass * rowpcoord^2) over all dimensions = 0.95333. Row 1: rowinertia 0.03515, from its coordinates 0.01808. Without `subsetcat` all three agree (2.000), so the fix is right there. D1616 says the sum is the total inertia.

## C5
`epiSssupc(5, 0, 10, 5, {n:100, sidedTest:1}).power` = 0.1000; with treat 4.999999 it is 0.0500. On the margin the probability of declaring superiority is alpha = 0.05. The term phi(-e - critical) is the rejection in the other direction. Negligible away from the margin. The documentation now says the power is "that of declaring superiority".

## Checked without a fault
See the final message.
