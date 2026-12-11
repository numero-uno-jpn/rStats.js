# Analysis guide 15: sample size and power

English | [日本語](../ja/guide/15-sample-size.md)

How many patients does a trial need? rStats.js answers with the formulas of R's packages, so that a plan written in R
gives the same numbers in the browser. There are two families, and they give slightly different answers for the same
question:

- **R's `power.t.test` and `power.prop.test`, and the pwr package**: the noncentral t distribution (means) or the
  arcsine transformation (proportions). They solve for whichever of n, the effect and the power is left out.
- **The TrialSize package** (Chow, Shao and Wang, *Sample Size Calculations in Clinical Research*, 2003): the normal
  approximation for equality, non-inferiority, superiority and equivalence of means, proportions, hazards and Cox
  models, and McNemar's test (new in 1.44.0). They return the sample size only, unrounded.

WebPower's power for a correlation and for repeated-measures ANOVA, Simon's two-stage designs and the randomized
phase II selection design complete the set. The last section maps the menus of EZR and ReactiveStat to these functions.

(Every number below is R 4.6.2's, and `test/guide15.test.ts` checks that rStats.js gives it; R's values are in
`test/fixtures/guide15.json`.)

```js
import { powerTTest, powerPropTest, pwr2pTest, esH, pwrRTest, ph2simon, powerCT } from "@numero-uno-jpn/rstats";
import {
  twoSampleMeanEquality, twoSampleMeanNis, twoSampleMeanEquivalence, twoSampleProportionEquality,
  twoSampleProportionNis, mcnemarSampleSize, twoSampleSurvivalEquality, coxEquality, coxNis, wpCorrelation, wpRmanova,
  selectionDesign,
} from "@numero-uno-jpn/rstats";
```

## 1. Two means

A difference of half a standard deviation, a two-sided 5 % test, 80 % power:

| R | rStats.js | n per group |
| --- | --- | --- |
| `power.t.test(delta = 0.5, sd = 1, power = 0.8)$n` | `powerTTest({ delta: 0.5, sd: 1, power: 0.8 }).n` | 63.77 |
| `TwoSampleMean.Equality(0.05, 0.2, 1, 1, 0.5)` | `twoSampleMeanEquality(0.05, 0.2, 1, 1, 0.5)` | 62.79 |

The normal approximation ignores that the standard deviation is estimated, so it asks for one patient fewer; round
both up (`Math.ceil`): 64 and 63. `powerTTest` also gives the power of a size: `powerTTest({ n: 50, delta: 0.5, sd: 1 })`
has the power 0.6969.

TrialSize's arguments come in R's order: `alpha`, `beta` (one minus the power), then the quantities of the design. `k`
is the ratio n1/n2 of the group sizes, and the value is the size of **group 1**: with `k = 2`,
`twoSampleMeanEquality(0.05, 0.2, 1, 2, 0.5)` is 94.19 (and group 2 has 47.09).

Non-inferiority and equivalence take the margin. `twoSampleMeanNis(alpha, beta, sigma, k, delta, margin)` tests
H0: margin ≤ delta, where `margin` is the true difference μ2 − μ1 and `delta` the margin of non-inferiority (negative)
or superiority (positive): a true difference of 0 and a margin of −0.3 SD need
`twoSampleMeanNis(0.05, 0.2, 1, 1, -0.3, 0)` = 137.39 per group. Equivalence within ±0.3 SD at a true difference of 0:
`twoSampleMeanEquivalence(0.05, 0.2, 1, 1, 0.3, 0)` = 190.31.

When the true difference lies on the null side (the alternative cannot hold), R's formula still returns a number,
because the difference is squared. rStats.js returns the same number and warns: "the true difference is on the null
side: no sample size reaches the power".

## 2. Two proportions

Response rates of 65 % and 85 %:

| R | rStats.js | n per group |
| --- | --- | --- |
| `power.prop.test(p1 = 0.65, p2 = 0.85, power = 0.8)$n` | `powerPropTest({ p1: 0.65, p2: 0.85, power: 0.8 }).n` | 72.39 |
| `pwr.2p.test(h = ES.h(0.65, 0.85), power = 0.8)$n` | `pwr2pTest({ h: esH(0.65, 0.85), power: 0.8 }).n` | 70.85 |
| `TwoSampleProportion.Equality(0.05, 0.2, 0.65, 0.85, 1)` | `twoSampleProportionEquality(0.05, 0.2, 0.65, 0.85, 1)` | 69.66 |

The three are different approximations (pwr works on the arcsine scale, TrialSize with the variance p1(1 − p1) +
k p2(1 − p2) of the two groups), so they differ by a patient or two. Non-inferiority of a new treatment with the
same rate (85 %) and a margin of 10 points: `twoSampleProportionNis(0.05, 0.2, 0.85, 0.85, 1, 0, -0.1)` = 157.66.
Here `delta` is the true difference p1 − p2 and `margin` the margin (p1 and p2 enter only the variance).

## 3. Paired proportions (McNemar)

Before and after, with 50 % of the pairs changing one way (p10) and 20 % the other (p01):
`mcnemarSampleSize(0.05, 0.2, 0.2 / 0.5, 0.7)` (R's `McNemar.Test`; Connor 1987) = 58.63 pairs. Its arguments are the
ratio p01/p10 and the sum p10 + p01. `powerPaired2x2` gives the exact power of McNemar's test for a planned size.

## 4. Survival

Exponential survival with hazards 1 and 2 (per year), patients entering uniformly over the first year, the trial
ending at year 3:

```js
twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0);   // 40.23 (group 2; k = n1/n2)
```

The last argument `gamma` describes the entry: 0 is uniform, a positive or negative value an exponential entry
distribution. R's TrialSize returns NaN at `gamma = 0` (its help passes 0.00001 instead); rStats.js computes the
limit, the formula of uniform entry. Unlike the mean and proportion functions, the survival ones return the size of
group 2.

For a Cox model, the log hazard ratio, the proportion in group 1 and the probability of an event:
`coxEquality(0.05, 0.2, Math.log(2), 0.5, 0.8)` = 81.68 patients in all. Non-inferiority on the log hazard ratio,
H0: b ≤ delta, with a true ratio of 1 and delta = −0.2: `coxNis(0.05, 0.2, 0, 0.5, 0.8, -0.2)` = 772.82.

The power of a trial of a given size, from the probabilities of an event in each arm (powerSurvEpi's `powerCT.default`;
Freedman's method): `powerCT(150, 150, 0.5, 0.6, 0.7)` = 0.6205.

## 5. Correlation and repeated measures

The sample size to detect a correlation of 0.3:

| R | rStats.js | n |
| --- | --- | --- |
| `wp.correlation(r = 0.3, power = 0.8)$n` | `wpCorrelation({ r: 0.3, power: 0.8 }).n` | 83.95 |
| `pwr.r.test(r = 0.3, power = 0.8)$n` | `pwrRTest({ r: 0.3, power: 0.8 }).n` | 84.07 |

WebPower adds finite-sample terms to Fisher's z; pwr approximates the same test in another way.
`wpCorrelation({ n: 50, r: 0.3 }).power` is 0.5729.

A within-subject effect of size f = 0.25 over 4 measurements, with the nonsphericity correction 0.8:
`wpRmanova({ ng: 1, nm: 4, f: 0.25, nscor: 0.8, power: 0.8, type: 1 }).n` = 205.02 subjects. `type` 0 is the
between-group effect (WebPower's default), 1 the within-subject effect, 2 their interaction.

## 6. Phase II trials

Simon's two-stage design to tell a response rate of 20 % from 40 % (α = 0.05, β = 0.2; clinfun's `ph2simon`):
`ph2simon(0.2, 0.4, 0.05, 0.2)`. The minimax design stops after 18 patients with 4 responses or fewer and needs 33 in
all (`.minimax`: r1 4, n1 18, r 10, n 33); the optimal design (`.optimal`) has n1 13 and n 43, and 20.58 patients on
average when the treatment does not work.

A randomized selection design (Simon, Wittes and Ellenberg 1985) picks the best of k arms by the number of responses.
With a response rate of 20 % in the poor arms, 35 % in the best and 3 arms, `selectionDesign({ p: 0.2, D: 0.15, k: 3 })`
gives 44 patients per arm, for a probability of choosing the best arm of 0.9028 (43 would give 0.8994). Ties are broken
at random, also when every arm has no response. R has no such function; the test checks it against a sum over every
outcome.

## 7. From EZR and ReactiveStat

The menus of EZR (RcmdrPlugin.EZR 1.71) and ReactiveStat, and the functions that cover them. The numbers need not equal
EZR's: some of its formulas differ (a two-sided power without the other tail, for instance).

| EZR | ReactiveStat | rStats.js |
| --- | --- | --- |
| single-arm phase II | A | `ph2single`, `ph2simon` |
| width of the confidence interval of a proportion | B | `epiSssimpleestb` |
| one proportion (size, power) | C, D | `pwrPTest` |
| two proportions (size, power) | E, F, P | `powerPropTest`, `pwr2p2nTest`, `twoSampleProportionEquality` |
| two proportions, non-inferiority | G, P | `twoSampleProportionNis`, `epiSsninfb` |
| selection design | X | `selectionDesign` |
| width of the confidence interval of a mean | H | `epiSssimpleestc` |
| two means (size, power) | I, J, Q | `powerTTest`, `pwrT2nTest`, `twoSampleMeanEquality` |
| two means, non-inferiority | Q | `twoSampleMeanNis` |
| paired means | K, L | `powerTTest({ type: "paired" })` |
| two survival curves (size, power) | M, N, R | `twoSampleSurvivalEquality`, `powerCT` |
| survival, non-inferiority | O, R, S | `twoSampleSurvivalNis`, `coxNis` |
| — | S | `coxEquality`, `coxEquivalence` |
| — | U | `mcnemarSampleSize`, `powerPaired2x2` |
| — | V | `wpCorrelation`, `pwrRTest` |
| — | W | `pwrF2Test` |
| — | T | `wpRmanova` |
