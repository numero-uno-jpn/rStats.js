# Block C2 (Cox, survival, coxme, glmnet, ordinal/multinomial/beta), 1.49.2

## Chronological notes

- Cox group 1: test/fix1492-surv-cox.test.ts, 17 tests, all failed before the change. One expected value of mine was
  wrong (a censoring at 1e9 as the stand-in for Infinity changes timefix's relative tolerance; 100 is used).
- clogit exact column scale: fixed. confLevel: fixed. concordance missing status / NaN stratum / Infinity / negative or
  infinite weights / timefix on arrays: fixed. survfitCoxph init: fixed; NaN far out in the risk direction: fixed.
- surv group 2: test/fix1492-surv-survreg.test.ts, 10 tests failed before the change (with stype 2 replaced by stype 1: non-integer weights with stype 2 are not supported). survfit id weights, survregPredict robust seFit, extreme response, seRmean overflow: fixed.
- R experiment 01-surv: tmerge cumevent/strings confirmed R's behaviour (both faults fixed to match). survfit robust se(rmean) depends on the weights' scale in R too (0.9096, 1.2864, 2.8764, the numbers of this library): not a fault (surv S5). 6 new tests failed before (tmerge).
- frailty group: test/fix1492-surv-frailty.test.ts, 13 tests failed before. Fixed: theta = 0 information, aliased columns, options and checks.
- N2 (unverified/models2: robust survfit with ctype 2, stype 1): OPEN, needs the user's decision. Confirmed by the
  numeric derivative: the IJ standard error of S does not depend on ctype, and this library reports S times it, with
  limits from the survival-scale SE used as a log-scale one. But R 4.6.2 does exactly this (03-ctype.txt: std.err with
  logse TRUE is the survival-scale 0.10942 again, lower[2] 0.46960416 = ours), D0633 describes it, and
  test/survival2.test.ts ("uses the standard error of survival for robust stype 2 limits", fhRobust) expects these
  numbers, so the item stopped here (rule 4). The change would be, in models/survival.ts:
  `seLog = stype===1 ? (S===0?NaN:robustS/S) : robustH; seS = stype===1 ? robustS : S*robustH` (no ctype branch).
- coxmeAnova: test/fix1492-surv-coxme.test.ts, 5 tests failed before. Fixed: strata, rows, comparison of different rows. coxme offset (F1/A2): done by block A.
- cvGlmnet auc: test/fix1492-surv-glmnet.test.ts failed before; matches R (04-auc) to 1e-8. glmnetPredict without offset: already an error (block A); the report's example is covered.
- clmm (0+x|s): test/fix1492-cat-clmm.test.ts, 3 tests failed on the unfixed source (-99.6 vs -123.7). Fixed.
- tt(): test/fix1492-surv-tt.test.ts (4 of 5 failed before). Fixed: clusters by subject (R sums over split rows, see differences.md; 02-tt.txt), rsq with n, robust: true. An existing full run including all fuzz1351 files was stopped after 12 minutes (workers idle); run without them: 278 passed.
- cat misc: test/fix1492-cat-misc.test.ts, 5 tests failed before. multinom long data, tobitSummary df, polrPredict factor(): fixed.
- clmmPredict: 2 tests failed before. Fixed (logical labels; factor slopes an error).
- Block A examples from the four reports re-run: polr offset spellings, emmeans on polr with offset, coxme offset,
  glmnetPredict without offset: right.

## Not done (stopped at the tool-call budget)

Medium: crr step control (surv S4) and cost (S7, N5); clm nominal calls (cat F3); emmeans linear.predictor with an
offset-only scale (cat F10/F7); survreg gaussian interval2 (0, u] (surv S3, needs R); coxphResiduals dfbetas and
scaledsch at 1e+-200 (N9); deviance residuals weighted NaN (cox-again S1, suspected).
Low or suspected: cuminc cost (S8); coxphResiduals/coxZph on tt() fits (cox C8, S2); concordance(fit) ignores cluster
(cox-again S2); collapse by id (cox-again S3); tmerge id 1 against "1" (S9); glmnet class labels (F7); coxme nested
labels with "/" (F8) and levels of a grouping column (F9); polrConfint profile at extreme scales (S1); loglmAnova order
(S2); emmeans polr offset option (S3); cum.prob interval wording in the TSDoc of clm and guide 03 (F8).

## For C1

- emmOrdinal.ts: linear.predictor mode does not divide the location offset by sigma when the scale holds only an
  offset, and latent mode ignores a scale offset without scale coefficients (models-cat F10, again F7).

- btm with random effects and contests without an outcome (cat F7, again F2): OPEN, needs a decision; reverted. The
  change is btm-empty-contests.patch (the rows the glm drops or gives no weight are left out of PQL; its 2 tests passed,
  they are in the history of test/fix1492-cat-misc.test.ts). It contradicts an existing test: test/qccbt118Edge.test.ts,
  "PQL: counts times 1e6, ... separated outcomes", expects btm(D.cov3 with win2 all 0) to throw "separated". D.cov3 has 2
  contests with win1 = 0, which become 0-0 rows there, and the throw came from those rows (the fault itself): without
  them the data fit (sigma 4.349, beta 0.582). It also needed one KNOWN entry in fuzz1351-regression-btm (case 61: BTm
  stops on a missing outcome with random effects).
