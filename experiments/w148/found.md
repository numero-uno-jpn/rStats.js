# 1.48.0: items found on the way, for the blocks that own them

Each line: where it was found, the case, what R does, the block that takes it.

- **B8 (time series): ocsbTest's lag selection on short series.** Found in A0 (nsdiffs' warning). With m = 4,
  lagMethod "AIC" and maxlag 3 on 10 to 12 values, rStats.js compares the lags on the common sample of maxlag lags,
  which is empty or too small, and fails ("0 (non-NA) cases"), so nsdiffs gives 0 with a warning; forecast fits the
  lags it can (on 10 and 11 values lags 2 and 3 fail, it uses lag 0; on 12 lag 3 fails, it uses lag 1) and nsdiffs
  gives 1. experiments/w148/a0/02-ocsb-short.R; test/nsdiffsOcsbWarning148.test.ts has the three cases as it.fails.
- **B3 (mixed): lmer under ML with one residual degree of freedom.** Found in A0 (D1551). On y 1.2, 0.4, 2.9, 2.1;
  x1 0, 1, 0, 1; x2 0.3, 0.1, 0.9, 0.2; g a, a, b, b, `lmer("y ~ x1 + x2 + (1 | g)", data, { REML: false })` stops
  with "lmer: the minimisation of the criterion over theta did not converge". Compare with lme4.
- **B5 (emmeans): linear.predictor averaged over the scale model's factor (D1548's unresolved part).** Found in C
  (experiments/w148/c/01-verify-a.R, emmeans 2.0.6): emmeans averages the rows of the grid's linear functions, the scale
  model's design included, and applies the scale once: by A over B (b2 with scale coefficient zeta) and cut, the mean
  is the location's linear predictor times exp(-S_bar * zeta), S_bar the averaged scale design (0.5), not the mean of
  the scaled values. Make rStats.js's emmeans (and the difference quotients of emtrends) follow it.
