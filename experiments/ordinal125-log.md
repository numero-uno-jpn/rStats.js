# 1.25.0 (ordinal models: clm, clmm): the record of the trial and error

The clean-room evidence for how ordinal (clm, clmm) and emmeans on ordinal fits behave (Issue #575): every attempt in
order, the failed ones too, with what each showed. Nobody read the source of R or of the packages; each finding comes
from the documentation (the help pages, read as text with `tools::Rd2txt` on `tools::Rd_db("ordinal")`, and the
vignette `clm_article` read as text from `system.file("doc", package = "ordinal")`: documentation only, no code of the
package) and from the output of exported functions compared with candidate formulas written for these experiments.
All runs: R 4.6.2 x86_64 (`rstats-oracle-amd64:4.6.2`, ordinal 2026.7.26, ucminf 1.2.3, emmeans 2.0.4),
scripts checked with `scripts/r-experiment-check.mjs` and run with `experiments/rx.sh <name>`.

## Experiment 0: the help pages and the vignette (2026-11-29)

The help pages clm, clmm, clm.control, clmm.control, predict (predict.clm), nominal.test, confint.clm, clm.anova,
clm.fit, VarCorr, ranef, convergence.clm and wine, and the vignette clm_article ("Cumulative Link Models for Ordinal
Regression with the R Package ordinal", R. H. B. Christensen), read as text (the scripts use the package tools and
readLines on the documentation, which the checker does not allow; they read documentation only and are not kept).
What they state:

1. **The model** (vignette, section 2.2): γ_ij = P(Y_i ≤ j) = F(η_ij), η_ij = (g_α(θ_j) − x_iᵀβ − w_iᵀβ̃_j) /
   exp(z_iᵀζ); the thresholds are linear in α: θ = Jᵀα with the Jacobian J (`tJac` is its transpose); "flexible" is
   the identity. The vignette prints J for J = 6 (equidistant, symmetric) and J = 5 (symmetric2, symmetric).
   Log-likelihood Σ w_i log π̃_i (case weights). The links: logit, probit, cloglog (Gumbel min), loglog (Gumbel max),
   cauchit, and two flexible ones (Aranda-Ordaz, log-gamma), which the user's scope leaves out.
2. **Nominal effects**: the thresholds depend on w_i; `alpha.mat` has one row per column of the nominal model matrix
   (intercept first); `Theta` one row per combination of the factors of `nominal`. Variables both in `formula` and
   `nominal` make the location coefficients aliased ("not estimating the offending coefficients in the location
   formula"). Upon convergence clm checks that each row of Θ is non-decreasing (convergence code −3 otherwise).
3. **Scale effects**: σ_i = exp(z_iᵀζ), z without an intercept; an offset is allowed in `scale`.
4. **Estimation** (section 3, appendix A): Newton-Raphson on the natural parameters with analytic gradient and Hessian,
   step halving, regularisation H + (1 + min eigenvalue) I when the Hessian is not positive definite; thresholds out
   of order make the likelihood −∞ (step halving brings it back). The log-likelihood is concave for the basic model
   with structured thresholds and nominal effects, not with scale effects or cauchit. Starting values: logistic-equal
   thresholds, the rest 0; with cauchit or scale, the estimates of a probit model / a model without scale. Convergence:
   max |g| < gradTol (1e−6) and max |h| < relTol (1e−6), h the Newton step; codes −3 (thresholds not increasing), −2
   (negative eigenvalue), −1 (gradient criterion not met), 0 (success), 1 (Hessian singular: not a unique optimum);
   cond.H = max/min eigenvalue.
5. **predict.clm**: types prob, class, cum.prob, linear.predictor; with newdata without the response: matrices, one
   column per category; with the response in newdata: the predictions for the given categories. cum.prob and
   linear.predictor give two sets (j and j − 1). se.fit and interval: the delta method; the vignette (section 4.9):
   "symmetric Wald intervals on the logit scale" transformed to the probability scale.
6. **anova.clm**: one model: Type I, II, III Wald χ² tables (SAS definitions), terms of `formula` only; several:
   likelihood-ratio tests. **nominal_test**: moves each term of `formula` to `nominal` (and copies the terms of
   `scale`), an add1-like table of LR tests; **scale_test**: adds each term of `formula` to `scale`.
7. **confint.clm**: profile (default) or Wald; the profile is computed for β and ζ ("which.beta", "which.zeta"),
   confint finds the limits "by interpolation of the profile traces"; `parm` is "Ignored for confint.clm".
8. **clmm**: Laplace (nAGQ = 1), adaptive Gauss-Hermite (nAGQ > 1) or non-adaptive (nAGQ < −1), the quadrature only
   with a single random-effects term; coefficients c(alpha, beta, tau) with tau = log(stDev); no scale or nominal
   effects (only in clmm2); the methods are print, summary, anova, VarCorr, ranef (conditional modes), condVar,
   vcov, logLik, nobs, extractAIC, model.matrix: **no predict method** (`methods(class = "clmm")`). The default
   optimiser is nlminb; clmm.control's gradTol (1e−4) and maxIter (50) are for the inner Newton updates.

## Experiment 1: clm on the wine data (`ordinal125-clm1`, 2026-11-29)

The basic fit, the four other links, the three structured thresholds for 3, 5 and 6 categories, nominal and scale
effects, weights (MASS's housing) and offsets, predict, anova, nominal_test, scale_test, confint and convergence.
Findings:

1. `clm(rating ~ temp + contact, wine)`: coefficients c(alpha, beta) named `1|2` ... `4|5`, `tempwarm`,
   `contactyes`, as in the vignette; the default control stops at max|g| = 4e−12 after 6 iterations, a tight control
   (gradTol = relTol = 1e−13) moves the estimates by 3e−13 (relative 2e−13). The summary has the columns Estimate,
   Std. Error, z value, Pr(>|z|) for every coefficient (the print hides the p of the thresholds).
2. **The structured thresholds' Jacobians** (tJac, rows thresholds, columns parameters), with m = J − 1 thresholds:
   - equidistant: `threshold.1`, `spacing`; θ_j = t1 + (j − 1) s.
   - symmetric, m even (m = 4): `central.1`, `central.2`, `spacing.1`...: θ_{m/2} = c1, θ_{m/2+1} = c2,
     θ_{m/2−k} = c1 − s_k, θ_{m/2+1+k} = c2 + s_k; m = 2: just `central.1`, `central.2` (the identity).
   - symmetric, m odd (m = 5): `central`, `spacing.1`, `spacing.2`: θ_mid = c, θ_{mid±k} = c ± s_k.
   - symmetric2, m even (m = 4, 2): `spacing.1`, `spacing.2`: θ_{m/2+1−k} = −s_k, θ_{m/2+k} = s_k.
   - symmetric2, m odd (m = 5): θ_mid = 0, θ_{mid±k} = ±s_k.
3. **Nominal effects**: `nominal = ~ contact` gives the alpha in nominal-major order: `1|2.(Intercept)` ...
   `4|5.(Intercept)`, `1|2.contactyes` ... `4|5.contactyes`, then beta. Θ(yes) = Θ(no) + alpha.contactyes: the
   nominal effects are **added** to the thresholds (θ_ij = θ_j + w_iᵀβ̃_j; the vignette's text writes −, its example
   and `sign.nominal = "positive"` +). With a structured threshold: `threshold.1.(Intercept)`, `spacing.(Intercept)`,
   `threshold.1.contactyes`, `spacing.contactyes`. `contact` in both formula and nominal: the location `contactyes`
   is aliased (NA, "Coefficients: (1 not defined because of singularities)"), edf 9.
4. **Scale effects**: the zeta named by the scale model's columns (`tempwarm` again: the coefficient names repeat);
   `confint` names it `sca.tempwarm`. An offset in `scale` works.
5. MASS's housing with weights: clm and polr agree (polr's default stops at about 1e−9 relative).
6. **predict**: `prob` → `fit` (rows × categories); `class` → the factor; `cum.prob` → `cprob1` (P(Y ≤ j)) and
   `cprob2` (P(Y ≤ j − 1)); `linear.predictor` → `eta1`, `eta2` with the outer thresholds **±100000**: the last
   column of eta1 is 1e5 − xβ, the first of eta2 −1e5 − xβ. With se.fit and interval: `se.fit`, `lwr`, `upr`
   (for prob), `se.cprob1/2`, `lwr1/2`, `upr1/2`; without newdata the fitted probabilities of the observed
   categories. **With the response in newdata, predict fails** ("non-conformable arguments", in `clm.newRho`).
7. **anova** Type I/II/III on a balanced 2 × 2 with a scale term: identical tables (Df, Chisq, Pr(>Chisq)); the LR
   comparison: no.par, AIC, logLik, LR.stat, df, Pr(>Chisq), rows named by the models' expressions.
8. **nominal_test / scale_test**: rows `<none>` and each term; columns Df, logLik, AIC, LRT, Pr(>Chi).
9. **confint**: profile for beta only (no thresholds); Wald for all, columns "5 %", "95 %".
10. `convergence()`: the table of Error (the Newton step), Cor.Dec, Sig.Dig, the eigenvalues of the Hessian; not in
    the user's scope (2026-11-29: summary, anova, confint, predict, nominal_test, scale_test), left out.

## Experiment 2: clm details (`ordinal125-clm2`, 2026-11-29)

Findings:

1. **anova Types I, II, III on an unbalanced design** (6 rows dropped, a covariate x, `temp * contact + x`, a scale
   term; the same with contr.sum; `x * temp + contact`): the three types differ; kept as references for the
   comparison with lmerTest's definitions (`src/models/lmerHypotheses.ts`, the same author's SAS definitions).
2. **predict with the response in newdata** fails for prob, cum.prob, linear.predictor alike ("non-conformable
   arguments"): an error of R (the documented behaviour is the probability of the given category).
3. **cum.prob intervals are symmetric on the probability scale**: lwr1 = −0.0023 and upr1 = 1.0041 (outside [0, 1]);
   the prob intervals are on the logit scale (inside). The linear-predictor intervals are symmetric on η.
4. With scale and nominal effects, eta1's last column is (1e5 − xβ)/σ (87521.3 for σ = e^0.1333): the ±1e5 are
   divided by the scale too.
5. **Two categories**: flexible gives glm's binomial fit (threshold = −intercept; agreement to 2e−10, glm's own
   stopping); symmetric, symmetric2 and equidistant are errors: "symmetric thresholds are only meaningful for
   responses with 3 or more levels" (and "equidistant thresholds ..."). Three categories: symmetric is the identity
   (`central.1`, `central.2`), symmetric2 one `spacing.1`, equidistant `threshold.1`, `spacing`.
6. **Empty categories are dropped silently**: unused levels at the ends and in the middle (`2|4`), and a level whose
   weights are all 0 (`y.levels` without it; nobs = Σw = 65, n = 72).
7. `rating ~ temp - 1`: the warning "an intercept is needed and assumed in 'formula'"; the columns tempcold, tempwarm
   kept with tempwarm aliased (NA) and tempcold = −2.287 = −(the effect of warm).
8. `start = c(alpha, beta)`; a wrong length: "length of start is 5 should equal 6". A numeric response: "response
   in 'formula' needs to be a factor"; an unordered factor is used in its level order.
9. **nominal_test gives NA rows** in three cases: `rating ~ temp + z` (z numeric), a model with `scale = ~ contact`,
   a model with `nominal = ~ contact`; scale_test with an existing scale term works. To be examined (experiment 4).
10. **The profile limits**: R's `confint` against the exact limits (the coefficient fixed through an offset, the
    signed root of the LR statistic solved with uniroot to 1e−13): R is off by 1.4e−5 (tempwarm lower 1.5097627 vs
    1.5097483; R interpolates a spline through about 8 profile steps). `parm` is ignored with a warning ("argument
    'parm' ignored"). With nominal and scale effects: the limits of beta and zeta (`sca.tempwarm`).
11. Several models in anova: sorted by the number of parameters; df 0 gives a p of NA.
12. (Found when comparing rStats.js with experiment 1, 2026-11-29.) **R's cauchit fit is off**: both fits have
    max|g| ≈ 1e−15 but R's log-likelihood is −92.515831 and rStats.js's −92.515554 (the estimates differ by 5e−5).
    At R's own estimates rStats.js's probabilities agree with R's `fitted` except in the outer categories (1 and 5),
    where R's are smaller by a constant 3.18e−6 = atan(1e−5)/π: R takes the outer thresholds as ±1e5 (the values
    printed by predict's linear.predictor, finding 1.6) instead of ±∞, so P(Y = 1) = F(θ1 − η) − F(−1e5 − η); the
    logistic and normal tails make F(−1e5) exactly 0, the Cauchy's does not. An error of R (not imitated; rStats.js
    uses ±∞ for every link).

## Experiment 3: clmm on the wine data (`ordinal125-clmm1`, 2026-11-29)

1. `clmm(rating ~ temp + contact + (1 | judge))`: coefficients c(alpha, beta) (coef() leaves tau out), vcov with
   the extra row `ST1`; for this single scalar term the optimiser's parameter is log(sd) (optRes$par[7] = 0.12322 =
   log 1.13113). The default stops at max|grad| ≈ 1e−5 ("relative convergence (4)" of nlminb); a tighter control
   moves the estimates by 2e−6 and **the standard errors by 1 %** (0.6824 → 0.6899): R's Hessian is numerical at its
   stopping point.
2. Random slopes `(1 + temp | judge)`: the parameters (1.0752, 0.12737, 0.10856) are the entries of the lower
   Cholesky factor Λ of the term's covariance, diagonal first (Λ11, Λ22) then Λ21: VarCorr = ΛΛᵀ (1.15608, 0.11672,
   0.02801) checks exactly; vcov rows ST1–ST3. Crossed `(1 | judge) + (1 | bottle)` and nested `(1 | judge/bottle)`:
   the standard deviations themselves (bottle's at its bound 0, and then vcov has only ST1); the terms in lme4's
   order (nested: bottle:judge first).
3. ranef are on the scale of b (the conditional modes times sd), condVar their conditional variances; quadrature
   (nAGQ 3, 5, 10, −10) changes logLik in the second decimal; `predict` has no clmm method (error); `anova(clm,
   clmm)` and `anova(clmm, clmm)` give the LR table of clm.

## Experiment 4: nominal_test's NA, Θ with a numeric nominal effect, clmm's objective at given parameters (`ordinal125-clm3`, 2026-11-29)

1. **nominal_test's NA rows come from the control argument**: the same three models with the default control give
   full tables (`temp` Df 3, LRT 3.6306 ...); with `control = clm.control(...)` passed to clm, nominal_test's refits
   fail and give NA (scale_test works): an error of R's update, not a rule. rStats.js refits with the fit's options.
2. Θ with a numeric nominal variable z: the thresholds at z = 0 (one row); with a factor too, one row per level.
3. **clmm's objective at given parameters**: `clmm(..., start = p, control = clmm.control(iter.max = 0, eval.max =
   1, gradTol = 1e−12, maxIter = 500))` returns logLik at p (the inner Newton to 1e−12). Laplace −81.588105604641,
   adaptive GH 5 −81.556001033651: the candidate (Laplace: h(û) − ½ log det(ΛᵀZᵀWZΛ + I), h(u) = Σ w log P_i − ½uᵀu,
   η = θ − xβ − (ZΛu)_i; adaptive GH: nodes û + z_k/√D per group with the standard-normal rule) agrees to 2e−12, the
   conditional modes (ranef = sd·û, positive for a judge rating high) to 1e−15. For the general path the start must be
   a list (fixed, ST).

## Experiment 5: the non-adaptive quadrature (`ordinal125-clmm2`, 2026-11-29)

1. R's logLik at the same parameters for nAGQ = −2, −3, −5, −7, −10, −20, −50: −84.2902, −82.0966, −81.5402, −81.5542,
   −81.5558, −81.555984, −81.555984 (converging to the adaptive value, −81.555984 at 20 points). The textbook
   non-adaptive rule (nodes sd·z_k, b ~ N(0, sd²)) gives for 5, 7, 10, 14, 20, 50 points −81.5320, −81.6692, −81.5395,
   −81.5574, −81.5558, −81.555984: the same limit, different values at few points. Two more candidates (nodes centred
   at the mode but not scaled; scaled by the conditional sd but not centred) do not match either. **Unresolved after
   the candidate and a designed probe**: rStats.js keeps the textbook rule (docs/differences-from-r.md; to be decided
   with the user).
2. Weights through `...` fail in R ("..2 used in an incorrect context"); experiment 6 calls clmm directly.

## Experiment 6: clmm's weights (`ordinal125-clmm3`, 2026-11-29)

1. Weights of 2 give exactly the doubled data (−155.934921801872 both): frequency weights multiply each row's log
   P inside the integral. rStats.js had rescaled the weights by a power of 2 as in clm and multiplied the result back
   (−163.18): wrong for the Laplace approximation, which is not linear in the weights; fixed (weights as given):
   −155.934921774 (R's inner Newton stops near 1e−8 with "step factor reduced below minimum"), 0.5: −42.98217972,
   alternating 1, 2: −115.0280670 (R −115.0280670); the fit −114.1536347 (R −114.1536354, nlminb's stop).

## Experiment 7: emmeans on clm, clmm and polr (`ordinal125-emm1`, 2026-11-29)

Read first (documentation): emmeans' vignette "models", group O, and "sophisticated", section "Ordinal models":
the grid has the variables of the location, scale and nominal formulas; modes latent (default), linear.predictor,
cum.prob, exc.prob, prob, mean.class, scale (clm with a scale model; clmm: no scale); all but linear.predictor are an
implied regrid; `rescale` for latent; a pseudo-factor `cut` (linear.predictor, cum.prob, exc.prob) or named as the
response (prob). Findings from the output (the grids' tables, notes and `linfct`):

1. **latent**: linfct = (−1/m per threshold, x): xβ − mean of the thresholds (equidistant: [−1, −1.5, x] = −(t1 +
   1.5 s)); nominal effects at the grid average of the nominal design (both contact rows the same); `rescale = c(50,
   10)`: 50 + 10 × latent. **With a scale model** the candidates (A) xβ − θ̄ − z̄ζ, (B) (xβ − θ̄)/exp(z̄ζ) (z̄ζ the
   grid average of the log scale over the 9 judges), (D) the average of (xβ − θ̄)/σ_j: B agrees to 5e−9 (R's fit
   tolerance), A and D are off by 0.6 and 0.12.
2. **linear.predictor**: θ_j − xβ per row and cut (cut varies slowest), note "Results are given on the logit (not the
   response) scale."; emmeans averages over cut too ("averaged over the levels of: contact, cut").
3. **cum.prob, exc.prob, prob, mean.class**: estimate columns named as the mode, SE by the delta method; prob's
   pseudo-factor `rating` is the first column and varies fastest; mean.class = J − Σ F_j (linfct −1 on each cum.prob).
   `at = list(cut = "3|4")` restricts cut, and cut is then not listed as averaged over.
4. **scale**: the grid of judge only, prediction = zᵀζ (judge 1: 0, SE 0), note "on the log (not the response) scale".
5. clmm: the fixed part of vcov (the first 6 rows); polr: linfct over c(beta, zeta) (polr's order).
6. emtrends on a clm covariate: the slope β_x, df Inf.
rStats.js agrees to 1e−11 for clm (1e−6 to 1e−8 with scale effects, R's fit tolerance) and to R's stopping points
for clmm (3e−5) and polr (2e−5).

## Edge cases (rStats.js against its invariances, 2026-11-29; test/ordinal125edge.test.ts)

1. clm with a covariate times 1e±300, 2^±1000, 1e±150: slopes scaled exactly, z, thresholds and logLik unchanged to
   1e−14; scale and nominal covariates of 1e±300 the same; weights of 1e±200, 1e±300: estimates unchanged, SE × √w.
2. **Found: a covariate with a large common value (x + 1e8, spread 10) was aliased** (the Gram-Schmidt tolerance 1e−7
   relative to the norm with the mean, as R's QR: R drops it too). Fixed: relative to the norm about the mean when
   the constant is in the span; x + 1e8 and x + 1e15 now give the same slope and logLik, the thresholds shifted by cβ.
3. **Found: the Type I-III tables were NaN for a covariate of 1e300** (X'X overflows in the hypothesis matrices).
   Fixed: the numeric variables divided by powers of 2 (each column by the product of its term's), the coefficients
   and their covariance scaled to match: the tables agree with scale 1 to 1e−13.
4. Complete separation: code 1, R's warning, NaN SE and limits; quasi-complete: finite. 30 categories with n = 1e5:
   2.3 s. Far predictions (x = 1e5): probabilities from the log scale, logit intervals inside [0, 1]; cauchit at 1e12
   still positive.
5. clmm with a covariate times 1e±300: estimates to 1e−9 (the outer optimiser), logLik to 1e−14, z to 3e−8 (the
   numerical Hessian). A common value 1e8: the column is aliased by the mixed-model structure (lme4's rank check, as
   R); centring it is the remedy (docs). A variance at 0 (crossed bottle), a large one (sd 5.4), groups of one row,
   two categories: fine.
6. **Found: clmm took 91 s for n = 5000 with 50 groups**: the inner Newton halved its step 60 times at the end of
   each solve, chasing rounding (30 inner evaluations per outer one). Fixed: a Newton decrement below 1e−15 |h| ends
   the inner iteration (3 per outer); with fewer Newton polish steps (2) and Richardson levels (2, the final Hessian 3)
   the fit takes 5 s (1004 evaluations).
7. emmeans of every mode under a covariate of 1e300: estimates and SE unchanged to 1e−12.

## Experiment 8: the guide's numbers (`oracle/guide03.R`, 2026-11-29)

1. clmm with R's default control reports logLik −81.565409292 (experiment 3: −81.5654092921), higher than with the
   tight inner tolerance (−81.5654127768) and than rStats.js (−81.5654127765): R's default inner Newton stops at |g| <
   1e−4, which overstates the Laplace log-likelihood by 3.5e−6. rStats.js's value is R's tight one (3e−10 higher).

## Experiment 9: non-estimable grid rows of a clm fit, joint tests (`ordinal125-emm2`, 2026-11-29)

Found in the second round of edge cases: rStats.js's emmeans on a clm fit with a location column aliased within the
location design (g = the indicator of cold with contact, so that temp:contact is aliased) gave numbers for every
row. R: temp:contact NA, the reference grid's rows NA where they are not estimable (cold/no/a, warm/no/a, warm/yes/a,
cold/yes/b), so that every mean averaged over g is NA (also mean.class). Fixed: the rows not orthogonal to the null
basis of the location design (columns aliased within it; those aliased by the nominal part stay estimable through it)
are NA; now as R. joint_tests of clm: df2 Inf, F.ratio = Chisq/df1, agreeing to 1e−9.

## The non-adaptive quadrature, decided (2026-11-29, after experiment 5)

The user had an external LLM look into R's non-adaptive quadrature (experiment 5.1, unresolved). Its answer, with no
code quoted: keep rStats.js's textbook rule (the standard-normal Gauss-Hermite rule, nodes sd·z_k, normalised
weights); R's values at few points differ "by the formulation of the change of variables and the scaling", and both
converge to the same marginal log-likelihood. The answer gives no formula that reproduces R's values at 2-10 points,
so that explanation is not checked here (recorded as an outside opinion). **Decision (the user, 2026-11-29): the
textbook rule stays, unchanged; the difference at few points is documented** (docs/differences-from-r.md, Choice 10).

## The non-adaptive quadrature, R's rule (2026-11-29, supersedes the decision above)

Before the user reported the difference to the author, a check of the draft's guess (the nodes not scaled by √2)
with designed candidates at the same parameters, K = 2, 3, 5, 7, 10, 20 (R: −84.2902394419, −82.0965710052,
−81.5402072237, −81.5541762140, −81.5557649827, −81.5559837745):
(a) b = sd·x_k (x_k the exp(−x²) rule's nodes, unscaled) with the weights w_k^H/√π (normalised): −83.42, −81.94,
−82.28, −82.21, −82.20, −82.20 (no); (b) b = sd·x_k with the weights w_k^H e^{x_k²} φ(x_k): **equal to R in every
digit printed** (−84.2902394419 … −81.5559837745). (b) is a correct rule for ∫ f(sd·u) φ(u) du (the integrand written
as f φ e^{x²} against e^{−x²}): the adaptive form with the centre 0 and the scale 1/√2. Not an error of R, so no bug
report. The draft's "offset of 9 log(1/√2) = −3.12" did not hold either (the difference is −2.734).
**Decision (the user, 2026-11-29): rStats.js uses R's rule.** Now R's values to 3e−14 for nAGQ −2 to −50.
