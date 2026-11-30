Round 2 (source read)

### R010: stats::ansari.test — D0242, D0244

- **Source read:** [R-4-6-branch ansari.test.R, lines 35–150](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/ansari.test.R#L35-L150); [R-devel ansari.test.R, lines 35–150](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/ansari.test.R#L35-L150). R 4.6.2 Patched and R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** The exact, tie-free branch is the only branch that constructs the exact confidence-set quantities. The fallback branch for ties does not construct the exact-branch interval object, but later code still consumes it when confidence limits and the estimate are requested. In the no-nonnegative-ratio case, the interval routine returns before creating the scale-grid values, while the estimate calculation still needs those values. Both reported missing-object errors follow from these control-flow paths.
- **Status upstream:** Both problematic paths remain in the 4.6.2 branch and R-devel source. No matching R Bugzilla report or NEWS fix was found in the targeted checks.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
ansari.test(c(1, 2, 2, 3), c(2, 3, 4, 5), conf.int = TRUE)
# R 4.6.2: reported error, object 'cint' not found

ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE)
# R 4.6.2: warning about the unavailable confidence set,
# then error, object 'absigma' not found
```
- **Severity:** medium; small samples with ties and separated samples are ordinary use cases for this test.

### R015: DescTools::JonckheereTerpstraTest — D0262, D0263

- **Source read:** [R/Tests.r, lines 1660–1895](https://github.com/cran/DescTools/blob/master/R/Tests.r#L1660-L1895); [DESCRIPTION, lines 1–10](https://github.com/cran/DescTools/blob/master/DESCRIPTION#L1-L10). DescTools 0.99.60.
- **Verdict:** bug.
- **Mechanism:** The exact branch obtains both tails by summing the permutation probability array, then obtains the opposite tail by subtracting a cumulative sum from 1. The two-sided result is twice the smaller tail, but neither tail is constrained to the probability interval. Floating-point accumulation error in the distribution sum can therefore produce a negative tail or a tail above 1; the two-sided result can consequently be negative or exceed 1. This is a numerical-stability defect, not a legitimate exact p-value convention.
- **Status upstream:** The current 0.99.60 source still has this calculation. The current NEWS checked contains no corresponding correction; no matching issue was found in the CRAN mirror's issue search.
- **Where to report:** Maintainer Andri Signorell, andri@signorell.net (from DESCRIPTION).
- **Minimal reproduction:**
```r
DescTools::JonckheereTerpstraTest(list(g1, g2, g3), exact = TRUE)
# Use the three six-observation groups from D0263 in this issue.
# Reported DescTools 0.99.60 result on R 4.6.2: p = -1.727
# The comparison implementation reports approximately 9.32774042e-7.
```
- **Severity:** high; impossible p-values can silently invalidate downstream inference.

### R016: epiR::epi.2by2 — D0068

- **Source read:** [epi.2by2.R, lines 619–627 and 965–1036](https://github.com/cran/epiR/blob/master/R/epi.2by2.R#L619-L627); [zORscore.R, lines 1–36](https://github.com/cran/epiR/blob/master/R/zORscore.R#L1-L36); [zlimit.R, lines 1–35](https://github.com/cran/epiR/blob/master/R/zlimit.R#L1-L35); [DESCRIPTION, lines 1–8](https://github.com/cran/epiR/blob/master/DESCRIPTION#L1-L8). epiR 3.0.1.
- **Verdict:** bug.
- **Mechanism:** The score-limit search starts at the estimated odds ratio multiplied or divided by 1.1. It then moves in 0.1% increments away from the estimate until the score statistic crosses its chi-square cutoff. For sufficiently large tables, the starting value already lies outside the accepted region, so the first value is returned without locating the score root. The limits are then exactly estimate/1.1 and estimate×1.1, independent of the actual score-root locations.
- **Status upstream:** The current 3.0.1 source still has this initialization and search. The current NEWS includes a separate correction for the limiting case where the search parameter equals 1, not this large-sample behaviour. No matching issue was found in the CRAN mirror.
- **Where to report:** Maintainer Mark Stevenson, mark.stevenson1@unimelb.edu.au.
- **Minimal reproduction:**
```r
epiR::epi.2by2(matrix(c(1000, 2000, 3000, 4000), 2),
               method = "cohort.count")
# Reported OR.strata.score: [0.60606, 0.73333]
# Score-root interval:      [0.60962, 0.72905]
```
- **Severity:** medium; large epidemiological tables are common and the interval can misstate precision.

### R017: Exact::exact.test, Boschloo two-sided square — D0071

- **Source read:** [exact.test.R, lines 1–60](https://github.com/cran/Exact/blob/master/R/exact.test.R#L1-L60); [exact.reject.region.R, lines 1–160](https://github.com/cran/Exact/blob/master/R/exact.reject.region.R#L1-L160); [moreExtreme.R, lines 1–140](https://github.com/cran/Exact/blob/master/R/moreExtreme.R#L1-L140); [DESCRIPTION, lines 1–10](https://github.com/cran/Exact/blob/master/DESCRIPTION#L1-L10). Exact 3.3.
- **Verdict:** bug.
- **Mechanism:** The Boschloo ordering is based on the two-sided Fisher p-value. The rejection-region builder does not evaluate every table independently: it extends parts of a row or column when its odds-ratio-distance heuristic predicts that the remaining tables have the same rejection status. That shortcut is not justified by the Boschloo ordering. It can therefore include tables whose Fisher p-value is 1, as in the reported example. This confirms the substantive defect, although “Barnard's convexity” is too broad a description of the actual shortcut: the relevant issue is the monotonic-boundary assumption used by the region builder.
- **Status upstream:** The current Exact 3.3 source retains the shortcut. No relevant NEWS entry or matching issue was found in the CRAN mirror's tracker search.
- **Where to report:** Maintainer Peter Calhoun, calhoun.peter@gmail.com.
- **Minimal reproduction:**
```r
tab <- matrix(c(20, 40, 9, 16), 2, byrow = TRUE)
Exact::exact.test(tab, method = "boschloo",
                  alternative = "two.sided", tsmethod = "square")
# Reported p-value: 0.785623
# Table-by-table region calculation: 0.785614
# The reported rejection region includes tables with Fisher p-value 1.
```
- **Severity:** low; the discrepancy is small in this example, but the rejection region is not the stated Boschloo region.


Round 2 (source read)

### R018: stats::wilcox.test, conditional exact confidence interval — D0078, D0079

- **Source read:** [R-4-6-branch wilcox.test.R, lines 300–410](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/wilcox.test.R#L300-L410); [R-devel wilcox.test.R, lines 300–410](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/wilcox.test.R#L300-L410); [R NEWS, lines 1015–1021 and 277–282](https://github.com/wch/r-source/blob/trunk/doc/NEWS.Rd#L1015-L1021). R 4.6.2 Patched and R-devel 4.7.0.
- **Verdict:** bug.
- **Mechanism:** In the exact conditional interval calculation, the one-sample/paired lower endpoint is selected using the strict upper tail, rather than the inclusive tail required by the discrete rank-statistic inversion. The endpoint bookkeeping also initializes the achieved tail probability to zero and returns that value when the search reaches the first or last support value without a crossing. This produces an endpoint one Walsh average too high in the reported case and can report achieved coverage 1 when the actual endpoint tail is nonzero. The same endpoint bookkeeping issue affects the two-sample conditional interval.
- **Status upstream:** The feature was introduced in R 4.6.0 (NEWS lines 1015–1017), and the current R-devel source still contains the strict-tail and zero-endpoint bookkeeping. Later NEWS changes to digits.zap and digits.rank do not correct this interval logic. No matching Bugzilla report was found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
x <- c(1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30)
wilcox.test(x, mu = 0.5, conf.int = TRUE)
# Reported R 4.6.2 interval: [1.19, 2.37]
# Reported achieved level: 0.9609375
# Classical interval for these data: [1.165, 2.37]

wilcox.test(c(1, 2, 2, 3), conf.int = TRUE)
# Reported R interval: [1, Inf], achieved level 1

wilcox.test(c(1, 2, 3), c(3, 4, 5), conf.int = TRUE,
            alternative = "greater", conf.level = 0.92)
# Reported R interval: [-4, Inf], achieved level 1
# Exact tail calculation gives achieved level 0.95.
```
- **Severity:** medium; ties and zeros are common reasons for requesting conditional exact inference.

### R019: stats::mcnemar.test, continuity correction — D0081

- **Source read:** [R-4-6-branch mcnemar.test.R, lines 20–60](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/mcnemar.test.R#L20-L60). R 4.6.2 Patched; the implementation is unchanged in the R-devel source inspected.
- **Verdict:** not a bug for the intended integer discordant-pair counts.
- **Mechanism:** The continuity-corrected statistic is ((|b-c|-1)^2/(b+c)). For integer counts, (|b-c|) is an integer, so the corrected difference is either zero or nonnegative. The reported increase occurs only when fractional discordant counts make (0<|b-c|<1). Such values are not ordinary paired-count frequencies, and the conventional McNemar continuity correction does not specify a weighted-fractional extension. The implementation follows the standard integer-count formula.
- **Status upstream:** No fix indicated; no matching R Bugzilla report found. This is not a defect for the test's conventional count-data domain.
- **Where to report:** No bug report recommended. A proposal to define weighted/fractional behaviour would be a separate API/design request at https://bugs.r-project.org/.
- **Minimal reproduction:**
```r
mcnemar.test(matrix(c(1, 0.5, 0.2, 1), 2), correct = TRUE)
# R statistic: 0.7
# Without continuity correction: 0.1285714
# This comparison uses fractional discordant cells b = 0.5, c = 0.2.
```
- **Severity:** low; ordinary integer paired counts do not exhibit the reported anomaly.

### R020: dunn.test step-wise adjustments — D0086

- **Source read:** [multiple_comparisons_adjustment.R, lines 1–120](https://github.com/cran/dunn.test/blob/master/R/multiple_comparisons_adjustment.R#L1-L120); [dunn.test.R, adjustment call and result handling](https://github.com/cran/dunn.test/blob/master/R/dunn.test.R); [DESCRIPTION, lines 1–18](https://github.com/cran/dunn.test/blob/master/DESCRIPTION#L1-L18). dunn.test 1.4.3 (2026-11-20).
- **Verdict:** bug.
- **Mechanism:** The step-wise adjustment code orders the raw p-values, multiplies each by its rank-dependent factor, and returns those products without applying the required monotone envelope. For Holm, the adjusted sequence must be the cumulative maximum of the ordered products; for Hochberg, BH and BY it must use the corresponding cumulative minimum in reverse order. Equal raw p-values therefore need equal adjusted p-values, but the current rank assignment can give members of a tie block different values. Relabelling groups can change which comparison receives which adjusted value.
- **Status upstream:** The current 1.4.3 source still has this calculation. No NEWS file or matching issue was found in the CRAN mirror. The CRAN manual documents the standard step-wise adjusted-p formulas, which the implementation does not fully apply.
- **Where to report:** Maintainer Alexis Dinno, alexis.dinno@pdx.edu.
- **Minimal reproduction:**
```r
dunn.test::dunn.test(x, g, method = "holm")
# Use D0086's tied-comparison data.
# Reported tied raw p-values receive adjusted values 1, 0.828, 0.414.
# Relabelling groups changes which comparison receives each value.
```
- **Severity:** medium; group relabelling can change displayed adjusted p-values and potentially decisions near a threshold.

### R021: stats::glm.fit, IRLS step control — D0087

- **Source read:** [R-devel glm.R, lines 270–350](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/glm.R#L270-L350). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** The iteration halves a step when the proposed deviance is non-finite or the fitted values leave the valid domain. A finite deviance increase is otherwise accepted. Convergence is then assessed using the relative change in deviance, not a requirement that deviance decrease. Thus an increasing sequence can be accepted and, if its relative changes later fall below epsilon, be reported as converged despite a divergent or unusable coefficient vector. The reported path is consistent with this missing safeguard.
- **Status upstream:** The R-devel glm.fit implementation inspected still has no deviance-increase step-halving rule. No matching NEWS fix or Bugzilla report was found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
d <- data.frame(y = c(0, 1, 0, 1), x = 0:3)
glm(y ~ x, data = d, weights = rep(1000, 4),
    family = binomial())
# The D0087 fixture reports deviance 7564 -> 89255 -> 144175,
# coefficients around 1e15, but convergence is reported as TRUE.
# The issue's glm2-style step-halving calculation reaches the finite maximum.
```
- **Severity:** medium; separation and near-separation are routine GLM difficulties, and false convergence is hazardous.


Round 2 (source read)

### R022: stats::gaussian()$aic with zero prior weights — D0101

- **Source read:** [R-4-6-branch family.R, Gaussian family AIC, lines 545–565](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/family.R#L545-L565); [R-4-6-branch glm.R, AIC construction, lines 350–380](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/glm.R#L350-L380); [R-devel glm.R, lines 350–380](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/glm.R#L350-L380); [R NEWS, lines 409–410](https://github.com/wch/r-source/blob/trunk/doc/NEWS.Rd#L409-L410). R 4.6.2 Patched and R-devel 4.7.0.
- **Verdict:** bug in R 4.6.2; fixed in R-devel.
- **Mechanism:** The Gaussian family AIC includes (-\sum_i\log(w_i)) and uses the number of supplied observations. In the 4.6.2 implementation, zero-prior-weight rows are still passed into this calculation, so (log(0)) makes the AIC infinite. R-devel excludes zero-weight rows from the family likelihood calculation, consistent with their zero contribution to the likelihood.
- **Status upstream:** **Already fixed in R-devel.** NEWS explicitly records the correction as PR #16008. The 4.6.2 branch still has the old path.
- **Where to report:** No new report needed; existing report https://bugs.r-project.org/show_bug.cgi?id=16008.
- **Minimal reproduction:**
```r
d <- data.frame(y = c(1, 2, 3, 100), x = 1:4, w = c(1, 1, 1, 0))
fit <- glm(y ~ x, data = d, weights = w, family = gaussian())
AIC(fit)
# R 4.6.2: Inf
# R-devel: finite; the zero-weight row is excluded from the likelihood.
```
- **Severity:** medium; zero weights are a standard way to exclude observations from weighted model fitting.

### R023: stats::residuals.glm(type = "deviance") with zero residual df — D0102

- **Source read:** [R-devel glm.R, residuals.glm, lines 895–930](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/glm.R#L895-L930). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug for the reported non-converged fit.
- **Mechanism:** When residual degrees of freedom are not positive, the method returns a zero vector without consulting the per-observation deviance contributions or the convergence flag. For a non-converged saturated fit with positive residual deviance, this violates the defining relationship that the squared deviance residuals sum to the model deviance. The zero vector hides the nonzero deviance rather than representing its contributions.
- **Status upstream:** The same zero-df branch remains in R-devel. No matching NEWS correction or Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
fit <- glm(y ~ group, data = d, family = binomial())
residuals(fit, type = "deviance")
# D0102 fixture: deviance = 0.34, but every returned residual is 0.
```
- **Severity:** medium; residual diagnostics can silently become misleading for saturated or non-converged GLMs.

### R024: stats::optim(method = "CG"), cgmin — D0106

- **Source read:** [stats wrapper, src/library/stats/src/optim.c, lines 1–190](https://github.com/wch/r-source/blob/trunk/src/library/stats/src/optim.c#L1-L190); [CG implementation, src/appl/optim.c, lines 480–620](https://github.com/wch/r-source/blob/trunk/src/appl/optim.c#L480-L620). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** After the line search accepts a trial point, the routine updates the stored minimum value before computing the quadratic interpolation point. The two objective values used in the interpolation are therefore no longer the values at the start and accepted point. The resulting interpolation step collapses to half the accepted step, rather than the minimum of the intended parabola through the available information. This explains the systematically different path and the poor Rosenbrock result.
- **Status upstream:** The same ordering remains in the R-devel CG implementation. No matching NEWS fix or Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
optim(c(-1.2, 1),
      function(z) 100 * (z[2] - z[1]^2)^2 + (1 - z[1])^2,
      method = "CG", control = list(maxit = 100))
# D0106 fixture: R objective about 3.1 after 100 iterations.
# Comparator implementation: about 5.3e-8.
```
- **Severity:** medium; CG is a public optimization method and standard test objectives can expose the defect.

### R025: nortest::pearson.test — D0134

- **Source read:** [pearson.test.R, lines 1–26](https://github.com/cran/nortest/blob/master/R/pearson.test.R#L1-L26); [DESCRIPTION, lines 1–18](https://github.com/cran/nortest/blob/master/DESCRIPTION#L1-L18). nortest 1.0-4.
- **Verdict:** bug.
- **Mechanism:** The class index is calculated as (lfloor 1+kPhi(z)floor). If the normal CDF rounds to exactly 1, the index becomes (k+1). The subsequent tabulation is limited to (k) classes and discards that observation. The observed counts therefore sum to less than the sample size, and the chi-square statistic is wrong.
- **Status upstream:** The current 1.0-4 source retains this path. No NEWS file or matching issue was found in the CRAN mirror.
- **Where to report:** Maintainer Uwe Ligges, ligges@statistik.tu-dortmund.de.
- **Minimal reproduction:**
```r
nortest::pearson.test(c(rep(0, 99), 1e6))
# Reported R statistic: about 1176.13
# Count-preserving calculation: about 1174.26
```
- **Severity:** low; it requires an extreme outlier, but every observation must be assigned to a class.


Round 2 (source read)

### R026: psych::fa (minres), smc and alpha — D0135, D0136

- **Source read:** [fa.R, lines 180–350](https://github.com/cran/psych/blob/master/R/fa.R#L180-L350); [smc.R, lines 35–95](https://github.com/cran/psych/blob/master/R/smc.R#L35-L95); [Pinv.R, lines 1–8](https://github.com/cran/psych/blob/master/R/Pinv.R#L1-L8); [alpha.R, lines 145–170](https://github.com/cran/psych/blob/master/R/alpha.R#L145-L170); [DESCRIPTION, lines 1–8](https://github.com/cran/psych/blob/master/DESCRIPTION#L1-L8). psych 2.6.9.
- **D0135 verdict:** undecided.
- **D0135 mechanism:** The source confirms that the minres objective is formed from off-diagonal residuals and that L-BFGS-B receives a separately supplied analytic gradient. The gradient expression is not transparently the derivative of the objective as written. However, the eigenvector/eigenvalue dependence of the fitted low-rank model means that simply observing diagonal terms in the gradient is not, by itself, a proof that the gradient is mathematically wrong. I have not completed an independent derivative derivation for the constrained boundary case. The reported objective gap is concerning, but a bug verdict would overstate what this source inspection establishes.
- **D0135 status / where to report:** No matching issue or NEWS fix found in the targeted checks. If an independent gradient derivation confirms the mismatch, report to psych maintainer William Revelle, revelle@northwestern.edu.
- **D0135 reproduction:**
```r
psych::fa(R, nfactors = 1, fm = "minres", SMC = TRUE)
# R is the Heywood-case correlation matrix in D0135.
# The reported fits stop at uniqueness 0.005 with objective
# 0.5%–3.4% above the lower attainable value.
```
- **D0135 severity:** medium; Heywood cases occur in practical factor-analysis work, but the mathematical gradient claim still needs proof.

- **D0136 verdict:** bug.
- **D0136 mechanism:** The squared multiple correlations are obtained from the diagonal of a Moore–Penrose inverse and then clipped to [0,1]. For a singular correlation matrix with duplicated items, this generalized-inverse quantity is not the regression R-squared of one item on the others. Two identical items are perfectly predictable from each other, so their SMCs are 1; the current pseudoinverse calculation gives 0. alpha then uses these SMCs for G6, propagating the error into the reported reliability coefficient.
- **D0136 status upstream:** The 2.6.9 source still uses this pseudoinverse-and-clamp path. No matching psych NEWS entry or issue was found in the targeted checks.
- **Where to report:** Maintainer William Revelle, revelle@northwestern.edu.
- **D0136 reproduction:**
```r
psych::alpha(cbind(a = x, b = x))
# x is any non-constant numeric vector.
# Reported G6(smc): 0.5
# Regression-based SMC for each duplicate item: 1
```
- **D0136 severity:** low-to-medium; it requires singular or rank-deficient item correlations, but these arise with duplicate items and small samples.

### R027: stats::qbinom(log.p = TRUE) — D0192

- **Source read:** [R-4-6-branch qbinom.c, lines 35–88](https://github.com/wch/r-source/blob/R-4-6-branch/src/nmath/qbinom.c#L35-L88); [R-4-6-branch qDiscrete_search.h, lines 30–220](https://github.com/wch/r-source/blob/R-4-6-branch/src/nmath/qDiscrete_search.h#L30-L220); corresponding [R-devel qbinom.c](https://github.com/wch/r-source/blob/trunk/src/nmath/qbinom.c). R 4.6.2 Patched and R-devel 4.7.0.
- **Verdict:** undecided.
- **Mechanism:** The quantile routine uses a Cornish–Fisher starting approximation, bounds that starting value to the binomial support, and then searches against the log-CDF. The search itself uses log probabilities rather than exponentiating the requested probability. I cannot derive the reported result 37 from the inspected path: for the stated parameters, (log F(0)\approx-1005>-10^{10}), so the generalized-inverse definition requires 0. I have not run R 4.6.2 to resolve whether an intermediate numerical path bypasses the apparent lower-bound search.
- **Status upstream:** R NEWS records a general qbinom extreme-inversion correction as PR #18711 (NEWS lines 2934–2936), but that does not establish that D0192 is fixed. The same discrete-search implementation is present in the 4.6.2 branch and R-devel. No exact matching report was confirmed.
- **Where to report:** Do not file until the exact call is reproduced on R 4.6.2 and R-devel. If reproduced, https://bugs.r-project.org/.
- **Minimal reproduction:**
```r
qbinom(-1e10, size = 1e5, prob = 0.01, log.p = TRUE)
# Reported R 4.6.2: 37
# Required quantile: 0, since log(F(0)) is about -1005.
```
- **Severity:** low; it concerns an extreme log probability, but log.p is specifically intended for such inputs.

### R028: stats::qhyper near p = 1 — D0220

- **Source read:** [qhyper.c, lines 25–85](https://github.com/wch/r-source/blob/trunk/src/nmath/qhyper.c#L25-L85). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** The quantile is found by accumulating the lower-tail probability from the lower support endpoint using ordinary floating-point addition. Near probability 1, the cumulative sum can lose the remaining tail distinction and fail to cross the requested probability before the search reaches the upper support endpoint. This is consistent with returning the maximum support value 5000 when the quantile is about 617.
- **Status upstream:** The current R-devel source still uses this cumulative-sum search. No matching NEWS correction or Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
qhyper(1 - 1e-15, m = 1e4, n = 1e5, k = 5000)
# Reported R result: 5000
# Quantile by the defining CDF inequality: about 617
```
- **Severity:** low; it requires a probability extremely close to 1, but discrete quantiles should retain upper-tail accuracy.

### R029: base::besselY, large argument and negative fractional order — D0231

- **Source read:** [Bessel.R, line 29](https://github.com/wch/r-source/blob/trunk/src/library/base/R/Bessel.R#L29); [bessel_y.c, lines 180–520](https://github.com/wch/r-source/blob/trunk/src/nmath/bessel_y.c#L180-L520). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** undecided.
- **Mechanism:** The large-argument branch uses a finite Campbell asymptotic expansion, with a stopping test based on the size of the latest term. A negative fractional order also requires a connection formula involving both Jν(x) and Yν(x). The source identifies a plausible place for loss of accuracy, but source inspection alone does not establish that the reported value is wrong rather than a failure in the independent reference or in the negative-order reduction.
- **Status upstream:** No matching R-devel NEWS correction or Bugzilla report found in the targeted search. R's general accuracy caveats for Bessel functions do not settle this particular discrepancy.
- **Where to report:** Only after an independent high-precision reference (e.g. multiprecision evaluation of the connection formula) confirms the value; then https://bugs.r-project.org/.
- **Minimal reproduction:**
```r
besselY(1e6, -2.75)
# Reported R result: about -4.1e-4
# Independent value supplied in D0231: -2.8030753997749413e-5
```
- **Severity:** low; the argument and order combination is specialized, but the reported relative discrepancy is large.


Round 2 (source read)

### R030: base::isSymmetric / eigen — D0260

- **Source read:** [eigen.R, lines 20–50](https://github.com/wch/r-source/blob/trunk/src/library/base/R/eigen.R#L20-L50); [all.equal.R, lines 140–180](https://github.com/wch/r-source/blob/trunk/src/library/base/R/all.equal.R#L140-L180); [R NEWS, lines 2185–2187](https://github.com/wch/r-source/blob/trunk/doc/NEWS.Rd#L2185-L2187). R-devel 4.7.0.
- **Verdict:** not a bug under the documented tolerance semantics.
- **Mechanism:** isSymmetric.matrix delegates its numeric comparison to all.equal with an absolute tolerance. all.equal.numeric uses a relative scale only when the mean absolute magnitude exceeds that tolerance; otherwise it deliberately switches to an absolute comparison. Scaling an asymmetric matrix down to 1e-60 therefore makes the asymmetry smaller than the absolute tolerance and the matrix passes the symmetry test. eigen can then use the symmetric algorithm. This is a scale-sensitive design limitation of the default tolerance, not a violation of the function's tolerance contract.
- **Status upstream:** No fix recommended. R NEWS changes to isSymmetric concern complex-matrix conjugate symmetry, not scale invariance.
- **Where to report:** No bug report recommended. A scale-relative default would be a compatibility/design proposal at https://bugs.r-project.org/.
- **Minimal reproduction:**
```r
A <- matrix(c(1, 3, 2, 4), 2) * 1e-60
isSymmetric(A)
# TRUE under the default absolute tolerance
isSymmetric(A, tol = 0)
# FALSE
```
- **Severity:** low-to-medium; it affects badly scaled nonsymmetric matrices and can alter the eigenvalue path.

### R031: base::merge on multiple keys — D0261

- **Source read:** [merge.R, lines 90–125](https://github.com/wch/r-source/blob/trunk/src/library/base/R/merge.R#L90-L125). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** Composite keys are flattened into character strings by joining the column values with carriage return. This encoding is not injective: a carriage return inside a field can collide with the separator between fields. In addition, a missing value is converted to the ordinary text representation NA, so a literal character value NA can collide with a missing value. match then sees identical encoded keys even though the original key tuples differ.
- **Status upstream:** The current R-devel source retains this key encoding. The NEWS entry about merge.data.frame concerns column names for zero-row data frames, not composite-key collisions. No matching Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
x <- data.frame(a = c("a\rb", "NA"), b = c("c", "c"), x = 1:2)
y <- data.frame(a = c("a", NA), b = c("b\rc", "c"), y = 3:4)
merge(x, y, by = c("a", "b"))
# Distinct key tuples can match after the composite-key encoding.
```
- **Severity:** medium; unusual key contents are uncommon, but false joins can silently corrupt data.

### R032: stats::quade.test with missing blocks — D0280

- **Source read:** [quade.test.R, lines 20–75](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/quade.test.R#L20-L75). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** bug.
- **Mechanism:** The number of blocks is determined before incomplete rows are removed. The incomplete rows are then dropped from the rank matrix, but the original block count remains in B = sum(S_j^2)/b, in the multiplier b−1, and in the denominator degrees of freedom (b−1)(k−1). The statistic and reference distribution therefore use inconsistent block counts.
- **Status upstream:** The same order of operations remains in R-devel. No matching NEWS correction or Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17),
           c(13,15,18), c(14,16,20))
quade.test(y)
# Reported R result: F = 10, df = (2, 8), p = 0.00666
quade.test(y[-3, ])
# Complete-block result: F = 25, df = (2, 6), p = 0.00123
```
- **Severity:** medium; missing observations in repeated-block designs are common and can materially change the inference.

### R033: expm::expm(order = 0) — D0286

- **Source read:** [expm.R, lines 1–40 and 140–210](https://github.com/cran/expm/blob/master/R/expm.R#L140-L210); [matrexp.f, lines 1–160](https://github.com/cran/expm/blob/master/src/matrexp.f#L1-L160); [matrexpO.f, lines 1–160](https://github.com/cran/expm/blob/master/src/matrexpO.f#L1-L160); [DESCRIPTION, lines 1–16](https://github.com/cran/expm/blob/master/DESCRIPTION#L1-L16). expm 1.0-1.
- **Verdict:** bug.
- **Mechanism:** For the legacy Pade/Taylor family, the R wrapper forwards order zero to the Fortran routine without a positive-order check. The approximation routines initialize numerator and denominator matrices to the identity and then execute zero approximation terms. The resulting quotient is therefore the identity matrix, regardless of the nonzero input matrix. The R-only Pade method has its own order validation, but the reported Fortran-backed methods do not.
- **Status upstream:** The current 1.0-1 R and Fortran sources retain this behaviour. No matching NEWS entry or issue was found in the CRAN mirror.
- **Where to report:** expm developers, expm-developers@lists.R-forge.R-project.org.
- **Minimal reproduction:**
```r
A <- matrix(c(0, 0, 1, 0), 2)
expm::expm(A, method = "Pade", order = 0)
# Reported result: identity matrix
# Correct exp(A): matrix(c(1, 0, 1, 1), 2)
```
- **Severity:** low; order zero is an edge case, but silently returning a wrong matrix is hazardous.


Round 2 (source read)

### R034: base::qr.solve with LAPACK QR — D0289

- **Source read:** [qr.R, lines 20–35](https://github.com/wch/r-source/blob/trunk/src/library/base/R/qr.R#L20-L35); [solve.R, lines 35–70](https://github.com/wch/r-source/blob/trunk/src/library/base/R/solve.R#L35-L70); [qr.Rd, lines 80–115](https://github.com/wch/r-source/blob/trunk/src/library/base/man/qr.Rd#L80-L115). R-devel 4.7.0.
- **Verdict:** not a bug; documented limitation of LAPACK QR.
- **Mechanism:** The public contract explicitly states that a LAPACK QR decomposition reports full rank. It is not a rank-revealing decomposition for this interface. qr.solve uses the rank reported by the decomposition, so it does not detect the singularity in the example. This is not a failure to honour a rank-detection guarantee: the LAPACK mode does not provide that guarantee.
- **Status upstream:** Documented behaviour; no fix recommended.
- **Where to report:** No bug report recommended. The documentation already states that LAPACK QR always reports full rank.
- **Minimal reproduction:**
```r
q <- qr(matrix(c(1, 2, 2, 4), 2), LAPACK = TRUE)
qr.solve(q, c(3, 6))
# Reported solution: (8, -2.5)
# The input matrix is rank deficient; LAPACK QR reports full rank by contract.
```
- **Severity:** medium; singular designs occur, but LAPACK mode is an explicit choice with a documented rank limitation.

### R035: stats::mauchly.test with one tested dimension — D0346

- **Source read:** [mlm.R, lines 120–180](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/mlm.R#L120-L180). R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30).
- **Verdict:** not a bug; degenerate test.
- **Mechanism:** With one tested dimension, the transformed covariance is a scalar. Its determinant equals its trace, so W = det(U)/(tr(U))^1 = 1, hence −log(W) = 0. The chi-square degrees of freedom p(p+1)/2−1 are also zero. Returning W=1 and p=1 is a defensible convention for a test with no possible departure from sphericity.
- **Status upstream:** No fix needed; no matching NEWS or Bugzilla report found.
- **Where to report:** No report recommended.
- **Minimal reproduction:**
```r
mauchly.test(object, X = ~ 1)
# With one tested dimension: W = 1, p-value = 1.
```
- **Severity:** low; it occurs only when the requested test has no degrees of freedom.

### R036: stats::pbeta with zero or infinite shape — D0359

- **Source read:** [pbeta.c, lines 30–75](https://github.com/wch/r-source/blob/trunk/src/nmath/pbeta.c#L30-L75); [R-4-6-branch pbeta.c, lines 30–75](https://github.com/wch/r-source/blob/R-4-6-branch/src/nmath/pbeta.c#L30-L75). R 4.6.2 Patched and R-devel 4.7.0.
- **Verdict:** bug for the reported negative x values.
- **Mechanism:** The limiting-shape cases are handled before the ordinary support check x≤0. The comments and the point-mass interpretation specify the mass at zero or at the endpoints, but the early branches do not enforce the left support boundary. For a point mass at zero, F(x)=0 for x<0; for equal zero shapes, F(x)=0 for x<0 as well. Returning 1 or 0.5 at x=−1 violates the CDF definition.
- **Status upstream:** The same ordering remains in the 4.6.2 branch and R-devel. The NEWS item about pbeta concerns very large positive shapes, not zero-shape support handling. No matching Bugzilla report found.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
pbeta(-1, shape1 = 0, shape2 = 2)
# Reported R result: 1; correct CDF: 0
pbeta(-1, shape1 = 0, shape2 = 0)
# Reported R result: 0.5; correct CDF: 0
```
- **Severity:** low; zero shape parameters are boundary cases, but the CDF must remain zero to the left of support.

### R037: stats::integrate over reversed infinite bounds — D0374

- **Source read:** [R-4-6-branch integrate.R, lines 20–60](https://github.com/wch/r-source/blob/R-4-6-branch/src/library/stats/R/integrate.R#L20-L60); [R-devel integrate.R, lines 20–60](https://github.com/wch/r-source/blob/trunk/src/library/stats/R/integrate.R#L20-L60). R 4.6.2 Patched and R-devel 4.7.0.
- **Verdict:** bug.
- **Mechanism:** For any non-finite endpoint pair, the wrapper chooses a QUADPACK infinite-range mode from whether the lower or upper endpoint is finite. It does not preserve the orientation of a reversed infinite interval. Thus integral from 0 to −Inf is treated as the forward half-line, integral from +Inf to 1 as the left half-line, and two infinite endpoints are always mapped to the whole real line. Equal endpoints +Inf,+Inf are therefore also widened to the whole line rather than rejected or treated as zero.
- **Status upstream:** The same mapping remains in R-devel. No matching NEWS correction or Bugzilla report found in the targeted search.
- **Where to report:** https://bugs.r-project.org/
- **Minimal reproduction:**
```r
f <- function(x) exp(-x^2)
integrate(f, 0, -Inf)
integrate(f, Inf, 1)
integrate(f, Inf, -Inf)
integrate(f, Inf, Inf)
# Reported R behaviour: forward half-line / left half-line / whole line /
# whole line, respectively; orientation and equal-endpoint semantics are lost.
```
- **Severity:** medium; reversed infinite bounds are less common, but silently changing the integration domain is serious.


Round 2 (source read)

### R038: epiR sample-size and power functions — D0658, D0660, D0661, D0662

- **Source read:** [epi.ssequb.R, lines 1–105](https://github.com/cran/epiR/blob/master/R/epi.ssequb.R#L1-L105); [epi.ssequc.R, lines 1–105](https://github.com/cran/epiR/blob/master/R/epi.ssequc.R#L1-L105); [epi.sssupb.R, lines 1–65](https://github.com/cran/epiR/blob/master/R/epi.sssupb.R#L1-L65); [DESCRIPTION, lines 1–20](https://github.com/cran/epiR/blob/master/DESCRIPTION#L1-L20). epiR 3.0.1.

- **D0658 verdict:** bug.
- **D0658 mechanism:** The equivalence-power expression for means combines two lower-tail normal probabilities and subtracts 1. For the reported parameters, this can be negative. Power is a probability and must be in [0,1]. The expression should represent the probability that both one-sided tests reject, which is a difference between the appropriate normal tails, not the reported sum-minus-one expression. The proportions version also uses a different variance construction from the means version, so the two do not implement the same stated design calculation.
- **D0658 status / where to report:** No matching issue or NEWS correction found in the CRAN mirror. Maintainer Mark Stevenson, mark.stevenson1@unimelb.edu.au.
- **D0658 reproduction:**
```r
epiR::epi.ssequc(0.3, 0.3, sigma = 0.25, delta = 0.05, n = 40)
# Reported power: -0.666
```
- **D0658 severity:** medium; equivalence power is used in study design, and negative power is invalid.

- **D0660 verdict:** bug.
- **D0660 mechanism:** In the equality-power route for means, the calculation reaches a branch that expects treatment and control sample-size quantities that have not been initialized on that route. The resulting missing-object error is an internal implementation failure for a public function call.
- **D0660 status / where to report:** No matching issue or NEWS correction found; report to Mark Stevenson at mark.stevenson1@unimelb.edu.au.
- **D0660 reproduction:**
```r
epiR::epi.ssequc(..., type = "equality")
# Use the valid equality-power arguments from D0660.
# Reported error: object 'n.treat' not found.
```
- **D0660 severity:** medium; equality-power calculations are a valid study-design request.

- **D0661 verdict:** bug.
- **D0661 mechanism:** The unequal-allocation proportion-power calculation uses an extra division by the allocation ratio in the treatment-group variance term. The normal variance for two independent proportions should be p1(1-p1)/n1 + p2(1-p2)/n2. The extra factor makes the result inconsistent with this formula whenever the allocation ratio differs from 1; the equal-allocation case conceals the error.
- **D0661 status / where to report:** No matching issue or NEWS correction found; report to Mark Stevenson at mark.stevenson1@unimelb.edu.au.
- **D0661 reproduction:**
```r
epiR::epi.sssupb(...)
# Use the unequal-allocation D0661 fixture from this issue.
# Compare with the normal-approximation power using both binomial variances.
```
- **D0661 severity:** medium; unequal allocation is common in clinical and epidemiological study design.

- **D0662 verdict:** undecided.
- **D0662 mechanism:** The reported missing object is an internal error, but the issue does not give the complete function call and argument combination for the power=0 and power=1 cases. I have read the three candidate functions, but cannot identify the precise branch producing the missing rval without those exact inputs. I will not infer the cause from the error text alone.
- **D0662 status / where to report:** No matching NEWS or issue found. Obtain the complete D0662 calls first; if reproduced, report to Mark Stevenson.
- **D0662 reproduction:** Not supplied; the exact input call is required before this item can be decided.
- **D0662 severity:** low-to-medium; the endpoints 0 and 1 are boundary requests, but an internal error still needs a defined public response.

### R039: exact2x2::powerPaired2x2, errbound = 0 — D0663

- **Source read:** [powerPaired2x2.R, lines 1–85](https://github.com/cran/exact2x2/blob/master/R/powerPaired2x2.R#L1-L85); [ChangeLog, lines 1–120](https://github.com/cran/exact2x2/blob/master/ChangeLog#L1-L120); [DESCRIPTION, lines 1–20](https://github.com/cran/exact2x2/blob/master/DESCRIPTION#L1-L20). exact2x2 1.7.0.
- **Verdict:** bug.
- **Mechanism:** When errbound is zero, the enumeration still starts the C discordant-count loop at 1, not 0. All outcomes with C=0 are omitted, even though their probability is positive. For the reported parameters, the omitted probability mass is (1-pc)^40 = 0.7^40 ≈ 6.36×10^-7, which accounts for the observed difference between the returned value and the exact finite sum.
- **Status upstream:** The 1.7.0 source still excludes this boundary when errbound=0. The ChangeLog has no matching correction; no matching issue was found in the CRAN mirror's issue search.
- **Where to report:** Maintainer Michael Fay, mfay@niaid.nih.gov.
- **Minimal reproduction:**
```r
exact2x2::powerPaired2x2(pb = 0.5, pc = 0.3, npairs = 40,
                         errbound = 0)
# Reported package result: 0.2266969
# Exact finite-sum result: 0.2266975378
```
- **Severity:** low-to-medium; the absolute error is small, but zero error bound should not omit positive-probability outcomes.


Round 2 (source read)

### Summary (round 2)

The source review covers all 26 report IDs. R source versions read were R 4.6.2 Patched (branch R-4-6-branch) and/or R-devel 4.7.0 (trunk snapshot r91005, 2026-11-30). Package versions are the versions in the current CRAN-mirror DESCRIPTION files fetched on 2026-11-30. “No match found” means the targeted NEWS/ChangeLog and tracker searches did not surface a matching entry; it is not a claim that every historical tracker entry was exhaustively audited.

| Report | Package | Verdict | Source read (file, lines, version) | Fixed or reported upstream? | Where to report |
|---|---|---|---|---|---|
| R010 | R stats | bug | ansari.test.R 35–150; R 4.6.2 / R-devel 4.7.0 | No matching NEWS or Bugzilla report found | R Bugzilla |
| R015 | DescTools | bug | R/Tests.r 1660–1895; 0.99.60 | No matching NEWS or mirror issue found | andri@signorell.net |
| R016 | epiR | bug | epi.2by2.R 619–627, 965–1036; zORscore.R 1–36; zlimit.R 1–35; 3.0.1 | Separate lim=1 correction in current source; target defect remains; no matching issue found | mark.stevenson1@unimelb.edu.au |
| R017 | Exact | bug | exact.test.R 1–60; exact.reject.region.R 1–160; moreExtreme.R 1–140; 3.3 | No matching NEWS or mirror issue found | calhoun.peter@gmail.com |
| R018 | R stats | bug | wilcox.test.R 300–410; R 4.6.2 / R-devel 4.7.0 | Conditional exact interval introduced in R 4.6; reported endpoint defect remains in inspected source | R Bugzilla |
| R019 | R stats | not a bug for integer counts | mcnemar.test.R 20–60; R 4.6.2 | Standard count-data formula; no fix needed | No report |
| R020 | dunn.test | bug | multiple_comparisons_adjustment.R 1–120; dunn.test.R; 1.4.3 | No matching NEWS or mirror issue found | alexis.dinno@pdx.edu |
| R021 | R stats | bug | glm.R 270–350; R-devel 4.7.0 | Increasing finite deviance still accepted; no matching NEWS/Bugzilla report found | R Bugzilla |
| R022 | R stats | bug in 4.6.2; fixed in R-devel | family.R 545–565; glm.R 350–380; R 4.6.2 / R-devel 4.7.0 | Fixed upstream as PR #16008; NEWS confirms | Existing PR #16008; no new report |
| R023 | R stats | bug | glm.R 895–930; R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R024 | R stats | bug | stats/src/optim.c 1–190; appl/optim.c 480–620; R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R025 | nortest | bug | R/pearson.test.R 1–26; 1.0-4 | No NEWS file or matching mirror issue found | ligges@statistik.tu-dortmund.de |
| R026 | psych | D0135 undecided; D0136 bug | fa.R 180–350; smc.R 35–95; Pinv.R 1–8; alpha.R 145–170; 2.6.9 | No matching NEWS or issue found | revelle@northwestern.edu if confirmed |
| R027 | R stats | undecided | qbinom.c 35–88; qDiscrete_search.h 30–220; R 4.6.2 / R-devel 4.7.0 | Related general inversion fix PR #18711; D0192 not established | R Bugzilla only if reproduced |
| R028 | R stats | bug | qhyper.c 25–85; R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R029 | R base | undecided | Bessel.R 29; bessel_y.c 180–520; R-devel 4.7.0 | No matching NEWS/Bugzilla report found; independent high-precision check needed | R Bugzilla only if confirmed |
| R030 | R base | not a bug under documented tolerance | eigen.R 20–50; all.equal.R 140–180; R-devel 4.7.0 | Documented tolerance semantics; no fix needed | No report |
| R031 | R base | bug | merge.R 90–125; R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R032 | R stats | bug | quade.test.R 20–75; R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R033 | expm | bug | R/expm.R 140–210; src/matrexp.f 1–160; src/matrexpO.f 1–160; 1.0-1 | No matching NEWS or mirror issue found | expm-developers@lists.R-forge.R-project.org |
| R034 | R base | not a bug | qr.R 20–35; solve.R 35–70; qr.Rd 80–115; R-devel 4.7.0 | Full-rank assumption for LAPACK QR is documented | No report |
| R035 | R stats | not a bug; degenerate test | mlm.R 120–180; R-devel 4.7.0 | No fix needed | No report |
| R036 | R stats | bug | pbeta.c 30–75; R 4.6.2 / R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R037 | R stats | bug | integrate.R 20–60; R 4.6.2 / R-devel 4.7.0 | No matching NEWS/Bugzilla report found | R Bugzilla |
| R038 | epiR | D0658 bug; D0660 bug; D0661 bug; D0662 undecided | epi.ssequb.R 1–105; epi.ssequc.R 1–105; epi.sssupb.R 1–65; 3.0.1 | No matching NEWS or mirror issue found | mark.stevenson1@unimelb.edu.au |
| R039 | exact2x2 | bug | powerPaired2x2.R 1–85; ChangeLog 1–120; 1.7.0 | No matching ChangeLog or mirror issue found | mfay@niaid.nih.gov |

The R calls and numerical outputs above are attributed to the D-report fixtures unless explicitly identified as source-level deductions. I did not have an R 4.6.2 or R-devel runtime in this session, so I have not represented any of those calls as independently executed here. The deliberately undecided items are R027, R029, D0135 and D0662; they should not be treated as confirmed defects until the missing verification is supplied.

