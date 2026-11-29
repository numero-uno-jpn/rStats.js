The record of the clean-room work for 1.26.0 (branch `dev/survival-1.26`, R 4.6.2 x86_64 in `rstats-oracle-amd64:4.6.2`
with coxme 2.2.22 and bdsmatrix 1.3.7; every script checked with `scripts/r-experiment-check.mjs` and run with
`experiments/rx.sh`). Nobody read the source of R or of the packages: the help pages and vignettes (coxme: coxme,
laplace, variance; survival) were read as documentation, and the rest comes from the output of exported functions.
The log in time order, failures included: `experiments/survival126-log.md`; the specification with the choices:
`oracle/survival126-behaviour.md`.

- Experiment 0: the documentation (the model, the Laplace approximation, the output, vfixed, the sparse rule, frailty, tt).
- Experiment 1 (`survival126-coxme1`): the IPL at given variances is PL − b'b/(2θ) − (q/2) log θ − ½ log|H_bb| (all digits);
  the penalized df is (p + q) − tr(V_bb)/θ; R's optim stops before the optimum.
- Experiment 2 (`survival126-coxme2`): slopes (VarCorr has variances and correlations), crossed terms, strata, weights,
  counting-process data; the sparse rule (levels with at most 2 % of the rows, in groupings of 50 or more levels).
- Experiment 3 (`survival126-coxme3`): two sparse terms, the boundary, anova of one fit with two terms (R fails).
- Experiment 4 (`survival126-coxme4`): vfixed of correlated terms (the lower triangle by column); only the first term's
  intercepts are sparse, in the information of b; one unresolved difference (the df of a correlated sparse term).
- Experiment 5 (`survival126-frailty1`): the gamma penalty Σ(e^b − b − 1)/θ and the I-likelihood formula (all digits);
  the df, var2, the term's Wald test (the diagonal of V_bb when sparse); em, reml, df, aic (R reports its next θ).
- Experiment 6 (`survival126-split1`): survSplit's pieces and columns; tmerge's operations, ties, options and counts.
- Experiment 7 (`survival126-tt1`): tt is the fit of the data split at every event time (1e−15); strata interactions;
  summary.survfit's risk table; emmeans on coxph (uncentred) and coxme (centred at its means) fits.

Tests: `test/survival126.test.ts` (fixture `oracle/survival126.R`, copies of the experiments), `test/survival126edge.test.ts`,
`test/guide04.test.ts` (`oracle/guide04.R`).
