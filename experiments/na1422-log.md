# 1.42.2 preliminary survey: missing values (log)

Branch dev/na-1.42.2 from 4c0b0961 (1.42.1). Survey only: no change in src/. Brief: briefs/na-1422.ja.md.

## 2026-12-11

1. Start: HEAD 4c0b0961 confirmed, branch created, node_modules linked.
2. Inventory. The factor specs have no input types, so the parameters come from the TypeScript 7 compiler API
   (`typescript/unstable/sync`, as scripts/option-keys.mjs; the old `typescript` JS API is not in node_modules).
   R's outcomes on the 1.35.1 `na` cases come from the fixtures (fn mapped by fn-map.json and docs/r-functions.md),
   the known differences on NA from the KNOWN entries of test/fuzz1351-*.ts.
   - Dead end: the first run read the files from a lower-cased path (the API returns paths in lower case on APFS);
     fixed by comparing the root case-insensitively.
   - First classification put 163 functions under "no data input": types `MatrixInput`, `Operand`, `TableInput`,
     `(number | null)[]`, data inside options objects (`escalc`'s ai) and fits passed as `m`/`curve` were not seen.
     After widening the patterns: 57 left (power and sample-size functions, optimisers taking a function, seq...).
   - The kind is a rule on roles first (area, naAction, naRm, formula/data frame, fit), then, for vector and matrix
     functions, R's majority outcome on the `na` cases. The R outcome counts mix the effect of the NA with that of the
     options (an error level of an option also errs), so "R errors" is a rough label; the kinds are for planning,
     not a verdict per function.
   - The classic htest functions (t.test, wilcox.test, ...) have no `na` case in fuzz1351 (they were compared in
     fuzz135-htest, before the axes); their kind comes from the formula overload.
3. Differences database: `differences.mjs list --text` with a missing-value pattern gives 96 lines, about 30 really
   on missing values (the rest are R's "missing value where TRUE/FALSE needed" errors on extreme data).
4. Inventory result (experiments/na1422-inventory.txt, .json): 829 functions in 17 kinds. A later tweak split the
   tests with both a vector and a formula form (17) from the models on a data frame (45). The KNOWN count (167
   functions) is a lower bound: KNOWN entries without `fn` (e.g. the meta test's `when: hasNaN`, D1335 for rma) are
   not attributed to a function.
5. Probe 1 (experiments/na1422-probe1.R / .txt, rStats.js side na1422-probe1.ts / -js.txt; 59 calls in R, 46 in JS).
   - The first R run stopped at n15 (`levels()` gives strings; the helper rounded with signif): helper fixed to
     round only numbers, run again.
   - Agree: tTest (one NA, paired, Welch, all NA, one value), wilcoxTest, corTest, shapiroTest, kruskalTest with
     NA in x, mean/quantile/median/sd/weightedMean with and without naRm, cumsum, cor (default and complete.obs),
     table, rank, fivenum, scale, smoothSpline (error), approx, prcomp (error, other wording), acf (fail and pass),
     kmeans (error), lm (NA in y, weights, factor column, all NA, one row, two rows), predict with NA in newdata,
     residual length, glm offset NA, aov factor NA, lmer group NA.
   - m10 (glm with NA in x) differed at first: not the NA but the rounding of y (R's round(12.5) = 12, JS's
     Math.round = 13). Redone in probe 2 (w3) with integer counts: agrees.
   - t9: kruskalTest(x, g) with `null` in g gives 3 df (the null is a fourth group); R drops the pair (2 df).
   - R side NA vs NaN: mean(NaN) is NaN, mean(c(1, NA, NaN)) and mean(c(1, NaN, NA)) are both NA on this build;
     unique/table/factor tell NA from NaN (3 values, counts 1 2 1, levels "1" "NaN"); match(NaN, NA) is NA;
     cumsum keeps the first kind; rank(na.last = "keep") gives NA for both; t.test, lm and quantile treat NaN as NA.
6. Probe 2 (na1422-probe2.R / .txt / .ts / -js.txt; 33 calls): groups, weights, offsets, newdata, survival,
   clusters, meta-analysis, time series.
   - Agree: kruskalTest formula with a missing group, tTest formula, chisqTest with missing factor values, xtabs
     (with and without addNA), lm with a factor left with one level, an empty-string level, glm with NA weight,
     offset or x, all weights NA, glmPredict and lmerPredict with NA in newdata (NA in the grouping column: the same
     error as lme4), coxph with NA in time, status or strata, survfit, geeglm with NA in y, arima with one NA,
     Box.test, diff, cor with pairwise.complete.obs.
   - geeglm with NA in id: geepack errs ("nrow(zsca) and length(y) not match"), rStats.js drops the row (fine).
   - aov(x, g) and pairwiseTTest(x, g) with `null` in g: the null is a group (4 coefficients; a 3 x 3 table).
   - rma with NaN in yi or vi: rStats.js errs ("NA/NaN/Inf in foreign function call"), metafor omits the study with
     a warning. Already a documented design difference (D1335; KNOWN in test/fuzz1351-tests-meta.test.ts).
   - arima with 4 NA in 16 values: both fits sit at phi near 1 (0.9999999 R, 0.9999973 JS) and the intercepts
     differ (-1.65 R, 2.81 JS; JS warns of a convergence problem). Not identifiable; no finding.
   - ar with NA: both err (different wording).
7. Probe 3 (na1422-probe3.ts, rStats.js only): rma errs with a NaN for every method (REML, FE, DL, with mods), as
   D1335 says. Group labels in the vector form: `null` and `undefined` are a group in kruskalTest, aov,
   pairwiseTTest, pairwiseWilcoxTest and flignerTest; a NaN number is dropped. The cause is visible in
   src/htest/groups.ts (a label is missing only when it is a number NaN). 35 exported functions take
   `GroupLabel[]` (type number | string, so null is outside the type, but data frames treat null as missing).
   - Dead end: bartlettTest and leveneTest have no (x, g) form (bartlettTest takes a list of samples); their errors in
     probes 3 and 4 are the wrong call, not missing values.
8. Probe 4 (na1422-probe4.R / .ts; 12 calls): entirely or nearly entirely missing inputs. All agree (median,
   cor with one pair, wilcox/kruskal/shapiro errors with R's wording, table, acf pass, var of two values, cumsum,
   predict with a missing factor level in newdata), with NaN in place of NA.

## 1.43.0 stage 1 (2026-12-11): na.action

The user's decisions: Choices 1, 2, 3, 5 as recommended (A); Choice 4 changed to adding na.exclude, so the version is
1.43.0. Branch renamed dev/na-1.43, brief renamed briefs/na-143.ja.md (decisions at its top).

9. Which R counterparts take `na.action`. First attempt: read the help pages' usage with `tools::Rd_db` from an R
   script (experiments/na143-naaction-list.mjs generated it). Dead end: scripts/r-experiment-check.mjs refuses the
   package `tools`, so the script was not run (deleted). Instead the fitters were found from the formula-taking
   exports of the inventory (63) and R's behaviour was probed by public calls (an accepted `na.action = na.fail`
   gives "missing values in object").
10. experiments/na143-rowfields.mjs (TS 7 API; `getReturnTypeOfSignature`, not `sig.getReturnType`, in this API):
    the per-row fields of 29 fitters' results and 47 extractor exports (.json). Existing row bookkeeping: lm/aov
    `rows` and `inputRowCount`, glm/glmNb `usedRows` (boolean) and `inputRowCount`, lmer/glmer/clm/clmm/nls/
    geeglm/coxph/coxme/tobit/survreg `rows`; ModelFrame.rows (0-based kept rows). lmer, glmer and lmerPredict
    reject `naAction` today (LMER_UNSUPPORTED, PREDICT_UNSUPPORTED).
11. Probe na143-probe1.R (24 fitters x default/omit/exclude/fail/pass, 12 rows, NA in the response row 3 and in x
    row 6). It hung in coxme with na.pass after about 8 minutes (emulated amd64) and was stopped; the 123 lines
    before are kept in na143-probe1.txt. Findings:
    - na.fail: every fitter errs "missing values in object". na.pass: every fitter errs except naiveBayes (whose
      default is na.pass: it ignores NA).
    - na.exclude pads to n = 12 with NA: residuals (all types), fitted, predict() without newdata, rstandard,
      rstudent, hatvalues, cooks.distance, dfbeta(s), dffits, covratio, influence.measures, weights (where
      defined), naresid; for lm, glm, aov, glm.nb, rlm, nls (res/fit/pred), loess, rq, tobit, survreg, multinom,
      lmer, glmer, clm and clmm (fitted), coxph (residuals and predict; its fitted stays 10), coxme (predict).
    - Not padded: betareg (all 10 with na.exclude), nobs and model.frame (10 always).
    - predict with newdata: 3 rows under every na.action (an NA row gives NA): no effect, as expected.
    - Summaries print "(2 observations deleted due to missingness)" for lm, glm, aov, glm.nb, rlm, nls, tobit,
      survreg, coxph, clm, clmm, coxme; not for loess, rq, betareg, multinom, lda, lmer, glmer.
    - polr: failed to start on these data (not the NA); geeglm errs with NA in the default na.omit
      ("nrow(zsca) and length(y) not match", geepack's limitation, as probe 2 of 1.42.2).
12. Probe na143-probe2.R (polr on other data, survfit, manova, formula tests, lm predict with newdata):
    polr pads fitted/predict (15); survfit and the formula tests have no per-row output (na.exclude = na.omit);
    manova pads residuals and fitted but its summary says nothing; kruskal.test formula with na.fail errs. The
    t.test formula lines are inconclusive (the subset had no NA).
13. Specification: oracle/naaction-behaviour.md.

## 1.43.0 stage 2 (2026-12-11): implementation

The user confirmed Choices 1 to 6 of oracle/naaction-behaviour.md as recommended (A).

14. Group labels: test/groupLabelsMissing.test.ts (metamorphic: a null, undefined or NaN label at rows 3 and 10 =
    those rows left out) failed on all 29 functions first. Fix in src/htest/groups.ts (factorLabels maps null and
    undefined to NaN: 26 pass); jonckheereTest (trendtests.ts' own filter) and lda (its own filter) fixed apart.
    shirleyWilliamsTest's default two-sided alternative uses the bootstrap (random): the test uses "greater".
    Not covered: pageTest, the frd* tests, cuminc, crr (blocks or status labels; not x, g forms). Commit bc02c52f.
15. naAction: src/models/naAction.ts (option check, naFail, recordNaAction/finishNaAction/withNaAction, padOut,
    padPrediction, naResid, testNaFail). The fitters were wrapped mechanically (a wrapper `NAME` calling `NAMEFit`
    then withNaAction, which reads the rows used from the result's `rows` or `model.rows`): rlm, nls, rq, betareg,
    tobit, polr, clm, multinom, lmer, glmer, clmm, geeglm, coxme, manova, and the formula helpers of coxph, survreg
    and survfit; lm, aov, glm by hand (design's rows), loess, lda, naiveBayes, survfit, manova with their own rows.
    "fail" is checked after the fit from the rows used (except lm, aov, glm, lda: before).
    The per-row extractors became wrappers over `NAMERows` (padOut; internal callers switched to the Rows
    versions so that nothing internal sees padded values); glmPredict and survregPredict by hand.
    - Dead end: `option-keys.mjs --write` removed the naAction imports that the scripts had put after the last
      import, inside its generated block; they were put back before the block (from tsc's errors).
    - Dead end: the inner calls of coxph and coxme check their keys ("unknown option 'naAction'"): the wrappers
      pass the options without naAction (withoutNaAction), except manova and survfit (which use it inside).
    - tobit's `rows` were those of its inner survreg fit (0..n-k-1), not input rows: tobit now reports
      `rows: d.frame.rows`.
    - R pads hatvalues and dfbeta(s) with 0, not NA (oracle): rStats.js does the same for those extractors.
    - R's predict() of survreg and tobit is on the response scale by default: the oracle asks for type = "lp".
    - naiveBayes already skipped each variable's missing values on their own (R's default na.pass, which the
      1.35.1 fuzz cases matched), so its default stays; naAction "omit"/"exclude" drop the incomplete rows.
    - The five formula tests without an options argument (kruskalTest, friedmanTest, quadeTest, flignerTest,
      bartlettTest) and pageTest have no naAction yet (an API decision: a third argument).
16. oracle/naaction143.R (first run: `v()` on a list failed; glm.nb on near-Poisson counts did not converge, so a
    count column k2 with overdispersion was added) -> test/fixtures/naaction143.json; test/naaction143.test.ts:
    31 tests pass. Tolerances: 1e-9 to 1e-6 for most; polr, clm 1e-3; clmm and coxme 1e-2 (their fits differ from
    R's by up to 0.7% on these 14 x 3 rows with a near-singular random effect, the NA positions agree).
    The t.test formula with NA in a used row (inconclusive in stage 1): omit as R, fail with R's message.
17. format: a line "(k observations deleted due to missingness)" from the field naAction in generic.ts, the
    message in the 8 locale files.
18. Bookkeeping: option-keys --write, test/comparisons.json (naResid), docs/r-functions.md and the Japanese one
    (docs/ja/r-functions.json), api-ja-extract with 19 entries translated (0 empty, 0 stale), CHANGELOG
    "1.43.0 - unreleased". A demo example lm-na-exclude (DEMO_ONLY=lm-na-exclude npm run demo:r).
    - Dead end: `fuzz-coverage.mjs --write-factors` reordered and rewrote 12 factor files (churn unrelated to this
      change); reverted, and only naResid's entry was added to factors/tests.json by hand, then --write-todo (the
      new option keys naAction wait in todo.json for stage 3).
    - Dead end: the first api-ja-extract run wrote docs/ja/api/other.json (NaAction had no @category); category
      added, the orphan file deleted.
19. Whole suite on Node 24, first run: 16 failures in 6 files: the demo (naResid in no example), fuzzCoverage
    (todo list), and the option checks of lmer, glmer, lmerPredict, glmerPredict: the wrapping had put the
    generated key check before checkLmerOptions (R's unsupported arguments), and the tests expected naAction among
    lmer's unsupported keys. Fixed (the check moved into the wrappers; lmerReport014's expectations updated).
    Second run: 1065 files, 12189 tests passed (34 skipped). Linux x86_64 (scripts/linux-test.sh) Node 22 and 24:
    naaction143, groupLabelsMissing, lmerReport014, mixedPredict pass (86 tests each).

## 1.43.0 stage 3 (2026-12-11): the user's decisions on stage 2's open points, the main experiments

The user decided stage 2's open points as recommended (2026-12-11): naiveBayes keeps its default (R's na.pass), the
formula tests get naAction only where R's formula method takes na.action (a probe first), lmInfluence and
glmInfluence pad as R's influence() does.

20. Probe experiments/na143-probe3.R (.txt): kruskal.test, fligner.test, bartlett.test, friedman.test and quade.test
    formula methods take na.action (na.fail: "missing values in object"; na.omit = na.exclude = the complete rows;
    friedman and quade then find the block incomplete, "not an unreplicated complete block design"); PMCMRplus's
    pageTest(y ~ g | b, data) goes to its default method ("argument "groups" is missing"): no formula method, no
    naAction for pageTest. lm.influence() and influence() under na.exclude: hat 0, coefficients 0, sigma the fit's
    residual standard error (lm: summary's sigma; glm: sqrt(sum(wt.res^2) / df), 0.78348 where sqrt(Pearson / df) is
    0.78347), wt.res (and glm's pear.res, dev.res) NA.
    - Dead end: the labels "pageTest" and "page" in show() were refused by r-experiment-check (a string naming a
      function); "Page test".
21. naAction "omit" | "fail" on the formula forms of kruskalTest, friedmanTest, quadeTest, flignerTest, bartlettTest
    (a third argument, testNaFail as the other tests; option-keys --write); lmInfluence and glmInfluence padded by
    padInfluence (hat and coefficients 0, sigma s * coefScale, wtRes NaN). oracle/naaction143.R extended (influence of
    lm and glm, the three k-sample tests, friedman and quade on a block design with an NA): 36 tests pass. Commit
    61447916. The spec's section 4 records the decisions.
22. The arrays: experiments/na143-arrays.mjs writes the specs briefs/check-1.35.1/arrays/fuzz1351-na-<part>.json
    (extra factors naPlace or naArg and naKind, the option naAction where the function has it, one seed per part).
    The factors files had no naAction (stage 2 only added naResid): `fuzz-coverage.mjs --write-factors` was run and
    reverted, and only its 38 naAction factors were put into the old files (tests 20, regression 10, mixed 4,
    multivariate 3, smoothing 1), so that nothing else churns; `--no-write` reports no problem.
23. na-elem (133 functions: d, p, q, r of 24 families, ptukey, qtukey, the multinomial, sample, r2dtable, mvrnorm,
    rWishart, Smirnov, birthday, mvtnorm, the special functions): 706 cases, R 23 s. 20 cases differ, 7 kinds:
    rWishart n or df missing (D1143), pbvnorm, gammainc, pbirthday and qbirthday stop in R where rStats.js returns NaN
    (D1421, new), psmirnov stops on a missing q (D1422, new, r-fails), qtukey's other elements 4e-7 apart (R's 4
    digits, D0005: the tolerance 1e-4).
    - Dead end: rStats.js's pmvnorm and qmvnorm take no mean: the argument was dropped from both sides.
24. na-vec (106 functions: descriptive with naRm, use, naLast, useNA; tests of one, two paired and two independent
    samples; smoothers and interpolation; effect sizes and TOST; optimizers' starting points; spline bases; meta's
    study vectors and escalc): 1523 cases, R 83 s. First run: 336 differing cases, most of them the test's own
    mistakes (smoothEnds, ckmeans, ns, ksmooth, classIntervals, bs, supsmu, line, loessSmooth are not in
    src/index.ts: the tests import src/api-reference.ts; splinefun's function takes an array; qcc's limits are
    { lcl, ucl }). Then 240 cases in 40 kinds, all known: D1147 (Skew, Kurt, MeanAD, Mode drop NA), D0399 (table's NA
    and NaN with useNA), D1389 (Ckmeans.1d.dp), D0966 (pearson.test without df), and new: D1423 (too little left:
    rStats.js stops where R gives NA or a number without meaning), D1424 (lowess with an NA in y, loess.smooth on two
    values), D1425 (meta's functions and escalc leave out or NA a study; rStats.js stops, as rma D1335), D1426
    (log_TOST and barylag stop in R), D1427 (nlminb, hessian, jacobian at a missing point), D1428 (qcc's xbar.one is
    NA), D1429 (ksmooth's NA from some point on). metamean's tau2 (REML) 3e-6 apart: tolerance 1e-5 for tau2.
    No rStats.js error in this part.
25. na-group (42 functions: the k-sample tests and their formula forms with naAction, the post hoc tests of
    PMCMRplus, dunn.test, DescTools, car, TukeyHSD, pairwise tests, tapply, survdiff, the two-sample formula tests
    with naAction, the block designs friedman, quade (naAction), frd*, pageTest, chisq.test and mcnemar.test of two
    label vectors): 741 cases, R 29 s. The label's kind (null, NaN, undefined) is recorded in the input (naKind),
    since R's label is always NA.
    - First run: 83 differing cases. rStats.js errors found and fixed:
      (a) a NaN or undefined in a string column of a data frame threw "column 'g' mixes string and number values"
          (or "... undefined values") in every formula function that builds a model frame, although the data frame's
          documentation names NaN as a missing value and the formula's own column reader (formulaExpr.ts) already
          took both: src/models/modelFrame.ts convert() and src/descriptive/xtabs.ts factorOf() now treat null,
          NaN and undefined as missing in a column of any kind;
      (b) chisqTest(x, y) of two label vectors refused a NaN label ("factor values must be strings"): missing now;
      (c) tapply's index refused undefined ("index mixes string and undefined labels"): src/data/grouping.ts treats
          it as missing (as the tests' group labels, src/htest/groups.ts).
    - Dead end: mcnemar.test was called with factor(h, c("u", "v")) in R (levels given), which gives a value with
      one level left where rStats.js (no levels option) and R's plain call stop; the R call is now plain.
    - Then 45 cases in 12 kinds, all known: D0678/D1325 (pageTest stops on a missing value), D1423 (one group left in
      the pairwise tests; the entry extended), and new: D1430 (r-fails: a group whose values are all missing: R keeps
      its level, NA p-values or an error), D1431 (r-bug, suspected: DescTools' JonckheereTerpstraTest gives a negative
      p-value with any missing value; the known checks that rStats.js's result is that of the complete pairs).
26. na-model (28 functions: the 24 fitters with naAction and xtabs, aggregate, complete.cases, model.matrix; 30 rows
    in 10 subjects; the response, x, the factor, three rows, all but 6 rows, all rows, and weights, offset or the
    subject where the function takes them): 692 cases, R 69 s.
    - Dead end: fitted(do.call(...)) hid the fit's own errors behind "error in evaluating the argument 'object' in
      selecting a method for function 'fitted'" (an S4 generic of a loaded package): the fit is made first. A Python
      rewrite of those lines left "mNone"; fixed.
    - rStats.js error found and fixed: completeCases took undefined in a label column as present
      (src/descriptive/missing.ts: undefined is missing, as in the model frame).
    - 49 differing cases first; the test's criterion for the fits' known differences (sameAsComplete): rStats.js's
      fit with the missing values is its fit of the complete rows (the rows R's na.omit keeps). All known: D1295 (rq,
      "Solution may be nonunique"), D0987 (survreg on 6 rows, R out of iterations), D1410 (glm.nb on 6 rows),
      D0865 (coxme: R's variance 0.01 stops short; rStats.js's integrated log-likelihood higher, R's recorded and not
      compared), D1293 (rlm's stopping rule: tolerance 1e-4, and the 6-row fits), and new: D1432 (aggregate with no
      complete row), D1434 (betareg padded under exclude), D1435 (r-fails: geepack stops on a missing covariate),
      D1436 (geeglm's per-row fields are per input row under every naAction: documented before 1.43.0, kept),
      D1437 (multinom with two levels left: one column in nnet). Also D1433 (exclude pads with NaN, D0399) and D1438
      (naiveBayes's default as R's na.pass, the user's decision) for the stage's design.
27. na-newdata (17 predictions on 6 new rows of models fitted to 30 complete rows: one x, one label (f and s), both,
    every x): 204 cases, R 30 s.
    - Dead end: as.matrix() of R's prediction (an S4 generic with Matrix loaded) hid the prediction's own errors;
      the value is forced first.
    - rStats.js errors found and fixed:
      (a) predict, glmPredict, rqPredict, survregPredict threw "factor f has new level undefined" for an undefined
          label in new data (src/models/formulaPredict.ts: undefined is missing, as null and NaN);
      (b) betaregPredict threw "newdata has missing values", multinomPredict and geePredict dropped the rows with a
          missing value (5 or 4 predictions for 6 rows), ldaPredict threw "newdata must be a finite matrix": each
          now returns one value (row) per new row, NaN where a value is missing (multinomPredict's and ldaPredict's
          class null), as R's NA and as the other predictions; the types of the classes widened to
          (string | null)[];
      (c) geePredict coded the factors of new data on the new data's own levels: with a subset of the levels the
          model matrix was wrong (predictions of the levels b and c computed with a's and b's columns; found where
          every x was missing and the design had no level left: "contrasts can be applied only to factors with 2 or
          more levels"). The fit now keeps its factor levels (model.factorLevels), and a level the fit did not see is
          an error, as the other predictions. Unit tests in test/naaction143.test.ts (geePredict against glmPredict of
          the same independence fit; the NaN rows).
    - Then 22 cases in 7 kinds, all known: D1295 (rq's non-unique fit) and new D1439 (r-fails: R's
      predict.smooth.spline stops on any NA in x, predict of a bs basis and predict.multinom where every row has
      one). glmer's predictions 1e-4 apart (tolerance 1e-3, its fit).
28. na-ts (43 functions on 48 monthly values: runmed's na.action strings, acf, pacf, ccf, spec.pgram and spectrum
    with naAction, ARIMA, ar, Holt-Winters, decompositions, filters, tseries's tests, Box.test, forecast's
    functions; one value in the middle, the first, the last, three in a row, three scattered): 490 cases, R 34-39 s.
    - Dead end: spec.pgram's and spectrum's naAction also has "omit" and "contiguous" (the factors file); the R
      experiment mapped only fail and pass (na.action = NULL, R's error "'data' must be of a vector type").
    - rStats.js error found and fixed: findfrequency dropped the missing values and renumbered the times before the
      regression on time; forecast takes the residuals at the observed times and then the longest stretch without a
      missing value (na.contiguous). Now as R in all 10 cases (also R's 1 for a NaN series where it was 12).
    - betaregPredict's NaN rows (item 27) let a new factor level through (the design takes it as missing):
      test/regression117Edge failed in the first whole-suite run; betaregPredict now refuses a new level first.
    - holt: R's log-likelihood recorded (not compared): rStats.js's is higher in every differing case (D0802).
    - Probe experiments/na143-probe4.R: R's runmed(na.action = "na.omit") with endrule "median" differs next to an
      end from runmed of the values left (agrees with endrule "keep").
    - Then all known: D1242 (ets in R finds no model), D0802 (holt), and new: D1440 (r-bug, suspected: runmed's
      na.omit), D1441 (r-bug, suspected: fft of data with an NA finite at some frequencies), D1442 (r-bug, suspected:
      dm.test with a missing end value: n in the divisor and the correction, R's statistic sqrt(k / (k - 1)) times
      rStats.js's, checked case by case), D1443 (decompose, thetaf, pp.test accept an NA at an end in R; rStats.js
      refuses), D1444 (note, unresolved: na.interp with several missing values or one at an end up to 1e-3 from
      forecast's; tsclean and nsdiffs follow; to be asked of an outside reader).
29. na-matrix (34 functions: linear algebra, cor and cov with use, mahalanobis, prcomp, princomp, cancor, kmeans,
    dist, hclust, cmdscale, medpolish with na.rm, addmargins, irr's kappa2, icc and kendall, psych's alpha,
    CochranQTest, mantelhaen.test, chisq.test; one cell, a row, a column, every cell): 308 cases, R 14 s.
    - Dead end: the data element named m was refused by r-experiment-check ("nls's m elements are functions"):
      renamed mm.
    - 26 differing cases, all known: D1323 (icc), D1423 (CochranQTest with a column missing), and new D1445
      (r-bug, suspected: under use "everything" R's cor has 1 on the diagonal of a column with missing values, NA
      under pairwise; checked entry by entry) and D1446 (psych's alpha uses pairwise covariances; rStats.js stops).
    No rStats.js error in this part.
30. The fixture: the seven experiments copied to oracle/_fuzz1351-na-*.R (identical), `FUZZ1351_ONLY='^fuzz1351-na-'
    npm run oracle -- fuzz1351` (about 4 minutes) -> test/fixtures/fuzz1351/na.json (6.9 MB, no largeN cases);
    fuzz-fixture-check: the seven "same" (the other areas' DIFF lines are the earlier ones, unchanged). The seven tests,
    naaction143 and regression117Edge pass from the fixture. Total: 4660 cases of 273 functions (elem 702, vec 1523,
    group 741, model 692, newdata 204, ts 490, matrix 308); R's run time about 4.5 minutes in all (the brief's
    8800 cases were an estimate of a larger catalogue; the catalogue here leaves out the functions without a data
    input and the post-fit functions, which the fits reach indirectly).
31. Bookkeeping: CHANGELOG (1.43.0: the formula tests' naAction, the fixes, the experiments), the Japanese API
    entries (8: the five tests' options, multinomPredict, LdaPrediction.class, GeeResult.model.factorLevels),
    differences render and check (1446 entries).
32. The whole suite on Node 24 (macOS): 1072 files, 12203 tests passed (34 skipped). Linux x86_64
    (scripts/linux-test.sh) Node 22 and 24: the seven fuzz1351-na tests and naaction143 pass (45 tests each).
    An earlier whole-suite run (item 28) had found regression117Edge (betaregPredict and a new level), fixed.
    Left for the user: D1444 (na.interp, unresolved; an outside reader), D1443 (accept an NA at a series' end as R?),
    D1436 (geeglm's fields per input row under "omit"), D1429 (ksmooth: NaN everywhere or drop the pair), the R
    reports of the suspected bugs D1431, D1440, D1441, D1442, D1445; corTest's and pairwiseWilcoxTest's naAction stay
    in todo.json.

## 1.43.0 review fixes (2026-12-11)

An independent code review of the branch found 7 points (all confirmed by running code). One R probe for the points
that needed R's behaviour: experiments/na143-review-probe1.R -> experiments/na143-review-probe1.txt (nls, rq and
geeglm with a weight 0; influence.measures of lm and glm under na.exclude; lm and glm with a weight 0 under
na.exclude; glm(y ~ X) with a matrix X and na.action). Tests: test/naaction143review.test.ts.

1. Rows of weight 0 recorded as rows left out for a missing value in rq, nls and geeglm (`withNaAction` took
   `fit.rows`, which also lacks the rows of weight 0; "fail" threw with no missing value). Fixed: the fitting
   function hands the rows of the model frame (complete rows, the rows of weight 0 included) to `withNaAction`. R
   (probe): nls and rq with na.exclude record only the NA row (na.action = 3); na.fail with a weight 0 fits.
   R's nls keeps the rows of weight 0 in residuals() and fitted() (length 10 under na.exclude, 9 under na.omit);
   rStats.js's nls leaves them out of its fields (an older difference, not from 1.43.0; naResid does not pad nls's
   residuals then): left for the user. geepack's geeglm gives the fitted value at a row of weight 0 (residual 0),
   rStats.js's fittedValues NaN there (also older): left for the user.
2. geePredict built the design of new data from the whole formula, so a missing response in new data dropped the
   row (NaN). Fixed: the design of the right-hand side only (as formulaPredict); {x: [1, 2], y: [NaN, 1]} now gives
   glm's values.
3. padOut padded "every top-level array of the length of the rows used" of an object: the nested isInfluential was
   not padded, `names` was when the rows used were as many as the coefficients, dfbetas and hat got NaN. Fixed: padOut
   pads arrays only; an object's per-row fields are named (padFields, with a fill value of any kind): the influence
   measures (padMeasures), clmPredict (16 fields), clmmPredict (values; rows set to the padded count), polrPredict
   (rows and values; a padded row is labelled by its row number, as R's row names), lmerPredict/glmerPredict and
   padPrediction (fit, seFit). R (probe): influence.measures(lm, na.exclude) at the row left out: dfb 0, dffit NA,
   cov.r 1, cook.d NA, hat 0; is.inf FALSE, NA, FALSE, NA, FALSE. For glm: cov.r NA (flag NA). Chosen: R's logical
   NA is `null`, as the rest of isInfluential already uses. R's influence.measures of the 3-row fit with 2 used rows
   errs ("too few cases"); rStats.js's names stay the coefficients'.
4. With a weight 0 and na.exclude, R's hatvalues, rstandard, rstudent, cooks.distance, dfbeta, dffits, covratio and
   infmat of lm and glm have length n minus the rows of weight 0 (10 rows, 1 NA, 1 weight 0 -> 9; R names each value
   by its row; residuals() keeps the row of weight 0, length 10). rStats.js returned the unpadded 8 values. Fixed to
   R's: padWith takes the weights of the rows used and, when the output has one value per row of positive weight,
   pads at the rows with a missing value only. Alternative left for the user: length n with the rows of weight 0
   padded too (aligned to the input rows, unlike R; rStats.js has no names).
5. The matrix forms of lm, glm and lda accepted naAction (shared key tables) and ignored it. Fixed: lmMatrix and
   glmMatrix check "fail" before the fit and record the rows left out (LmOptions and GlmOptions now extend
   NaActionOptions; option-keys --write changed nothing, the keys were there). lda's matrix form: with naAction given,
   the rows with a missing value in x or in the grouping are dropped and recorded ("fail" throws); without it, as
   before (R's error for a missing x). R (probe 1 and probe 2, experiments/na143-review-probe2.R -> .txt):
   glm(y ~ X, na.action = na.fail) errs "missing values in object", na.exclude pads (values in the test), lm the same;
   with a weight 0 glm(y ~ X)'s hatvalues have 9 values as the formula form's. MASS's lda(X, g) with a matrix:
   na.fail errs "missing values in object", but na.omit and na.exclude err "non-conformable arrays" (with the
   warning "groups p q are empty"; a suspected bug of lda.matrix, not reported: for the user). rStats.js drops the
   rows (the values equal lda on the complete rows; R's complete-row coefficients up to the documented sign).
6. testNaFail found the formula's columns by a regular expression on its text. Fixed: formulaColumns (naAction.ts)
   parses the formula (bars allowed for y ~ g | b; Pair(a, b) read as cbind(a, b)) and takes the response's
   variables and the right-hand side's (a call's arguments, `.` as dotColumns). No R probe (na.fail acts on the model
   frame's variables, which are these).
7. "fail" after the fit in coxph, survreg, tobit, glmer, clmm and coxme. Fixed: failBeforeFit (naAction.ts) checks
   the formula's variables (formulaColumns of fix 6; a formula the parser does not take is left to the fit) before
   the fit; withNaAction still checks the rows used after it (weights and other variables of the options). Test:
   every x missing gives "missing values in object" (without the check, each fit's own error came first).
   The import of the formula parser into naAction.ts (fixes 6, 7) changed the order in which scripts/option-keys.mjs
   reads the option types (KS_TEST_KEYS, T_TEST_KEYS, MULTINOM_KEYS, RQ_KEYS reordered), which changed the ids of
   fuzzCoverage's pairs and triples (the whole suite failed test/fuzzCoverage and test/unknownOptions). Fixed by
   moving testNaFail, failBeforeFit and formulaColumns to src/models/naFail.ts (naAction.ts imports nothing again);
   the generated keys are as before.

### Re-review of the fixes (2026-12-11)

A second independent review of `git diff bc124678..e9c9bca1 -- src` (read-only agent, running code) found one
regression: under nls's "exclude" with a weight 0, fix 1 made naAction.omitted the missing rows only, so nls's
residuals and fitted (which leave out the rows of weight 0 as well) no longer had the length padWith expects, and
naResid returned them unpadded (8 values for 10 input rows, no NaN). Fixed: nls keeps the rows of weight 0 that its
outputs leave out under a symbol (ZERO_WEIGHT_ROWS, not a field), and padWith pads them with NaN too (as before the
fix). D1447 records that R keeps those rows. Two lows left as they are: geeglm's NaN at the rows of weight 0 (D1448,
older than 1.43.0), and failBeforeFit skipped for a formula the parser does not read (pspline(), ridge(); the check
after the fit still applies).
