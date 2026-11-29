Experiments of 1.27.0 (clean room: help pages read as text, the exported functions' output, no source of R or of the
packages; R 4.6.2 x86_64 in `rstats-oracle-amd64:4.6.2`, metafor 5.2.1, metadat 1.6.0, meta 8.5.0, lme4 2.0.6,
BiasedUrn 2.0.12, emmeans 2.0.4; every script checked with `scripts/r-experiment-check.mjs`, run with
`experiments/rx.sh`). The log in time order, the failed attempts too: `experiments/meta127-log.md`; the specification
with the Choices: `oracle/meta127-behaviour.md`; the fixture `test/fixtures/meta127.json` (`oracle/meta127.R`, copies of
the experiments) and `test/fixtures/guide05.json` (`oracle/guide05.R`).

- Experiment 0: the help pages of rma.mh, rma.peto, rma.glmm, rma.mv, robust, vcalc, profile.rma, ranktest, emmprep,
  labbe, baujat, escalc and others, and meta's metagen and settings.
- Experiment 1 (`meta127-mh1`): rma.mh (OR, RR, RD, IRR, IRD), rma.peto, the corrections in pairs: the MH estimates and
  the variances of Robins-Breslow-Greenland, Greenland-Robins and Sato-Greenland-Robins, Cochran's Q, Breslow-Day and
  Tarone, Peto's Q: all digits.
- Experiment 2 (`meta127-mv1`): rma.mv's ML and REML log-likelihoods at fixed components (REML with + ½ log|X'X|): all
  digits; nested and listed terms, CS, HCS, UN, ID, DIAG, AR, HAR, a V matrix, two inner | outer terms, dfs contain:
  maximised to the optimum, never below R's log-likelihood.
- Experiment 3 (`meta127-mv2`): profile (default range), confint, robust (CR1/CR0), predict, vcalc (the products of
  the correlations).
- Experiment 4 (`meta127-glmm1`): rma.glmm's models as glmer/glm fits, CM.EL's conditional likelihood, the saturated
  models, R's fit statistics (the conditional log-likelihood of the glmer fits), zero tables.
- Experiment 5 (`meta127-misc1`): ranktest (exact for k = 60), labbe, baujat (also rma.uni), weights, emmprep, meta's
  level.hetstat (rStats.js's heterogeneity intervals followed `level` since 1.20.0: fixed).
- Experiment 6 (`meta127-edge1`): CM.EL's Wald statistic from R's own exact computation (163.089; rma.glmm's 268.59
  depends on its optimizer), profile's upper end max(4 est, 0.1), and the edge cases in R (scales, one or two studies,
  zero tables, single-level factors, variances 0, boundary correlations).
- Log 7: the edge-case checks on rStats.js's side (person-time at 1e±300, Breslow-Day at 2^1000, the CMH continuity
  correction without clipping as R, yi + 1e8 and moderators at 1e±200 in rma.mv and rma.glmm).
