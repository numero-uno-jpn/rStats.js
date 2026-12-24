# Block D2 log (in order of time)

- 1a survfit ctype 2 / stype 1: test/fix1492-surv2-survfit.test.ts, 4 of 16 failed before; fixed. (Two faults of the test itself first: id needs start; non-integer weights cannot be perturbed with stype 2, so the curve is computed in the test.)
- 1b btm: test/fix1492-surv2-btm.test.ts 2 of 2 failed before; patch applied; the separated case of qccbt118Edge now uses data that are separated (glm warnings), one KNOWN entry.
- coordinator items (for block E): survdiff rho added (test failed before); metagen seTE 0 already reported as invalidValue since block D (test passed unchanged); polrPredict newdata with factor(dose) works (C2).
- 2 rmaMv N1: test/fix1492-meta2-mvsearch.test.ts, 3 of 3 failed before; smooth-coordinate BFGS starts, scoring again only from a higher point. ll -55.548 -> -53.314 (UN), -66.420 -> -65.762 (HCS), -65.866 -> -65.562 (HAR). UN 30x8 takes 9.3 s (6.4 s before).
- N3 (null effect), confintRma of EE/FE, N4 (option strings): done by block D, re-run of the report's calls confirms. N10, N11: test/fix1492-meta2-labels.test.ts, 3 of 3 failed before; fixed.
- F3 lm influence at tiny responses, F7 dfbetas flags: test/fix1492-surv2-influence.test.ts, 4 of 4 failed before; fixed.
- F5 rma EE/FE with a zero variance: test/fix1492-meta2-zerov.test.ts, 2 failed before; an error.
- again/models-robust 3 (rq rank intervals): test/fix1492-robust2-rank.test.ts, 8 of 11 failed before; fixed (response and columns far from 1 taken in units of a power of two).
- surv S4/S7 (crr step control and cost): test/fix1492-surv2-crr.test.ts failed before; step halving when the likelihood falls or is undefined; failures tabled once, the censoring sums skipped at times without censoring: n=1000 45 s -> 1.5 s.
- cat F3 clm calls in nominal: test/fix1492-surv2-clm.test.ts, 5 of 5 failed before; fixed.
- cat F10/F7 emmeans on clm with an offset-only scale: not a fault at this commit (linear.predictor and latent agree with the formula by hand; test/fix1492-surv2-emmord.test.ts passed unchanged).
- cox-again S1 (deviance, weighted: true): OPEN, needs a decision; reverted. R 4.6.2 does the same (01-dev.txt: w M put into
  the deviance formula; NaN where w M > 1 for an event, no deviance otherwise). The consistent definition is sqrt(w) d
  (R's own value for censored rows; squares sum to the weighted deviance): in models/coxphResidualsMore.ts, compute d from
  M and return sqrt(w) d. It contradicts the R comparison of weighted deviance (2 cases #19, #20 of an existing fixture
  test), so the item stopped here (rule 4).
- surv N9: test/fix1492-surv2-coxres.test.ts, 6 of 8 failed before; fixed (the variance in the fit's units where it leaves the doubles; a robust fit's naive variance there stays open).
- surv S3 (survreg interval2 (0, u] read as left censored for location-scale distributions): test/fix1492-surv2-interval2.test.ts, 2 failed before; R 4.6.2 keeps the interval (02-int2.txt); fixed.
- again/models-robust 6 (rq fn Cholesky): test/fix1492-robust2-fn.test.ts failed before; fixed (the iterate is taken where already within 1e-7).
- again/models-robust F12 (SSlogis, decreasing data): test/fix1492-robust2-sslogis.test.ts failed before; fixed (start of scal takes the sign of the trend).
- End of block: typecheck and spec:validate pass; 213 test files that use the changed functions: 5720 passed, 2 skipped,
  1 failed (demo.test roc-partial-var-power, pROC power: htest, no file of this block; not fixed here).

## Not done
- From C2, low or suspected: cuminc cost (S8); coxphResiduals/coxZph on tt() fits (cox C8, S2); concordance(fit) ignores
  cluster; collapse by id; tmerge id 1 against "1"; glmnet class labels (F7); coxme nested labels with "/" and levels of
  a grouping column (F8, F9); polrConfint profile at extreme scales; loglmAnova order; emmeans polr offset option;
  cum.prob interval wording in clm's TSDoc and guide 03. (deviance weighted: above, needs a decision.)
- From C1: nlsConfint port bounds (S2, suspected); weight 0 in rlm's MAD (S1, suspected); rqAnova without intercept
  (S3, suspected); backSpline between knots; "no feasible restricted basis" for y = 0..3 cases (partly, F5); poly
  max.degree and lmer prior weights in emmeans grids (need R; the second is a mixed-model file).
- Meta: regtest of a fit ignores its level (S1, suspected) and refits without control (S2); estimable tolerance (S1).

## For others
- src/random: rnegbin(theta = Infinity) returns NaN.
- differences/ D0633 to be changed (differences.md).
