# Block P4 (S1 to S10 of experiments/review4/survival.md): log, in order of time

- S1, S2, S3 survreg: the two refits of 1.49.1 and 1.49.2 (centred columns; residualised columns where a covariate was
  beyond 1000 half-ranges) replaced by one rule. The design (columns divided by powers of 2) is orthogonalised
  (src/models/designBasis.ts: X = Q R, Gram-Schmidt twice); where a column has less than 1 % of its norm outside the
  earlier ones the whole fit (least squares start, iterations, rank, covariance) is made in Q. Newton's steps do not
  depend on the basis, so the iterations are those at the origin (survreg-origins.mjs: the same number in 3080 of 3080
  fits). The covariance in Q, R and the coefficients in Q are kept in `numericState.basis`. fixed.
  - Tried first: rank tolerance 1e-12 of the largest term: at +2.46e6 with a half-range of 3 it called x^2 an alias
    (what is left of x^2 there is 4e-13 of it). Now 2e-14. survreg-alias.mjs: exact aliases dropped at every origin.
  - Tried first: columns without information at the end (separated data) left out and the model fitted again: the
    likelihood fell from -64.29 to -67.24 (s.mjs, seed 75). Now the fit is kept and only the covariance is taken again
    with those coefficients fixed. The likelihood is that at the origin (it was -67.24 in 1.49.2).
  - Fallback: where the design is well conditioned but the fit drops a column that is not an alias, the fit in the basis
    is taken if it keeps more columns and its likelihood is not lower (the old refit did not look at the likelihood).
- Same covariance elsewhere: survregPredict (seFit), survregResiduals (dfbeta, dfbetas, ldcase, ldresp, ldshape), the
  robust variance (cluster) and tobit (seFit, tobitSummary's Wald test) now use the basis. emmeans has no survreg
  method. coxph, survfit of a Cox model and its residuals: right wherever the fit keeps its columns
  (cox-tobit-origins.mjs: to 5e-5). NOT fixed, outside the items: coxph itself drops x^2 or a product as singular
  (NaN, as R) where the covariate is narrow and far: (x + I(x^2)) * z at 2000 +-3 and at 45000 +-60, x + I(x^2) and
  x * z at 2.46e6 +-3. It is the fault of S2 in coxph.
- S9 crr: the same basis on the columns centred at each failure time (the likelihood does not change); coefficients,
  variance, information, score, residuals and baseline taken back. First version used the tolerance gtol in the basis:
  it stopped one step earlier than the fit at the origin (z off by 3e-5); then gtol * 1e-4 there: one step later than
  the origin for a single covariate, and test/fix1492-m2-predict.test.ts missed by 5.05e-8 against 5e-8 (the error of
  the fit at the origin). Now the test of the columns as given (only where
  every column spreads by 0.01 or more: in days times 1e-6 it passed at the first step), or the stricter one of the basis. fixed.
- S10 clogit (exact): the same basis on the columns centred within the sets. Warning for a coefficient that the next
  Newton step would still move, or without information though not an alias; R warns there too
  (01-clogit-separated.R, .txt: same coefficients, iterations and text). fixed.
- S4, S7 tmerge (values and ids), survSplit (status), S5, S6 (id of the formula forms of coxph and survfit, weights of
  survfit): "" among numbers is missing. In text columns "" stays a value (tmerge: no event). One table over 26 calls
  and all their columns: test/fix1492-p4-blank.test.ts. fixed.
- S8: the order of the ids goes with the fit (survFrame's idLevels). fixed.
- Bits: 1350 calls on ordinary data (bits.mjs): the same but for 8 of 150 fits with x + I(x^2) where x is 1 +- 0.1 (now
  in the basis, agreement to 1e-9 or better) and one clogit that gained the warning (coefficient -41.6, se 19842).

- test/fuzz1351-regression-tobit.test.ts, case 801 (x2 = 2 x, toler.chol 0, R: NA): the old centred refit kept x2 at 0 with
  a standard error of 8.8e12; now NaN, as R. The entry of known differences asked for exactly 0; it now takes NaN too
  (its checks of the log-likelihood and scale unchanged). R's values were not touched. TO CONFIRM by the main session.

| item | outcome |
|---|---|
| S1 to S10 | fixed |
