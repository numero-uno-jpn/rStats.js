# Measurement agreement and method comparison (rStats.js 1.4.0): the behaviour to reproduce

This file describes, in words and formulas, what the R functions below compute, for an implementation that must not
read their source. It was written by reading the packages' R code (deparsed from the image `rstats-oracle:4.6.2`,
R 4.6.2, package snapshot of 2026-10-23) and, for mcr, its C source (the CRAN tarball of the same version), and by
checking each statement against their output. Where this file and a fixture seem to disagree, report it instead of
working around it.

| package | version | functions |
|---|---|---|
| BlandAltmanLeh | 0.3.1 | `bland.altman.stats` |
| mcr | 1.3.3.1 (needs robslopes) | `mcreg` (`Deming`, `WDeming`, `PaBa`, `PaBaLarge`), `calcCUSUM` |
| psych | 2.6.9 (lme4 2.0.6) | `ICC` |
| TOSTER | 0.8.6 | `t_TOST` (and, described only, `tsum_TOST`, `log_TOST`, `wilcox_TOST`, `boot_t_TOST`) |
| irr | 0.85 | `icc` (already in rStats.js; compared in section 3) |
| equivalence | 0.8.2 | `tost` (already in rStats.js; compared in section 4) |

Oracles and fixtures (`npm run oracle -- <name>`; each runs in a few seconds and well under 1 GB):

| oracle | fixture | cases |
|---|---|---|
| `oracle/blandaltman.R` | `blandAltman` | 44 |
| `oracle/mcreg.R` | `mcreg` | 120 |
| `oracle/iccpsych.R` | `iccPsych` | 31 |
| `oracle/toster.R` | `tTOST` | 70 |

The fixtures keep the packages' own field names (`CI.lines`, `para`, `B0jack`, `lower bound` as the 6th/7th entry,
`effsize`, `smd`, ...) because the API is undecided; the arguments are in camelCase. Every case records the
package's warnings (`warnings`), and where the package talks through `message()` (psych, lme4, TOSTER) also
`messages`; an error is `{"error": message}`. Where the package is inaccurate or wrong, the case has a `reference`
with a `refKind` saying how it was computed (each oracle's header lists the kinds). The header of each oracle gives
the exact layout of its fixture.

Notation: `n` pairs (or subjects), `x` the first method (mcr: the reference method, R's `x`), `y` the second;
`d_i` differences, `d̄` their mean, `s` their standard deviation (denominator n − 1). `qt(p, df)`, `qnorm(p)`,
`qf(p, df1, df2)` are R's quantile functions; "quantile" without qualification is R's `quantile` type 7.

## Easy to get wrong

1. **BlandAltmanLeh's interval of a limit of agreement uses `sqrt(3 s²/n)` as its standard error, whatever `two`
   is.** `3/n` is Bland and Altman's (1986) approximation of `1/n + z²/(2(n − 1))` for z = 1.96 and large n; it
   is not the exact interval (Carkeet 2015, noncentral t), which is wider for small n (fixture: 3% wider at n = 17,
   6% at n = 10, twice as wide at n = 2). Its intervals are two-sided only; there is no one-sided option
   (`conf.int` is a level, not a side). `mode = 1` gives `x − y`, `mode = 2` gives `y − x`.
2. **mcr's `error.ratio` is σ²(x)/σ²(y)** — the error variance of the *reference* method (x) over that of the test
   method (y) — the reciprocal of the δ = σ²(y)/σ²(x) of most Deming formulas (Linnet 1990 calls it λ as mcr
   does). With error.ratio → 0 (x without error) the slope tends to the least-squares slope of y on x.
3. **mcr's default for `mcreg` is Passing-Bablok with a bootstrap interval** (`method.reg = "PaBa"`, `method.ci =
   "bootstrap"`, `method.bootstrap.ci = "quantile"`, `nsamples = 999`): random unless `rng.seed` is given.
   Analytical Deming intervals need `method.ci = "analytical"` explicitly; WDeming has no analytical interval (an
   error), so it needs jackknife or bootstrap.
4. **mcr's Passing-Bablok works on angles, not slopes.** Every pairwise slope is stored as `atan(dy/dx)`; with the
   default `slope.measure = "radian"` the median of an even number of slopes is `tan` of the **mean of the two
   middle angles**, not the mean of the two middle slopes (that is `slope.measure = "tangent"`, the textbook
   rule). Odd positions are `tan(atan(dy/dx))`, which is dy/dx only to a few ulp (a slope of exactly 1 comes out
   as 0.99999999999999989).
5. **Differences below a relative 1e-12 are zero in mcr's Passing-Bablok** (C function `diff`, R's `calcDiff`):
   `x_k − x_j` is set to 0 when `|x_k − x_j| < 1e-12 (|x_k| + |x_j|)/2`; a pair with x "equal" and y different is a
   vertical slope (+π/2 for a positive Kendall correlation, −π/2 otherwise), a pair with both equal is dropped. The
   same rule is applied to the residuals `y − b x` whose median is the intercept. (x = 1 and 1 + 1e-13 are tied, 1
   and 1 + 1e-11 are not: fixture cases `near` and `near2`.)
6. **When the Passing-Bablok interval of the slope is undefined on either side** (too few points: always for
   n ≤ 4), mcr returns **both** slope limits and **both** intercept limits as −Inf and Inf (the C code signals NA,
   R replaces NA by ∓Inf).
7. **psych's `ICC` uses `lmer = TRUE` by default**: the mean squares are rebuilt from lme4's REML variance
   components (`MSB = k σ²_subject + σ²_e`, `MSJ = n σ²_rater + σ²_e`, `MSE = σ²_e`, `MSW = σ²_e + σ²_rater`). With
   complete data and both components inside their range this is mathematically the ANOVA result, but lme4's
   optimiser stops early: **the default results are only about 1e-5 to 1e-4 (relative) accurate** (fixture
   `reference`, refKind `anova`). Where an ANOVA component would be negative, REML puts it at 0 and the results
   differ from the ANOVA ones (the ICC becomes 0 instead of negative, F becomes 1, ...).
8. **psych's ICC2k interval is not irr's** "twoway agreement average" interval: psych transforms the bounds of
   ICC2 by Spearman-Brown, irr uses McGraw and Wong's formula with k; all other numbers of the six forms agree with
   irr to rounding (section 3.3).
9. **TOSTER's `t_TOST` intervals are 1 − 2α intervals** (90% for the default α = 0.05), for the raw difference and
   for the standardised mean difference alike; `eqb` of length 1 means `(−|eqb|, |eqb|)`, of length 2 `(min, max)`.
   The **standardised effect size is Hedges' g with the average-variance denominator `sqrt((s1² + s2²)/2)` (g(av))
   for Welch** and the pooled SD for `var.equal = TRUE`; paired tests standardise by the SD of the differences
   (g(z)); the degrees of freedom of J and of the noncentral t are different in each case (section 4.3).
10. **TOSTER's noncentral-t limits are found by an optimiser** (about 1e-9 relative error, up to 7e-9 in the
    fixture); the fixture gives the roots as `reference` (refKind `nct`).
11. **Scale**: BlandAltmanLeh's `sd` and mcr's sums of squares and cross-products overflow for data near 2^500
    and above and underflow near 2^−500 and below (mcr then fails its own check `sd(x) > 0`); psych's `aov` gives
    NaN at 2^±520. All the formulas are homogeneous in the data, so scaling by a power of 2 first (design rules)
    gives the right values (fixtures' refKind `scaled`).

## 1. Bland-Altman analysis: `BlandAltmanLeh::bland.altman.stats`

`bland.altman.stats(group1, group2, two = 1.96, mode = 1, conf.int = 0.95)`.

Checks, in order (each `stop()` with this exact text):
- `length(group1) != length(group2)`: `Error in bland.altman.stats: groups differ in length.`
- non-numeric group1 / group2: `Error in bland.altman.stats: group1 is not numeric.` (group2 likewise).
- `two <= 0`: `Error in bland.altman.stats: inproper value of two.` (sic).
- mode not 1 or 2: `Error in bland.altman.stats: mode must be either 1 oder 2.` (sic).
- `conf.int` is not checked (outside [0, 1] gives NaN limits with R's warning `NaNs produced`).

Then the pairs with a missing value in either group are dropped (`na.omit` on the data frame; NaN counts as
missing). `based.on` = number of complete pairs. If `based.on < 2`: the warning `Warning in
bland.altman.stats:less than 2 data pairs after deleting NAs.` (no space after the colon), and the computation
continues (sd of one value is NA, so the limits are NA; qt with df 0 adds `NaNs produced`).

Formulas (with `d = group1 − group2` for mode 1, `group2 − group1` for mode 2):
- `means = (group1 + group2)/2` per pair, `diffs = d`;
- `mean.diffs = d̄`, `critical.diff = two × s`, `lower.limit = d̄ − two s`, `upper.limit = d̄ + two s`;
- `t1 = qt((1 − conf.int)/2, n − 1)`, `t2 = qt((conf.int + 1)/2, n − 1)`;
- `mean.diff.ci.lower/upper = d̄ + t1 s/√n`, `d̄ + t2 s/√n`;
- `lower.limit.ci.lower/upper = lower.limit + t1 sqrt(3 s²/n)`, `lower.limit + t2 sqrt(3 s²/n)`; the same for
  the upper limit. (So conf.int = 0 gives intervals of width 0; conf.int = 1 gives ±Inf.)

Result fields: `means`, `diffs`, `groups` (the complete pairs), `based.on`, `lower.limit`, `mean.diffs`,
`upper.limit`, `lines` (the three as a named vector), `CI.lines` (six, in the order lower.limit.ci.lower,
lower.limit.ci.upper, mean.diff.ci.lower, mean.diff.ci.upper, upper.limit.ci.lower, upper.limit.ci.upper),
`two`, `critical.diff`.

Boundaries: identical methods (s = 0) give every limit and interval equal to d̄; one pair gives NA.

Accuracy: `sd()` squares the deviations, so data of order 2^1000 overflow (`CI.lines` `-Inf`, `NaN`, ...) and
subnormal data lose digits; the fixture's refKind `scaled` gives the unscaled results times the power of 2.
`(g1 + g2)/2` also overflows above about 2^1023 (compute `g1/2 + g2/2` or scale first).

### 1.1 Exact interval of a limit of agreement (not in BlandAltmanLeh)

`d̄ + z s` estimates `μ + zσ`, and `√n (μ + zσ − d̄)/s` has the noncentral t distribution with n − 1 degrees of
freedom and noncentrality `z√n`. Hence the exact `c` interval of the upper limit is `[d̄ + s q_lo/√n, d̄ + s
q_hi/√n]` with `q_lo = qt((1 − c)/2, n − 1, ncp = z√n)`, `q_hi = qt((1 + c)/2, n − 1, ncp = z√n)`, and that of
the lower limit is `[d̄ − s q_hi/√n, d̄ − s q_lo/√n]` (Carkeet 2015; the same as a two-sided tolerance-factor
construction). Every non-error case of the fixture has these four numbers under `exact` (computed with R's
`qt(..., ncp)`, which is accurate to about 1e-12 in this range). Bland and Altman (1999) give the intermediate
approximation `SE = s sqrt(1/n + z²/(2(n − 1)))` with t quantiles.

### 1.2 Variants (no reference implementation in the image)

- **Regression-based limits** (Bland and Altman 1999, section 3.2): regress `d` on the means `m` (`d = b0 + b1 m`),
  then regress the absolute residuals on `m` (`|r| = c0 + c1 m`); the limits are `b0 + b1 m ± two × sqrt(π/2) (c0
  + c1 m)`. No interval for these limits in the paper.
- **Repeated measurements** (Bland and Altman 2007; Zou 2013 for intervals; also linear mixed models with the
  between- and within-subject variances): limits `d̄ ± z sqrt(σ²_between + σ²_within)` with the variances from a
  one-way ANOVA of the differences by subject (unequal numbers of replicates handled by the 2007 formulas); Zou's
  MOVER interval for the limits.
- R implementations: SimplyAgree (`agree_test`, `agree_reps`, `agree_nest`, `loa_lme`), MethComp, blandr — none
  installed in the image (SimplyAgree would be the natural reference: it has the exact and MOVER intervals and
  the replicate designs). Decision 3.

## 2. Method comparison regression: `mcr::mcreg`

`mcreg(x, y = NULL, error.ratio = 1, alpha = 0.05, mref.name = NULL, mtest.name = NULL, sample.names = NULL,
method.reg = c("PaBa", "LinReg", "WLinReg", "Deming", "WDeming", "PaBaLarge", "PBequi", "TS"), method.ci =
c("bootstrap", "jackknife", "analytical", "nestedbootstrap"), method.bootstrap.ci = c("quantile", "Student", "BCa",
"tBoot"), nsamples = 999, nnested = 25, rng.seed = NULL, rng.kind = "Mersenne-Twister", iter.max = 30, threshold =
1e-06, na.rm = FALSE, NBins = 1e+06, slope.measure = c("radian", "tangent"), methodlarge = TRUE)`.

The roadmap's "PaBaAlt" does not exist in this version (`method.reg = "PaBaAlt"` is the error `'arg' should be one
of “PaBa”, “LinReg”, “WLinReg”, “Deming”, “WDeming”, “PaBaLarge”, “PBequi”, “TS”`). The nearest are `PBequi`
(the equivariant Passing-Bablok of Bablok et al. 1988 / Dufey 2020, computed by robslopes' fast algorithm) and
`TS` (Theil-Sen); both are out of the proposed scope (decision 6) and are not described further.

The result is an S4 object; the numbers are in `@para`, a 2 × 4 matrix with rows `Intercept`, `Slope` and columns
`EST`, `SE`, `LCI`, `UCI` (`SE` is NA where the method has none). Also `@xmean`, `@weight`, `@B0jack`, `@B1jack`,
`@B0`, `@B1`, `@sigmaB0`, `@sigmaB1`, `@glob.sigma`, `@nsamples` depending on the method (fixture header).

### 2.1 Checks and data handling (in order)

`match.arg` for the four choice arguments (partial matching: `"Dem"`, `"ana"` work). Deming/WDeming:
`stopifnot(error.ratio >= 0)` etc. (messages are R's `stopifnot` texts, e.g. `error.ratio >= 0 is not TRUE`);
WDeming also `iter.max` a positive integer, `threshold >= 0`. Bootstrap: `nsamples > 0` (and nnested). `alpha > 0 &
alpha < 1 is not TRUE`. Data: `is.numeric(x) & is.numeric(y)`, `length(x) == length(y) is not TRUE`, `length(x) > 2
is not TRUE`, not all NA. With `na.rm = TRUE` incomplete pairs are dropped (and a note printed with `cat`); then
`!any(is.na(data)) is not TRUE` if any remain, and `(sd(data[, "x"]) > 0) & (sd(data[, "y"]) > 0) is not TRUE`
for constant x or y (this check underflows for tiny data: fixture scaled cases). Then:
- PaBa/PaBaLarge: error.ratio is set to 1; any value < 0 → `Passing-Bablok regression for negative values is not
  available.` (0 is allowed).
- WDeming: `min(data) <= 0` → `Weighted Deming regression for non-positive values is not available.`
- WDeming or PaBa with `method.ci = "bootstrap"` and `method.bootstrap.ci = "tBoot"`: `The analytical estimation of
  coefficients' SE for <PaBa|WDeming> is not available. \nFor tBoot please choose nested bootstrap.`
- `method.ci = "analytical"` with WDeming: `The analytical estimation of confidence intervals for WDeming is not
  available.`
- error.ratio = 0 reaches the Deming code and fails there: `error.ratio > 0 is not TRUE`; error.ratio = Inf:
  `NA/NaN/Inf in foreign function call (arg 4)`.
- `mref.name == mtest.name` only prints a note. Names and sample names do not affect the numbers.

### 2.2 Deming (`method.reg = "Deming"`)

With `x̄, ȳ` the means, `u = Σ(x − x̄)²`, `q = Σ(y − ȳ)²`, `p = Σ(x − x̄)(y − ȳ)`, `λ = error.ratio`:
- slope `b1 = (λq − u + sqrt((u − λq)² + 4λp²)) / (2λp)`, intercept `b0 = ȳ − b1 x̄`; `xmean = x̄`.
- analytical SE (Strike 1991): `r² = p²/(u q)`; `se(b1) = sqrt(b1² (1 − r²)/r² / (n − 2))`; `se(b0) = sqrt(se(b1)²
  Σx²/n)` (Σx² about 0, not centred). `1 − r²` is computed with the 1e-12 relative-zero rule of item 5 (so a
  nearly perfect fit gives SE exactly 0). λ enters only through b1.
- analytical interval: `b ± qt(1 − α/2, n − 2) se(b)`.
- p = 0 gives NaN for everything (0/0), no warning. Perfect linear data give SE 0 and a zero-width interval.

Accuracy (refKind `mpfr`, every analytical Deming case): the slope formula cancels when `λq − u < 0` and `λp²` is
small against `(u − λq)²`: error.ratio = 1e-300 gives slope 0 (true 0.96786), 1e-12 a relative error of 7e-4;
error.ratio = 1e300 gives Inf. Use `b1 = 2p / (sqrt((u − λq)² + 4λp²) − (λq − u))` when `λq − u < 0` (the same
root, without cancellation). `1 − r²` loses digits for r near 1 (the SE is off by up to 6e-12 in the fixture).
The sums over- and underflow (scale first).

### 2.3 Weighted Deming (`"WDeming"`, constant CV; Linnet 1990)

Start from the unweighted Deming estimates (b0, b1). Iteration i = 0, 1, ...: for each point `d = y − (b0 + b1 x)`,
`x̂ = x + λ b1 d/(1 + λ b1²)`, `ŷ = y − d/(1 + λ b1²)`, weight `w = 1/((x̂ + λŷ)/(1 + λ))²`; weighted means `x_w,
y_w`; `U, Q, P` the weighted sums of squares and cross-products about them; `B1` by the Deming formula with U, Q,
P; `B0 = y_w − B1 x_w`. If `|b1 − B1| < threshold` and `|b0 − B0| < threshold` (absolute), set `(b0, b1) = (B0,
B1)` and stop; otherwise set them and continue, at most `iter.max` iterations. The count reported is i + 1, and
the warning `no konvergence after <iter.max> iterations` (sic) is given when the count is ≥ iter.max — also when
the last allowed iteration converged. `xmean` = the last `x_w`, `weight` = the last weights. In jackknife and
bootstrap every refit iterates the same way and may warn (each distinct warning once in the fixture).

Accuracy (refKind `converged`): with the default threshold 1e-6 the coefficients are 1e-10 to 5e-9 (relative) from
the fixed point; with iter.max = 2, 2e-6. The reference iterates with threshold 0 and iter.max 1000. Decision 10.

### 2.4 Passing-Bablok (`"PaBa"`; Passing and Bablok 1983), mcr's algorithm

1. `posCor = cor(x, y, method = "kendall") >= 0` (Kendall's τ_b; τ = 0 counts as positive).
2. For every pair j < k (in index order), with differences by the 1e-12 rule: `dx ≠ 0` → angle `θ = atan(dy/dx)`;
   `dx = 0, dy ≠ 0` → `θ = +π/2` if posCor else `−π/2`; both 0 → the pair is dropped. `M` = number of angles.
3. Counts: with posCor, `E` = number of θ exactly `−π/4` (slope −1), `K` = number of θ < −π/4 (including −π/2);
   offset `O = 2K + E`. Without posCor, with `+π/4` and θ > π/4 instead, `O = −(2K + E)`. This is the textbook
   rule (slopes of −1 excluded, the median shifted by K), expressed on the full sorted list.
4. Slope: sort the angles. Let `m = M + O`. If m is odd, `θ*` = the angle at position `(m + 1)/2` (1-based) and `b1
   = tan(θ*)`. If m is even, with `θ_L, θ_R` the angles at positions m/2 and m/2 + 1: `b1 = tan((θ_L + θ_R)/2)`
   (radian) or `(tan θ_L + tan θ_R)/2` (tangent).
5. Interval of the slope: `C = round(qnorm(1 − α/2) sqrt(N(N − 1)(2N + 5)/18))` with N the number of points
   (C's `round`, halves away from zero). Lower: `m_L = M − C + O`, `j = floor((m_L + 1)/2)` (C integer division;
   for negative m_L it truncates toward 0). It is defined only if `j ≥ 2E + 1` (E as in step 3 for the side of
   posCor); then, if m_L is even, the radian mean (or tangent mean) of positions j and j + 1, else position j.
   Upper: `m_U = M + C + O`, `j = floor((m_U + 1)/2)`, defined only if `j ≤ M`; the same rule. (If m_U is even and
   j = M, mcr reads one element past the end of the sorted list — undefined behaviour in C; treat as undefined.)
   If either side is undefined, both slope limits are −Inf, Inf and so are both intercept limits (item 6).
6. Intercept: `b0 = median(y − b1 x)`, with each residual set to 0 by the 1e-12 rule when `|y − b1 x| < 1e-12 (|y| +
   |b1 x|)/2`. Interval: lower `median(y − b1_U x)`, upper `median(y − b1_L x)` (the same rule).
7. `SE` is NA, `xmean` NA, weights 1.

Arithmetic: the angles and `tan` are in double; `tan(atan(s))` differs from s by a few ulp. The fixture has no
reference for these; compare with a relative tolerance of about 1e-14 (JavaScript's Math.atan/Math.tan do not
promise glibc's bits either). Decision 9 asks whether to compute odd-position slopes as dy/dx directly.

Fixture boundary cases: n = 3, 4 (interval undefined → ±Inf), ties in x (vertical pairs), duplicated points
(dropped pairs), slopes of exactly 1 and −1, negative correlation, the 1e-12 rule, x containing 0.

### 2.5 Passing-Bablok for large data (`"PaBaLarge"`, binned; C function `PaBaLargeData`)

Instead of sorting the M angles, counts them in `NBins + 1` bins: an angle θ goes to bin `floor(0.5 + NBins (θ +
π/2)/π)`; a vertical pair goes to bin NBins (posCor) or bin 0. The counts E, K are as in 2.4. `IndexOf(m)` = the
smallest bin j whose cumulative count is ≥ m (0 if m ≤ 0). A bin j stands for the angle `j π/NBins − π/2`, and
`Tan` of an angle within the 1e-12 rule of ±π/2 is the sentinel ±1020304.050607 (converted to ±Inf by R for the
limits only). Slope: odd m → `Tan(angle(IndexOf((m + 1)/2)))`; even m → the radian (or tangent) mean of the angles
of `IndexOf(m/2)` and `IndexOf(m/2 + 1)`. Limits: as in 2.4 with IndexOf in place of positions; the lower limit
requires only `j ≥ 0` (not 2E + 1), so it is never undefined but becomes −Inf (bin 0) for small n; the upper
requires `j ≤ M`. The intercept and its limits are computed in R: `median(calcDiff(y, b·x))` with the same 1e-12
rule; a slope limit of ∓Inf gives an intercept limit of ∓Inf. `NBins > 1e8` is an error (`The maximum number of
bins is '1e+08' and may not be exceeded!`). The result is an approximation of 2.4 to about π/NBins in angle
(1e-6 relative for the default).

### 2.6 Interval methods

- **analytical**: Deming 2.2; PaBa/PaBaLarge their rank intervals (2.4, 2.5).
- **jackknife** (Linnet 1993): the global estimate θ̂ and the n leave-one-out estimates θ̂_(i) (same method, same
  options); pseudo-values `n θ̂ − (n − 1) θ̂_(i)`; `se = sd(pseudo)/√n`; interval `θ̂ ± qt(1 − α/2, n − 2) se`;
  EST = θ̂ (not the jackknife mean). Prints a note with `cat`.
- **bootstrap**: with `rng.seed`, mcr calls `set.seed(rng.seed, kind = "Mersenne-Twister")` first (and restores
  the previous `.Random.seed` afterwards if there was one), so the resamples follow R's stream from that seed
  (sample.kind "Rejection", the default). Order of the random draws: for b = 1..nsamples, `index = sample(1:n, n,
  replace = TRUE)` (n draws of R's `R_unif_index(n)`), the fit on `x[index], y[index]`; for "nestedbootstrap",
  right after that and before resample b + 1, nnested inner resamples `index[sample(1:n, n, replace = TRUE)]`. The
  jackknife for BCa uses no random numbers. Per resample: PaBa recomputes posCor from Kendall's τ of the resample;
  if `sd(x[index])` or `sd(y[index])` is 0, PaBa gives NA coefficients with the warning `Resampling PaBa
  regression: x or y coordinates of all data points in subsample identical - regression coefficients
  undetermined!`; for Deming and WDeming the warning (`Resampling Deming regression: all x coordinates in
  subsample identical - regression coefficients undetermined!`) is given but the NA result is discarded (a bug)
  and the fit runs on. Resamples with NA coefficients are dropped; more than 5% → `There were too many resamples
  with undetermined regression coefficients!`; for BCa an NA leave-one-out estimate → `Too many identical data
  points!`. `nsamples` in the result = resamples kept. `sigmaB0/1` per resample: nested → sd of the nnested inner
  estimates (na.rm); otherwise the analytical SE of the resample for Deming, the global jackknife SE for WDeming
  (only when a jackknife was run, i.e. BCa; else NA), NA for PaBa. `MX` (mean of x per resample) is used only by
  plots and response intervals.
  - `quantile`: EST = global estimate; interval `quantile(B, c(α/2, 1 − α/2))`; SE NA.
  - `Student`: `se = sd(B)`; `θ̂ ± qt(1 − α/2, n − 2) se`.
  - `BCa`: `p = #(B < θ̂)` (0 → 0.5, B → B − 0.5, all B equal to θ̂ → B/2), `z0 = qnorm(p/B)`; acceleration `a =
    Σ(θ̄ − θ_(i))³ / (6 (Σ(θ̄ − θ_(i))²)^1.5)` over the jackknife estimates (0 if the sum of squares is 0); with `zL =
    qnorm(α/2)`, `zU = qnorm(1 − α/2)`: `IU = pnorm(z0 − (zL − z0)/(1 + a(zL − z0)))`, `IL = pnorm(z0 − (zU −
    z0)/(1 + a(zU − z0)))` (the textbook BCa levels written differently), interval `quantile(B, c(IL, IU))`; SE NA.
  - `tBoot`: `t*_b = (B_b − θ̂)/sigmaB_b`; `ŝ` = the global analytical SE (Deming), or `sd(B)` if NA; interval
    `[θ̂ − quantile(t*, 1 − α/2) ŝ, θ̂ − quantile(t*, α/2) ŝ]`; SE = ŝ.
- Cost: 999 PaBa resamples of 108 points take 0.7 s in R.

### 2.7 Linearity: `calcCUSUM` (Passing and Bablok 1983)

From a fitted object: residuals `r_i = y_i − b0 − b1 x_i` (no tolerance); `l = #(r > 0)`, `L = #(r < 0)`; scores
`+sqrt(L/l)` for r > 0, `−sqrt(l/L)` for r < 0, 0 for r = 0; `D_i = (y_i + x_i/b1 − b0)/sqrt(1 + 1/b1²)`; the
scores ordered by D (stable: ties keep the data order) are cumulated; result `nPos = l`, `nNeg = L`, `cusum`, and
`max.cusum = max |cusum|`. mcr gives no test decision or p-value. Passing and Bablok compare the maximum with the
Kolmogorov-Smirnov critical value `h_γ sqrt(·)` (h = 1.36 at 5%); the count under the root should be checked
against the paper before it is implemented (decision 12). The fixture has `cusum` for every analytical PaBa and
PaBaLarge case.

## 3. Intraclass correlations: `psych::ICC`

`ICC(x, missing = TRUE, alpha = 0.05, lmer = TRUE, check.keys = FALSE)`; x is n subjects (rows) × k raters
(columns).

### 3.1 Mean squares

ANOVA path (`lmer = FALSE`): `aov(values ~ subs + ind)` on the stacked data (subjects first): `MSB` (subjects),
`MSJ` (raters), `MSE` (residual) from the sequential table, `MSW = (SSJ + SSE)/(dfJ + dfE)`; df `n − 1`, `k − 1`,
`(n − 1)(k − 1)`. With complete data these are the balanced two-way formulas (grand mean, row and column means:
`SSB = kΣ(row mean − ḡ)²`, `SSJ = nΣ(column mean − ḡ)²`, `SSE = SST − SSB − SSJ`). A missing value with `missing =
TRUE` is the error `missing data were found for <m> cases \n Try again with na.omit  or set missing= FALSE and
proceed at your own risk, or try the lmer=TRUE option` (preceded by R printing `Error in na.fail.default(x) :
missing values in object` from a `try`); with `missing = FALSE` aov drops the missing cells and the sequential
(unbalanced) sums of squares are used with the balanced degrees of freedom of the formulas below — not a
meaningful analysis.

lmer path (default): `lmer(values ~ 1 + (1 | id) + (1 | items), na.action = na.omit)` (REML), variance
components `σ²_s` (id), `σ²_r` (items), `σ²_e`; then `MSB = k σ²_s + σ²_e`, `MSJ = n σ²_r + σ²_e`, `MSE = σ²_e`,
`MSW = σ²_e + σ²_r`, and the same df as above **with n = number of rows of x including rows with missing values**.
`stats` (the table) then has SumSq = MS × df, F for subjects and raters and p from `-expm1(pf(F, df1, df2, log.p =
TRUE))`; `lme` = the three variances, their total and the percentages. With complete data and `MSB ≥ MSE`, `MSJ ≥
MSE`, REML equals the ANOVA estimates exactly, so the results equal the ANOVA path's; lme4's optimiser makes them
1e-5 to 1e-4 off (item 7). Where `MSB < MSE` or `MSJ < MSE`, REML puts that component (or both) at 0: the
maximum is then the REML estimate of the balanced one-way model without that component, a closed form (fixture
refKind `reml`), e.g. with σ²_r = 0: `σ²_e = (SSJ + SSE)/(n(k − 1))`, `σ²_s = (MSB − σ²_e)/k`. lme4 says `boundary
(singular) fit: see help('isSingular')` (a message). With missing ratings REML has no closed form; R's values are
then only as accurate as lme4's optimiser (compare with a tolerance of about 1e-4) and the fixture has no reference.

### 3.2 The six forms (Shrout and Fleiss 1979)

| type | row name | ICC | F, df1, df2 | bounds (with FL, FU) |
|---|---|---|---|---|
| ICC1 | Single_raters_absolute | `(MSB − MSW)/(MSB + (k − 1)MSW)` | `MSB/MSW`, n − 1, n(k − 1) | `(FL − 1)/(FL + k − 1)`, `(FU − 1)/(FU + k − 1)` with `FL = F/qf(1 − α/2, n − 1, n(k − 1))`, `FU = F qf(1 − α/2, n(k − 1), n − 1)` |
| ICC2 | Single_random_raters | `(MSB − MSE)/(MSB + (k − 1)MSE + k(MSJ − MSE)/n)` | `MSB/MSE`, n − 1, (n − 1)(k − 1) | see below |
| ICC3 | Single_fixed_raters | `(MSB − MSE)/(MSB + (k − 1)MSE)` | as ICC2 | as ICC1 with MSE's F and df |
| ICC1k | Average_raters_absolute | `(MSB − MSW)/MSB` | as ICC1 | `1 − 1/FL`, `1 − 1/FU` (ICC1's FL, FU) |
| ICC2k | Average_random_raters | `(MSB − MSE)/(MSB + (MSJ − MSE)/n)` | as ICC2 | `L k/(1 + L(k − 1))`, `U k/(1 + U(k − 1))` with ICC2's L, U |
| ICC3k | Average_fixed_raters | `(MSB − MSE)/MSB` | as ICC2 | `1 − 1/FL`, `1 − 1/FU` (ICC3's) |

p-values `-expm1(pf(F, df1, df2, log.p = TRUE))` (the upper tail, accurate). ICC2's bounds: with `Fj = MSJ/MSE`,
`v = (k − 1)(n − 1)(k ICC2 Fj + n(1 + (k − 1)ICC2) − k ICC2)² / ((n − 1)k² ICC2² Fj² + (n(1 + (k − 1)ICC2) − k
ICC2)²)`, `G1 = qf(1 − α/2, n − 1, v)`, `G2 = qf(1 − α/2, v, n − 1)`: lower `n(MSB − G1 MSE)/(G1(k MSJ + (kn − k
− n)MSE) + n MSB)`, upper `n(G2 MSB − MSE)/(k MSJ + (kn − k − n)MSE + n G2 MSB)`. (psych calls these F3U and F3L;
the names are swapped but the formulas are the standard ones.) The confidence level is `1 − alpha` (default 95%).

Other fields: `stats`, `MSW`, `lme` (lmer only), `n.obs`, `n.judge`, `summary` (the aov or lmer object). With
`check.keys = TRUE` psych reverses items with negative loadings on the first principal component — out of scope.

Boundaries (fixture): `MSB < MSE` gives negative coefficients on the ANOVA path (ICC1k = −1000 for the `neg` data)
and ICC = 0, F = 1 on the lmer path; all ratings equal → aov's `essentially perfect fit for ‘1’:
summary may be unreliable` warning and rounding noise (ICC ≈ −8e-16, F = 1); perfectly consistent ratings (MSE =
0) → the same warning and F ≈ 4e31 (true: Inf, p 0, coefficients and bounds 1); k = 1 or n = 1 → `contrasts can
be applied only to factors with 2 or more levels`; data times 2^−540 or 2^520 → NaN everywhere (aov) — the
refKind `anova` reference gives the exact values. Data with a large common offset (sf + 1e6) lose 3e-10 on the
ANOVA path.

### 3.3 Relation to rStats.js `icc` (irr::icc)

psych ICC1 = irr oneway (single); ICC2 = twoway agreement single; ICC3 = twoway consistency single; ICC1k, ICC3k
= the corresponding `average`. All values and bounds agree with irr to about 1e-15 (`r0 = 0`), **except the
bounds of ICC2k**: irr uses McGraw and Wong's formula with `a = k c/(n(1 − c))`, `b = 1 + k c(n − 1)/(n(1 − c))`
for the average (see oracle/agreement-behaviour.md), psych the Spearman-Brown transform of ICC2's bounds (example:
6 × 4 Shrout-Fleiss data, irr [0.0394, 0.9286], psych [0.0711, 0.9272]). irr has `r0` (the null value) and
returns one form per call; psych returns all six, uses REML by default and handles missing ratings (lmer path).

## 4. Equivalence tests for means: `TOSTER::t_TOST`

`t_TOST(x, y = NULL, hypothesis = c("EQU", "MET"), paired = FALSE, var.equal = FALSE, eqb, low_eqbound,
high_eqbound, eqbound_type = c("raw", "SMD"), alpha = 0.05, mu = 0, bias_correction = TRUE, rm_correction =
FALSE, glass = NULL, smd_ci = c("nct", "goulet", "t", "z"))` (default method; the formula method splits a
two-level factor).

### 4.1 Checks, in order

`match.arg` for hypothesis (`'arg' should be one of “EQU”, “MET”`; "M" matches MET), eqbound_type, smd_ci. Bounds:
neither `eqb` nor both of low/high → `Equivalence bounds missing and must be enterered` (sic). `alpha` not in (0,
1) → `The alpha must be a numeric value between 0 and 1`. Then `t.test(x, y, paired, var.equal, mu, conf.level = 1
− 2α)` — so t.test's own errors come next: α > 0.5 → `'conf.level' must be a single number between 0 and 1`
(α = 0.5 is accepted: conf.level 0), `not enough 'x' observations`, `data are essentially constant`, `not all
arguments have the same length` (paired with unequal lengths). `eqb` not numeric or longer than 2 → `eqb must be
a numeric of a length of 1 or 2` (after the t-test). Messages (not warnings): `Equivalence interval does not
include zero.` when 0 is not in `[low, high]` (a bound equal to 0 counts as including it), `Warning:
setting bound type to SMD produces biased results!`, and for MET with an interval containing 0 and p_TOST ≤ the
t-test's p `MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.`
Missing values: x and y separately for two samples (`na.omit`), complete pairs for paired (t.test does the same).

### 4.2 Tests

Bounds: `eqb` of length 1 → `(−|eqb|, |eqb|)`; length 2 → `(min, max)`; else `low_eqbound`, `high_eqbound`
as given. With `eqbound_type = "SMD"` the bounds are in SMD units and are multiplied by the SMD's denominator
(`d_denom`, 4.3) to give raw bounds; otherwise the SMD bounds are the raw ones divided by `d_denom`.

Three t tests with the same `paired`/`var.equal`: the two-sided test of `mu` (`t-test` row; its 1 − 2α interval
is the Raw row's interval), the test of `low_eqbound` with alternative "greater" (EQU) or "less" (MET) (`TOST
Lower`), the test of `high_eqbound` with alternative "less" (EQU) or "greater" (MET) (`TOST Upper`). Note: the two
bound tests do not subtract `mu` (the bounds are for the mean difference itself). Each row: `t`, `SE` (t.test's
`stderr`), `df`, `p.value`. EQU: `p_TOST = max` of the two bound p-values and the reported t is the one with the
smaller |t|; MET: `min` and larger |t|. Decision text: `significant` when `p < alpha`.

Effect sizes (`effsize`): row `Raw`: estimate = t × stderr of the two-sided test (= the mean difference minus mu),
SE = stderr, interval = that test's 1 − 2α `conf.int`, conf.level = 1 − 2α. **For one sample with mu ≠ 0 the
interval is that of the mean, not of mean − mu** (fixture: estimate 0.0125, interval [5.22, 5.80]); a TOSTER
bug. Row 2: the SMD (4.3).

`method` is t.test's (`"Welch Two Sample t-test"`, `" Two Sample t-test"` with R's leading space, `"Paired
t-test"`, `"One Sample t-test"`); `hypothesis` is `"Hypothesis Tested: Equivalence"` or `"Hypothesis Tested:
Minimal Effect"`.

### 4.3 Standardised mean difference (TOSTER's `d_est_ind`, `d_est_pair`, `d_est_one`)

`J(df) = exp(lgamma(df/2) − log(sqrt(df/2)) − lgamma((df − 1)/2))` when `bias_correction` (g), else 1 (d). Below,
`Δ = m1 − m2` (two samples: m2 = mean(y) − mu; paired: means of x and y, **mu ignored**; one sample: mean − mu);
the SMD is computed from |Δ| and its sign (and the interval's, mirrored) is restored at the end.

Two samples, `var.equal = TRUE`: `denom = sp` (pooled SD), `df = n1 + n2 − 2`, `hn = 1/n1 + 1/n2`, label
"Hedges's g" / "Cohen's d". `var.equal = FALSE`: `denom = sqrt((s1² + s2²)/2)`, `df = (n1 − 1)(n2 − 1)(s1² +
s2²)² / ((n2 − 1)s1⁴ + (n1 − 1)s2⁴)`, `hn = 2(n2 s1² + n1 s2²)/(n1 n2 (s1² + s2²))`, label "Hedges's g(av)" /
"Cohen's d(av)". `glass = "glass1"`/`"glass2"`: denom = s1 (df n1 − 1) / s2 (df n2 − 1), `hn = 1/n2 + 1/n1`
(sic: `1/n2 + s²/(n1 s²)` in both), label "Glass's delta(g)" / "(d)". Estimate `g = J |Δ|/denom`.
- `smd_ci = "nct"` (default): `t = |Δ|/SE1` with `SE1 = sp sqrt(1/n1 + 1/n2)` (pooled) or `sqrt(s1²/n1 +
  s2²/n2)` (Welch); for Glass `SE1 = denom sqrt(1/n_g + s_other²/(n_other denom²))` and **df reset to n1 + n2 −
  2**. Noncentrality limits `L, U`: `P(T(df, L) > t) = α`, `P(T(df, U) < t) = α` (the 1 − 2α interval; TOSTER
  minimises squared differences of `qt(·, ncp)` with optimize and nlm, about 1e-9 accurate: refKind `nct` gives
  the roots). Limits `L sqrt(hn) J`, `U sqrt(hn) J`. SE: pooled `sqrt(1/n1 + 1/n2 + (1 − (df − 2)/(df J²)) g²)`;
  Welch (Bonett) `sqrt(g²(s1⁴/(n1 − 1) + s2⁴/(n2 − 1))/(8 denom⁴) + (s1²/(n1 − 1) + s2²/(n2 − 1))/denom²)`; Glass
  `sqrt((s_other²/denom²)/(n_other − 1) + 1/(n_g − 1) + g²/(2(n_g − 1)))`. `d_lambda` reports hn.
- `"goulet"`: `λ = g sqrt(ñ/2)` with ñ the harmonic mean of n1, n2 (pooled: `g sqrt(n1 n2 (s1² + s2²)/(2(n2 s1² +
  n1 s2²)))`); `tlow = qt(α, df, ncp = λ)`, `thigh = qt(1 − α, df, ncp = λ)`; limits `tlow g/λ`, `thigh g/λ`
  (if Δ = 0: `t (n1 + n2)/(sqrt(df) sqrt(n1 n2))`); SE `sqrt(df/(df − 2) (2/ñ)(1 + g² ñ/2) − g²/J²)`.
- `"t"` / `"z"`: `g ∓ qt(1 − α, df) SE` / `g ∓ qnorm(1 − α) SE` with the SE of the nct case.

Paired (`d_est_pair`): `sdif = sqrt(s1² + s2² − 2 r s1 s2)` (r = cor(x, y); computed this way, not as sd(x − y),
which cancels for r near 1), denom: `sdif` (label "g(z)"/"d(z)"), with `rm_correction` `sdif/sqrt(2(1 − r))`
("g(rm)"), Glass s1 or s2. df = n − 1 for nct/t/z, `2n − 2` for goulet. g = J |Δ|/denom. SE: the goulet formula
`sqrt(df/(df − 2) (2(1 − r)/n)(1 + g² n/(2(1 − r))) − g²/J²)`, times `sqrt(2(1 − r))` for "z"; replaced for nct
(not rm) by `sqrt(1/n + (1 − (df − 2)/(df J²)) g²)`; Glass `sqrt(sdif²/(denom² (n − 1)) + g²/(2(n − 1)))`. nct: `t =
|Δ|/(denom/√n)` (rm: `|Δ|/(sdif/√n) sqrt(2(1 − r))`), limits `L sqrt(1/n) J`, `U sqrt(1/n) J`. goulet: `λ = g
sqrt(n/(2(1 − r)))`, as above (Δ = 0: `t·2n/(sqrt(df) sqrt(2n))`).

One sample (`d_est_one`): denom = s, df = n − 1, g = J |Δ|/s; nct: t = |Δ|/(s/√n), limits `L/√n J`, `U/√n J`; SE
`sqrt(1/n + g²/(2n))` (non-goulet), goulet `sqrt(df/(df − 2)(1/n)(1 + g² n) − g²/J²)`. **For "t" and "z" the
one-sample limits use `qt(1 − α/2)` / `qnorm(1 − α/2)`** (a 1 − α interval), unlike the other designs (1 − 2α) —
an inconsistency in TOSTER (fixture cases record it).

### 4.4 Other TOSTER functions for means (not in the fixtures)

- `tsum_TOST(m1, sd1, n1, m2, sd2, n2, r12, ...)`: the same from summary statistics (paired needs r12), through
  TOSTER's own `tsum_test`, whose one-sided p-values are `1 − pt(t, df)` (small upper-tail p-values are lost; use
  the upper tail) and which, for paired data with n1 ≠ n2, warns `Unequal number of pairs; using smallest n`.
- `log_TOST(x, y, paired, var.equal, eqb = 1.25, null = 1)`: the t-TOST of log(x) − log(y) (ratio of geometric
  means), bounds `(1/eqb, eqb)`; negative values are an error; no one-sample version.
- `wilcox_TOST`: TOST with two Wilcoxon tests (location shift), with rank-biserial effect sizes; `boot_t_TOST`:
  bootstrap TOST (random); `power_t_TOST`: power and sample size.

### 4.5 Relation to rStats.js `tost` (equivalence::tost)

`tost(x, y, { epsilon, paired, varEqual, confLevel/alpha })` = two samples or paired, symmetric margin, EQU only;
its p-value `pt((ε − |d|)/se, df, lower.tail = FALSE)` equals t_TOST's p_TOST for `eqb = ε`, and its interval is
the Raw row's (t_TOST's `alpha` = tost's `1 − confLevel`). New in t_TOST: one sample; asymmetric bounds; `mu`; MET
(minimal-effect) tests; the three test rows (t, SE, df, p); bounds in SMD units; the SMD with its interval. tost
has `result` ("rejected"/"not rejected") where TOSTER has decision sentences.

## 5. Accuracy notes (where the packages are wrong or inaccurate)

| function | problem | fixture |
|---|---|---|
| bland.altman.stats | sd() over/underflows (2^±500 and beyond) | `reference` (`scaled`) |
| bland.altman.stats | the 3 s²/n approximation for the limits' SE (by design) | `exact` (decision 2) |
| mcreg Deming | slope formula cancels for small error.ratio (1e-300 → slope 0); 1 − r² cancels; sums over/underflow; `sd > 0` check underflows | `reference` (`mpfr`, `scaled`) |
| mcreg WDeming | iteration stopped at an absolute 1e-6 (1e-10 to 2e-6 from the fixed point) | `reference` (`converged`) |
| mcreg PaBa | tan(atan(s)) ≠ s (few ulp); 1e-12 rule overflows near the largest doubles (`(|x| + |y|)/2` = Inf zeroes every difference: intercept wrong at 2^1020) | tolerance; `scaled` |
| mcreg PaBa | reads past the sorted angles when the upper index is even and equal to M (C undefined behaviour) | none (rare) |
| psych ICC (lmer) | lme4 optimiser: 1e-5 to 1e-4 relative error | `reference` (`anova`, `reml`) |
| psych ICC (aov) | NaN for data scaled by 2^±520; 3e-10 with an offset of 1e6; MSE = 0 gives F ≈ 1e31 | `reference` (`anova`) |
| t_TOST | nct limits from an optimiser (to 7e-9) | `reference` (`nct`) |
| t_TOST | one-sample Raw interval ignores mu; one-sample t/z SMD limits at 1 − α | none (decision 20) |

References were computed with gmp (exact rational ANOVA sums of squares), Rmpfr (256 bits: Deming), R's own
functions at tight tolerances (uniroot to 1e-15 for the noncentral t; mcr itself with threshold 0 for WDeming),
and closed-form REML on the boundary.

## 6. Sources implementers may port from (permissive or papers)

- Bland JM, Altman DG (1986) Lancet i:307–310 (limits, the `3s²/n` approximation); (1999) Stat Methods Med Res
  8:135–160 (SE `s²(1/n + z²/(2(n − 1)))`, regression-based limits, replicates); (2007) J Biopharm Stat 17:571–582
  (repeated measurements). Carkeet A (2015) Optom Vis Sci 92:e71–e80 (exact limits by the noncentral t). Zou GY
  (2013) Stat Methods Med Res 22:630–642 (MOVER intervals with replicates).
- Linnet K (1990) Stat Med 9:1463–1473 (Deming and weighted Deming, λ as in mcr); Linnet K (1993) Clin Chem
  39:424–432 (jackknife intervals); Strike PW (1991) Statistical Methods in Laboratory Medicine (the analytical SE).
  Cornbleet PJ, Gochman N (1979) Clin Chem 25:432–438 (Deming).
- Passing H, Bablok W (1983) J Clin Chem Clin Biochem 21:709–720 (slope, K shift, rank interval with C, CUSUM test);
  Bablok W et al. (1988) J Clin Chem Clin Biochem 26:783–790 (general case/equivariant); Dufey F (2020) Int J
  Biostat (equivariant PB, as in PBequi).
- Efron B, Tibshirani R (1993) An Introduction to the Bootstrap (BCa: z0 and the jackknife acceleration).
- Shrout PE, Fleiss JL (1979) Psychol Bull 86:420–428 (the six forms and their intervals, incl. ICC2's v);
  McGraw KO, Wong SP (1996) Psychol Methods 1:30–46 (irr's forms, r0, the average-agreement interval).
- Schuirmann DJ (1987) J Pharmacokin Biopharm 15:657–680 (TOST); Lakens D (2017) Soc Psychol Personal Sci
  8:355–362; Steiger JH, Fouladi RT (1997) (noncentrality intervals); Hedges LV (1981) J Educ Stat 6:107–128 (J);
  Bonett DG (2008) Psychol Methods 13:99–109 (SE of d_av); Goulet-Pelletier JC, Cousineau D (2018) Quant Methods
  Psychol 14:242–265 (the "goulet" interval).
- Code under BSD-3: statsmodels `ttost_ind`, `ttost_paired`, `TOSTOneSample`-style functions (Welch/pooled TOST
  p-values, equal to TOSTER's for symmetric bounds); SciPy `theilslopes` (Theil-Sen, not PB). The existing
  rStats.js `cohensD`/`hedgesG` (`src/htest/effectSize.ts`) already compute exact noncentral-t limits and J. Not
  permissive (do not port): pingouin (GPL-3), the R `deming` package (LGPL), mcr, psych, TOSTER, BlandAltmanLeh
  (GPL).

## Decisions for the user

1. **Bland-Altman API.** Proposal `blandAltman(x, y, { two, mode, confLevel, ciMethod })` returning `{ means,
   diffs, n, meanDiff, lowerLimit, upperLimit, criticalDiff, meanDiffConfInt, lowerLimitConfInt,
   upperLimitConfInt, confLevel, two, warnings }` (camelCase of BlandAltmanLeh's fields, `basedOn` → `n`).
   Alternatively mirror the package's names (`lines`, `CI.lines`). Recommendation: the first; `mode` kept (or a
   boolean `reverse`). Missing pairs dropped as the package (with its warning text when fewer than 2 remain?
   Recommendation: fewer than 2 pairs is an Error, design rule 1).
2. **The interval of the limits.** (a) BlandAltmanLeh's `3s²/n` only; (b) also `ciMethod: "exact"` (Carkeet,
   noncentral t; fixture field `exact`) and perhaps `"approx"` (Bland-Altman 1999); (c) exact as default.
   Recommendation (b), default as the package.
3. **Regression-based and repeated-measures limits**: no reference implementation in the image. (a) Leave out;
   (b) add SimplyAgree to the image and specify them later. Recommendation (a) now, (b) when wanted.
4. **One-sided Bland-Altman limits**: the package has none. Recommendation: none.
5. **mcreg API.** (a) one function `mcreg(x, y, { methodReg, methodCi, methodBootstrapCi, errorRatio, alpha,
   slopeMeasure, nsamples, nnested, rngSeed, iterMax, threshold, naRm, nBins })` returning `{ intercept: {
   estimate, se, confInt }, slope: {...}, xmean, weights?, jackknife?: { intercept[], slope[] }, bootstrap?: {
   intercept[], slope[], ... }, warnings }`; (b) separate `demingRegression` and `passingBablok` functions; (c)
   both. Recommendation (a), with `alpha` (mcr's) rather than confLevel, or confLevel = 1 − alpha for consistency
   with the rest of rStats.js (your choice).
6. **Scope of regression methods**: Deming, WDeming, PaBa (exact; limit n by the 2^24 values rule: n(n − 1)/2 ≤
   2^24, n ≤ 5793), PaBaLarge (cheap, deterministic, but an approximation that exists for speed). LinReg/WLinReg
   (ordinary and 1/x² weighted least squares), PBequi, TS: out (PBequi needs robslopes' algorithm).
   Recommendation: Deming, WDeming, PaBa; PaBaLarge only if users compare with mcr's large-data output.
7. **Interval methods and the default**: analytical, jackknife, bootstrap (quantile, Student, BCa, tBoot) and
   nested bootstrap. mcr's default (bootstrap quantile, 999, random) or analytical as rStats.js's default.
   Recommendation: all methods; default `methodCi: "analytical"` for Deming and PaBa (deterministic), documented as
   a difference from mcr's default; WDeming then needs an explicit methodCi (or default jackknife for WDeming).
8. **Bootstrap reproducibility**: follow R's stream (`sample(1:n, n, TRUE)` per resample, nested draws
   interleaved; `rngSeed` = R's `set.seed(seed, kind = "Mersenne-Twister")`) — the fixture has the resampled
   coefficients `B0`, `B1` to check the stream. Recommendation: yes (design rule 5); `rngSeed` as an option and the
   global stream otherwise. Note: the fixtures were made on arm64 R (sample() uses only unif_rand, so x86_64 should
   give the same; regenerate on the amd64 image once it has mcr if you want certainty).
9. **PaBa arithmetic**: reproduce `tan(atan(dy/dx))` for odd positions (R's bits where libm agrees) or return dy/dx
   (exact; differs from R by a few ulp, e.g. 1 instead of 0.99999999999999989). Recommendation: dy/dx for odd
   positions, `tan((θL + θR)/2)` for the radian mean; tests with relative tolerance 1e-14; note in
   differences-from-r. Keep the 1e-12 tie rule (it is part of the method as mcr defines it), but apply it to scaled
   data so that it does not overflow.
10. **WDeming convergence**: (a) reproduce mcr's stopping rule (absolute threshold, iterMax, the warning text);
    (b) iterate to the fixed point (reference `converged`). Recommendation (a) with mcr's defaults (they are
    arguments the user sees), tests against R with tolerance ~1e-12 and against `reference` loosely; or (b) if you
    prefer rule 2 (then threshold/iterMax only as safety limits).
11. **Undefined PaBa interval** (small n): ±Inf for all four limits as mcr (a), or NaN with a warning, or an Error.
    Recommendation (a) plus a warning saying the interval is undefined (mcr gives none).
12. **Linearity (CUSUM) test**: (a) as mcr (statistic only); (b) also the Kolmogorov-Smirnov decision/p-value of
    Passing and Bablok (needs the exact form from the 1983 paper). Recommendation (a) now, as a field `cusum: {
    nPos, nNeg, maxCusum }` of PaBa results.
13. **mcr's input restrictions**: PaBa refuses negative values, WDeming non-positive values (the latter is needed
    by the weights; the former is mcr's choice). Recommendation: keep both errors (comparability), with rStats.js's
    own messages; and `length(x) > 2`, constant x or y → Error.
14. **psych ICC: new function or an extension of `icc`.** (a) new `ICC(x, { alpha | confLevel, lmer })` returning
    the six rows `{ type, ICC, F, df1, df2, pValue, lower, upper }` plus `{ MSB, MSJ, MSE, MSW, n, k }`; (b) an option
    of `icc` (`all: true`); (c) a differently named function (`iccShroutFleiss`). R's name `ICC` next to `icc`
    differs only in case (allowed in JavaScript, but confusing; file names are not affected). Recommendation (a)
    with name `ICC` as psych, or (c) if you dislike the case pair.
15. **ICC estimation path**: psych's default lmer = TRUE means REML (negative components truncated at 0); lmer =
    FALSE means ANOVA (negative coefficients possible). Recommendation: complete data only; option `lmer` with
    psych's default true; compute both exactly (ANOVA formulas; on the boundary the closed-form REML of the reduced
    one-way model — fixture refKind `reml`), so results differ from R's by its optimiser error (record in
    differences-from-r). Missing ratings: Error for now (REML with missing cells would need the `mixed` area's lmer,
    which stays out of the root export).
16. **ICC2k interval**: reproduce psych in the new function (yes, recommended) and keep irr's in `icc`; document the
    difference.
17. **ICC degenerate data**: all ratings equal → Error; MSE = 0 (perfect consistency) → F = Inf, p = 0, coefficients
    1, bounds 1 (where defined)? Recommendation as stated; n < 2 or k < 2 → Error.
18. **t_TOST: new function or extension of `tost`.** (a) new `tTOST(x, y?, { eqb, lowEqbound, highEqbound,
    hypothesis, paired, varEqual, alpha, mu, eqboundType, biasCorrection, rmCorrection, glass, smdCi })` returning
    `{ tTest: {t, se, df, pValue}, lower: {...}, upper: {...}, pValue (p_TOST), bounds: { raw, smd }, raw: {
    estimate, se, confInt }, smd: { label, estimate, se, confInt, df, J }, confLevel, method, hypothesis, warnings
    }`, `tost` unchanged; (b) extend `tost` with these options. Recommendation (a): tost stays the equivalence-package
    clone.
19. **SMD scope**: nct (exact roots, as cohensD), t, z, goulet; Glass; rm; bias correction. Recommendation: all (each
    is a few lines given cohensD's machinery); nct limits as true roots (rule 2, reference `nct`).
20. **TOSTER's inconsistencies**: one-sample Raw interval with mu ≠ 0 (interval of the mean), one-sample t/z SMD
    limits at 1 − α, paired SMD ignoring mu. Recommendation: fix the first two (interval of mean − mu; 1 − 2α) as
    documented differences; keep the third (the SMD of the raw difference) and document it.
21. **TOSTER's messages**: rStats.js has warnings only. Recommendation: the SMD-bounds note and the MET note as
    warnings (they warn about the result); "Equivalence interval does not include zero." as a warning too, or
    dropped. Decision sentences: not reproduced.
22. **Other TOSTER functions**: `tsum_TOST` (summary statistics) — recommended (cheap); `log_TOST` — optional;
    `wilcox_TOST`, `boot_t_TOST`, power functions — later (power belongs to ROADMAP item 4).
23. **alpha range of tTOST**: TOSTER accepts α = 0.5 (a zero-width interval) and fails for α > 0.5 with t.test's
    message. Recommendation: α in (0, 0.5) as `tost`, RangeError otherwise.

## rStats.js's choices
Decided by the user on 2026-11-09. Binding; they override the recommendations above where they differ.

- Decisions 1–4: `blandAltman(x, y, { two, mode, confLevel, ciMethod })` with the camelCase fields of decision 1;
  fewer than 2 pairs is an Error; `ciMethod` "package" (default, BlandAltmanLeh's 3s²/n) and "exact" (Carkeet);
  regression-based and repeated-measures limits left out for now; no one-sided limits.
- Decisions 5–13: one function `mcreg(x, y, options)` as decision 5 (option names camelCase; `confLevel` = 1 − alpha
  for consistency with rStats.js); methods Deming, WDeming, PaBa (n(n − 1)/2 ≤ 2^24), no PaBaLarge, LinReg, PBequi;
  all interval methods; default `methodCi: "analytical"` for Deming and PaBa and "jackknife" for WDeming
  (documented difference from mcr's random default); bootstrap reproduces R's stream with an `rngSeed` option and the
  global stream otherwise; PaBa odd positions as dy/dx and the even mean as tan((θL + θR)/2), 1e-12 tie rule on
  scaled data (documented); WDeming with mcr's stopping rule and defaults; undefined PaBa interval ±Inf plus a
  warning; CUSUM statistic only as `cusum: { nPos, nNeg, maxCusum }`; mcr's input restrictions kept with rStats.js's
  own messages, n ≤ 2 or constant x or y an Error.
- Decisions 14–17: a new function `ICC(x, options)` (psych's name, next to the irr-based `icc`) returning the six
  rows and the mean squares; complete data only (missing ratings an Error); option `lmer` with psych's default true,
  both paths computed exactly (ANOVA formulas; REML closed form on the boundary), differences from R's optimiser
  documented; psych's ICC2k interval in `ICC`, irr's kept in `icc`, documented; degenerate data as decision 17.
- Decisions 18–23: new `tTOST` and `tsumTOST` (summary statistics); `tost` unchanged; all SMD interval methods with
  nct limits as true roots; fix TOSTER's first two inconsistencies (one-sample raw interval of mean − mu; one-sample
  t/z SMD limits at 1 − 2α) and keep and document the third; TOSTER's notes become warnings ("Equivalence interval
  does not include zero." included), decision sentences not reproduced; no log_TOST, wilcox_TOST, boot_t_TOST or
  power functions now; α in (0, 0.5), RangeError otherwise.
- Addendum (2026-11-09, user): `mu` in tTOST/tsumTOST is applied consistently as Δ − mu: the bound tests compare
  Δ − mu with [low, high], the raw estimate and interval and the SMD are those of Δ − mu for one, two and paired
  samples (this supersedes decision 20's partial fixes and TOSTER's Δ + mu in the two-sample SMD). With mu = 0 the
  results equal TOSTER's. Documented in docs/differences-from-r.md.

## 1.35.0: the rest of mcr's methods (LinReg, WLinReg, PaBaLarge, PBequi, TS)

Written from mcr's help pages (`mcreg`, `mc.linreg`, `mc.wlinreg`, `mc.PBequi`, `mc.paba.LargeData`, printed as
text) and its output only: no R or package code was read for this section (the clean-room rule of 2026-11-09). The
experiments and the candidates tried are in `experiments/feat135-diag2-log.md` (`feat135-diag2-mcr1.R`,
`mcr2.R`); the fixture is `mcreg2` (`oracle/mcreg2.R`, 159 cases, x86_64 R). mcr and TOSTER were added to the
packages the experiments may load (`scripts/r-experiment-check.mjs`) on 2026-12-03 while the owner was away, as
recommended (the owner's confirmation pending).

### 2.8 What the output shows

- **LinReg**: least squares of y on x. SE of the slope `s/sqrt(Sxx)`, of the intercept `s sqrt(1/n + x̄²/Sxx)` with
  `s² = RSS/(n − 2)`; the analytical interval is `b ± qt(1 − α/2, n − 2) se`; `xmean` = mean of x (matched to 1e-16).
- **WLinReg**: the same with the weights `1/x²` (`@weight` shows them): weighted means, `Sxx = Σw(x − x̄w)²`, `s² =
  Σw r²/(n − 2)`, se(b0) `s sqrt(1/Σw + x̄w²/Sxx)`; `xmean` = the weighted mean of x. A 0 in x **or y** is the error
  `Weighted linear regression for zero values is not available.`; negative values are accepted.
- Both: a resample with constant x gives the warning `Resampling LinReg regression: all x coordinates in subsample
  identical - regression coefficients undetermined!` (`WLinReg` likewise) and is dropped (its slope is 0/0). The
  resamples' `sigmaB0/1` are their analytical standard errors, `glob.sigma` the global ones; tBoot works without
  nesting, as for Deming.
- **PaBaLarge**: as section 2.5. Where the PaBa rule leaves an end undefined, mcr returns limits that are not
  meaningful (n = 4: slope limits [−0.566, −0.340] around a slope of 0.991; n = 3: all ∓Inf).
- **PBequi**: the slope is `sign(τ) median|dy/dx|` (τ Kendall's correlation; a pair tied in x and not in y counts as
  an infinite |slope|, a repeated point is left out; matched on ties, repeated points, a negative correlation, τ = 0
  and the leave-one-out fits of the jackknife); an even count takes `tan` of the mean angle (or the mean, "tangent").
  The intercept is `median(y − b x)`. The 1e-12 tie rule of PaBa is not visible (the `near` case with x = 1 and 1 +
  1e-13 matches exact differences).
- **TS**: the median of `dy/dx` over the pairs not tied in x (leave-one-out fits show that the vertical pairs are not
  counted), the same even rule and intercept.
- **The analytical interval of PBequi and TS** is `b ± qt(1 − α/2, n − 2) SE` with SEs from Dufey (2020) (`mc.PBequi`
  lists `sez` "variance of intercept for fixed slope", `vartau`, `covtx`, `x0` "center of gravity", `taui`). The
  slope's half width came out as half the difference of two order statistics of the slopes (positions 9 and 35 of 45
  in one case); the rest was worked out in 1.35.0 (mcrfix, below) from the paper (open access after all) and an
  outside reader's account. `xmean` is the point of least variance x_w.
- PBequi and TS fail inside mcr with 2 points left (`Mat::operator(): index out of bounds`: the jackknife of 3 points)
  and with a degenerate resample (`missing value where TRUE/FALSE needed`); tBoot without nesting fails (`missing
  values and NaN's not allowed`).

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **Scope**: all five methods in `mcreg` (`methodReg` "LinReg", "WLinReg", "PaBaLarge", "PBequi", "TS"; option
   `nBins` = mcr's `NBins`, default 1e6, at most 1e8). Recommended and done.
2. **PBequi and TS analytical interval**: superseded by the mcrfix section below (choices mcrfix 1-8): the interval
   is offered and is the default. (First decision, diag2: (a) leave it out and default to the jackknife, as the
   formulas could not be checked then.)
3. **PaBaLarge where the interval is not defined**: −Infinity and Infinity for all four limits with the warning of
   PaBa (mcr: arbitrary values). Recommended for consistency with PaBa.
4. **WLinReg and zeros**: keep mcr's error for a 0 in x or y (y = 0 is harmless for the weights, but kept for
   comparability). Negative values accepted as mcr.
5. **Memory of PaBaLarge**: counts in nBins + 1 classes (nBins ≤ 2^24) or the sorted classes of the slopes (larger
   nBins); without the PaBa limit of 5793 points in the first case. The fits' total of 2^27 slopes still applies.
6. **PBequi, TS and the 1e-12 tie rule**: exact differences (as mcr's output shows). Their data are scaled by one
   power of 2 (the angles' mean is not equivariant under separate scaling); least squares scales x and y separately.
7. **Fields mcr has and rStats.js not**: WLinReg's `@weight` (1/x², not returned). PBequi/TS's `xmean` (x_w) and the
   resamples' analytical SEs are returned since mcrfix (choice mcrfix 6).

### 1.35.0 (mcrfix): mcr's analytical intervals of PBequi and TS

Written from Dufey F (2020), Derivation of Passing-Bablok regression from Kendall's tau, Int J Biostat 16(2):20190157
(open access, CC BY 4.0; sections 3 and 4), an outside reader's account of mcr 1.3.3.1's steps in words and formulas
(`experiments/papers135-chatgpt-answer.md`, item 1), mcr's help and its output only (no R or package code). The
experiments in order are `experiments/feat135-mcrfix-log.md` (`feat135-mcrfix1.R` to `mcrfix3.R`); the fixture is
`mcregEqui` (`oracle/mcregequi.R`, 100 cases, x86_64 R), and mcreg2's PBequi/TS analytical, bootstrap and nested cases
are compared as well.

What the output shows (U = y + m̂x and V = y − m̂x for PBequi, U = x for TS, a_ij = sign(ΔU) sign(ΔV), t_i = Σ_j a_ij,
N = n(n − 1)/2, q = qt(0.975, n − 2), z₀ = 1.4):

- The SEs do not depend on alpha: mcr computes them at 0.05 and uses alpha only in `b ± qt(1 − α/2, n − 2) SE`.
- **Slope**: Var τ = max(1e-5, (4Σt_i² − 2n(n − 1))/(n(n − 1)(n − 2)(n − 3))) at m̂ (Cliff and Charlin's estimate at
  τ = 0); C = q sqrt(Var τ) N; SE = (s_(kU) − s_(kL))/(2q) with s the sorted slopes (TS: dy/dx without the pairs tied in
  x; PBequi: |dy/dx|, a vertical pair and a pair of repeated points as Inf), kL/U = round((M ∓ C)/2) clamped to
  [1, M]. n = 3: Var τ = Inf, so the first and the last slope.
- **Intercept**: σ_b = (r_(jU) − r_(jL))/(2z₀), r the sorted residuals, jL/U = round((n + 1)/2 ∓ z₀√n/2);
  x0 = −[b(m̂ + z₀σ_m) − b(m̂ − z₀σ_m)]/(2z₀σ_m) with b(m) = median(y − mx); ρ = cov/(√n σ_τ), cov = 2[C(n₊,2)τ₊ −
  C(n₋,2)τ₋]/N, τ± Kendall's τ_b of (U, V) among the points with positive (negative) residuals, residuals tied with the
  median's in neither group, a pair at slope m̂ a tie in V with a = 0; ρ negated for PBequi with m̂ < 0 (mcr works on
  −x); **x_w = x0 − (σ_b/σ_m)ρ = @xmean** (checked by shifting x: SE(b)² = A + σ_m²(x_w + c)², A = σ_b²(1 − ρ²), ρ not
  clipped) and SE(b) = sqrt(max(0, σ_b²(1 − ρ²) + σ_m² x_w²)).
- Where both ends of the slope's interval are one slope (n = 4, 5, an exact line): slope SE 0, interval [m̂, m̂],
  intercept SE NaN (x0 is 0/0). An end at a vertical pair: mcr takes tan(π/2) = 1.6e16 as the slope (SE ~1e12).
  τ_b of a group whose residuals are all tied: NaN (intercept SE NaN). A group of fewer than 2 points adds 0.
- Ties: in data whose ties are exact in binary (eighths) the rules above hold. In decimals mcr's arithmetic sees
  some exact ties and not others (one of two points at the median residual classed negative; three points on one
  line); a pair at slope m̂ where m̂ is the tan of a mean angle (an even count) is not tied (tan(atan(1)) = 1 − 2⁻⁵³).
- TS with ties in x: a pair tied in x fits a = +1 (concordant) in most cases (the slope of s10, xtie_up/down, two
  pairs; ρ of s10, s20, s31, ties8) and a = 0 in others (the slope of s20; ρ of the one-pair designs); no single rule.
- Resamples (bootstrap): PBequi's slope SEs agree in 97 of 99 resamples with repeated points counted as vertical in
  the positions, the intercept's in 46; TS's in few. Nested bootstrap-t uses the global analytical SEs (agrees).
- **mcr's quasilinear TS** (methodlarge = TRUE) misses the median when the slopes are in the thousands (y × 1000:
  1147.116 instead of 1158.043 = methodlarge = FALSE; r50 with x/64, y × 64 likewise): a new finding (r-bug).
- methodlarge = FALSE gives other SEs (not order statistics; up to 10%): not pursued.

### Choices (mcrfix, 1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **Offer the analytical interval for PBequi and TS** (both coefficients) as mcr computes it, and make it the default
   `methodCi` (as for the other methods with one). Alternatives: slope only (the intercept's depends on the least
   documented steps), or keep the jackknife default. Recommended and done: both reproduce mcr exactly where the ties
   are unambiguous (41 of the 100 fixture cases to 1e-15, 18 more where mcr's SE is 0 or NaN, and all of mcreg2's),
   and one interval method for all methods but weighted Deming is easier to explain.
2. **SEs independent of `confLevel`** (mcr's fixed 0.05 inside, z₀ = 1.4): kept as mcr (an SE is a property of the
   estimator; only the limits use the level).
3. **Undefined parts** (slope SE 0 or an end at a vertical pair, intercept τ_b undefined): SE NaN and the limits
   −Infinity, Infinity with a warning, as for Passing-Bablok (mcr: SE 0 and a zero-width interval, or 1e12, or NaN).
4. **Ties**: exact semantics (a pair whose slope is the estimate, within a relative 1e-12 where the estimate is one of
   the slopes; exact where it is a tan of a mean angle), repeated points vertical in PBequi's positions. mcr's results
   on decimal data with many ties are rounding-dependent and are not imitated.
5. **TS with ties in x**: count such pairs as concordant (a = +1; mcr's behaviour in most cases tried). Alternative:
   Kendall's 0 (the paper's sign), which agrees with mcr less often and drives Var τ to its floor in small data.
   Recommended +1; the remaining differences are documented.
6. **Fields**: `xmean` = x_w for PBequi/TS whatever `methodCi`; the bootstrap's `sigmaIntercept`/`sigmaSlope` = the
   resamples' analytical SEs and `globalSigma` the global ones (mcr's @sigmaB0/1, @glob.sigma).
7. **Bootstrap-t**: with nested resamples (as mcr, using the global analytical SEs); without nesting refused (mcr
   computes it, but its resamples' SEs with repeated points are not reproducible).
8. **mcr's quasilinear TS error**: rStats.js keeps the median (mcr's methodlarge = FALSE); to be reported (差異 DB).

## 4.6 (1.35.0) TOSTER's log_TOST, wilcox_TOST and boot_t_TOST

Written from TOSTER's help pages (`log_TOST`, `wilcox_TOST`, `boot_t_TOST`, `boot_log_TOST`, `ses_calc`, `rbs`) and
its output only (no R or package code; for boot_t_TOST also the text of the vignette "robustTOST", diag3, and the
steps described in words by an outside reader of the source, checked against the output). Fixtures `tosterExtra`
(`oracle/tosterextra.R`, 50 cases) and `bootTTOST` (`oracle/boottost.R`); experiments `feat135-diag2-toster1.R` to
`toster4.R`, `feat135-diag3-boot1.R`, and experiments/feat135-boottost-log.md.

### What the output shows

- **log_TOST**: t_TOST of log(x) and log(y) with the bounds log(low), log(high); `eqb` of one value e gives (min(e,
  1/e), max(e, 1/e)), of two values their order; e = 1 is accepted (both bounds 1), e ≤ 0 is the error `Equivalence
  bounds must be a positive value`. The "t-test" row tests log(`null`): t = (d − log null)/se; the bound tests, the
  estimate and the 1 − 2α interval do not depend on `null`. effsize rows "log(Means Ratio)" (estimate, SE, interval)
  and "Means Ratio" (exp of the estimate and interval, SE NA). method "Log-transformed " + t.test's. Notes:
  `Equivalence interval does not include 1.` and the MET note. One sample: the error `One sample tests not supported
  at this time.`; a negative value: `Negative values detected. Values must be on ratio scale (true zero).`; a 0 or an
  NA: `missing value where TRUE/FALSE needed` (TOSTER fails).
- **wilcox_TOST**: three `wilcox.test` calls with the normal approximation and continuity correction even without
  ties (method "... with continuity correction"): two-sided at `mu`, "greater" at low, "less" at high (EQU; MET
  reversed). The bounds are **not** shifted by `mu`. effsize: the Hodges-Lehmann estimate and 1 − 2α interval of
  wilcox.test (label "Median of Differences" for two or paired samples, "pseudomedian" for one), not minus `mu`;
  then the SES: rb (label "Rank-Biserial Correlation"), "odds" ("WMW Odds"), "cstat" ("Concordance"); "logodds"
  fails (`'row.names' should specify one of the variables`). Two samples: rb = 2W/(n1 n2) − 1 with W the statistic of
  x − mu against y; interval tanh(atanh(rb) ∓ z_{1−α} sqrt((n1 + n2 + 1)/(3 n1 n2))). Signed ranks: rb is
  (T+ − T−)/(n(n + 1)/2) of **y − x − mu** (paired) or of **−x** (one sample: `mu` ignored), with the mid-ranks of the
  absolute differences among all n including zeros (a zero takes a rank and counts for neither sum); interval with
  the SE sqrt(n(n + 1)(2n + 1)/6)/(n(n + 1)/2). cstat = (rb + 1)/2, odds = c/(1 − c). Matched on 50 cases.
- **boot_t_TOST** (implemented as `bootTTOST`; fixture `bootTTOST`, `oracle/boottost.R`; experiments/feat135-boottost-log.md).
  The steps were described in words by an outside reader of TOSTER's source (experiments/feat135-boottost-chatgpt-answer.md;
  the implementer read no code) and each was taken only after R's output agreed. The resamples are, per call,
  `matrix(sample(x, n1 R, TRUE), nrow = R)` then the same for y (two samples), the same for x alone (one sample), and
  n draws of the pairs per replicate (paired); `boot$raw` are the replicates' d* − mu, the Raw SE is `sd(boot$raw)`,
  `boot$SMD` the resamples' standardised differences as t_TOST's with the SE of its `"z"` interval (of d* + mu, as
  t_TOST). The TOST table's t, SE and df are t_TOST's. The p-values count the statistic T* against the observed t:
  lower #(T* > tL)/R, upper #(T* < tU)/R (MET reversed), two-sided 2 min(#(T* ≤ t0), #(T* > t0))/R, denominator R, the
  bounds not moved by mu, with **T* = (x̄c* − ȳc*)/sqrt(Σ(x* − x̄c*)²/((nx − 1)nx) + Σ(y* − ȳc*)²/((ny − 1)ny))**, x̄c* =
  x̄* − x̄ + z̄ (z̄ the mean of both samples): the variance of each resample about its mean moved to the null, not about
  its own mean (with var.equal the pooled form of these variances: the answer says Welch's, R disagrees at n 30 and
  25). One sample and pairs: T* = M*/sqrt(Σ(z* − M*)²/((n − 1)n)), M* =
  z̄* − z̄ (the answer's one-sample paragraph, the resample's own variance, does not match R; its paired form does).
  Intervals at 1 − 2α: "stud" (θ − se q(1 − α), θ − se q(α), q the quantiles of (θ* − θ)/se* interpolated on the
  normal scale, Davison and Hinkley 1997, eq. 5.8, with the extreme order statistic and boot's warning `extreme order
  statistics used as endpoints` where the index floor((R + 1)p) is 0 or R), "basic" (2θ − q(1 − α), 2θ − q(α) of θ*),
  "perc" (type-7 quantiles of θ* at α and 1 − α; the answer did not describe it); boot's warning also where (R + 1)α
  is exactly 1 or R (R = 19 at α 0.05). `glass` and `rm_correction` are ignored (the SMD stays g(av) or g(z), its
  bounds those of g); `eqbound_type = "SMD"` and `bias_correction` work as in t_TOST. The MET note appears whenever the
  bounds of a MET test include 0 (two cases, where t_TOST's condition on the p-values does not hold). NA values are
  dropped. R = 2 and 3 run with the diag2 data; R = 1 and 3 failed with the diag3 data (`'partial' index 0 outside
  bounds`), and a resample with constant data stops t.test.

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **New functions** `logTOST(x, y, options)` and `wilcoxTOST(x, y?, options)` in `/tests` (TOSTER's
   `log_TOST`, `wilcox_TOST`); `tTOST` unchanged. Options in camelCase (`eqb`, `hypothesis`, `paired`, `varEqual`,
   `alpha`, `null`; `lowEqbound`, `highEqbound`, `ses`, `mu`); TOSTER's notes as warnings; alpha in (0, 0.5) (as
   tTOST, decision 23).
2. **logTOST input**: zeros and negative values are RangeErrors (TOSTER fails on zeros with an unrelated message);
   NaN dropped (TOSTER fails); one sample a TypeError (as TOSTER, which has none).
3. **wilcoxTOST and `mu`**: as tTOST's addendum of 2026-11-09 (mu applied consistently): the bound tests at mu + low
   and mu + high, the location estimate and interval minus mu, the SES of x − mu (or x − y − mu). With mu = 0 equal
   to TOSTER. (Alternative: TOSTER's rule, unshifted bounds; not recommended for consistency with tTOST.)
4. **Sign of the signed-rank SES**: positive where x exceeds y (or mu), as TOSTER's two-sample rb and its definition
   of the concordance ("the probability that an observation from group 1 exceeds one from group 2"). TOSTER's
   signed-rank rb is the opposite (of y − x − mu, or of −x). Recommended: rStats.js's convention, documented.
   Zeros keep their rank (as TOSTER).
5. **"logodds"**: offered (the log of the odds and its interval; TOSTER fails).
6. **boot_t_TOST** (first left out: diag2 and diag3; implemented after the outside reader's answer, see above):
   `bootTTOST(x, y?, options)` in `/tests`, the options of tTOST without `smdCi` (`eqb`, `lowEqbound`, `highEqbound`,
   `hypothesis`, `paired`, `varEqual`, `alpha`, `mu`, `eqboundType`, `biasCorrection`, `rmCorrection`, `glass`) and
   `R` (default 1999, as TOSTER's name) and `bootCi` (`"stud"` default, `"basic"`, `"perc"`); the result has the shape
   of tTOST's (the t, SE and df of the t tests with the bootstrap p-values; `raw` and `smd` with the bootstrap SE and
   interval) and `boot` (`raw`, `smd`), `R`, `bootCi`.
7. **The resampled statistic of the p-values**: (a) Efron and Tibshirani's studentized statistic (1993, algorithm 16.2,
   which the vignette cites): each resample moved to the null and divided by its own standard error, T* = (d* − d)/se*,
   with the pooled SE where `varEqual` (the same form as the observed t, and as TOSTER); (b) TOSTER's (above), which is not invariant to
   the location of one sample or of pairs (adding c to the data and the bounds adds n(x̄ + c)²/(n − 1) to every
   resample's variance: with the diag2 data, mean 5.5, bounds 5 and 6, the one-sample lower and upper p-values are 0 for each
   of the oracle's 4 seeds where rStats.js's are 0 to 0.06)
   and depends on the observed difference for two samples; (c) both, with an option. Recommended and done: (a), R's
   error not imitated; TOSTER's statistic kept only as an internal choice of the core function for the tests against R
   (not exported). The resamples, replicates, intervals and t tests are TOSTER's; only the p-values differ.
8. **mu**: as tTOST (decisions 20-23): the bound tests of the difference minus mu, the raw replicates d* − mu (as
   TOSTER), the SMD of d − mu (TOSTER: d + mu). With mu 0 equal to TOSTER apart from Choice 7.
9. **Degenerate resamples**: a statistic of 0/0 (a resample with no spread whose difference equals the observed one)
   is left out of the p-values (the denominator is the number of replicates with a statistic) with a warning; ±Infinity
   (no spread, another difference) is counted; the quantiles of the intervals and the bootstrap SEs use the finite
   replicates (as the answer's description of the normal-score quantile). TOSTER's t test stops on such a resample.
10. **R** from 2 to 2^24 (TOSTER fails at 1 and, for some data, at 3); boot's warning `extreme order statistics used
   as endpoints` as a warning (where R shows it); NaN values dropped (complete pairs) as tTOST and TOSTER; TOSTER's
   notes as warnings, the MET note as TOSTER (whenever the bounds of a MET test include 0).
11. **`glass` and `rmCorrection`**: TOSTER's boot_t_TOST accepts and ignores them. Recommended and done: applied to the
   standardised difference and its replicates as in tTOST (the options exist in tTOST with the same meaning; ignoring
   them silently would mislead). Alternative: refuse them.

## 3.4 (1.35.0) ICC with missing ratings

psych's lmer path with missing ratings (fixture `iccMissing`, `oracle/iccmissing.R`, 12 cases; from psych's and lme4's
output only). psych fits `lmer(values ~ 1 + (1 | id) + (1 | items), na.action = na.omit)` by REML and forms the mean
squares from the components with n = the number of rows of x (a subject with no rating counts: `n.obs` 7 for 6 rated
subjects and an empty row) and the degrees of freedom of complete data. lme4's default fit is not accurate: up to 1e-3
relative from the optimum (case `m4`, four missing ratings: rater variance 5.11697 against 5.12158); refitted with
bobyqa at `rhoend = 1e-14` it is about 1e-7 accurate (the complete case: 2.5555554590756069 for 23/9).

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **Where**: a small REML of the two-component crossed model inside `ICC` in `/tests` (the decision of 2026-11-05 keeps
   the mixed models out of the full bundle; `lmer` is not used). Recommended (a) of the earlier list and done.
2. **Algorithm**: the profiled REML criterion of Bates et al. (2015, eq. 42) in the relative standard deviations θ ≥ 0
   of subjects and raters, the penalised system solved by eliminating the subjects' diagonal block (a (k + 1) × (k +
   1) Cholesky per evaluation), minimised by nlminb from θ = (1, 1) and polished by Newton steps with finite
   differences: about 1e-9 relative in the components (the complete data, whose closed form is known, agree to
   2e-10).
3. **Checks**: the REML criterion at rStats.js's components (by dense algebra in the test) is not above that of the
   tight lme4 fit in all 12 cases; the components agree with it to 1.7e-7 of the total variance (its accuracy); psych's
   six rows to 1.6e-3 (its optimiser).
4. **`lmer: false` with missing ratings**: a RangeError (psych's ANOVA path fails with `missing = TRUE` and gives an
   unbalanced sequential table with the balanced degrees of freedom with `missing = FALSE`, "not a meaningful
   analysis" above).
5. **New field `variances`** (psych's `lme`: subject, rater, residual) on the REML path, complete data included.

## 1.3 (1.35.0) Regression-based and repeated-measures limits of agreement

No R package of the reference image implements them (SimplyAgree, MethComp, blandr are not installed; decision 3).
Implemented from the papers (Bland and Altman 1999, sections 3.2 and 5; Bland and Altman 2007) and checked against the
same formulas evaluated with R's `lm` and `aov` (fixture `loaMore`, `oracle/loamore.R`, 16 cases; 1e-12), with lme4's
REML components of the differences recorded for comparison (equal to the ANOVA ones for balanced data).

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **API**: two new functions in `/tests`: `blandAltmanRegression(x, y, { two, mode })` (the bias line, the line of
   the absolute residuals, the SD line `sqrt(π/2)` times it, the limit lines, and the limits at each pair's mean)
   and `blandAltmanRepeated(x, y, subject, { trueValue, ySubject, two, mode })` (`"varying"`: pairs per occasion;
   `"constant"`: unpaired replicates, `ySubject` for y). `blandAltman` unchanged.
2. **Variance estimator of the repeated design**: the papers' one-way ANOVA (method of moments), not REML (which is
   what lme4 or SimplyAgree's mixed-model limits would give; equal for balanced data with a positive between
   variance). A negative between variance is set to 0 with a warning (the papers' advice).
3. **Mean difference** (`"varying"`): the mean of all pairs (each pair weighted equally), as the papers; the
   `"constant"` design uses the mean of the subjects' differences of means.
4. **No confidence intervals** for the regression-based limits (the 1999 paper gives none). For the repeated design,
   Zou's (2013) MOVER intervals (added later in 1.35.0, from an outside reader's account of the paper checked on its
   examples, `experiments/papers135-chatgpt-answer.md`; the owner chose this on 2026-12-03): with `"constant"` always
   (its estimates are Zou's), with `"varying"` only under the new option `method: "zou"`, whose estimates are Zou's
   (the mean of the subjects' mean differences, var(d̄_i) + (1 − mean(1/m_i)) MSW); the default `"anova"` keeps the
   papers' estimates without intervals. Option `confLevel` (default 0.95); the mean's term uses the normal quantile of
   the level (the paper's examples have 1.96 for both it and the limits' multiple). Fixture loaMore: 22 cases.
5. **`"constant"` without replicates**: allowed; the limits reduce to the ordinary ones of the subjects (a method with
   no replicates contributes 0). `"varying"` without any replicate is an error (no within-subject variance).
