# 1.27.0 (meta-analysis, the rest: rma.mh, rma.peto, rma.glmm, rma.mv): the record of the trial and error

The clean-room evidence for how metafor's rma.mh, rma.peto, rma.glmm, rma.mv, robust, vcalc, profile, ranktest,
emmprep, labbe and baujat, and meta's heterogeneity intervals behave (Issue #577): every attempt in order, the failed
ones too, with what each showed. Nobody read the source of R or of the packages; each finding comes from the
documentation (the help pages, read as text with `tools::Rd2txt` on `tools::Rd_db("metafor")` and
`tools::Rd_db("meta")`: documentation only, no code of the package), the published papers the help pages cite, and
the output of exported functions compared with candidate formulas written for these experiments. All runs: R 4.6.2
x86_64 (`rstats-oracle-amd64:4.6.2`, metafor 5.2.1, metadat 1.6.0, meta 8.5.0, lme4 2.0.6, BiasedUrn 2.0.12,
numDeriv 2016.8.1.1, emmeans 2.0.4), scripts checked with `scripts/r-experiment-check.mjs` and run with
`experiments/rx.sh <name>`.

## Experiment 0: the help pages (2026-11-29)

The help pages rma.mh, rma.peto, rma.glmm, rma.mv, robust, vcalc, profile.rma, ranktest, emmprep, labbe, baujat,
confint.rma, predict.rma, anova.rma, ranef, blup, misc-recs, misc-options, misc-models, forest.rma, fitstats, rcalc,
residuals.rma, influence.rma.uni and escalc of metafor; metabin, metagen, meta-package, settings.meta and metacont of
meta. The script that wrote them out used the package tools on the documentation, which the checker does not allow; it
read documentation only and is not kept. What they state:

1. **rma.mh** (equal effects, Mantel-Haenszel): measures OR, RR, RD, IRR, IRD; `add = 1/2`, `to = "only0"`,
   `drop00 = TRUE`, each of length 1 or 2: the first for the study estimates (escalc, used for the plots, Q and the
   fit statistics), the second for the Mantel-Haenszel method itself (with one value: no adjustment there). `correct`:
   the continuity correction of the CMH test (OR) and of the MH test for person-time data (IRR). Tarone's
   heterogeneity test for OR. Values: beta, se, zval, pval, ci.lb, ci.ub, QE, QEp, MH, MHp, TA, TAp, k, yi, vi,
   fit.stats. References: Mantel and Haenszel 1959, Robins, Breslow and Greenland 1986, Greenland and Robins 1985,
   Sato, Greenland and Robins 1989, Tarone 1985, Rothman et al. 2008.
2. **rma.peto**: Peto's log odds ratio (Yusuf et al. 1985), the same `add`, `to`, `drop00` pairs.
3. **rma.glmm**: measures OR, IRR, PLO, IRLN; models UM.FS (fixed study effects), UM.RS (random study effects),
   CM.EL (conditional, exact: the noncentral hypergeometric), CM.AL (conditional, approximate: binomial); method EE or
   ML; `coding = 1/2` (the group coded ±1/2 in the random part; 1 or 0 other codings); `cor` (UM.RS: correlated study
   and group effects); `nAGQ = 7` (adaptive Gauss-Hermite points; 1 for UM.RS with ML); test z or t (k − p df). Up to
   three fits: equal effects, saturated (dummies until the deviance is 0), random effects; the heterogeneity tests
   are a Wald test of the saturated dummies and the LRT −2 (ll(EE) − ll(saturated)). CM.EL with OR: nlminb, integrate
   over the random effect, numDeriv's Hessian (tau2 below 1e−4 treated as 0 for the SEs); CM.AL is fitted first for
   starting values; with an intercept and moderators the non-dummy moderators are standardised during the fit.
4. **rma.mv**: y ~ N(Xβ, M), M = V + the random effects: `~ 1 | id` (sigma2), nested `~ 1 | a/b`, `~ inner | outer`
   (tau2, rho; a second one gamma2, phi) with struct CS, HCS, UN (GEN), ID, DIAG, AR, HAR, CAR and spatial; R
   (known correlation matrices, Rscale); fixed sigma2, tau2, rho (NA = estimate); ML or REML; test z or t, dfs
   residual or contain (the df of a coefficient from the random effect at whose level its column varies: l − p);
   b = (X'WX)⁻¹X'Wy with W = M⁻¹; QE the generalised Cochran Q with V only; nlminb; the variance of a single-level
   factor fixed to 0; cvvc from numDeriv's Hessian.
5. **robust**: the sandwich estimator by cluster, multiplied by n/(n − p) when `adjust = TRUE` (CR1), t with n − p df
   and F(m, n − p) (n the number of clusters); CR2 with clubSandwich (not installed here).
6. **vcalc**: the V matrix from cluster, subgroup, obs, type, time1, time2, grp1, grp2, w1, w2, rho, phi, rvars.
7. **profile** (rma.mv): the (restricted) log-likelihood maximised over the other parameters at `steps = 20` values of
   one component; **ranktest**: Kendall's tau between the standardized estimates and the variances (Begg and
   Mazumdar 1994), `cor.test(method = "kendall")` (exact p when possible); **emmprep**: a wrapper of emmeans' qdrg (the
   df from the fit, the smallest of a vector; sigma = sqrt(tau2) when it can be found).

## Experiment 1: rma.mh and rma.peto (`meta127-mh1`, 2026-11-29)

dat.bcg (OR, RR, RD; correct = FALSE and level 90), dat.hart1999 (IRR, IRD), a constructed set z of six tables with a
zero cell, a double zero (ai = ci = 0), an all-events table (bi = di = 0) and a zero ci; the corrections (`add`,
`to`, `drop00` with two values, `to = "all"`, `"if0all"` with add (0.1, 0.25), `"none"`); rma.peto on z (also with
`to = "all"`) and dat.bcg (level 99); escalc for the same measures; confint, predict, rstandard, rstudent, leave1out,
cumul, the summary printout. Findings (candidate formulas evaluated in a scratch script, not kept):

1. **The MH odds ratio** is log(ΣR/ΣS), R = ad/n, S = bc/n, with the Robins-Breslow-Greenland variance: all digits.
2. **QE** is Cochran's Q about the MH estimate with the escalc values (first add/to/drop00): Σ (yᵢ − β̂)²/vᵢ, all
   digits; df = (studies with a finite yᵢ) − 1; I² = (QE − df)/QE (0 floor), H² = QE/df. The fit statistics use the
   same yᵢ, vᵢ (the deviance is QE).
3. **The Breslow-Day statistic** (`BD`, not documented) Σ (aᵢ − Âᵢ)²/V̂ᵢ, Âᵢ the root of the 2×2 margins at ψ = exp β̂
   and V̂ᵢ = 1/(1/Â + 1/B̂ + 1/Ĉ + 1/D̂), and **Tarone's** `TA` = BD − (Σaᵢ − ΣÂᵢ)²/ΣV̂ᵢ: all digits (degenerate tables
   left out). A field `CO` (also undocumented) is near the CMH statistic.
4. **Peto**: β̂ = Σ(O − E)/ΣV, se = 1/√ΣV, E = n₁m₁/N, V = n₁n₂m₁(N − m₁)/(N²(N − 1)); **its QE is
   Σ(O − E)²/V − (Σ(O − E))²/ΣV over the tables with V > 0** (8.5783 for z), not Cochran's Q with the escalc PETO
   values (whose sum of squares is the deviance, 7.1615): all digits, also with `to = "all"` (the second add on all
   cells).
5. With add (0.1, 0.25) and to "if0all", or add (1/2, 1/2) "only0", the MH estimates change: the second value is
   applied to the cells before the MH sums (BD at the uncorrected cells is then off).

## Experiment 2: rma.mv (`meta127-mv1`, 2026-11-29)

dat.konstantopoulos2011 (`~ 1 | district/school`, ML and REML, the components fixed at four pairs, one of two
fixed, `mods = ~ year` with test z, t and dfs contain, `list(~ 1 | district, ~ 1 | study)`, `~ school | district`),
dat.berkey1998 (its V matrix, `~ outcome | trial` with UN, CS, HCS, ID, DIAG, ML, fixed tau2 and rho, a fixed rho,
no random effect, a year interaction and btt), dat.ishak2007 in the long form (four time points: AR, HAR, CS, HCS,
UN, AR fixed, AR by ML), dat.assink2016 (`~ 1 | study/esid`, two inner | outer terms CS and ID, a factor moderator
with dfs contain). nlminb with `rel.tol = 1e-15` reported no convergence for every model, and with 1e-12 for some
(konstInner, berkey HCS and DIAG, ishak AR, HAR, CS, UN, assink3); for those the default settings were taken
(the second run). Findings, from a first implementation compared with these values:

1. **The ML log-likelihood** is −½ (k log 2π + log|M| + r'M⁻¹r), r the GLS residuals with W = M⁻¹: all digits at the
   fixed components. **The REML log-likelihood is −½ ((k − p) log 2π + log|M| + log|X'M⁻¹X| + r'M⁻¹r) + ½ log|X'X|**:
   the first candidate without the last term was off by ½ log 56 = 2.01 for the intercept-only model; with it all
   digits (both methods, four fixed pairs, the UN and AR fixed fits).
2. Maximised to the optimum (projected Fisher scoring on the components with the bounds σ², τ² ≥ 0,
   −1/(J − 1) ≤ ρ ≤ 1 for CS and HCS, −1 ≤ ρ ≤ 1 for AR, HAR and UN), every model's log-likelihood is at least R's
   (up to 1.9e−10 higher: ishak HCS, where R stops at ρ = 0.99999999999 and the optimum is ρ = 1); the components
   agree with R's to 1e−7 relative and the coefficients to 1e−8.
3. **QE** is the generalised Q with V alone: r'V⁻¹r with the GLS residuals under V, df k − p: all digits.
4. **fit.stats**: the parameters are p plus the estimated components; ML: AIC = −2ll + 2n, BIC = −2ll + n log k,
   AICc = −2ll + 2nk/(k − n − 1), deviance −2(ll − ll_sat), ll_sat = −½(k log 2π + log|V|); REML: k − p in place of
   k in BIC and AICc, deviance −2ll. `fitstats()` of a REML fit gives its REML column.
5. **dfs = "contain"**: for each coefficient the number of levels l of a random effect within whose levels the
   column is constant, the fewest such; df l − p; otherwise k − p (konst: intercept 11 − 2 = 9, year 54; assink:
   intercept 17 − 3 = 14, deltype 97). test = "t": k − p for all; the F test uses the smallest df of the tested
   coefficients.
6. A one-sided formula in `mods` decides the intercept (`~ outcome - 1` has none). rStats.js's rma passed
   `intercept = true` to the formula, which added one to `~ x - 1` (a 1.5.0 bug, fixed in 1.27.0 for rma and rmaMv).
7. (After a first run of this experiment with a wrapper `mv(...)` that passed `...` on to rma.mv, which metafor's
   non-standard evaluation of `yi` cannot resolve: every fit failed with "Cannot find the object/variable ('..1')";
   the script now writes each call out in `tryCatch(rma.mv(..., control = tight), error = function(e) rma.mv(...))`.)
8. A first version of the optimiser stopped at ishak UN 0.37 below R's log-likelihood: all six correlations go to
   1 (a rank-one G), and once one sits at 1 the others can leave 1 only together (the correlation matrix must stay
   positive semi-definite), so the scoring step of a correlation at the bound was cut to nothing by the check and the
   variances barely moved. With a projected Newton step (the parameters at a bound whose step leaves the space held
   there) and, each iteration, the better of the steps with and without the parameters at a bound, it reaches R's
   optimum (+2e−8; ρ = 1 exactly where R has 0.9999999994).

## Experiment 3: profile, confint, robust, predict, vcalc (`meta127-mv2`, 2026-11-29)

konst (`~ 1 | district/school`), berkey UN, the bcg risk ratios with ablat (rma.uni) and a constructed set of nine
estimates in three studies for vcalc. Findings:

1. **robust** (rma.mv and rma.uni): the sandwich (X'WX)⁻¹ X'W [Σ_c e_c e_c'] W X (X'WX)⁻¹, e = y − Xb, W = M⁻¹ (rma.uni:
   diag 1/(v + τ²)), times n/(n − p) with `adjust = TRUE`; t tests with n − p df (n clusters), F(m, n − p): all to the
   fits' 1e−8 (the components differ at that level) and 1e−14 for rma.uni.
2. **predict** (rma.mv): se from vb; the prediction interval adds Σσ² and the τ² of the level given by `tau2.levels`
   (only when the model has one τ², without it); with several τ² and no `tau2.levels` the interval is NA. z or the
   fit's t; with a robust fit its df.
3. **confint** (rma.mv): profile-likelihood intervals, the bound of the space when the profile stays above
   ll − qchisq(level, 1)/2 there (ρ's upper limit 1). R's limits come from a root search with a loose tolerance:
   they agree to 1e−4 relative mostly, the small lower limit of berkey's τ²₂ less (R 9.6e−5, the root 5.47e−5).
4. **profile**: the default range of a variance is [est/4, 4 est] (konst σ²₁, σ²₂), of a correlation est ± 0.5
   within ±0.99999 (berkey ρ). Not explained: berkey τ²₂ (est 0.01173) has [est/4, 0.1], not 4 est = 0.0469.
5. **vcalc**: within a cluster (and subgroup) the correlation of two estimates is the product of
   - observations and types: 1 for the same (type, obs), with `obs` alone ρ for different obs, with `type` alone ρ
     for different types, with both ρ[1] for the same type and different obs and ρ[2] for different types;
   - time: φ^|t₁ − t₂|;
   - contrasts (grp1 − grp2): cov/√(var_a var_b) with cov the shared conditions' 1/w (with the signs) and var
     1/w1 + 1/w2 (w = 1 by default: 0.5 for a shared control);
   and the covariance is that times √(vᵢvⱼ): all entries to 1e−15. A block that is not positive definite gives the
   warning "The var-cov matrix appears to be not positive definite in cluster c." (`c.s` with a subgroup), in the
   order of the clusters.

## Experiment 4: rma.glmm (`meta127-glmm1`, 2026-11-29)

dat.bcg (OR: UM.FS, UM.RS, CM.AL, CM.EL, each ML and EE; UM.RS cor = TRUE; UM.FS nAGQ 1, coding 1, a moderator
ablat, test t; CM.EL with ablat), dat.hart1999 (IRR: UM.FS, UM.RS, CM.EL; IRLN), dat.pritz1997 (PLO, ML and EE), a
constructed set of seven tables with a double zero and an all-events table (UM.FS, CM.EL, CM.AL with drop00 TRUE and
FALSE); candidate glmer models of the same data; BiasedUrn's dFNCHypergeo at CM.EL's EE estimate. Findings, from a
first implementation on rStats.js's glmer and glm (and its own conditional likelihood) compared with these values:

1. **UM.FS** is glmer(cbind(events, non-events) ~ 0 + study + group + (0 + gc | study), nAGQ), two rows per study,
   the group 1/0 in the fixed part and gc = group − 1/2 (coding 1/2; coding 1: group, coding 0: 1 − group) in the
   random part: the candidate's β and τ² agree with rma.glmm's to 1e−5 (glmer's tolerance). The moderators enter as
   group × X. EE: the same by glm. **UM.RS** is glmer(... ~ 1 + group × X + (1 | study) + (0 + gc | study)), all its
   fits with nAGQ = 1 for ML (R's warning "Not possible to fit RE/ME model='UM.RS' with nAGQ > 1 ...") and with
   nAGQ for EE; `cor = TRUE`: (1 + gc | study); sigma2 the study intercepts' variance. **CM.AL**: glmer(cbind(ai,
   ci) ~ 0 + X + offset(log(n1/n2)) + (1 | study)); **IRR CM.EL** the same with log(t1/t2); **PLO** cbind(xi, mi) ~ X +
   (1 | study); **IRLN** xi ~ X + offset(log ti) + (1 | study), Poisson.
2. **CM.EL (OR)**: the log-likelihood Σ log ∫ P(aᵢ | n1ᵢ, n2ᵢ, m1ᵢ, exp(xᵢβ + u)) φ(u; 0, τ²) du with Fisher's
   noncentral hypergeometric P: maximised to the optimum it is 1e−9 above R's (R's integrate and nlminb); β to 2e−7,
   τ² to 4e−6; se to 2e−5 (R's numDeriv Hessian); the EE log-likelihood equals Σ log dFNCHypergeo at R's estimate.
3. **The saturated models**: UM.FS a group effect per study (2k parameters, deviance 0); UM.RS a group effect per
   study with the random intercepts (1 + group:study + (1 | study), the candidate's LRT 174.13168 against R's
   174.13168 with nAGQ 1, 174.13335 with nAGQ 7); CM.AL and the single-group models a parameter per study; CM.EL each
   table's conditional MLE. QE.LRT = −2 (ll_EE − ll_sat), QE.Wld the Wald statistic of the saturated parameters lying
   in span(X), df k − p: all digits for UM.FS, CM.AL, PLO, IRLN; UM.RS 1e−8 (LRT), 4e−3 (Wald, glmer's vcov).
   **Not resolved: CM.EL's QE.Wld for bcg is 268.59 in R, 163.09 from the tables' conditional MLEs and their exact
   variances** (UM.FS's is 163.16); for the constructed set they agree (3.6016, 8e−5).
4. **fit.stats**: the parameters: UM.FS k + p + 1 (k + p for EE), UM.RS 1 + p + 2 (EE 1 + p + 1) **and the same with
   cor = TRUE (the correlation is not counted)**, the others p + 1 (p); the observations for BIC and AICc 2k in the
   unconditional models, k otherwise. **The log-likelihood is not the same quantity for all models**: for the glmer
   fits of UM.FS, CM.AL, IRR CM.EL, PLO and IRLN it is that of the data given the conditional modes, ll_sat −
   deviance/2 (glmer's deviance(), the sum of the squared deviance residuals: 3.5935 for bcg UM.FS, ll −70.968),
   not the marginal one (−88.6 with the saturated constant, −19.47 as R's logLik for nAGQ 7 without it); for UM.RS it
   is R's logLik of glmer (with nAGQ > 1 without the saturated model's constant, lme4's convention: EE −127.18; ML with
   nAGQ 1 the Laplace one, −126.30) and the deviance −2 (ll − ll_sat) with the UM.RS saturated model; CM.EL the exact
   conditional log-likelihood. With these definitions all fit statistics agree to the fits' 1e−5 (the conditional ll
   is not maximised, so its difference has no sign).
5. **Zero tables**: with drop00 = FALSE the double-zero and all-events tables are counted in k (7) and the df (6),
   and in UM.FS's parameters, but change nothing else (UM.FS β −0.046493 against −0.046488 without them: their study
   effects at −+Inf contribute 0). rStats.js's glmer stops ("pwrssUpdate did not converge") when they are kept, so
   they are left out of the fits and counted as R does: k, df, AIC to 1e−6. CM.AL keeps the all-events table (an
   informative binomial) and leaves out the tables without events (no trials).
6. I2 = 100 τ²/(τ² + s²), H2 = (τ² + s²)/s² with s² = (k − 1) Σw/((Σw)² − Σw²) from the escalc yi, vi (Higgins and
   Thompson's typical variance): to the fits' 1e−5; EE fits I2 = 0, H2 = 1.

## Experiment 5: ranktest, labbe, baujat, weights, emmprep, meta's heterogeneity intervals (`meta127-misc1`, 2026-11-29)

1. **ranktest**: Kendall's tau of (yᵢ − θ̂)/√(vᵢ − 1/Σw) and vᵢ with θ̂ the equal-effects estimate: all digits; the
   p-value is cor.test's **exact** one when there are no ties **also for k = 60** (the normal approximation gives
   0.8184, R 0.8241 = the exact), the normal approximation with ties, without a warning.
2. **labbe** (rma.mh, rma.peto, rma(measure = ...)): x the second group's arm-level value (log odds, log risk, risk,
   log rate), y the first group's (`flip` swaps), with the fit's first add/to; cex = plim[1] + (plim[2] − plim[1])
   (w − min w)/(max w − min w), w = 1/√vᵢ, plim (0.5, 3.5): all digits.
3. **baujat**: rma.mh and rma.peto: x = (yᵢ − β̂)²/vᵢ, y = (β̂ − β̂₍₋ᵢ₎)²/se(β̂₍₋ᵢ₎)² (the fit without study i):
   all digits; rma.uni (Viechtbauer 2021): x = (yᵢ − ŷᵢ)²/(vᵢ + τ²), y = (ŷᵢ − ŷᵢ₍₋ᵢ₎)²/var(ŷᵢ₍₋ᵢ₎) with τ² estimated
   again without the study: all digits (also with a moderator).
4. **weights** (what forest shows): rma.mh OR the MH weights bc/n in percent, RD n1n2/n, rma.peto the hypergeometric
   variances V: all digits.
5. **emmprep**: emmeans on rma fits with a factor moderator (z: df Inf; knha: df k − p), pairs, type = "response"
   with the measure (exp for RR, given or from the fit): all digits.
6. **meta's heterogeneity intervals** (tau2, H, I2) use `level.hetstat` (0.95 by default) whatever `level` is: with
   level 0.8 the same intervals as by default, with level.hetstat 0.8 narrower ones (metagen and metabin). rStats.js
   used `level` (1.20.0 to 1.26.0): fixed with a new option `levelHetstat`.

## Experiment 6: what was left open, and the edge cases in R (`meta127-edge1`, 2026-11-29)

1. **CM.EL's Wald statistic** (experiment 4, item 3): computed in R from each table's conditional MLE (uniroot on
   BiasedUrn's meanFNCHypergeo) and the exact information varFNCHypergeo at it, Σwθ² − (Σwθ)²/Σw = **163.08938**,
   rStats.js's value; rma.glmm reports 268.59 with its default optimizer (nlminb) and 160.17 with bobyqa: R's value
   depends on its optimizer of the saturated model and is not the statistic it describes. rStats.js keeps the exact
   one (to be documented).
2. **profile's default range** (experiment 3, item 4): the upper end is **max(4 est, 0.1)**: berkey τ²₁ (4 est =
   0.1306) and τ²₂ (0.1); with the data scaled by 1/10 (variances by 1/100) all three upper ends are 0.1 (4 est =
   0.0013, 0.0005, 0.0026), the lower ends est/4.
3. **Edge cases** (R's results, to compare): rma.mh and rma.peto with all counts × 1e6 (β unchanged, se / 1000, Q,
   CMH, Tarone × 1e6); one table (QE 0, TA 0); two double-zero tables (β NA, k.yi 0); a table with an empty arm; no
   table with bc > 0 (β NA, the CMH test 2.33); IRR with a zero-event study; rma.peto with no events anywhere:
   "One of the two outcomes never occurred in any of the tables. Peto's method cannot be used.". rma.mv with yi ×
   1e−150 and vi × 1e−300: **R gives σ² = 0 and a log-likelihood of 18777** (the scale breaks its fit; the components
   should be 1e−300 times konst's); × 1e150 and 1e300: R scales correctly; a single-level factor (the warning and σ²
   fixed to 0); k = 2; three variances 0 ("There are outcomes with non-positive sampling variances.", QE NA); yi +
   1e8 (all digits but Q 3e−9); CS with ρ = 1 and UN with ρ = −0.99 fixed. ranktest with k = 3 (τ 1/3, p 1) and
   k = 2 (τ 1, p 1). vcalc with ρ = 1 (no warning for two estimates). rma.glmm: CM.EL with no events in group 1 of
   every table: "Cannot fit ML model"; UM.FS with the counts × 100; k = 2; PLO with zero counts.

## 7. The edge-case checks on rStats.js's side (2026-11-29, no new R run)

Against experiment 6's R values where R is right and the invariances where it breaks (`test/meta127edge.test.ts`):

1. rma.mh with person-time at times 1e±300: the variance of the log rate ratio was NaN (the events were divided by
   the times' power of two, and Σ R Σ S underflowed); the events and the times now each have their own power of two.
   The Breslow-Day and Tarone statistics at counts × 2^1000 overflowed (n1 m1 products): computed on the counts
   divided by their power of two and multiplied back (both are homogeneous of degree 1 in the counts).
2. The continuity correction of the CMH and the person-time MH tests: rStats.js clipped |Σa − ΣE| − 1/2 at 0; R does
   not ((0.38 − 0.5)² still gives 0.0136 for a set with a zero-event study): now as R.
3. rma.mv with yi + 1e8: the residuals lost their digits (σ² to 4e−2): the estimates less a large common value when
   the model has an intercept (added back to it); now the same fit as without it (R's own loses digits: σ² 3e−7).
4. rma.mv with a moderator × 1e−200: the slope's variance (1e394) overflowed to Inf: the standard errors from the
   internal covariance with each row of the back-transformation normalised, QM in the fit's coordinates when the
   intercept is not tested. rma.glmm with a moderator × 1e±200 or + 1e8 was singular in glmer and glm: the moderators
   are standardised for the fits (powers of two and a shift) and the coefficients mapped back (R rescales non-dummy
   moderators to z-scores for CM.EL, per its help page).
5. Checked without changes: rma.mh and rma.peto counts × 1e6 (R), × 2^±1000 and 1e±300 (β, se/√c, Q·c; Peto's
   N − 1 makes it not exactly invariant and counts below 1 make N − 1 negative), one table, double zeros, empty
   arms, Peto without events (R's error); rma.mv estimates × 1e±150 with variances × 1e±300 (the fit scaled, where R
   gives σ² = 0), variances 0 (R's warning), single-level factors, k = 2, fixed ρ = 1 and −0.99 (a τ² at the bound
   0), a confint at the bound, a missing value, three nested levels with k = 400 (within a minute); robust and vcalc
   at 1e±150/1e±300; rma.glmm with counts × 100, k = 2, PLO with zeros, CM.EL without events (error), large tables;
   ranktest at 1e±150.
