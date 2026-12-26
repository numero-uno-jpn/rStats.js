# The variance of models weighted by weightit(), and survfit's cluster (2026-12-26)

Asked for: WeightIt's `lm_weightit()`, `glm_weightit()` and `coxph_weightit()` with `vcov = "asympt"`, and `survfit(cluster = )`.
No source of WeightIt or survival was read: the help pages of `glm_weightit`, `coxph_weightit` and `glm_weightit-methods`,
the papers (Stefanski & Boos 2002; Lunceford & Davidian 2004; Lin & Wei 1989) and the output of public calls.

Files: `data.csv` (240 synthetic units), `gen.py` (makes `r1.R`, `r2.R`, `r3.R` from `body*.R` and the data), `run.sh`
(checks a script with `scripts/r-experiment-check.mjs` and runs it on `rstats-oracle-amd64:4.6.2`: R 4.6.2, WeightIt 2.1.0,
survival 3.8-12).

1. `r1.R`: every method and estimand x gaussian, binomial, quasipoisson, Cox (few ties, many ties) x the treatment alone and
   with two covariates x asympt and HC0; stabilised and trimmed weights, missing outcomes, an aliased column, separation.
   First comparison (`compare.ts`): the linear and generalised linear models agree to 1e-8 at the first try, also with
   stabilised weights (the share of the treated is a parameter of the weights too). The Cox model did not.
2. The Cox coefficients differed (Efron's ties, coxph's default): `coxph_weightit` gives Breslow's, also when `ties =
   "efron"` is passed (its help page lists no `ties`). With Breslow's the coefficients and HC0 agree to 1e-10; asympt
   differs by about 1 % (0.19822 against 0.19650, ATE).
3. `cox-forms.mjs`: the variance from the formulas alone. The cross term dU/dg from the residuals of Lin and Wei and
   the numerical derivative of the score are the same number (0.196503457); R's is neither this nor the first term only,
   the second only, or no term.
4. `r2.R` and `estfun.mjs`: sandwich's `estfun(fit, asympt = TRUE)` less `estfun(fit, asympt = FALSE)` is K g_i, so K can be
   solved for. R's K is sum_i s_i dw_i' with the residuals s_i of the data **with every weight 1** (to 1e-7, in 8 cases: few
   ties, many ties, none, no censoring; ATE and ATT). The risk sets of the model are weighted, so this is not dU/dg.
5. For ebal, R's asympt is dU/dg (it agrees with rStats.js to 2e-8). cbps, ipt and ebal have the same ATT weights from the
   same equations, and R gives another standard error for ebal than for the other two: R contradicts itself, and ebal's
   value is the right one. rStats.js gives dU/dg for all (a report for the author: not written yet).
6. R stops at a missing value in the outcome model ("Missing values are not allowed in the model variables."); rStats.js
   leaves the unit out of the outcome model and keeps its psi_i (the stacked equations with a term of 0).
7. Separation: with a perfectly separating covariate R gives an asympt value although `weightit` warned that glm did not
   converge; rStats.js stops. With no event in one group R warns and gives a standard error of 0.17 for a coefficient of
   -21; rStats.js gives the same warning.
8. `r3.R` and `compare3.ts`: `survfit` with clusters. All curves, standard errors and limits agree to 1e-14 but where the
   robust standard error was known to differ (D0632, D0633). se(rmean) in R does not change with the clusters (it is not
   robust, as noted in 1.49.2); rStats.js's agrees with numerical derivatives in the clusters' weights.
   One-to-one pairs with one member in each group change nothing, in R and here: each curve holds one member of a pair.
9. WeightIt 2.2.0 (CRAN 2026-11-23). An outside reader of the source (claude-code-work #31) confirmed point 4 for 2.1.0 and
   said that 2.2.0 still has it. The second part is wrong: the NEWS lists the fix under 2.2.0, and `r1.R` run unchanged with
   WeightIt 2.2.0 (`r1-weightit220.json`; image cloud-r:poc, R 4.5.2, arm64, survival 3.8-3) agrees with rStats.js in all
   286 cases, the Cox model's asympt to 2.0e-10 for glm, 1.1e-11 for cbps and ipt, 1.2e-8 for ebal, 8e-11 stabilised
   (`R_OUT=r1-weightit220.json npx tsx experiments/weightit-asympt/compare.ts`). ATE 0.1965034575, ATT 0.2027104702. No
   report to the author is needed. The fixtures of the tests stay those of 2.1.0.

10. Demo example `lm-glm-weightit`: R 2.1.0's standard errors of the linear model differ from rStats.js's by 1.7e-9 and 1e-8 (relative). A
   computation of the stacked equations with 40 digits (`lm-demo-40digits.py`) gives 1.689895783459146; rStats.js
   1.6898957834587875, R 1.6898957862946624. The example has a tolerance of 1e-7.
