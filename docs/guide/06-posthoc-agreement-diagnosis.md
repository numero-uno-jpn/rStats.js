# Analysis guide 6: post-hoc tests after rank tests, agreement and diagnostic accuracy

English | [日本語](../ja/guide/06-posthoc-agreement-diagnosis.md)

A rank test says that groups differ; the next question is which ones. A dose-response study asks from which dose on
the effect appears. Raters and instruments are compared for agreement, and diagnostic markers for their accuracy,
before a study is planned. R answers these with PMCMRplus, DescTools, irr, BlandAltmanLeh, pROC and qcc; rStats.js
has the same in `@numero-uno-jpn/rstats/tests`, `/descriptive` and `/plot`. The data are R's `InsectSprays` and
`PlantGrowth`, `RoundingTimes` from `friedman.test`'s help, the dose example of `williamsTest`'s help, irr's `anxiety`,
pROC's `aSAH` and qcc's `pistonrings`.

(Every number below is R 4.6.2's with PMCMRplus 1.9.12, irr 0.85, DescTools 0.99.60 and pROC 1.19.1, and
`test/guide06.test.ts` checks that rStats.js gives it; the data are in `test/fixtures/guide06.json`.)

```js
import {
  kruskalTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest, kwAllPairsDunnTest, kwManyOneConoverTest, friedmanTest,
  frdAllPairsConoverTest, frdAllPairsNemenyiTest, williamsTest, shirleyWilliamsTest, scheffeTest, scheffePostHoc,
  kendallW, blandAltman, roc, ciAuc, rocTest, varRoc, covRoc, powerRocTest,
} from "@numero-uno-jpn/rstats/tests";
import { qcc, qccGroups, ewma } from "@numero-uno-jpn/rstats/descriptive";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
import { blandAltmanPlotData, qccPlotData, ewmaPlotData, rocPlotData } from "@numero-uno-jpn/rstats/plot";
```

## 1. After a Kruskal-Wallis test: which groups differ

Six insecticides, 12 plots each, the number of insects (`count`, `spray` A to F).

| R | rStats.js |
| --- | --- |
| `kruskal.test(count ~ spray)` | `kruskalTest(count, spray)` |
| `kwAllPairsConoverTest(count ~ spray, p.adjust.method = "holm")` | `kwAllPairsConoverTest(count, spray, { pAdjustMethod: "holm" })` |
| `kwAllPairsNemenyiTest(count ~ spray)` | `kwAllPairsNemenyiTest(count, spray)` |
| `kwAllPairsDunnTest(count ~ spray, p.adjust.method = "holm")` | `kwAllPairsDunnTest(count, spray, { pAdjustMethod: "holm" })` |
| `kwManyOneConoverTest(count ~ spray, p.adjust.method = "holm")` | `kwManyOneConoverTest(count, spray, { pAdjustMethod: "holm" })` |

```js
kruskalTest(count, spray);  // H = 54.691 on 5 df, p = 1.5e-10
const c = kwAllPairsConoverTest(count, spray, { pAdjustMethod: "holm" });
c.pValue;  // rows B..F, columns A..E: C-A 4.8e-13, D-C 0.0085, E-C 0.34, F-A 1, ...
kwAllPairsNemenyiTest(count, spray).pValue;  // C-A 2.8e-5, D-C 0.56, E-C 0.94, ...
```

The mean counts split into two sets, C, D and E (2.1, 4.9, 3.5) and A, B and F (14.5, 15.3, 16.7). Conover's test,
which uses the residual variation of the ranks, is the most powerful of the three: with Holm's adjustment it also
separates D from C (0.0085), which Nemenyi's (0.56) and Dunn's (0.59) do not. The single-step forms
(`pAdjustMethod` left out) use the studentized range; `kwManyOneConoverTest` compares every spray with the first
(A, the control): `pAdjustMethod: "single-step"` gives the exact simultaneous probabilities (R integrates them at
random, so its last digits vary from run to run).

## 2. After a Friedman test: comparisons within blocks

Three methods of rounding first base, each player (block) timed with all three (`RoundingTimes`, 22 × 3).

| R | rStats.js |
| --- | --- |
| `friedman.test(RoundingTimes)` | `friedmanTest(rt)` |
| `frdAllPairsConoverTest(RoundingTimes, p.adjust.method = "holm")` | `frdAllPairsConoverTest(rt, { pAdjustMethod: "holm" })` |
| `frdAllPairsNemenyiTest(RoundingTimes)` | `frdAllPairsNemenyiTest(rt)` |

```js
friedmanTest(rt);                                        // 11.143 on 2 df, p = 0.0038
frdAllPairsConoverTest(rt, { pAdjustMethod: "holm" }).pValue;  // 2-1 0.30, 3-1 0.0021, 3-2 0.025
frdAllPairsNemenyiTest(rt).pValue;                       // 0.64, 0.0044, 0.061
```

The wide angle (3) is faster than the round out (1) by both tests; it differs from the narrow angle (2) only by
Conover's. Long data work too: `frdAllPairsConoverTest(y, groups, blocks)`.

## 3. Dose and response: from which dose on

Williams's test assumes that the response does not decrease with the dose and compares the doses with the control
step by step from the highest down; Shirley's version uses ranks.

| R | rStats.js |
| --- | --- |
| `williamsTest(x ~ g)` | `williamsTest(x, g)` |
| `shirleyWilliamsTest(x ~ g, alternative = "greater")` | `shirleyWilliamsTest(x, g, { alternative: "greater" })` |

```js
const w = williamsTest(x, g);  // g: "0" (control), "I", "II"
w.statistic;  // [1.3568, 2.9495]
w.critValue;  // [1.7823, 1.873]: dose II exceeds its critical value, dose I does not
shirleyWilliamsTest(x, g, { alternative: "greater" }).statistic;  // [1.1489, 2.2627] against [1.6449, 1.716]
```

So the lowest dose with an effect is II. There are no p-values: as in R, the statistics are compared with Williams's
tables at α = 0.05 (interpolated in the degrees of freedom and corrected for unequal group sizes). For p-values,
`shirleyWilliamsTest(x, g, { method: "boot" })` permutes the data (call `setSeed` first for R's values).

## 4. Scheffé's method for any contrast

For normal data with a common variance (`PlantGrowth`: a control and two treatments), Scheffé's method covers all
contrasts at once, so contrasts chosen after looking at the data keep the error rate.

| R | rStats.js |
| --- | --- |
| `scheffeTest(weight ~ group)` | `scheffeTest(weight, group)` |
| `ScheffeTest(weight, group, contrasts = cbind(c(1, -0.5, -0.5), c(0, 1, -1)))` | `scheffePostHoc(weight, group, { contrasts: [[1, 0], [-0.5, 1], [-0.5, -1]] })` |

```js
scheffeTest(weight, group).pValue;  // trt1-ctrl 0.42, trt2-ctrl 0.23, trt2-trt1 0.016
const s = scheffePostHoc(weight, group, { contrasts: [[1, 0], [-0.5, 1], [-0.5, -1]] });
s.names;                // ["ctrl-trt1,trt2", "trt1-trt2"]
s.diff; s.lower; s.upper;  // -0.0615 (-0.6868 to 0.5638), -0.865 (-1.5871 to -0.1429)
```

The two treatments differ from each other, and neither differs clearly from the control.

## 5. Agreement: raters and instruments

| R | rStats.js |
| --- | --- |
| `irr::kendall(anxiety, correct = TRUE)` | `kendallW(anxiety, { correct: true })` |
| `bland.altman.stats(a, b)` | `blandAltman(a, b)` |
| `bland.altman.plot(a, b, conf.int = 0.95)` | `blandAltmanPlotData(blandAltman(a, b))` |

```js
kendallW(anxiety, { correct: true });  // W_t = 0.53966, chi-squared 30.760 on 19 df, p = 0.043
const b = blandAltman(a, b2);
[b.lowerLimit, b.meanDiff, b.upperLimit];  // [-1.1824, -0.425, 0.33238]
b.meanDiffConfInt;                         // [-0.67052, -0.17948]: a systematic difference
```

Kendall's W measures how far three raters rank 20 subjects alike (corrected for the ties of their ratings). The
Bland-Altman analysis of two instruments: the second reads on average 0.43 higher (the interval of the mean difference
excludes 0), and 95 % of the differences lie within the limits of agreement −1.18 to 0.33; `blandAltmanPlotData` gives
the points, the three lines and their intervals for any plotting library.

## 6. Diagnostic accuracy: comparing markers and planning a study

Two markers of a poor outcome after subarachnoid haemorrhage (`aSAH`: 72 good, 41 poor).

| R | rStats.js |
| --- | --- |
| `roc(outcome, s100b)`, `ci.auc(r1)` | `roc(outcome, s100b)`, `ciAuc(r1)` |
| `roc.test(r1, r2)` | `rocTest(r1, r2)` |
| `ci.auc(roc(..., partial.auc = c(1, 0.9), partial.auc.correct = TRUE), boot.n = 500)` | `ciAuc(r1, { partialAuc: [1, 0.9], correct: true, bootN: 500 })` |
| `roc.test(r1, r2, method = "specificity", specificity = 0.9)` | `rocTest(r1, r2, { method: "specificity", specificity: 0.9 })` |
| `var(r1)`, `cov(r1, r2)` | `varRoc(r1)`, `covRoc(r1, r2)` |
| `power.roc.test(r1, r2, power = 0.8)` | `powerRocTest(r1, r2, { power: 0.8 })` |

```js
const r1 = roc(outcome, s100b), r2 = roc(outcome, ndka);
r1.auc; r2.auc;          // 0.73137, 0.61196
ciAuc(r1).confInt;       // [0.63012, 0.83262] (DeLong)
rocTest(r1, r2);         // Z = 1.3908, p = 0.16 (paired DeLong)
setSeed(1);
ciAuc(r1, { partialAuc: [1, 0.9], correct: true, bootN: 500 });  // 0.64609, interval 0.57544 to 0.73026
setSeed(2);
rocTest(r1, r2, { method: "specificity", specificity: 0.9, bootN: 500 });  // D = 1.4183, p = 0.16
powerRocTest(r1, r2, { power: 0.8 }).ncases;   // 158.08 cases (277.61 controls) to detect this difference
powerRocTest({ auc: 0.75, power: 0.9 }).ncases;  // 25.023 cases for an AUC of 0.75 against 0.5
```

S100B looks better than NDKA, but this study cannot show it: about 160 poor-outcome patients would be needed for a
power of 80 %. The partial AUC (standardised by McClish's correction) summarises the region of high specificity that
matters for ruling in; its interval comes from the bootstrap, which follows R's random stream after `setSeed`.
`varRoc` and `covRoc` give DeLong's (0.0026687, −0.00075616), the bootstrap's or Obuchowski's binormal variances.

## 7. Control charts

The diameters of piston rings, five per sample: 25 samples to set the limits, 15 new ones charted against them.

| R | rStats.js |
| --- | --- |
| `d <- qcc.groups(diameter, sample)` | `const d = qccGroups(diameter, sample).groups` |
| `qcc(d[1:25, ], type = "xbar", newdata = d[26:40, ])` | `qcc(d.slice(0, 25), { type: "xbar", newdata: d.slice(25) })` |
| `ewma(d[1:25, ], newdata = d[26:40, ])` | `ewma(d.slice(0, 25), { newdata: d.slice(25) })` |
| `plot(q)` | `qccPlotData(q)` |

```js
const q = qcc(d.slice(0, 25), { type: "xbar", newdata: d.slice(25) });
q.center; q.limits;       // 74.001, LCL 73.988, UCL 74.014
q.violations;             // beyond the limits: samples 37, 38, 39; violating run: 40
ewma(d.slice(0, 25), { newdata: d.slice(25) }).violations;  // 37, 38, 39, 40
```

The process went out of control near the end of the new data. `qccPlotData(q)` gives the points with their status
(in control, beyond the limits, violating run), the center and the limits, and where the new data start;
`cusumPlotData` and `ewmaPlotData` do the same for the other two charts.

---

Previous: [5. Meta-analysis](05-meta-analysis.md) · [Contents](README.md) · Next: [7. Influence, contingency tables, principal components and two distributions](07-influence-tables-components.md)
