# Which one to choose: rStats.js and the other JavaScript statistics libraries

English | [日本語](ja/comparison.md)

A comparison of the main options for statistics in JavaScript: features, size, accuracy and speed. **It is written by the developer of rStats.js.** The cases where rStats.js is the wrong choice are listed too.

All figures were measured on January 2–3, 2027, with the latest version of each library.

## In short

| You want | Choose |
|---|---|
| means, medians, simple regression or k-means, as light as possible | **simple-statistics** |
| common distributions, t tests and ANOVA, small and fast | **jStat** |
| to run R code and R packages in the browser as they are | **webR** |
| mathematical functions and array processing along with the statistics | **stdlib** |
| regression, mixed models or survival analysis inside an app, light, with R's answers | **rStats.js** |

## Overview

| | rStats.js | jStat | simple-statistics | stdlib (`@stdlib/stats`) | webR |
|---|---|---|---|---|---|
| Version | 1.52.3 | 2.0.0 | 8.0.1 | 0.4.1 | 0.6.1 (R 4.6.0) |
| What it is | TypeScript | JavaScript | JavaScript | JavaScript | R itself, compiled to WebAssembly |
| License | MIT | MIT | ISC | Apache-2.0 | GPL-3 for the distributed binaries |
| Weekly npm downloads | ~2,600 | ~1.26 million | ~810,000 | ~18,000 | ~39,000 |

Downloads include automated installs, so they are not a number of users. They do show that **rStats.js is new, with few users and few tutorials so far**. If a long track record matters most, choose jStat or simple-statistics.

## Features

| | rStats.js | jStat | simple-statistics | stdlib | webR |
|---|---|---|---|---|---|
| Distributions | R's, and many more | 25 | about 4 | about 40 | all of R's |
| t tests, ANOVA | Yes | Yes | t statistic only (no p-value) | Yes | Yes |
| Nonparametric tests | Yes | No | rank-sum statistic, permutation test | Wilcoxon, Kruskal-Wallis and others | Yes |
| Multiple regression | Yes | Yes | No (one predictor only) | No | Yes |
| Logistic regression and other GLMs | Yes | No | No | No | Yes |
| Mixed models | Yes | No | No | No | with a package |
| Survival analysis | Yes | No | No | No | with a package |
| Meta-analysis | Yes | No | No | No | with a package |
| Same random numbers as `set.seed()` | Yes | No | No | No | Yes |

Nothing here matches the breadth of webR, because webR is R. rStats.js offers about 950 functions, a rewrite of the commonly used parts of R. **It does not run R code or CRAN packages.**

## Size, and time to the first answer

The gap is widest for the larger models. This is a mixed model with random intercepts and slopes, fitted to the same data (180 rows).

| Mixed model | Download | First answer |
|---|--:|--:|
| rStats.js (`lmer`) | **0.08 MB** | **about 0.03 s** |
| webR (`lme4`) | about 31 MB | about 7 s |

Both give the same fixed effects, 258.396262626 and 9.83404040404. The download for webR is R itself, about 13 MB, and `lme4` with the packages it depends on, about 18 MB. The time includes fetching those packages over a real connection (about 3.5 s).

For a t test alone, there is no great difference except for webR.

| Welch's t test | Download | First answer |
|---|--:|--:|
| jStat | **0.003 MB** | about 0.004 s |
| rStats.js | 0.06 MB | about 0.01 s |
| stdlib | 0.07 MB | about 0.01 s |
| webR | about 13 MB | about 1 s |

Downloads are compressed sizes. Apart from the packages, the files were served from the same computer, so on a real connection the gap grows with the download. webR loads only once; after that, a t test takes about 2 ms.

With rStats.js you pay only for the functions you use.

| Used | gzip |
|---|--:|
| Normal distribution (`pnorm`) | 5.6 KB |
| t test (`tTest`) | 55 KB |
| GLM (`glm`, `glmSummary`) | 63 KB |
| Mixed model (`lmer`, `lmerSummary`) | 83 KB |
| Survival (`coxph`, `survfit`) | 93 KB |

For the normal distribution alone, simple-statistics needs 0.3 KB and jStat 2.1 KB. **If common distributions and tests are all you need, jStat is far smaller.** (With its functions imported one by one; the `jStat.normal.cdf` style brings in the whole library, 45 KB.)

## Accuracy

Relative error against values computed with 50 digits. About 1e-16 is the limit of a JavaScript number.

| Calculation | rStats.js | jStat | simple-statistics | stdlib |
|---|--:|--:|--:|--:|
| P(Z ≤ 1.96) | 0 | 0 | 2e-6 | 0 |
| P(Z ≤ −20) | 1e-16 | 1e-14 | cannot compute | 4e-14 |
| Normal quantile at 1e-10 | 1e-16 | 0 | 1e-8 | 2e-9 |
| Chi-squared upper tail (200, df 10) | 0 | 4e-16 (`sf`) | not available | returns 0 (`1 - cdf`) |
| Binomial probability (500 of 1000) | 2e-16 | 7e-13 | 1e-13 | 2e-14 |
| p-value of Welch's t test | 2e-15 | 2e-15 | not available | 3e-15 |

**For everyday calculations, accuracy is no reason to prefer one of rStats.js, jStat and stdlib over the others.** jStat improved a great deal in 2.0.0. If you are on 1.9.6, we recommend updating.

simple-statistics looks the normal distribution up in a table with two decimals. That is enough for a rough look around 0.05, but not for small probabilities.

## Speed

Time per call, Node.js 24 on an Apple M1.

| Calculation | rStats.js | jStat | simple-statistics | stdlib |
|---|--:|--:|--:|--:|
| Normal probability | 0.09 µs | 0.08 µs | 0.01 µs | 0.04 µs |
| Welch's t test (50 per group) | 11.5 µs | **0.5 µs** | not available | 4.2 µs |
| Mean (100,000 values) | 0.14 ms | 0.09 ms | 0.11 ms | not measured |
| Variance (100,000 values) | 0.47 ms | 0.19 ms | 0.20 ms | not measured |
| Multiple regression (10,000 rows, 5 predictors, given as a matrix) | **7 ms** | 17 ms | not available | not available |

For a simple test, rStats.js is about 20 times slower than jStat. You will not notice when showing a result on a page. You will in a simulation with millions of repetitions.

## Agreement with R

rStats.js follows R in its function names, defaults and results.

```js
import { glm, glmSummary } from "@numero-uno-jpn/rstats";

const hours = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const passed = [0, 0, 0, 1, 0, 1, 0, 1, 1, 1];

const fit = glm("passed ~ hours", { passed, hours }, { family: "binomial" });
glmSummary(fit).pValue;   // [0.11292711…, 0.08900451…]
// R: summary(glm(passed ~ hours, family = binomial)) → 0.1129271, 0.0890045
```

More than 850 functions have been compared with R on random data, over 170 million times in total.

**It is not identical to R, though.** Some results differ on purpose, and some where we believe R is at fault. All the known ones are listed in [Differences from R](differences-from-r.md), and the faults found in rStats.js itself in [Reliability](reliability.md).

If you need exactly what R gives, use webR, which is R, or R on a server.

## License and commercial use

All five can be used commercially, free of charge. What differs is what you must do when you ship them in a product.

| | License | Main conditions |
|---|---|---|
| rStats.js, jStat | MIT | keep the copyright and license notice |
| simple-statistics | ISC | the same |
| stdlib | Apache-2.0 | the same, plus the NOTICE file and a statement of any changes |
| webR | GPL-3 for the distributed binaries | distributing it brings the obligations of the GPL, such as providing the source |

**Building rStats.js into an app does not require you to publish the app's source.** It contains no code from R or from GPL packages.

Serving webR's files from your own site to your users' browsers is likely to count as distribution. Whether the GPL then extends to your app depends on how the two are combined. Packages you add may be under the GPL too, as `lme4` and `metafor` are. Check this before using webR in a closed-source product.

When you ship rStats.js in a product, two things need attention:

- **Notices**: rStats.js includes code ported from SciPy, LAPACK, Boost and others (BSD, MIT and similar licenses). Bundling and minifying may drop their notices. Put the contents of `LICENSE` and [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), both in the npm package, on a "licenses" screen or the like in your app.
- **Sample data**: the MIT license does not cover the datasets in the repository. Follow [the license of each dataset](datasets.md).

This section is general information, not legal advice.

## How this was measured

- **Environment**: Apple M1, Node.js 24.19.0, Chromium 156 (headless)
- **Size**: minified with esbuild, compressed with gzip. For webR, the 8 files it loads, each compressed with gzip; for lme4 and the packages it depends on, the size received from `repo.r-wasm.org`
- **First answer**: from loading to the answer, in a fresh browser context. One run for the mixed model in webR, the median of 3 to 5 runs for the rest
- **Speed**: each library in its own process, 7 rounds, the mean of the fastest round
- **Accuracy**: reference values from mpmath (50 digits)

The code is in [`experiments/`](https://github.com/numero-uno-jpn/rStats.js/tree/main/experiments), in the files `comparison-*`.

If you find a mistake or something unfair, please open an [issue](https://github.com/numero-uno-jpn/rStats.js/issues).
