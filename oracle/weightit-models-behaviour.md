# Models weighted by weightit(): lm_weightit, glm_weightit, coxph_weightit

Reference basis: the help pages of WeightIt 2.1.0 (`glm_weightit`, `coxph_weightit`, `glm_weightit-methods`) and the output
of public calls (R 4.6.2, x86_64: `oracle/weightitModels.R`, `experiments/weightit-asympt/`); Stefanski & Boos (2002), "The
calculus of M-estimation", The American Statistician 56, 29-38; Lunceford & Davidian (2004), "Stratification and weighting
via the propensity score in estimation of causal treatment effects", Statistics in Medicine 23, 2937-2960; Lin & Wei (1989),
"The robust inference for the Cox proportional hazards model", JASA 84, 1074-1078. No package source was consulted.

## Settled

- **The estimates** are those of `glm` and `coxph` with the weights as they are; for the Cox model with **Breslow's**
  treatment of ties (a `ties = "efron"` passed in `...` changes nothing).
- **HC0**: the sandwich with the weights fixed, without a small-sample factor; for the Cox model `coxph`'s robust variance.
- **asympt, linear and generalised linear models**: sum b_i b_i' with b_i = w_i d_i + (sum_j d_j (dw_j/dg)') g_i, where g_i =
  -G^-1 psi_i is the influence of unit i on the parameters g of the weights and d_i = V s_i its unweighted influence on the
  coefficients. The equations sum psi_i(g) = 0 by method:
  - glm: (t_i - p_i) x_i.
  - cbps: (2 t_i - 1) w_i x_i, the balance of the two groups under the estimand's weights.
  - ipt and ebal: for each weighted group, w_i x_i of its units less the unit's part of the target: x_i for every unit (ebal's
    ATE), or for the units of the other group. The target is a sum over the sample, so its sampling error counts.
  - stabilised weights: the share of the treated is one more parameter, with t_i - pi.
- Tests and intervals use the normal distribution (`summary(fit, ci = TRUE)`).
- Trimmed weights: `vcov = "asympt"` is an error, and the default becomes HC0 without a message.
- A missing value in the outcome model is an error for a unit with a nonzero weight.
- **asympt, Cox model**: the same formula with the residuals s_j of Lin and Wei for d_j, but in the sum over j the residuals are
  those of the data with every weight 1 (at the weighted estimate), except for ebal, where they are those of the weighted
  model. The derivative of the weighted score in w_j is the residual of the weighted model (numerical derivatives:
  `experiments/weightit-asympt/cox-forms.mjs`), so this is an error of 2.1.0. The standard errors differ by 0.1 to 2.8 % in
  the cases compared. WeightIt 2.2.0 corrected it (its NEWS) and agrees with rStats.js to 1e-8 in all 286 cases of `r1.R`.

## Choices

1. The derivative of the Cox model's score is the right one, not R's (R's errors are not imitated).
2. `ties` of `coxphWeightit`: `"breslow"` by default, as R's function; `"efron"` offered.
3. `vcov: "asympt"` is the default and an error where it is not available (R changes to HC0 silently). Also an error: weights
   changed by hand (they are compared with those of the model), links other than logit, an estimation that did not converge or
   separates the groups.
4. A unit with a missing value in the outcome model is left out of it and keeps psi_i: its term of the stacked equations is
   (psi_i, 0). That is the variance of the estimate from the complete units with weights estimated on all.
5. The treatment and other columns are given as a matrix (`x1`, `x2`, ...), as `svyglm`; no formula, `cluster`, offset, bootstrap
   or other families.
