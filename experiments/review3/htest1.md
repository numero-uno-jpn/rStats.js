# htest1: third reading (1.49.2)

| id | where | fault | status | severity | age |
|---|---|---|---|---|---|
| H1 | free1way.ts:757 (`permAt`), used by `free1wayConfint` (default test) and `free1waySummary` Permutation with `mu` != 0 | permutation variance wrong away from delta = 0: default interval up to 2x too wide, NaN for a third of ordinary samples; test with `mu` rejects 0.6-3 % at 5 % | confirmed | high | older |
| H2 | wilcoxTest.ts:760 (`signedRankConditionalCI`) | exact one-sample/paired interval with zero differences: swapping the pair gives another interval, and values are excluded that the function's own test accepts at p = 0.56 (same rule as R-devel by the docs, D0079) | confirmed | high | older |
| H3 | free1way.ts:1463 (`powerAt`), 1510 | a class of probability 0 in `prob`: inside, power too low / n too large; first or last, power NaN and the solved n is 2 | confirmed | medium | older |
| H4 | free1way.ts:1233, 1237 (`free1wayConfint` `what`) | PI / AUC / OVL computed from delta - mu, not from delta: depends on the null value | confirmed | medium | older |
| H5 | free1way.ts:1326, 1510 | `powerFree1wayTest(null, ...)` stops for a fractional `allocRatio` (0.5 and 1.5 tried) | confirmed | medium (wrong error) | older |
| H6 | free1way.ts:1244 | PI (logit) for a limit 1e-8 < abs(d) < 1e-5 loses its digits (0.167 for 0.5 at 2e-8) | confirmed | low | older |
| H7 | free1way.ts:1169 | `free1wayConfint` `level` is not checked: 95 gives NaN limits, no error (Wald: no warning) | confirmed | low | older |
| H8 | free1way.ts:1254 | OVL for loglog (d > 8) and cloglog (d < -8): the integral misses the peak (4.4e-6 for 8.0e-5 at 12) | confirmed | low | older |

No fault found that is new in 1.49.2.

## H1
Scripts f1-f3, g1, h1. 60 observations, two groups, y = Q(U) + delta for the group 2, `free1way(y, g, {link, mu: delta})`, so the null is TRUE; 1500 samples:

| link, delta | mean of Perm Z^2 (must be 1) | rejects at 5 % | mean Rao | Rao rejects |
|---|---|---|---|---|
| logit 2 | 0.81 | 3.0 % | 1.08 | 6.5 % |
| logit 3 | 0.57 | 0.6 % | 1.01 | 4.8 % |
| cloglog 1.5 | 0.67 | 1.4 % | 1.06 | 6.0 % |

Why it must be 1: Z is a score divided by its standard deviation under the hypothesis; the Rao statistic uses the same score with the information and has mean 1. The permutation variance SS/(N(N-1)) is right only if the residuals are exchangeable between the groups, which holds only at delta = 0 (there all is right: mean 0.93, and exact p-values equal the enumeration).
Consequence for the DEFAULT interval of `free1wayConfint`: mean width (60 samples) logit delta 3: 5.0 against 2.41 Wald / 2.43 LRT; cloglog 2: 1.94 against 1.51 and NaN limits in 19 of 60 samples (loglog 21 of 60). One data set: y=[1,2,2,3,4,5,5,6,7,8,3,9], g=[1,1,2,1,2,1,2,1,2,2,1,2]: logit [-0.45, 11.39], cloglog [NaN, NaN] where Wald has [-0.04, 2.86], LRT [0.02, 3.03], Rao [0.05, 2.77]. The statistic levels off at about -1.8 as the shift grows.
docs D0942 says that the statistic with mu and this interval differ from R's (rule not found); it does not say that the interval is not a 95 % one. Suggestion: divide by the efficient information at mu (Rao), or default to another test.

## H2
Scripts w1-w3, h1. d = [0,-1,0,3,0,0,4,4,0,0,0,2,4,0,1,0] (y any, x = y + d):
- `wilcoxTest(x, y, {paired: true, confInt: true}).confInt` = [0.5, 3] (level 0.953); `wilcoxTest(y, x, ...)` = [-1.5, 0], which for x - y is [0, 1.5]. An interval of a location must only change its sign: P-values do (0.046875 both).
- `wilcoxTest(d, {mu: 0.25}).pValue` = 0.556 (also at 0.01 and 0.49), although 0.25 lies outside [0.5, 3]; the interval is said to invert this test. With `mu: 1e-9` (no zeros) the interval is [0, 2].
- Smaller: x = [1,4,4,2,0,5,2,5,2]: [1.5, 4.5], negated [-4.5, -1].
- 400 random samples with zeros: in 163 the lower end is above a value which the one-sided test accepts at p > 0.0251 (worst p 0.30); 2 of 400 at the upper end.
Cause: the statistic at a shift t between the Walsh averages sums ranks over all n values, but the null distribution omits the scores of the values equal to `mu`; its maximum and centre are lower than the statistic's, so P(V >= v) is too small at the lower end and P(V <= v) too large at the upper.
Two-sample intervals with ties are not affected in this way (2 of 300 slight cases). Docs D0079 describes this as R-devel's rule, taken on purpose; I could not run R. The asymmetry is not documented.

## H3
Script i1. `powerFree1wayTest(50, {delta: .7, prob})`. A class of probability 0 in both groups (a shift keeps it 0) is never observed, so the design is that without it:
- prob [.2,.3,0,.5]: 0.40640; [.2,.3,.5]: 0.41747 (and [.2,.3,1e-9,.5] solves to the same n). [.4,0,.6]: 0.35364, [.4,.6]: 0.36125, [.4,1e-9,.6]: 0.36125. Same for probit, cloglog, loglog.
- Solved n (power .8): 133 with the zero class, 128 without, 128 with 1e-9.
- zero class first or last: power NaN; `powerFree1wayTest(null, {delta: .7, prob: [0,.3,.2,.5], power: .8})` returns `{n: 2, power: NaN}` without a warning (NaN < target is false). Two blocks [[.2,.3,.5],[.5,.5,0]] (natural when a block lacks a class): NaN.
Cause: two equal steps are kept as separate free parameters (or an infinite step). Drop empty classes per block, as `free1way` does for its bins. 1.49.1 the same.

## H4
Script i1. The same 30 observations: `free1wayConfint(free1way(y, g), {test: "Wald", what: "PI"})` = [0.504, 0.863]; with `mu: 1` [0.343, 0.758]; OVL [0.412, 0.994] against [0.599, 1]. PI is documented as the probability that the second group is larger, a property of the two distributions; it cannot depend on the null value. LRT likewise. The shift interval itself, less mu, is consistent with the documented coefficients ("less mu"). R not run.

## H5
`powerFree1wayTest(null, {delta: 1, power: .8, allocRatio: .5, prob: [.2,.3,.5]})` (treated group half the control) : "the group sizes ... must be positive integers", though `powerFree1wayTest(60, same)` works (0.554): the bisection tries odd n. Also 1.5.

## H6, H7, H8
Script f4 (the function given a coefficient and variance 0), against Simpson's rule and the series 1/2 + d/6. H6: d 2e-8: 0.1673 for 0.5000; 1e-7: 0.50040; 1e-6: 0.499956 for 0.50000017. H8: loglog d = 12: 4.35e-6 for 7.99e-5; the mirrored loglog d = -12 gives 8.2e-5. H7: `free1wayConfint(f, {level: 95, test: "Wald"})` = [[NaN, NaN]].

## Read and tested without a fault
All named files and core/ read, and the diff.
- wilcoxTest: exact p-values, both forms, three alternatives, ties, zeros, mu against enumeration (300 x 6); two-sample and normal intervals symmetric under change of sign; normal limits cross at the right p; Edgeworth terms; formula, levels, missing pairs, digitsRank.
- free1way: logLik and coefficients against an independent likelihood maximised by optim (4 links, blocks, weights, censoring, 3 groups); LRT limits against the independent profile; vcov against second differences; weights against repeated rows; order and monotone transformation; cloglog/loglog reflection; Friedman; polr; nbins; weight 0; Jeffreys. The new exact tails, Monte Carlo with weights, against enumeration and repeated rows. Power against simulation (4 links, one-sided, mu, blocks, 3 groups), delta solved for "less" and with mu, smallest n.
- New NaN limits of the 1.49.2 confint: the old finite ends (126, 71 ...) were rounding noise; the change is right (where one side exists it is given up too, as documented).
- fisherTest: 2 x 2 with `or`, midp, limits; r x c against enumeration; simulation. oddsRatio midp and score; binomDiffCI mn/mee, koopman against the likelihood; symmetries.
- mantelhaenTest: exact against products of binomials, the new log convolution against BigInt (3.4836e-24), estimate, asymptotic formula, transposition. boschlooTest against brute force (60 tables x 3 + central).
- core: Smirnov with ties and Ansari against enumeration, one-sample Kolmogorov (two-sided by simulation), Shapiro (mtcars mpg).

## Not reached
wilcoxTest with infinite data and overflow paths; the limits of size and time; nearly singular Jeffreys fits; Kolmogorov one-sided only against the two-sided value (its simulation used a poor generator); comparison with R itself (not allowed / not available).
