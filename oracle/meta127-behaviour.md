# How metafor's rma.mh, rma.peto, rma.mv, rma.glmm and their companions behave (1.27.0)

The specification of rStats.js's `rmaMh`, `rmaPeto`, `rmaMv` (with `profileRmaMv`, `confintRmaMv`, `predictRmaMv`,
`robustRma`, `vcalc`), `rmaGlmm`, `ranktest`, `emmprep`, `labbePlotData`, `baujatPlotData`, forestPlotData's metafor
fits, escalc's new measures and meta's `levelHetstat`, written from the experiments in `experiments/meta127-log.md`
(R 4.6.2 x86_64, metafor 5.2.1, metadat 1.6.0, meta 8.5.0, lme4 2.0.6, BiasedUrn 2.0.12, emmeans 2.0.4; Issue #577).
Clean room: the help pages of metafor and meta read as text, the cited papers, and the output of exported functions;
no source of R or of the packages. The fixture: `test/fixtures/meta127.json` (`oracle/meta127.R`, copies of the
experiments).

## rma.mh and rma.peto (log 1, 6)

1. Data: 2x2 tables (ai, bi, ci, di, or ai, ci with n1i, n2i) for OR, RR, RD; events and person-times (x1i, t1i, x2i,
   t2i) for IRR and IRD. `add` (1/2), `to` ("only0"), `drop00` (TRUE) each of length 1 or 2: the first for the study
   estimates (escalc), the second for the method (default: no correction, no table dropped).
2. MH: OR log(ΣR/ΣS) with Robins-Breslow-Greenland's variance; RR log(Σ a n2/N / Σ c n1/N) with Greenland-Robins';
   RD Σ (a n2 − c n1)/N / Σ n1 n2/N with Sato-Greenland-Robins'; IRR and IRD likewise with person-times. Not finite
   (no table with S > 0): NA.
3. Tests: CMH (OR, continuity correction with `correct`), MH for person-time (IRR); Tarone's TA = BD − (Σa − ΣÂ)²/ΣV̂
   with BD the Breslow-Day statistic at the MH odds ratio (both returned, df = tables with free margins − 1); CO the
   CMH statistic with the N³ variance. QE Cochran's Q about the MH estimate with the escalc values; Peto's QE
   Σ(O − E)²/V − (Σ(O − E))²/ΣV. I² = (QE − df)/QE, H² = QE/df; fit statistics of the equal-effects model (one
   parameter; AICc with max(k − 2, 1)).
4. Peto without any event (or only events) in every table: R's error text.

## rma.mv (log 2, 3, 6)

1. M = V + Σ σ²ⱼ ZⱼZⱼ' + the inner | outer terms (CS, HCS, UN, ID, DIAG, AR, HAR; at most two, the second with γ², φ);
   nested `~ 1 | a/b` gives the terms a and a/b. ML: −½(k log 2π + log|M| + r'M⁻¹r); REML: −½((k − p) log 2π + log|M| +
   log|X'M⁻¹X| + r'M⁻¹r) + ½ log|X'X| (all digits at fixed components).
2. Bounds: σ², τ² ≥ 0; CS and HCS ρ ≥ −1/(J − 1); AR, HAR, UN |ρ| ≤ 1 with UN's correlation matrix positive
   semi-definite; a single-level factor's σ² fixed to 0 (R's warning); UN pairs never in the same outer level fixed
   to 0. Maximised by projected Fisher scoring to the optimum.
3. QE with V alone; QM over btt (default all but the intercept); test t: k − p, or `dfs = "contain"` (the fewest
   levels of a random effect within which the column is constant, minus p); fit statistics with p + the estimated
   components (REML: k − p observations).
4. profile: one component, default range [est/4, max(4 est, 0.1)] (correlations est ± 0.5 within ±0.99999), 20
   steps; confint: the profile-likelihood interval (the bound of the space when the profile stays above the cut);
   predict: Σσ² and the τ² (γ²) of the given inner level added for the prediction interval; robust: the sandwich by
   cluster with n/(n − p), t(n − p) and F(m, n − p).
5. vcalc: the correlation within a cluster (and subgroup) is the product of the obs/type correlation, φ^|Δt| and the
   contrasts' shared conditions; R's warning for blocks that are not positive definite.

## rma.glmm (log 4, 6)

1. Models as glmer (and glm) fits: UM.FS (study fixed effects, the group ±1/2 in the random part), UM.RS (random study
   intercepts; nAGQ 1 with ML), CM.AL (binomial a | a + c with offset log(n1/n2)), CM.EL (OR: the noncentral
   hypergeometric likelihood integrated over the normal random effect; IRR: the binomial), PLO, IRLN.
2. Heterogeneity: QE.LRT = −2(ll_EE − ll_sat), QE.Wld the Wald test of the saturated parameters in span(X), df k − p.
3. fit.stats: metafor's log-likelihoods (see Choice 7), the parameters as R counts them except UM.RS's correlation
   (Choice 6), observations 2k for the unconditional models.
4. Tables without information (drop00 = FALSE): counted in k, df and UM.FS's parameters, left out of the fits.

## ranktest, labbe, baujat, emmprep, meta (log 5)

1. ranktest: Kendall's tau of the standardized deviations and the variances, exact p without ties (any k).
2. labbe: arm-level values (group 2 on x), cex rescaled to plim from 1/√v; baujat (mh, peto, uni) as in the log.
3. emmprep: the reference grid of the moderators' formula, df Inf (z) or the fit's (t, knha, contain: the smallest),
   the back-transformation from the measure.
4. meta: the heterogeneity intervals (tau2, tau, H, I2) at `levelHetstat` (0.95), not `level` (a fix of 1.20.0).

## Choices (R not imitated, or decided for rStats.js)

All eleven confirmed by the user on 2026-11-29, each as recommended.

1. **[decided 2026-11-29: as recommended] rma.mv and rma.glmm are maximised to the optimum.** R's nlminb (rma.mv) and glmer/nlminb (rma.glmm)
   stop near it: the components differ from R's by up to 1e−5 relative (rma.glmm UM.RS's se by 4e−3: glmer's
   vcov at its stopping point); the log-likelihood is never below R's. Recommended: keep (as lmer, clmm, coxme).
2. **[decided 2026-11-29: as recommended] Correlations at the bound are exactly ±1** (R: 0.99999999999, ishak HCS/UN): the projected method
   reaches the boundary. Recommended: keep.
3. **[decided 2026-11-29: as recommended] rma.mv at tiny scales.** With estimates × 1e−150 and variances × 1e−300 R gives σ² = 0 and a wrong
   log-likelihood; rStats.js fits at unit scale (powers of two) and maps back: the same fit scaled. Recommended: keep
   (R not imitated; documented in differences-from-r).
4. **[decided 2026-11-29: as recommended] CM.EL's QE.Wld is the exact Wald statistic** of the tables' conditional MLEs (163.089 for bcg, the
   value R itself gives from BiasedUrn's exact moments), not R's 268.59, which depends on its optimizer (bobyqa:
   160.17). Recommended: keep. A table at the end of its support (MLE ±Inf) contributes 0 (its weight → 0).
5. **[decided 2026-11-29: as recommended] confint's limits are the roots** of the profile at the cut (R's root search is looser: 1e−4
   relative, and berkey's τ²₂ lower limit 5.47e−5 against R's 9.6e−5). Recommended: keep.
6. **[decided 2026-11-29: as recommended] rma.glmm UM.RS with cor = TRUE counts the correlation** as a parameter of AIC, BIC and AICc (R does
   not: its AIC is 2 lower). Recommended: count it (a parameter is estimated).
7. **[decided 2026-11-29: as recommended] rma.glmm's log-likelihoods are metafor's**: for the glmer fits of UM.FS, CM.AL, IRR CM.EL, PLO and
   IRLN the log-likelihood of the data at the conditional modes (ll_sat − deviance/2), for UM.RS lme4's logLik
   (without the saturated constant when nAGQ > 1). These are not the marginal log-likelihoods that the fits maximise,
   but they are R's fit statistics. Recommended: report R's (compatibility), document it, and keep the marginal
   ones out of the result (a later version could add them).
8. **[decided 2026-11-29: as recommended] drop00 = FALSE in UM.FS, CM.EL and CM.AL**: the tables without information are left out of the
   glmer fits (rStats.js's glmer stops on them) and counted in k, the df and the parameters as R does; the estimates
   are R's limits (R's own differ by 1e−5 from those without the tables). Recommended: keep.
9. **[decided 2026-11-29: as recommended] profile's default upper end max(4 est, 0.1)** is R's (scale-dependent); kept for compatibility,
   `xlim` gives any range. Recommended: keep R's. (The user asked where 0.1 comes from: not documented, found only by experiment 6; at small scales of the data the default range is far wider than the profile's peak, so pass `xlim` there: documented.)
10. **[decided 2026-11-29: as recommended] meta's heterogeneity intervals follow levelHetstat**, not `level` (a breaking fix: from 1.20.0 to
    1.26.0 they followed `level`, which R does not). Recommended: fix (as R).
11. **[decided 2026-11-29: as recommended] rma with a formula in `mods` decides the intercept by the formula** (`~ x - 1` has none; before
    1.27.0 rma added one, a 1.5.0 bug). Recommended: fix (as R).
12. Not offered: rma.mv's R (known correlation matrices), the spatial and CAR structures, GEN, sparse; robust's
    clubSandwich (CR2); vcalc's time2 and rvars; rma.glmm's RR, RD, PLN, PR and the other packages; the plotting
    itself.

## 1.35.0: the rest (experiments/feat135-metafor-log.md)

rma's estimators PMM, GENQ and GENQM with user weights, vcalc's time2 and rvars, robust's clubSandwich (CR2) and
rma.glmm's experimental measures RR, RD, PLN and PR (metafor 5.2.1; the fixture `test/fixtures/metafor135.json` from
`oracle/metafor135.R`, the tests `test/metafor135.test.ts`).

1. rma: `weights` (user-defined, any estimator): b = (X'AX)^-1 X'Ay with the covariance (X'AX)^-1 X'A M A X (X'AX)^-1,
   M = diag(vi + tau2); tau2 of the other estimators unchanged; QE, I², H² the inverse-variance ones; knha's factor the
   inverse-variance Q(tau2)/(k − p). GENQ: tau2 = (Q_a − tr(P_a V)) / tr(P_a) truncated at 0, se.tau2 =
   sqrt(2 tr(P_a M P_a M)) / tr(P_a); GENQM: P(Q_a ≤ q_obs | tau2) = 1/2 (Q_a a weighted sum of chi2_1 with the
   eigenvalues of S^(1/2) P_a S^(1/2)), se.tau2 GENQ's at its estimate; PMM: Q(tau2) = qchisq(0.5, k − p). GENQ and
   GENQM require weights (R's error).
2. confint: type "GENQ" (default for GENQ and GENQM; R's error for other fits) the roots of P(Q_a ≤ q_obs) = 1 − α/2
   and α/2 with moderators; PL of a weighted fit with the likelihood at the weighted coefficients.
3. robust, the forest weights, baujat and regtest of a weighted fit use the weights.
4. vcalc time2: conditions (group, time) with means of variance 1/w and covariance phi^|t − t'| / sqrt(w w') within a
   group; the estimate the contrast of its two conditions; obs/type's rho multiplies. rvars: V_ab = r_ab sqrt(v_a v_b)
   from the lower triangle given row by row (diagonal included).
5. robust clubSandwich: CR2 (Pustejovsky and Tipton 2018), Satterthwaite df per coefficient, HTZ F on (m, η − m + 1).
6. rma.glmm RR, RD (UM.FS, UM.RS) and PLN, PR: OR's and PLO's models with the binomial log and identity links, R's
   warning that the measure is experimental; escalc's PLN and PR.

### Choices of 1.35.0

All **decided as recommended (awaiting the user's confirmation)**.

13. **`weights` for every estimator, as R** (the coefficients weighted, tau2 unchanged except GENQ and GENQM). A NaN
    weight is an error (as NaN in yi and vi; R omits the study), a weight 0 is kept (R's values are those without the
    study), all weights 0 an error ("Model matrix is not full rank."; R: "singular matrix 'a' in solve").
    Alternatives: weights only for GENQ and GENQM (not R's behaviour). Recommended: as R.
14. **PMM and GENQM solved to the root** (relative 1e-14), as PM (D0666); R's uniroot stops at eps^0.25 (6e-5
    relative in tau2 on bcg). Recommended: keep (control `tol` gives R's rule for PMM).
15. **PMM's se.tau2 is rStats.js's delta method** (PM's, D0667: R's formula unknown; 8 % apart on bcg). Recommended:
    keep and extend D0667 to PMM.
16. **The GENQ interval's bounds are the exact roots**; R's differ by up to 1e-3 relative on bcg and 6e-3 on random
    data, also with control tol 1e-13 (an independent Imhof integral confirms rStats.js's: NEW-metafor-1). Recommended:
    keep.
17. **GENQM where R's distribution of Q_a fails** (a weight 0 or 1e−9 beside positive ones; k = 200): R gives 0 and an
    empty interval; rStats.js solves the equation (closed form with one df; P = 1/2 to 1e-12). NEW-metafor-3.
    Recommended: keep.
18. **confint(type = "GENQ") only for GENQ and GENQM fits** (R's error text). Recommended: as R.
19. **vcalc rvars with the rows of a cluster not consecutive: an error** ("With 'rvars', the rows of each cluster must
    be consecutive."); R pairs rows of different clusters (its help requires consecutive rows). Alternatives: use the
    rows in data order within each cluster (well defined, but not R's). Recommended: the error.
20. **vcalc's weights near 1e200** (time2 and the grp path of 1.27.0): the square roots taken apart (NaN before).
    Recommended: keep (a fix of 1.27.0's path too).
21. **robust's clubSandwich is computed by rStats.js** (the option's name is R's; the package is not in the oracle
    image, so it is not compared with clubSandwich): the CR2 of Pustejovsky and Tipton (2018) with D_j'D_j = Phi_jj; it
    equals sandwich's vcovCL(type = "HC2") (Bell and McCaffrey's adjustment of the whitened model) where the variances
    are equal within each cluster and for clusters of one estimate, and differs (3 % in the example) otherwise;
    Satterthwaite and HTZ from the papers, checked against their closed forms (balanced: J − 1). Alternatives: not
    offering it until clubSandwich can be compared. Recommended: offer it, documented as not compared, and compare when
    clubSandwich is added to the image.
22. **rma.glmm's RR, RD, PLN and PR as R's experimental measures** (with R's warning; CM.EL and CM.AL R's error). RD and
    PR with ML are not fitted by rStats.js's glmer (identity link; its error) where R's lme4 fits with a Hessian
    warning: remaining. Recommended: offer the measures, the identity-link ML fits left as an error until glmer handles
    them.
23. **PLN's proportion 1 and PR's 0 or 1 in EE fits**: R's "Cannot fit saturated model" with the tests and the deviance
    NA (as R). rStats.js's glm starts from the least squares of the link where the family's starting means give no
    valid fit (R's glm fits these).
24. Not offered (still): rma.mv's `R` (known correlation matrices), the spatial, CAR and GEN structures and `sparse`;
    confint's type "HT".
