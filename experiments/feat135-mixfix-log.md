# 1.35.0 mixfix: the unresolved mixed-model cases with the outside reader's answer (record)

Items 5 to 7 of experiments/emmixed135-chatgpt-answer.md (the outside reader read pbkrtest and lme4 and answered in
words and formulas; nothing of their sources was read here), checked against R's public outputs. R 4.6.2 amd64 image,
`--network none --memory 1200m`, every script through `scripts/r-experiment-check.mjs`. Time order, including what
missed. Work tree wt/mixfix, branch dev/mixfix-1.35 from e132231d.

## 0. The cases (TS only)

- The fuzz fixture (test/fixtures/fuzz135.json) lists four emmeans.lmer cases under KR_UNITS (NEW-emmixed-3), not the
  six of 1.34.1's report: 829 (`y ~ A + x + (1 | S) + (0 + x | S)`, x near 1e-4, θ (0.249, 8847)), 830 and 840 (the
  same formula, x near 1000: R fails, "system is computationally singular ... 2.15317e-18 / 2.35712e-18"; rStats.js
  θ (0, 0)), 831 (`y ~ A * x + (1 | S) + (1 | I)`, x near 1000, no slope: θ 3.6e-6 apart, standard errors 1.3e-6 apart:
  D0542, the fixture's KNOWN list for D0542 just did not include emmeans.lmer).
- NEW-emmixed-4 (case 595): REML fails, ML fits (θ 0). A trace of the criterion: from θ (1, 0, 1) the intercept's
  element went to 0 in 7 Newton steps (criterion 50.5416704781008); then θ₂, θ₃ free with gradient 1e-16 and a
  Hessian of noise (1e-12): the trust-region steps wandered (θ₂ −0.72, θ₃ 1.69, ...) at constant criterion until the
  500 iterations. On a grid, with θ₁ = 0 the REML criterion is the same to the last digit for θ₃ in 0 to 1000 (and
  for θ₂).

## 1. Item 6 first (the minimiser)

- Attempt 1: converged when the gradient is below the gradient tolerance and every |eigenvalue| of the Hessian below
  1e-8 max(1, |f|). Case 595 then fits: θ (0, −5.15e-11, 0.99999999999927), REMLcrit 50.541670478100755 (R
  50.541670478100748). But three existing tests failed: glmer with prior weights 2^30 (deviance about 1e10: the
  threshold 100 stopped it at θ 1, R 0.58), glmer G21 (no longer an error), and lmerReport014 (a response fitted by the
  fixed and random effects: the error message changed to "decreases without bound").
- Attempt 2 (kept): lmer only (the non-robust minimisation), with the gradient at rounding level (every element below
  64 eps max(1, |f|)) and every eigenvalue below that over the smallest difference step (1e-6 max(1, max |θ|)). The
  same fit for 595; the three tests pass again. Only the Hessian's warnings differ from R's (lmerTest's finite
  differences give −1.2e-4; rStats.js's exact Hessian 0 and −2.2e-15): D0550.

## 2. Experiment kr1 (`feat135-mixfix-kr1`): KR with x in other units

Cases 829 (x × 1, 100, 1e4, 1e6), 830 and 840 (x × 1, 1e-3, 1e-6) written in; lmerTest::lmer with the fuzz
experiment's tight control, emmeans of A with the Kenward-Roger df.

- 829: R × 1 is the fuzz value (SE 0.166273, 0.155897; df 5.19547, 6.91615). R × 100, × 1e4, × 1e6: SE 0.1732429370,
  0.1596520113, df 5.1909188, 6.881778 — rStats.js's (0.1732429367, 5.1909188259) to 1.1e-8 (SE) and 4e-8 (df).
- The rule of the answer (in a probe: I_E = 2 × rStats.js's ½ tr(Π G_i Π G_j) converted to the units of the data with
  the factors σ_i / σ_i(standardised); W = 2 I_E⁻¹, or MASS's ginv with tolerance √eps when min |eig| ≤ 1e-10): for 829
  × 1 the eigenvalues are 1.08e3, 3.4e-15, 3.8e2, so the switch drops the slope's variance; SE 0.1662728351, df
  5.195470866 (R 0.1662728737, 5.1954724550; the rest is the θ gap). Reproduced.
- 830, 840 × 1: eigenvalues (2.664e-3, 1.237e15, 112) and (2.909e-5, 1.234e13, 1.11): min above 1e-10, so no switch
  and R's solve is called; their ratios 2.154e-18 and 2.357e-18 are the reciprocal condition numbers in R's error.
- × 1e-6: min eigenvalue 2.7e-15 and 2.9e-17, the switch: the rule at R's θ gives R's SE and df to 1e-9.
- × 1e-3: no switch; R θ (5.6e-7, 0) and (1.4e-11, 3.1e-7) where rStats.js's are (0, 0) at the same criterion; R's SE
  0.170774 vs 0.170676 (rStats.js at R's θ 0.170677): 5.7e-4, the same for 840. rStats.js's own values at × 1, 1e-3,
  1e-6 agree to 2e-6. Not explained (x near 1 ± 1e-3 nearly collinear with the intercept; R's products are not
  visible). Not pursued (two experiments).
- Conclusion: the answer is confirmed. R's values depend on the units of x (an absolute threshold); rStats.js keeps
  its unit-free values (R's error not imitated). Fuzz: 829 stays known (reason rewritten: explained), 830 and 840 under
  D1033 (R fails; reason extended), 831 under D0542 (emmeans.lmer added to its list).

## 3. Experiment slope1 (`feat135-mixfix-slope1`): case 595 in R

- REML (default control and the tight one): θ (0, 0, 1), REMLcrit 50.541670478100748, SE (0.269148, 1.233390), df
  16 − 5e-10, singular, lmerTest's two eigenvalue warnings. The answer's start (1 on the diagonal, 0 off it) and the
  untouched slope's element: confirmed.
- Started at θ₃ 0.5 and 2: θ₃ ends at 0.5 and 1.99999, the same REMLcrit (to 1e-16 relative), SE of Bb2 0.840 and
  2.187 (df of Bb2 1.5e-8 at the second): the estimate is the start, and what depends on θ₃ (Bb2's standard error) is
  not determined by the data.
- ML: θ 0 (to 6e-11), deviance 50.456789345056833: rStats.js's.
- rStats.js after attempt 2: θ, REMLcrit, fixef, SE, σ and df equal R's to 1e-9 or better (test/mixfix135.test.ts).

## 4. Experiment agq1 (`feat135-mixfix-agq1`): the identity link of the binomial, nAGQ 7

Designed data: 6 groups × 2 rows of 20 trials, counts (1, 2), (3, 5), (2, 1), (6, 4), (0, 1), (3, 2); `y ~ 1 + (1 | g)`.

- R's logLik at fixed points by a fit with Nelder_Mead and maxfun = 1: the points are not the starts here (θ moved
  by +0.02 from the start in the first phase; β stayed 0.12), so the recorded parameters were used: θ 0.021, 0.025,
  0.03, 0.04, 0.06, 0.08. R's logLik −8.14861, −7.99466, then −Inf for 0.03 and above. rStats.js at the same points:
  nodes outside [0, 1]: 0, 0, 2, 6, 10, 16; its AGQ deviance D_K 16.29721, 15.98931 where none: −D_K / 2 is R's logLik
  to 6e-12. So R's −Inf is exactly "some node outside" (answer confirmed); `deviance()` is finite everywhere (it is
  the sum of the deviance residuals at the mode, the same for nAGQ 1 and 7).
- R's fits: nAGQ 0 θ 0.052201128323223038, β 0.11354697089061015; nAGQ 7 the same to the last bit, logLik −Inf, no
  warning; nAGQ 1 θ 0.05254, β 0.12014. On rma.glmm's PR data (experiment 1 of the fixes) nAGQ 0 and 7 are the same
  to the last bit as well. R's AGQ optimiser does not move from the first phase.
- rStats.js: nAGQ 7 θ 0.053665, β 0.125017, logLik −21.7062 (finite), its D_K lower than at R's estimates.
- Judgement: the model's marginal likelihood integrates the product of binomial probabilities over the random effect;
  where a probability leaves [0, 1] the integrand is 0 (the binomial probability is 0 or undefined), so a node there
  adds nothing and the quadrature sum stays positive (the mode's node is inside). R's −Inf for the whole likelihood is
  not the model's (it would make the observed data impossible) and depends on the rule (more nodes reach further);
  together with its estimates being nAGQ 0's without a warning, it is a defect of R. rStats.js's likelihood-0 nodes
  (the fixes' Choice 1) stay.

## 5. Files

experiments/feat135-mixfix-kr1.R, -slope1.R, -agq1.R (and .json); oracle/mixfix135.R with the copies
oracle/_mixfix135-*.R → test/fixtures/mixfix135.json (equal to the experiments' outputs); test/mixfix135.test.ts.
