# Investigation of suspected errors in R and R packages (rStats.js, 2026-11-30)

You are asked to investigate 26 suspected errors in R and in R packages, found while comparing rStats.js (a
JavaScript statistics library that reproduces R's results) with R. For each one, read the **current source code** of R
or of the package (R 4.6.x / R-devel and the current CRAN version; say which version you read) and decide whether it is
a bug.

## Round 2: read the source (required)

A first round of answers on the issue (2026-11-30) was a review from the definitions and the documentation only: the
source was not read. **That is not what is asked.** This round must be based on reading the source code itself.

1. **Read the source of every item before deciding.** The source is public and readable on the web:
   - R itself: the GitHub mirror of R's Subversion trunk, https://github.com/wch/r-source (raw files:
     `https://raw.githubusercontent.com/wch/r-source/trunk/<path>`). The 4.6 branch is `tags/R-4-6-x` or the
     branch `R-4-6-branch` of the same mirror.
   - CRAN packages: the read-only mirror https://github.com/cran/<package> (the `R/` and `src/` directories of the
     current CRAN version; raw files: `https://raw.githubusercontent.com/cran/<package>/master/<path>`).
   - The places to start are in the table below; follow the calls from there.
2. **For every item, state what you read:** the URL of each file and the line ranges, and the version (R trunk
   revision or date, package version from its DESCRIPTION).
3. **Decide from the code** whether the behaviour we describe is what the code does, and whether it is a bug. A verdict
   that is not based on the code you read is not acceptable; if you could not open a file, say so for that item and
   leave it `undecided`.
4. The clean-room rules below still apply to **what you write**: read the code, but describe it in words and formulas
   (no excerpts, no line-by-line paraphrase, no patches). File names, function names and line numbers are welcome.
5. Search the tracker and the NEWS of each package (R: https://bugs.r-project.org and `doc/NEWS.Rd` in the
   mirror) for an existing report or fix.

| Report | Function | Where to start reading |
|---|---|---|
| R010 | R stats `ansari.test` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/ansari.test.R |
| R015 | DescTools `JonckheereTerpstraTest` | https://github.com/cran/DescTools/tree/master/R (search the R/ files for the function name) |
| R016 | epiR `epi.2by2` (the score interval of the odds ratio) | https://github.com/cran/epiR/tree/master/R (`epi.2by2.R` and the functions it calls for the score interval) |
| R017 | Exact `exact.test` (Boschloo, two-sided, square) | https://github.com/cran/Exact/tree/master/R |
| R018 | R stats `wilcox.test` (R 4.6's conditional exact interval) | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/wilcox.test.R |
| R019 | R stats `mcnemar.test` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/mcnemar.test.R |
| R020 | dunn.test `dunn.test` (the step-wise adjustments) | https://github.com/cran/dunn.test/tree/master/R |
| R021 | R stats `glm.fit` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/glm.R |
| R022 | R stats `gaussian()$aic` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/family.R |
| R023 | R stats `residuals.glm` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/glm.R |
| R024 | R stats `optim(method = "CG")` (cgmin) | https://github.com/wch/r-source/blob/trunk/src/library/stats/src/optim.c |
| R025 | nortest `pearson.test` | https://github.com/cran/nortest/tree/master/R |
| R026 | psych `fa` (minres), `smc`, `alpha` | https://github.com/cran/psych/tree/master/R (`fa.R`, `smc.R`, `alpha.R` and what they call) |
| R027 | R `qbinom` | https://github.com/wch/r-source/blob/trunk/src/nmath/qbinom.c (and the discrete quantile search it includes) |
| R028 | R `qhyper` | https://github.com/wch/r-source/blob/trunk/src/nmath/qhyper.c |
| R029 | R `besselY` | https://github.com/wch/r-source/blob/trunk/src/nmath/bessel_y.c |
| R030 | R `isSymmetric`, `eigen` | https://github.com/wch/r-source/blob/trunk/src/library/base/R/ (isSymmetric and eigen) |
| R031 | R `merge` (several keys) | https://github.com/wch/r-source/blob/trunk/src/library/base/R/merge.R |
| R032 | R stats `quade.test` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/quade.test.R |
| R033 | expm `expm` (`order`) | https://github.com/cran/expm/tree/master/R |
| R034 | R `qr.solve`, `qr(LAPACK = TRUE)` | https://github.com/wch/r-source/blob/trunk/src/library/base/R/qr.R |
| R035 | R stats `mauchly.test` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/mlm.R |
| R036 | R `pbeta` (shape 0 or Inf) | https://github.com/wch/r-source/blob/trunk/src/nmath/pbeta.c |
| R037 | R stats `integrate` | https://github.com/wch/r-source/blob/trunk/src/library/stats/R/integrate.R |
| R038 | epiR `epi.ssequb`, `epi.ssequc`, `epi.sssupb` | https://github.com/cran/epiR/tree/master/R |
| R039 | exact2x2 `powerPaired2x2` | https://github.com/cran/exact2x2/tree/master/R |

## Rules (important: clean room)

rStats.js is written without reading R's or the packages' source (most of them are GPL). Your report will be read by
its developers, so:

1. **Do not quote or paraphrase source code line by line.** No code excerpts, no pseudo-code that follows the source.
   Describe the mechanism **in words and mathematical formulas** (for example: "the statistic uses (|b - c| - 1)^2
   without truncating |b - c| - 1 at 0").
2. You may name files, functions and line numbers, so that the maintainers can find the place.
3. You may write **R calls of the public API** that reproduce the behaviour (`mcnemar.test(matrix(...))`), with their
   output. Run them if you can, and say on which R and package versions.
4. Do not propose patches as code. A fix may be described in words or formulas.

## What to report for each item

For each item (by its report id and entry ids):

- **Source read:** the files (URLs), line ranges and versions you read (required; see Round 2).

- **Verdict:** `bug` (a wrong result, a wrong formula, or an internal error a user can trigger with valid input),
  `not a bug` (intended, documented, or defensible; say where it is documented), or `undecided` (what is missing).
- **Mechanism:** where and why it happens (words and formulas, rule 1), and whether the claim below is accurate.
  Correct it if our description is wrong in a detail.
- **Status upstream:** already fixed in R-devel or a newer package version? Already reported (R Bugzilla, the
  package's GitHub issues, NEWS)? Give links.
- **Where to report:** R Bugzilla (https://bugs.r-project.org), the package's issue tracker (URL), or the maintainer's
  e-mail from the DESCRIPTION file.
- **Minimal reproduction:** the shortest R call(s) with the wrong output and the right value (rule 3).
- **Severity:** how likely a user meets it in ordinary use (low / medium / high), one sentence.

Finish with a table: report id | package | verdict | already fixed or reported? | where to report.

## Where to write the answer

Write the answer as **new comments on the GitHub issue
https://github.com/numero-uno-jpn/rStats.js/issues/579**, each starting with the line `Round 2 (source read)` (the issue is public; keep the clean-room rules above in
every comment):

- one comment per item, or a few items per comment, each item headed by its report id and subject, for example
  `### R019: mcnemar.test (continuity correction)`, followed by the fields above as a list (**Verdict**,
  **Mechanism**, **Status upstream**, **Where to report**, **Minimal reproduction**, **Severity**), the entry ids in
  the heading or the first line;
- the R calls of a reproduction in a fenced code block with the language `r`, with their output as comments;
- a last comment headed `### Summary (round 2)` with the table, one row per report id:
  `| Report | Package | Verdict | Source read (file, lines, version) | Fixed or reported upstream? | Where to report |`.

If you cannot post to GitHub, return the same text, and the user will post it.

## The items

Each item gives what we observed. "R" is R's value or behaviour, "rStats.js" is ours (believed correct). Our observations
come from R 4.6.2 on x86_64 Linux and the CRAN versions of the packages current in November 2026.

### R010: R (stats) — ansari.test

Our summary: With both samples under 50, ties and conf.int = TRUE the exact branch refers to an undefined variable.

**D0242** (a case of our table of differences):

- Case: `ansari.test(conf.int = TRUE)` with ties and `exact` unset (or `TRUE`)
- R: error "object 'cint' not found" (with both samples below 50 values R takes the exact branch, which skips the interval with ties)
- rStats.js: the normal-approximation interval and estimate, the same as with `exact: false`, with R's two warnings before it stops ("cannot compute exact p-value with ties", "cannot compute exact confidence interval with ties", "intervals" before R 4.6)

**D0244** (a case of our table of differences):

- Case: `ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE)` (exact, no ratio x / y >= 0 of the samples: all x on one side of 0 and all y on the other)
- R: the warning "cannot compute confidence set, returning NA", then the error "object 'absigma' not found"
- rStats.js: NaN limits and estimate, with the warning "cannot compute confidence set, returning NA"; the statistic and p-value as R computes them before it stops

### R015: DescTools — JonckheereTerpstraTest

Our summary: The two-sided p-value can exceed 1; the exact p-value is negative (-1.727) for three groups on R 4.6.

**D0262** (a case of our table of differences):

- Case: `JonckheereTerpstraTest` (DescTools) two-sided
- R: can exceed 1
- rStats.js: at most 1

**D0263** (a case of our table of differences):

- Case: `JonckheereTerpstraTest` (DescTools 0.99.60) exact p-value on R 4.6
- R: negative: -1.727 for three groups of six with no ties (`x` of the demo example more-tests); R 4.5.2 gave 9.3277404228e-7
- rStats.js: the exact p-value 9.327740420177e-7, as clinfun's `jonckheere.test` on R 4.6.2

### R016: epiR — epi.2by2 (OR.strata.score)

Our summary: The score interval of the odds ratio is searched in steps from 1.1 times the estimate, so for large tables it is exactly [est/1.1, 1.1 est] whatever the data

**D0068** (a case of our table of differences):

- Case: epiR's score interval of the odds ratio (`OR.strata.score` of `epi.2by2`)
- R: steps of 0.1% from 1.1 times (or 1/1.1 times) the estimate, so that for large tables the interval is exactly [est/1.1, 1.1 est] ([[1000, 2000], [3000, 4000]]: [0.60606, 0.73333], true [0.60962, 0.72905])
- rStats.js: `oddsRatio(method = "score")`: the roots of the statistic

### R017: Exact — exact.test(method = "boschloo"), two-sided "square"

Our summary: The rejection region is completed by Barnard's convexity, which the two-sided Boschloo statistic does not have: tables with Fisher p-value 1 enter it

**D0071** (a case of our table of differences):

- Case: Exact's two-sided `"square"` Boschloo test
- R: the region is completed by Barnard's convexity, which the two-sided statistic does not have: for 20/60 against 9/25 it contains the tables (6, 2) and (54, 23), whose Fisher p-value is 1, and the p-value is 0.785623 instead of 0.785614
- rStats.js: the region evaluated table by table

### R018: R (stats) — wilcox.test (exact conditional interval with ties, R 4.6)

Our summary: The conditional exact interval: the one-sample lower end uses a strict tail (one Walsh average off, never -Inf), and an end at the first or last value is reported with tail 0, which overstates the level

**D0078** (a case of our table of differences):

- Case: `wilcox.test(x, conf.int = TRUE)` (one sample or paired), exact with ties or zeros (the conditional interval of R 4.6)
- R: the lower end where P(V > v) <= alpha' (a strict tail; the two-sample interval uses P(W >= w)), so it is one Walsh average too high and never -Inf, and an end at the first or last Walsh average is reported with tail 0: `x = c(1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30)` with `mu = 0.5` (a zero) gives [1.19, 2.37] at 0.9609375, where the data have no ties and the classical interval is [1.165, 2.37]; `c(1, 2, 2, 3)` gives [1, Inf] at level 1
- rStats.js: the lower end from P(V >= v) and the tails rejected at the ends: the classical interval for data without ties ([1.165, 2.37] at 0.9609375), (-Inf, Inf) for `c(1, 2, 2, 3)`, and the level that is achieved (the test compares both rules with exact counts)

**D0079** (a case of our table of differences):

- Case: `wilcox.test(x, y, conf.int = TRUE)`, exact with ties (the conditional interval of R 4.6)
- R: an end at the first or last difference is reported with tail 0, which overstates the level: `wilcox.test(c(1, 2, 3), c(3, 4, 5), conf.int = TRUE, alternative = "greater", conf.level = 0.92)` gives [-4, Inf] at level 1
- rStats.js: the same ends, with the tail rejected beyond them (P(W >= 9) = 1/20 below -4): level 0.95 (the test compares both rules with exact counts)

### R019: R (stats) — mcnemar.test (continuity correction)

Our summary: With fractional counts whose discordant cells differ by less than 1, (|b - c| - 1)^2 squares a negative corrected difference, so the correction increases the statistic

**D0081** (a case of our table of differences):

- Case: `mcnemar.test` (2 x 2, continuity correction) with fractional counts whose discordant cells differ by less than 1
- R: (abs(b - c) - 1)^2 / (b + c) squares the negative corrected difference, so the correction makes the statistic larger: 0.7 instead of 0.129 for b = 0.5, c = 0.2, and 0.1 (as without the correction) for b = 1.5, c = 1
- rStats.js: the corrected difference max(0, abs(b - c) - 1): statistic 0, p 1 there (R's `chisq.test` and `prop.test` clamp their corrections likewise); integer counts unchanged

### R020: dunn.test — step-wise adjustments (holm, hs, hochberg, bh, by)

Our summary: Tied p-values are ranked in the order of the comparisons, so equal p-values get different adjusted values that change when the groups are relabelled

**D0086** (a case of our table of differences):

- Case: dunn.test's step-wise adjustments (`holm`, `hs`, `hochberg`, `bh`, `by`) with tied p-values
- R: ties ranked in the order of the comparisons: the same p-value gets different adjusted values (1, 0.828, 0.414 with `holm`), which change when the groups are relabelled
- rStats.js: a run of ties takes the rank of its first, the one the stopping rule decides on: the same value whatever the order, the same decisions; without ties as dunn.test

### R021: R (stats) — glm.fit (step control)

Our summary: An IRLS step that increases the deviance is accepted and the fit reports convergence at coefficients of 1e15 (binomial y ~ x with all weights 1000)

**D0087** (a case of our table of differences):

- Case: `glm` where an IRLS step increases the deviance (binomial `y ~ x` with all weights 1000)
- R: `glm.fit` accepts the step: the deviance went 7564, 89255, 144175 and stopped there, "converged", with coefficients of 1e15 (the maximum is 4956)
- rStats.js: the step is halved while the deviance rises by epsilon (1e-8 by default) relative or more (glm2's rule): the maximum, the same as with weights 1; "step size truncated due to increasing deviance"

### R022: R (stats) — gaussian()$aic with prior weights 0

Our summary: The gaussian family's aic takes log(0) of the zero weights and counts those rows in n, so AIC is Inf

**D0101** (a case of our table of differences):

- Case: `AIC` of a gaussian `glm` with rows of weight 0
- R: Inf: the family's `aic` takes log(0) of their weights and counts them in n
- rStats.js: the rows left out of the likelihood (every family): the AIC of the fit without them (5.84 for weights 1, 1, 1, 0)

### R023: R (stats) — residuals.glm (type = "deviance") without residual df

Our summary: The deviance residuals are 0 for every row when there are no residual degrees of freedom, also for a fit that has not converged

**D0102** (a case of our table of differences):

- Case: `residuals(glm, "deviance")` without residual degrees of freedom
- R: 0 for every row, also for a fit that has not converged (deviance 0.34 with residuals 0)
- rStats.js: each row's contribution: their squares sum to the deviance (rounding residue for a converged saturated fit)

### R024: R (stats) — optim(method = "CG") (cgmin)

Our summary: cgmin overwrites the start's value with the accepted one before fitting the parabola, so its trial point is always the midpoint of the accepted step

**D0106** (a case of our table of differences):

- Case: `optim(method = "CG")`
- R: cgmin overwrites the start's value with the accepted one before fitting the parabola, so its trial point is always the midpoint of the accepted step (quadratic of 3 variables: 46 function evaluations, value 5.6e-14; Rosenbrock from (-1.2, 1): value 3.1 at maxit 100)
- rStats.js: the minimum of the parabola through the start and the accepted point (8 evaluations, value 1.8e-25; Rosenbrock 5.3e-8); the path differs from R's

### R025: nortest — pearson.test

Our summary: A value whose pnorm rounds to 1 falls in class k + 1, which tabulate drops, so the class counts sum to less than n

**D0134** (a case of our table of differences):

- Case: nortest's `pearson.test` with a value whose `pnorm` rounds to 1 (an outlier about 8.3 sd or more above the mean)
- R: the value falls in class k + 1, which `tabulate` drops: the counts sum to less than n (1176.13 for 99 zeros and 1e6)
- rStats.js: counted in the last class: 1174.26

### R026: psych — fa (minres gradient), smc (for alpha's G6)

Our summary: fa passes L-BFGS-B the gradient of an objective with the diagonal, not of the off-diagonal one it minimises (Heywood fits stop above the minimum); smc's pseudo-inverse and clamp give an item predicted exactly an SMC of 0, so alpha's G6 is wrong for singular correlation matrices

**D0135** (a case of our table of differences):

- Case: psych's `omega` (minres) with a uniqueness at the lower bound 0.005 (a Heywood case)
- R: `fa` passes L-BFGS-B the gradient of the residual sum of squares with the diagonal, not that of the off-diagonal objective; the two minima agree in the interior but not at the bound, so the fit stops above the minimum, mostly with convergence 0 (0.5% to 3.4% above it in the tests; uniquenesses off by up to 0.05)
- rStats.js: from that point, L-BFGS-B goes on with the objective's own gradient (factr 1e3) to the minimum; without a uniqueness at the bound as psych, bit for bit

**D0136** (a case of our table of differences):

- Case: psych's `alpha` with a singular item correlation matrix (a repeated item, an item that is the sum of others, or at least as many items as subjects; issue #468)
- R: G6 from `smc`, whose pseudo-inverse and clamp to [0, 1] give an item that the others predict exactly an SMC of 0 instead of 1: G6 0.5 for two copies of one item, 0.712 for a = b next to c (the R^2 gives 0.956), negative values with more items than subjects (rStats.js before: an error, also for raw and standardized alpha)
- rStats.js: each SMC as the R^2 of lm(x_i ~ x_-i) (R's QR, tol 1e-7): G6 1 and 0.956. Where the matrix is nonsingular, the SMC from its inverse as before (psych's value, except for nearly dependent items, where psych's `Pinv` drops small singular values). With at least as many items as subjects the centred items span at most n - 1 dimensions, so every item is predicted exactly by the others and G6 is always 1 (correct for the sample, but it carries no information)

### R027: R (stats) — qbinom with log.p = TRUE and a deep log p

Our summary: qbinom(-1e10, 1e5, 0.01, log.p = TRUE) returns 37 although F(0) already exceeds p (the search stops early)

**D0192** (a case of our table of differences):

- Case: `qbinom(-1e10, 1e5, 0.01, log.p = TRUE)`
- R: 37 (search stops early)
- rStats.js: 0 (F(0) ≈ e^-1005 exceeds e^-1e10)

### R028: R (stats) — qhyper near p = 1

Our summary: qhyper(1 - 1e-15, 1e4, 1e5, 5000) returns the largest value 5000 where the quantile is 617

**D0220** (a case of our table of differences):

- Case: `qhyper(1 - 1e-15, 1e4, 1e5, 5000)`
- R: 5000
- rStats.js: 617 (by definition)

### R029: R (base) — besselY for large x and fractional order

Our summary: besselY(1e6, -2.75) is -4.1e-4 where the value is -2.8e-5

**D0231** (a case of our table of differences):

- Case: `besselY(1e6, -2.75)`
- R: -4.1e-4
- rStats.js: -2.8030753997749413e-5

### R030: R (base) — isSymmetric (used by eigen)

Our summary: isSymmetric compares absolutely when mean |a| <= 100 eps, so a small nonsymmetric matrix (1e-60 times an ordinary one) is treated as symmetric and eigen returns wrong eigenvalues

**D0260** (a case of our table of differences):

- Case: `eigen()` of a small nonsymmetric matrix such as `matrix(c(1, 3, 2, 4), 2) * 1e-60`
- R: treated as symmetric (`isSymmetric` compares absolutely when mean |a| <= 100 eps): wrong eigenvalues
- rStats.js: the symmetry test made relative at every scale (`isSymmetric()` itself is R's)

### R031: R (base) — merge on several keys

Our summary: The keys of several columns are pasted with "\r", so keys containing "\r", or NA against the text "NA", match although they differ

**D0261** (a case of our table of differences):

- Case: `merge()` on several keys whose values contain "\r", or `NA` against the text "NA"
- R: rows with different keys matched (the keys are pasted with "\r")
- rStats.js: matched only on equal keys

### R032: R (stats) — quade.test with a missing value

Our summary: A block with a missing value is dropped but still counted in b, so F and its degrees of freedom are wrong

**D0280** (a case of our table of differences):

- Case: `quade.test(y)` where a block (row) has a missing value, e.g. `y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17), c(13,15,18), c(14,16,20))`
- R: F = 10, df (2, 8), p = 0.00666: the dropped block still counts in b (B = sum S_j^2 / b, (b - 1) B / (A - B), df (b - 1)(k - 1)), so the result differs from `quade.test(y[-3, ])` (F = 25, df (2, 6), p = 0.00123) for the same data; a bug in R (4.5.2, checked by running it)
- rStats.js: the test on the complete blocks: F = 25, df (2, 6), p = 0.00123, as for the data without the block

### R033: expm — expm(method = "Pade" | "Taylor" | ..., order = 0)

Our summary: order = 0 silently returns the identity matrix instead of an error or the exponential

**D0286** (a case of our table of differences):

- Case: expm's `expm(matrix(c(0, 0, 1, 0), 2), method = "Pade", order = 0)` (also "Taylor", "PadeO", "TaylorO")
- R: the identity matrix (the answer is [[1, 1], [0, 1]])
- rStats.js: an error: order must be a positive integer for these methods (the Higham08 methods ignore it, as in R). A matrix of 2 x 2 or larger with NaN or infinite entries is an error for every method (the Padé and Taylor methods gave NaN)

### R034: R (base) — qr.solve of a LAPACK QR

Our summary: A LAPACK QR always reports rank min(n, p), so qr.solve returns a solution of a singular system without a warning

**D0289** (a case of our table of differences):

- Case: `qr.solve(qr(matrix(c(1, 2, 2, 4), 2), LAPACK = TRUE), c(3, 6))` (a LAPACK decomposition of deficient rank)
- R: (8, -2.5): the rank of a LAPACK decomposition is always min(n, p)
- rStats.js: "singular matrix in qrSolve": abs(R_kk) <= tol abs(R_11) (tol 1e-7) counts as deficient rank

### R035: R (stats) — mauchly.test with one tested dimension

Our summary: With one tested dimension W = 1 and p = 1 whatever the data

**D0346** (a case of our table of differences):

- Case: `mauchly.test` with one tested dimension (two measurements with `X = ~1`, or `M` one dimension larger than `X`)
- R: W = 1 and p = 1 whatever the data (one dimension is always spherical; the chi-squared df p (p + 1) / 2 - 1 is 0)
- rStats.js: an error: one tested dimension, the test has no degrees of freedom (issue #342)

### R036: R (stats) — pbeta with a shape 0 or Inf

Our summary: The point masses are checked before q <= 0, so pbeta(-1, 0, 2) is 1 (and pbeta(-1, 0, 0) is 0.5): the distribution function is positive left of its support

**D0359** (a case of our table of differences):

- Case: `pbeta(-1, 0, 2)`, `pbeta(-1, 0, 0)` (and an infinite shape)
- R: 1, 0.5: the point masses are checked before q <= 0, so the distribution function is positive left of its support
- rStats.js: 0

### R037: R (stats) — integrate over reversed infinite ranges

Our summary: integrate(f, 0, -Inf), integrate(f, Inf, 1) and the like return the integral over the forward range (the sign of the reversal is lost)

**D0374** (a case of our table of differences):

- Case: `integrate(f, 0, -Inf)`, `integrate(f, Inf, 1)`, `integrate(f, Inf, -Inf)`, `integrate(f, Inf, Inf)`
- R: the integral over (0, Inf), (-Inf, 1), (-Inf, Inf) and (-Inf, Inf): the sign of an infinite limit is not used
- rStats.js: minus the integrals over (-Inf, 0), (1, Inf) and (-Inf, Inf), and 0

### R038: epiR — epi.ssequb, epi.ssequc, epi.sssupb

Our summary: Sample size and power for trial designs: equivalence power can be negative, internal errors (object 'n.treat' / 'rval' not found), a superiority power with unequal allocation that follows no formula for the design

**D0658** (an item of our list of differences):

**Equivalence power (`epiSsequb`, `epiSsequc`):** epiR's power can be negative (`epi.ssequc(0.3, 0.3, sigma = 0.25, delta = 0.05, n = 40)` gives -0.666, and many small samples) and, for proportions, does not follow the formula of its means version. rStats.js returns the probability that both one-sided tests reject, in the normal approximation, floored at 0. The sample size keeps epiR's formula (with $z_{1-(1-power)/2}$, which matches R), so the two are not exact inverses.

**D0660** (an item of our list of differences):

**Equality power for means (`epiSsequc`, `type: "equality"`):** epiR stops with an internal error (`object 'n.treat' not found`); rStats.js returns the two-sided power.

**D0661** (an item of our list of differences):

**Superiority power for proportions with unequal allocation (`epiSssupb`):** epiR's value follows no formula found from its outputs; rStats.js uses the normal formula with the two groups' binomial variances (the same as epiR's for means, and as epiR's for proportions when `r = 1`).

**D0662** (an item of our list of differences):

**epiR's internal errors at `power` 0 or 1** (`object 'rval' not found`) are a `RangeError` with a message of rStats.js's.

### R039: exact2x2 — power of the paired 2 x 2 test with errbound = 0

Our summary: The power at errbound = 0 is not the exact power

**D0663** (an item of our list of differences):

**`powerPaired2x2` with `errbound = 0`:** exact2x2's value is not the exact power (for `pb = 0.5`, `pc = 0.3`, `npairs = 40` it is 0.2266969, 6.4e-7 below the exact 0.2266975378, which a rational computation confirms). rStats.js computes it exactly. A positive `errbound` leaves out the tails of the number of discordant pairs, as in exact2x2, and rStats.js's value is within `errbound` of R's.
