# 1.35.1 P3: predict, confint and profile of rma.mv (fuzz1351-tests-Cmvpost) — recorded, not yet sorted (2026-12-05, session 56)

New experiment of the tests area's group C (predictRmaMv, confintRmaMv, profileRmaMv were not started). x86_64 R by
standard input, black-box only. 635 cases; R about 30 minutes.

## Experiment

- Models: list(~ 1 | study, ~ 1 | esid); ~ inner | study (CS); list(~ inner | study, ~ arm | study) (CS, CS); with or
  without the moderator xm. predict: newmods, tau2.levels, gamma2.levels, level, robust (robust(fit, cluster = study);
  rStats.js's robustRma takes the clusters of the rows used, R's the whole data's). confint / profile: one component
  number at a time (forbidden pairs in the factors table: metafor's "Must specify only one of the arguments"), level,
  xlim (around the estimate), steps (its levels below 2 marked error: "Argument 'steps' must be >= 2."). profile with
  steps left at its default runs 5 steps (R's 20 took too long; the test passes 5 too); without a component R profiles
  each and the first is recorded.
- A first run with control rel.tol = 1e-12 left nlminb unconverged in about half of the fits (186 of 381): metafor's
  default tolerance is used (iter.max 1000, eval.max 2000). Recording fixes: as.character on row and column names.

## First summary (FUZZ_FROM_EXPERIMENTS=1): 31 kinds, newBySetAll 11 / 8 / 4. The test is it.skip.

- confintRmaMv given a component the model lacks (302 cases): metafor's "Model does not contain any (estimated) 'X'
  components." (no such kind) or "No such 'X' component in the model." (a number beyond the kind's count); rStats.js
  returns a value. To fix: the same errors (and the same for profileRmaMv).
- metafor's own failures to make KNOWN: "missing value where TRUE/FALSE needed" (37), "subscript out of bounds" (16,
  the component 0.5?), "attempt to select less than one element in get1index" (profile, 4), nlminb not converged.
- predictRmaMv: "Need to specify 'newmods' argument for a model with moderators" thrown by rStats.js where R gives a
  value (R predicts the fitted values of the studies?: to check); "Either specify both of 'tau2.levels' and
  'gamma2.levels' or ..." (R's error, rStats.js gives a value); small differences (1e-6 to 1e-1) in se and pi (look at
  the axes: far from 1, outliers).
- The comparison takes about 240 s (profileRmaMv's refits in rStats.js): split it with checkFuzzPart or reduce the
  profile cases before enabling the test (the design's 40 s per test).
