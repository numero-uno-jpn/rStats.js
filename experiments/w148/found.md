# 1.48.0: items found on the way, for the blocks that own them

Each line: where it was found, the case, what R does, the block that takes it.

- **B8 (time series): ocsbTest's lag selection on short series.** Found in A0 (nsdiffs' warning). With m = 4,
  lagMethod "AIC" and maxlag 3 on 10 to 12 values, rStats.js compares the lags on the common sample of maxlag lags,
  which is empty or too small, and fails ("0 (non-NA) cases"), so nsdiffs gives 0 with a warning; forecast fits the
  lags it can (on 10 and 11 values lags 2 and 3 fail, it uses lag 0; on 12 lag 3 fails, it uses lag 1) and nsdiffs
  gives 1. experiments/w148/a0/02-ocsb-short.R; test/nsdiffsOcsbWarning148.test.ts has the cases as it.fails.
  **On forecast 9.1.0** (the fixtures' version since A1; it fixed the lag off-by-one of D0804): lag 0 on 10 values,
  lag 1 on 11, lag 2 on 12 (02-ocsb-short-9.1.0.txt), and on 13 values with maxD 2 the first test stops with "Model
  did not reach a solution. Consider using a longer series or a different test." (nsdiffs 0 with the warning naming
  ocsb.test(): 01-nsdiffs-ocsb-fail-9.1.0.txt). Find forecast's rule for the candidates that cannot be fitted.
- **B3 (mixed): lmer under ML with one residual degree of freedom.** Found in A0 (D1551). On y 1.2, 0.4, 2.9, 2.1;
  x1 0, 1, 0, 1; x2 0.3, 0.1, 0.9, 0.2; g a, a, b, b, `lmer("y ~ x1 + x2 + (1 | g)", data, { REML: false })` stops
  with "lmer: the minimisation of the criterion over theta did not converge". Compare with lme4.
- **B5 (emmeans): linear.predictor averaged over the scale model's factor (D1548's unresolved part).** Found in C
  (experiments/w148/c/01-verify-a.R, emmeans 2.0.6): emmeans averages the rows of the grid's linear functions, the scale
  model's design included, and applies the scale once: by A over B (b2 with scale coefficient zeta) and cut, the mean
  is the location's linear predictor times exp(-S_bar * zeta), S_bar the averaged scale design (0.5), not the mean of
  the scaled values. Make rStats.js's emmeans (and the difference quotients of emtrends) follow it.
- **From ChatGPT c's answer, section B (experiments/w148/c/answer-b.md; the rules are an outside reader's account in
  words: check each with R's outputs before using it; do not open the links to source files at the end of its items,
  do not use the variable name it gives in B2):**
  - B5: D1046, counterfactuals with prior weights (answer-b.md B1).
  - B8: D0909, supsmu's span "cv" with tied x (answer-b.md B2).
  - B3: lmer with two or more non-estimable fixed-effect directions, the dropped columns and lmerTest's df (answer-b.md B3).
  - B2: D1086 and D0504, mcr's Theil-Sen with tied x (answer-b.md B4); D0942, free1way with mu (answer-b.md B5).
- **B8, from A1's rest (experiments/w148/a1/log.md, 残り):** ets AAN with alpha fixed stops at a worse point than R's
  estimates (-53.74 against -52.81, without missing values too: c04b-ets-na-at.mts, the note in test/etsMissing.test.ts;
  likely rStats.js's fault); stlm with a seasonal etsModel ("AAA" an error, "ZZZ" silently non-seasonal; R warns and
  drops the season: c08-stlm-seasonal-model.mts); autoArima on one value ("Not enough data to proceed."; R's
  auto.arima(5) fits: 04-forecast-messages.txt); ca's mjca(lambda = "adjusted") stopping with "non-conformable
  arguments" on the 3-variable table of 09 (rStats.js returns: record it).
- **A2 (after the feature blocks; the user's decision):** UNRESOLVED-W4-1 to W4-6 (experiments/w148/a1/log.md, 残り) and
  the axes of values near 1e+-150 and of many levels in the covering arrays of every area (days: the arrays' specs, the
  R runs, the sorting).

- **B2 (tests): R018, wilcox.test's exact intervals with ties as R-devel (PR#19404's fix, r91087).** An outside reader's
  account of R-devel r91121's rule: experiments/w148/c2/answer.md (summary in c2/log.md). Check it with R-devel's
  outputs (image rstats-rdevel-src-arm64, r91121; its small inputs in (d)) against A1's 126 cases
  (experiments/w148/a1/12-r018-rdevel.R, c19-r018-compare-out.txt); if it holds, follow R-devel (the review table of
  1.47.0: "R-devel の直しに合わせる") and update D0079 and R018's record.
- **From B3 (experiments/w148/b3/log.md, 残り):**
  - A2: confintLmer's profile interval of sig01 on a fit of 4 groups (experiments/w148/b3/02-lmer-weights-downstream.R,
    the fit `fo`: y ~ x * A + (1 | g), offset o): the lower end is R 0.1387, rStats.js 0.1153, more than D0672's
    differences (R's confint was run under suppressWarnings). It is the same without the offset (the fit of y − o), so
    it is not B3's. Find which is right (the deviance at both ends from a refit with sig01 fixed) and record it.
  - B5: emmeans' joint_tests, the df2 of a (confounded) row, from R's basis of the null space by an SVD (Choice 35).
  - The tool `node scripts/na-normalize.mjs` run without arguments wrote broken changes (duplicate imports) to 19
    unrelated files (B3 reverted them). Fix it or make it refuse to run without arguments (Claude, before P9).
    Looked at (Claude, after B7; a throwaway worktree): its write mode on dev/1.48 changes 22 files, moving the generated
    import above or below other imports and comment lines (statsTs, lda, solve) and removing generated lines whose
    parameter types now name null in their elements (glm's y, svyglm's y, rankTests' y, timeROC's and rmst2's status...),
    which would change what null means there. Do not run it in write mode for 1.48.0. P9: add by hand the lines the new
    exports need (concordance: time, x and options.weights; lmer: options.start), with a test of null; the tool's rules
    are for a later version.
  - Later (dev/usage-na): the tool writes only with --write, keeps lines and imports at their place; what still
    differs waits for the user (experiments/usage-na/log.md).
- **From B3b (experiments/w148/b3b/log.md, 残り):**
  - A2: UNRESOLVED-B3b-1, glmer's PIRLS or minimisation does not end on extreme responses (100 times the median) or
    weights (1e8): inverse.gaussian sqrt/log, gaussian sqrt/logit, Gamma cloglog/logit (3 experiments).
  - B5: emmSummary names its columns z.ratio and asymp.LCL when a df is NaN (found through lsMeans); compare with
    emmeans in the same case.
  - P9 (reports): D1576 (lmerTest's Type II depends on the scale of x) and D1580 (predict's se.fit length) are r-bug,
    candidates to report (not checked against duplicates yet; the user sends).
