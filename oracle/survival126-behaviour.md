# How coxme, survival's frailty terms, tt, survSplit and tmerge, and emmeans on Cox fits behave (1.26.0)

The specification of rStats.js's `coxme` and its methods, of `coxph`'s frailty terms, tt terms and strata
interactions, of `survSplit`, `tmerge`, the survival tables and forest plot data, and of emmeans on coxph and coxme
fits, written from the experiments in `experiments/survival126-log.md` (R 4.6.2 x86_64, coxme 2.2.22, bdsmatrix
1.3.7, survival and emmeans of the image; Issue #576). Clean room: the help pages and the vignettes of coxme
(coxme, laplace, variance) and survival read as text, and the output of exported functions; no source of R or of
the packages. The fixture: `test/fixtures/survival126.json` (`oracle/survival126.R`, copies of the experiments).

## coxme

1. **Model** (log 0.1): λ(t) = λ₀(t) exp(Xβ + Zb), b ~ N(0, Σ(θ)); PL the Cox partial likelihood (Efron or Breslow,
   strata, case weights, counting-process data). For given θ, (β̂, b̂) maximise PPL = PL − ½ b'Σ⁻¹b (the inner loop);
   the **integrated partial likelihood** is log IPL = PPL(β̂, b̂) − ½ log|Σ| − ½ log|H_bb| (H the information of the
   PPL at the solution, H_bb its b block), all digits of R (log 1.1). ML only.
2. **The output** (log 1.1-1.3): `loglik` = (null: β = 0 and b = 0, IPL, PPL); the printout's "Fitted" is the PL;
   `df` = (p + the number of free variance parameters, (p + q) − tr(V_bb Σ⁻¹)) with V = H⁻¹; the tests 2 (IPL − null)
   on df₁ and 2 (PL − null) on df₂, AIC = χ² − 2 df, BIC = χ² − log(events) df; `vcov` the fixed block of V;
   `variance` V of (b, β), b first; the linear predictors Xβ + Zb **not centred**; predict lp and risk, no new data
   ("newdata argument not yet supported").
3. **Random terms** (log 0.4, 2.1-2.3): `(1 | g)` an intercept per level; `(1 + x | g)` a correlated block (VarCorr's
   matrix has the variances on the diagonal and the correlations off it); `(x | g)` a slope only (no implied
   intercept); `(1 | a/b)` the terms `a/b` (labels "1/0") and `a`, finest first, variable `(Intercept)` (simple terms
   `Intercept`); repeated groupings named `inst`, `inst.1`; `(x + z | 1)` shrinkage: group `1`, variable
   `(Shrinkage)`, one variance for the columns. b sums to 0 per term; no contrasts. No random term: "No random
   effects terms found".
4. **vfixed** (log 2.3, 4.1): one entry per term; a correlated term's entry is the lower triangle of its
   variance-correlation matrix by column (v1, r21, v2). R's named forms fail; rStats.js takes an array per term.
5. **The sparse approximation** (coxme.control's `sparse = c(50, .02)`; log 2.5, 4.2, 4.3): only in the **first**
   random term, only for its **intercepts**, when it has at least 50 levels: the elements of the information of b
   between two levels each with a share of at most 2 % of the rows are taken as 0 (in b's information, also when the
   term has slopes). The IPL, V, vcov and the df are those of the approximation. A nested term lists its sparse levels
   first (log 2.6); a simple term keeps the sorted order (log 4.7).
6. **The estimation of θ**: R's optim (BFGS, reltol 1e−5, a grid of starts over varinit (.02, .1, .4, .8)² and
   corinit (0, .3)) stops before the optimum (log 1.5): rStats.js maximises the IPL to convergence (Choice 1).
7. **anova** (log 1.6, 2.7, 3.1): of a coxph and coxme fits: the integrated loglik (coxph: its final loglik), Chisq =
   2 × the change, Df = the change of the integrated df (coxph: its number of coefficients). One fit: NULL then each
   fixed term (R fails with more than one term: Choice 5).

## coxph with a frailty term (log 5)

1. `frailty(g)` / `frailty(g, distribution = "gaussian")` / `frailty.gamma(g, ...)` / `frailty.gaussian(g, ...)`,
   arguments theta (method fixed), df (method df), method (gamma: em, aic, df, fixed; gaussian: reml, aic, df,
   fixed), sparse (default: more than 5 levels), eps. Partial matching of argument names and values (`dist = "gauss"`).
2. **Penalties**: gaussian b'b/(2θ) (R's `penalty` adds (q/2) log(2πθ)), gamma Σ (e^b − b − 1)/θ. At a fixed θ the
   gaussian frailty is coxme's penalized fit (all digits).
3. **The gamma I-likelihood** = PPL + Σ_j [lgamma(ν + d_j) − lgamma(ν) + ν log ν − (ν + d_j) log(ν + d_j)] + Σ d_j,
   ν = 1/θ (log 5.3); **em** maximises it (θ = 0 the coxph fit).
4. **reml** (gaussian): θ = (b'b + tr V_bb)/q at the fixed point (log 5.6). **df**: θ with the term's df equal to the
   target. **aic**: θ maximising PL − df_term (log 5.7).
5. **df**: the term's q − tr(V_bb P''), P'' the penalty's Hessian; each fixed coefficient's var2_jj / var_jj,
   var2 = H⁻¹ I H⁻¹. The **term's Wald χ²**: sparse Σ b_j²/V_jj (R's sparse variance is the diagonal), non-sparse
   b' V_bb⁻¹ b. The LR test 2 (PL − null) on the total df.
6. With `sparse`, the elements between two frailty coefficients of the information are 0 (the same approximation as
   coxme's).
7. R's `theta` of the df and aic methods is its outer loop's next proposal (the values are those of the last θ of its
   history): rStats.js reports the θ of its fit (Choice 6).

## coxph's tt and strata interactions (log 7)

1. `tt(x)` terms with the option `tt` (one function, or one per term): the fit of the data split at every event time of
   the row's stratum, the column transformed at each piece's stop (R's computation, 1e−15). `n` and `nevent` of the
   original rows; one linear predictor per split row (in the rows' order; R's own order differs).
2. `strata()` inside an interaction: a factor of the strata labels named as the call (`age:strata(sex)sex=2`), coded
   by the usual rule; the expansion's main term `strata(sex)` leaves the model matrix and stratifies.

## survSplit and tmerge (log 6)

See the log, experiment 6: the pieces, the column order, episode (Choice 8), zero, the tmerge operations, ties, the
options and the match-type counts.

## Survival tables, forest plot data, emmeans (log 7)

1. `survTableData`: summary.survfit(times, extend = TRUE)'s n.risk, the interval n.event and n.censor, their running
   totals (survminer's cumulative tables), surv, limits, cumhaz.
2. `coxphForestData`: survminer ggforest's rows (hazard ratio, limits, p, reference levels, counts). survminer is not
   installed: the values are read off the coxph fit.
3. emmeans: the log hazard-ratio scale (link log, df Inf), coxph's rows uncentred, coxme's centred at its column
   means; factors with numeric-looking levels labelled with their name.

## Choices (R not imitated, or decided for rStats.js)

1. **θ to the optimum** [confirmed 2026-11-29: as recommended]: the IPL is maximised to convergence (the minimiser of the mixed models on the
   Cholesky factors of the terms' blocks, a gradient by central differences); R stops at optim's reltol 1e−5 (θ moves
   in the fourth digit, log 1.5). Recommended: as is.
2. **A variance at the boundary is 0** [confirmed 2026-11-29: as recommended]: the IPL is computed in u = Λ⁻¹b, which is defined at θ = 0 (the
   model without the term, log 3.4); R stops at a small positive value (4e−4 for log 3.3). Recommended: as is.
3. **R's sparse approximation by default** [confirmed 2026-11-29: as recommended]: the default `sparse: [50, 0.02]` reproduces R's approximate
   IPL (and so its θ̂); `sparse: false` is the exact Laplace approximation. Recommended: R's default, for comparison
   with R.
4. **The penalized df of a correlated first term with sparse levels** [confirmed 2026-11-29: the trace formula; R's value is a likely bug]: rStats.js
   (p + q) − tr(V_bb Σ⁻¹) = 60.29976, R 60.08517 (log 4.4; two candidates out). The IPL, vcov and coefficients agree.
   Experiment 8 (log 8): the same trace computed in R from R's own `variance` and penalty is 60.2997603116267, all
   digits of rStats.js; R's reported df is therefore not the trace of its own variance in this case (it is in the dense
   and the intercept-only sparse cases). An outside review of coxme's source (log 8.5, no code) judges R's value a
   bug of its sparse trace computation (high confidence; the element-level cause not identified) and the full trace
   correct. Decided: the trace formula; R's penalized df, and so its printout's penalized p-value, AIC and BIC, differ
   in this case.
5. **anova of one coxme fit with several fixed terms** [confirmed 2026-11-29: as recommended]: R fails ("need an object with call component");
   rStats.js refits with the terms added in turn (the random terms kept) and gives the sequential table.
6. **The frailty's θ of the df and aic methods** [confirmed 2026-11-29: as recommended]: the θ of the fit (R reports its next proposal);
   df reaches the target exactly (R: 10.016 for 10). Recommended: as is.
7. **The non-sparse gaussian frailty's null loglik** [confirmed 2026-11-29: as recommended]: the PL at β = 0, b = 0 (R subtracts (q/2) log(2πθ),
   which then enters its LR test). Recommended: as is (R's is a quirk).
8. **survSplit** [confirmed 2026-11-29: as recommended]: the episode of a row with a missing time is NaN (R: 2); its status is copied, as R's
   help says (R's value is not stable: 1 in experiment 6, 0 in the fixture's run of the same script); no cut points
   give the data with the start variable (R fails). Recommended: as is.
9. **The frailty fit's form** [confirmed 2026-11-29: as recommended]: `coefficients` are always the fixed ones and the frailty values are in
   `frailty` (R's non-sparse fits put them in coef as gamma:1, ...); `penalty` is the final one only.
10. **tt's linear predictors** are in the order of the rows, then the event times (R's own order differs).
11. **coxmeMlist, refine.n, REML, the t frailty** are not implemented (outside the scope the user chose).
12. **Errors and warnings at the edges** [confirmed 2026-11-29: as recommended]: coxme with no events, with a grouping of one level, or with a
    numerically singular penalized information (weights of 1e200) is an error; a frailty term without events is an
    error; a monotone likelihood gives the warning "the Newton-Raphson iterations did not converge: a coefficient may be
    infinite". The standard errors come from the scaled variance (exact for covariates of 1e±300), and emmeans uses the
    variance in units. Recommended: as is.
13. **Speed**: the sparse coefficients' sums are accumulated lazily (n = 20000 with 2000 groups: 76 s to 6 s); below
    400 coefficients the Newton direction uses the exact information (quadratic convergence) and the approximation only
    enters the IPL and the variance at the solution, which is the same point.
