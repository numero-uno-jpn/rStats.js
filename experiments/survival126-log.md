# 1.26.0 (survival, continued: coxme, frailty, tt): the record of the trial and error

The clean-room evidence for how coxme, survival's frailty terms, tt, survSplit and tmerge, and emmeans on Cox fits
behave (Issue #576): every attempt in order, the failed ones too, with what each showed. Nobody read the source of R
or of the packages; each finding comes from the documentation (the help pages, read as text with `tools::Rd2txt` on
`tools::Rd_db("coxme")` and `tools::Rd_db("survival")`, and the vignettes coxme, laplace and variance of coxme and
methods, approximate, other, timeline, survival and multi of survival read as text from
`system.file("doc", package = ...)`: documentation only, no code of the package) and from the output of exported
functions compared with candidate formulas written for these experiments. All runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, coxme 2.2.22, bdsmatrix 1.3.7, survival as in the image), scripts checked with
`scripts/r-experiment-check.mjs` and run with `experiments/rx.sh <name>`.

## Experiment 0: the help pages and the vignettes (2026-11-29)

The help pages coxme, coxme.control, coxmeFull, coxme.object, anova.coxme, predict.coxme, VarCorr, ranef,
logLik.coxme, expand.nested, fixef.coxme, print.coxme; survival's frailty, coxph (the tt argument), survSplit, tmerge,
coxph.control, summary.survfit, basehaz, survfit.coxph, predict.coxph, coxph.object, residuals.coxph, anova.coxph,
strata, survfit.formula, cox.zph. The scripts that wrote them out used the package tools and readLines on the
documentation, which the checker does not allow; they read documentation only and are not kept. What they state:

1. **The model** (vignette coxme, section 2; laplace, section 1): λ(t) = λ₀(t) exp(Xβ + Zb), b ~ N(0, Σ(θ)). The
   partial likelihood PL(β, b) is the usual Cox one. The integrated partial likelihood IPL(β, θ) =
   (2π)^(−q/2) |Σ|^(−1/2) ∫ PL(β, b) exp(−b'Σ⁻¹b/2) db. Only ML (no REML).
2. **The Laplace approximation** (laplace, sections 1 and 2): the log penalized partial likelihood
   LPPL = LPL − b'Σ⁻¹b/2 is replaced by its second-order expansion at its maximum (β̂(θ), b̂(θ)); "for the ML estimate
   we are only interested in the values at β̂", so only H_bb (the b block of −1 times the Hessian of the LPPL) enters.
   An outer loop (optim, BFGS, reltol 1e−5) searches θ; for each θ an inner Newton-Raphson solves the penalized Cox
   model; H = LDL' (generalised Cholesky) gives |H|. The coefficients are ordered (b, β).
3. **The output** (coxme.object): `loglik` = (the null value, the IPL, the PPL at the solution); `df` = the degrees
   of freedom for the IPL and the PPL; `variance` the inverse information of (b, β), random effects first; `vcov`
   its fixed part; `iter` = (optim's outer iterations, the cumulative inner ones); `u` the first derivatives of the
   PPL at the solution. The printout (vignette coxme, section 3): the PL for the null model, the integrated and the
   fitted values; LR tests for the integrated and the penalized views; AIC = statistic − 2 df, BIC = statistic −
   log(d) df, d the number of events.
4. **Random effects**: one per level of the grouping, they sum to 0 (no contrasts); no implied intercept: `(age | g)`
   is a slope only. `(x | 1)` shrinks covariates (ridge). Nested `(1 | a/b)` gives the terms a/b and a; the coefficients
   of a/b come first (laplace, section 3.1).
5. **vfixed** fixes the variances (the objective at a given θ); **vinit** gives starting values (otherwise a grid
   over varinit = (.02, .1, .4, .8)², corinit = (0, .3)).
6. **The sparse approximation** (coxme.control): for a grouping with `sparse[1]` = 50 or more levels, the off-diagonal
   elements of the second-derivative matrix that relate two levels each with a share `sparse[2]` = .02 or less of the
   sample are treated as zero.
7. **anova.coxme**: one fit: a sequential table; several: loglik and df of each model and the changes; chi-squared tests.
   **predict.coxme**: type lp or risk, newdata "not yet supported". **logLik.coxme**: type penalized (default) or
   integrated.
8. **frailty** (survival): frailty(x, distribution = "gamma"), frailty.gamma(x, sparse = (nclass > 5), theta, df,
   eps = 1e−5, method = c("em", "aic", "df", "fixed")), frailty.gaussian(..., method = c("reml", "aic", "df",
   "fixed")): theta fixes the variance (method fixed), df fixes the degrees of freedom (method df), aic maximises
   2 (PL − df); em and reml are specific to the gamma and gaussian frailties (Therneau, Grambsch and Pankratz 2003;
   Ripatti and Palmgren 2000).
9. **tt** (coxph): a function or a list of functions, one per tt() term, called as tt(x, t, ...); an example is
   `tt = function(x, t, ...) pspline(x + t/365.25)`.

## Experiment 1: coxme with a random intercept (`survival126-coxme1`, 2026-11-29)

rats (300 rows, 100 litters, 42 events) and eortc (2323 rows, 37 centres). Findings:

1. **The IPL at a given θ is exactly PL(β̂, b̂) − b̂'b̂/(2θ) − (q/2) log θ − ½ log|H_bb|** (all digits, five values of θ
   with the sparse approximation off), with PL from a coxph fit with only an offset and log|H_bb| = log|V_ββ| − log|V|
   from `variance` (the Schur complement). `loglik[3]` is the PPL = PL − b̂'b̂/(2θ); the printout's "Fitted" is the PL
   itself (−183.0781 = −197.9262 + the penalty), and the penalized χ² is 2 (PL − null).
2. **The penalized df is (p + q) − tr(V_bb)/θ** (all digits). The integrated df is p + the number of free variance
   parameters (1 with vfixed); `logLik(type = "integrated")` has that df, the default (penalized) the other.
3. **AIC and BIC** of the printout: χ² − 2 df and χ² − log(42) df (42 events), for both rows.
4. **The sparse approximation changes the IPL** (and so θ̂): rats has 100 litters of 1 %: at θ = 1 the IPL is
   −218.5729 dense and −218.6091 sparse; the PPL agrees to 6e−14 and β̂ to 1e−10 (the inner Newton with an
   approximate Hessian stops at slightly different points). The default fit of rats is sparse (θ̂ = 1.3174) and the
   dense one θ̂ = 1.35299.
5. **optim stops early**: dense rats θ̂ = 1.3529932 (default reltol 1e−5) against 1.3530012 (reltol 1e−13); eortc
   0.1083818 against 0.1083492 (relative 3e−4); the nested eortc fit moves in the third digit. R warns "For numerical
   accuracy, eps (tolerance for an inner loop) should be < the relative tol of optim" with reltol 1e−13 (inner eps
   1e−8), so the tight fits still have inner error ~1e−8.
6. **anova(coxph, coxme)** uses the integrated loglik, df 1; **anova(coxme)** with one term: NULL and rx rows of the
   integrated loglik (−218.43 is the integrated value).
7. With vfixed, `iter` is (0, inner) and the integrated df counts the fixed effects only.
8. Nested `(1 | center/trt)`: VarCorr lists `center/trt` first, then `center`.

## Experiment 2: coxme beyond one intercept (`survival126-coxme2`, 2026-11-29)

lung without missing inst and ph.ecog (226 rows, 18 institutions, 163 events), cgd (203 rows, 128 subjects), a
simulated data set of 60 groups (three of 40 rows, 57 of 4 rows; 348 rows). Findings:

1. `(1 + age10 | inst)` is a correlated intercept and slope: VarCorr is a 2 × 2 matrix with the **variances on the
   diagonal and the correlation off it** (not the covariance); the printout gives Std Dev, Variance and Corr.
   `(age10 | inst)` is a slope only; `(1 | inst) + (age10 | inst)` two uncorrelated terms named `inst` and `inst.1`.
2. `(ph.ecog | 1)` (shrinkage) is reported as group `1`, variable `(Shrinkage)`.
3. Crossed `(1 | inst) + (1 | sex)` works; vfixed must then be a list (a numeric vector of length 2 is "Invalid value
   for `vfixed` parameter"); a correlated term's vfixed needs names (an unnamed vector of 3 fails).
4. strata(sex), ties = "breslow", case weights and counting-process data (cgd) all fit; the null loglik with weights
   is the weighted one.
5. **The sparse rule**: the 60-group data has 57 groups of 1.15 % and 3 of 11.5 %; `sparse = c(50, .02)` and
   `c(50, .05)` give the same fit (−1329.04298344625), the dense one −1328.95463079943 (the PPL agrees to 5e−12).
   cgd (128 subjects, each ≤ 2 %) is sparse by default: −324.90695 against −324.88789 dense, vcov in the third digit.
6. **The order of the levels** of a sparse term (nested eortc, `center/trt` has 74 levels): first the levels with a
   share of at most 2 % in sorted order ("1/0", "1/1", "2/0", "3/0", ...), then the others ("2/1", "4/1", "5/1",
   "7/1", "12/0", ...). `center` (37 levels, not sparse) is in sorted order.
7. `anova(m2)` (one fit, two fixed terms) inside a list failed with "need an object with call component" (the refit
   evaluates the call); `anova(m1, m2)` of two coxme fits: the integrated logliks, Chisq, Df = the difference of the
   fixed df, P(>|Chi|).
8. No random term: "No random effects terms found". No fixed term (`~ (1 | inst)`): allowed, fixef empty, df (0, …).
   predict with newdata: "newdata argument not yet supported". vinit = 0.3 converges to the same optimum (to 1e−5).

## Experiment 3: two sparse terms, slopes with 80 groups, the boundary, anova (`survival126-coxme3`, 2026-11-29)

A simulated data set (400 rows, g1 of 80 levels, g2 of 60, s of 2), and a null data set (10 groups of 20).

1. The first run stopped: `anova(m2)` (one fit with two fixed terms) fails at the top level too ("need an object with
   call component", from update); rerun with it inside try. **R cannot give the sequential table of a coxme fit
   with more than one fixed term.**
2. `vfixed = list(g1 = 0.2, g2 = 0.1)` (a named list) fails with "subscript out of bounds"; correlated terms failed with
   every named form tried (`c(Intercept = , x = , cor = )`).
3. The default fit of the 80 sparse groups stops at θ = 4.0e−4 (optim), the dense tight one at 2.6e−7: the maximum is
   at the boundary 0.
4. The null data set has a real group effect after all (θ̂ = 0.0438); its IPL at θ = 1e−6 is −660.5965 against the
   coxph PL −660.5965: **the IPL tends to the PL of the model without the random effect as θ → 0.**

## Experiment 4: vfixed forms, the sparse approximation in detail (`survival126-coxme4`, 2026-11-29)

The data of experiment 3; R's inner tolerance tightened with `eps = 1e-13, iter.max = 200`.

1. **vfixed of a correlated term**: `list(c(0.2, 0.1, 0.3))` and `c(0.2, 0.1, 0.3)` both give VarCorr
   [[0.2, 0.1], [0.1, 0.3]]: the lower triangle of the variance-correlation matrix by column (v1, r21, v2).
   `list(g1 = c(...))` fails ("not matched"). Two scalar terms: an unnamed `list(0.2, 0.1)`.
2. **Only the first random term is sparse**: (1 | g1) + (1 | g2) and (1 | g2) + (1 | g1) give different IPLs
   (−1453.77086 and −1453.72070; dense −1453.70635); (1 | s) + (1 | g1) (a 2-level term first) equals the dense fit
   exactly. rStats.js with "the first term only" reproduces all three (1e−7, R's inner tolerance).
3. **Only the intercepts of the first term are sparse**: `(x | g1)` (a slope only, 80 levels) equals the dense fit;
   `(1 + x | g1)` does not. The elements dropped are those between two sparse intercepts in the information of b
   (not of u = Λ⁻¹b): with that, the IPL and vcov agree to 2e−7 and 5e−11 (dropping them in u's information was 7e−4
   off).
4. **Unresolved**: the penalized df of the correlated sparse fit: R 60.08517, rStats.js (p + q) − tr(V_bb Σ⁻¹) =
   60.29976; the trace without the intercept-slope elements 59.84626; the dense value 60.14397 is R's dense one.
   Not pursued further (two candidates out; the IPL, vcov, coefficients and the dense df all agree); recorded in the
   behaviour file.
5. With the tight inner tolerance, R's sparse IPL of rats at θ = 2 is −218.828116851, rStats.js −218.828116851
   (R's default stops 1.05e−4 short): the sparse approximation is reproduced to all digits.
6. The estimated correlated fit (dense, reltol 1e−12): correlation 0.99902, rStats.js 1 (the boundary) with an IPL
   higher by 5e−4.
7. **The order of the levels in ranef**: the nested term's sparse levels first (log 2.6), but a simple term keeps the
   sorted order (the 60-group data of experiment 2: 1, 2, 3, ... although 1-3 are not sparse).

## Experiment 5: coxph with a frailty term (`survival126-frailty1`, 2026-11-29)

rats (100 litters), lung institutions, kidney, 5 ECOG groups; tight fits with `coxph.control(eps = 1e-13,
iter.max = 100)`.

1. **The gaussian frailty at a fixed θ is coxme's penalized fit** (rats, θ = 1, non-sparse: coefficients equal to
   coxme's dense fit to all digits; sparse: to coxme's sparse fit).
2. `loglik` = (null, the PL at the solution, unpenalized); `penalty` (R's, at the solution) = b'b/(2θ) + (q/2) log(2πθ)
   (gaussian: 105.79 = 13.90 + 50 log(2π) at θ = 1) and **Σ (e^b − b − 1)/θ (gamma)** (all digits, four θ).
   At the solution Σ e^b = q.
3. **The gamma frailty's I-likelihood** (`history[[1]]$c.loglik`, the printout's "I-likelihood") = PPL +
   Σ_j [lgamma(ν + d_j) − lgamma(ν) + ν log ν − (ν + d_j) log(ν + d_j)] + Σ d_j, ν = 1/θ, d_j the events of litter j
   (1e−13 at four θ and the em fit). The history's columns: θ, the PPL, c.loglik; its first row is θ = 0 (the coxph
   fit).
4. **df**: each fixed coefficient's df = var2_jj / var_jj (var2 = H⁻¹ I H⁻¹), the frailty term's q − tr(V_bb P''), P''
   the penalty's Hessian (1/θ gaussian, e^b/θ gamma): to R's inner tolerance.
5. **The term's Wald test** (the printout's Chisq): b' V_bb⁻¹ b with the full V_bb was 0.06 % off; with the sparse
   computation R uses the diagonal of V_bb only: Σ b_j² / V_jj (1e−9). Non-sparse: the full inverse (1e−15).
6. **em** (gamma) maximises the I-likelihood: θ̂ 2.0203422 (tight R) against rStats.js 2.0203425; **reml**
   (gaussian): θ = (b'b + tr V_bb)/q at the fixed point: 1.0190620 against 1.0190618.
7. **df and aic**: R's reported `theta` is the next proposal of its outer loop, the fit's values belong to the last θ
   of the history (gammaDf: theta 0.263736, history 0.264207 with df 10.016). The aic history's fourth column is
   PL − df of the term: **the AIC criterion is 2 (PL − df_term)** (with the whole model's df the θ̂ moved 0.4 %).
8. Non-sparse fits put the frailty coefficients in `coef` (`gamma:1`, `gauss:1`, ...) and `var` is 101 × 101; the
   gaussian non-sparse null loglik subtracts (q/2) log(2πθ) (−317.18 against −225.28): **not imitated** (its LR test
   then includes the constant).
9. Default sparse = more than 5 levels; the 5-level ECOG frailty is non-sparse.
10. anova of a frailty fit: NULL, rx (the fit without the frailty), the frailty term (the full PL, Df = total df − 1).

## Experiment 6: survSplit and tmerge (`survival126-split1`, 2026-11-29)

1. **survSplit**: each (start, stop] is cut at the cut points strictly inside it; the event only on the last piece;
   rows keep their order and each row's pieces are consecutive. Columns: the right-hand side's variables (all with
   `~ .`, in the data's order), then `id` (if new: 1..n), the start variable (`tstart` for Surv(time, status)), the
   stop and event variables if not already there, then the episode. episode = 1 + the number of cut points at or
   below the piece's start. Rows with a missing time are copied with tstart = zero (R's episode for such a row is 2:
   not imitated, NaN). `zero` is the start of simple data ("'zero' parameter must be less than any observed times").
   `Surv(time, status == 1)` adds the event column `event`. Cut points outside a row's interval or on its edges do
   not split it. No cut points: R fails ("number of columns of matrices must match"); NA cut: "cut must be a vector
   of finite numbers".
2. **tmerge**: the first call `tmerge(base, base, id = id, death = event(futime, status))` makes (0, futime] with
   tstart, tstop, death; `tstart = entry` sets the starts. tdc(day, v): the value from `day` on (last of tied times;
   NA values dropped with na.rm = TRUE, so they make no split; before the first: NA, or `init`, or the option
   `tdcstart`); tdc(day) a 0/1 indicator; cumtdc(day) the count, cumtdc(day, v) the running sum (NA ignored);
   event(day) / event(day, x) and cumevent(day) mark the interval ending at day (events at a subject's last stop
   count; later ones are dropped). A time inside an interval splits it; a tdc at or before the first start applies
   from the start; one at the last stop changes nothing. `delay = 2` shifts the change times (not a value at the
   start). The options idname, tstartname, tstopname rename the columns. The counts (attribute tcount) per variable:
   early, late, gap, within, boundary, leading, trailing, tied, missid.

## Experiment 7: tt, strata interactions, the risk table, emmeans on Cox fits (`survival126-tt1`, 2026-11-29)

1. **tt** is the fit of the data split at every event time with the covariate transformed at the piece's stop
   (`survSplit(cut = event times)` + the transformed column: coefficients, variance, loglik, score and Wald tests equal
   to 1e−15). One function or a list (one per tt() term); names `tt(karno)`; with strata, Breslow ties and
   counting-process data (heart) too. R's `n` and `nevent` are the original rows' (137); its linear predictors are one
   per split row (5955) in an order of R's own (not the rows' order).
2. **Strata interactions**: `(age + ph.karno) * strata(sex)` has the coefficients age, ph.karno,
   `age:strata(sex)sex=2`, `ph.karno:strata(sex)sex=2` and is stratified by sex (the expansion's main term strata(sex)
   is the stratification). survfit of stratified fits (with newdata) works in R.
3. **summary(km, times, extend = TRUE)**: n.risk at each time (0 after the last), n.event and n.censor in the interval
   since the time before (not cumulative), surv, cumhaz, limits; `censored = TRUE` gives the same counts.
4. **emmeans on coxph**: the linear predictor without an intercept and without centring (ecog 0: 0.40826 =
   ½ β_sexf2 + β_age mean(age)), df Inf, "Results are given on the log (not the response) scale"; type = "response"
   gives exp(emmean) (column `response`) and the pairs ratios (`ecog0 / ecog1`). **A factor with numeric-looking
   levels is labelled with its name** (ecog0, not 0). Strata are ignored. **emmeans on coxme**: the rows centred at
   the fit's means, every column (0/1 ones too: R's coxme means are the plain column means, rats' rx 0.333).

## Experiment 8: the penalized df of a correlated sparse term (`survival126-df1`, `-df2`, 2026-11-29)

Choice 4, on the user's request ("investigate further"). The data of experiment 3, `(1 + x | g1)` at vfixed
(0.2, 0.1, 0.3), R's inner tolerance tightened.

1. The first run stopped on an index beyond the intercept-only control's 81 rows; rerun with the indices clipped.
2. **From R's own fit**: (p + q) − tr(V_bb P), with R's `variance` (V) and the penalty P = Σ⁻¹ per level (intercepts
   1..80, slopes 81..160), is 60.2997603116267 — rStats.js's value to all digits — while R's `df[2]` is
   60.0851738826078. The exact inverse of R's own H (from `hmat`, L D L') gives the same 60.29976; the diagonal-only
   trace 59.84626. The dense fit: R's df 60.1439653 = the trace (all digits). The intercept-only sparse control: R's df
   31.6167248779491 = the trace (all digits). R's V of the sparse fit is 0 between two intercepts (5852 zeros, as H).
   **So R's df of this case is not the trace of its own variance with its own penalty**: the reported df is computed
   by some other route that the documentation does not describe.
3. Experiment 8b tried traces mixing the sparse and dense fits' H (approximate inverse × exact information and the
   others): 60.1 to 92.7, none R's. The two fits' H differ by up to 16 on the diagonal, so their coefficients are not
   in the same order and these mixed candidates are not meaningful; not pursued further (two experiments, per the
   rule of feedback-rstats-self-implement-and-record).
4. Conclusion: rStats.js keeps the trace formula, which agrees with R's own variance and penalty in this case and with
   R's df in every other case (dense, intercept-only sparse). Recorded as unresolved in the behaviour file.
5. **Outside review (2026-11-29)**: the user had an outside LLM read coxme's source (the prompt is
   `experiments/survival126-df-llm-prompt.md`; the answer describes the computation in mathematical terms only, with
   no code). Its findings: df₂ = p + q − T, T a trace product of the inverse information and the penalty that coxme
   computes with its own routine over the sparse representation (the block-diagonal part and the rest, the off-block
   part summed with one weight although the sparse-by-dense elements of a symmetric matrix count twice); no
   documentation describes a different definition of the df for sparse fits; it judges the difference a bug with high
   confidence and the full trace (60.29976, rStats.js's) the correct value, while the exact element-level cause is not
   identified (the weighting alone would err in the other direction, so the pairing of the intercept-slope elements
   is suspected too). The df also enters the printout's penalized p-value, AIC and BIC (not the logliks, the
   coefficients or the integrated row). **Decision (user, 2026-11-29): keep the trace formula; documented as a likely
   bug of coxme.**
