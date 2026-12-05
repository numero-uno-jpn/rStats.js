# 1.35.1 P3: network meta-analysis (fuzz1351-tests-Cnet) — recorded, not yet sorted (2026-12-05, session 56)

New experiment of the tests area's group C (p3u-done.ja.md listed the network functions as not started): netmeta,
netcomb, discomb, netconnection, netleague, netmeasures, netposet, netrank, netsplit, decomp.design. x86_64 R by
standard input, black-box only. 494 cases; R about 39 minutes (netcomb, discomb and netposet rerun alone after two
fixes of the experiment and merged by (fn, seed, set): 114 cases, the same seeds).

## Experiment fixes

1. netmeta prints the comparisons it leaves out on standard output, which carried the JSON: every call is wrapped in
   `quiet()` (capture.output).
2. netcomb / discomb with sep given: "*" is netmeta's default sep.ia, which sep.comps must differ from ("Input for
   arguments 'sep.comps' and 'sep.ia' must be different."): "&" instead.
3. netposet: `I(rownames(M0))` of NULL; `as.character`.
4. netconnection's element m: written via `f[c("k", "n", "m")]` (the clean-room check refuses `$m`, nls's closures).

## First summary (FUZZ_FROM_EXPERIMENTS=1): 47 kinds, newBySetAll 24 / 6 / 5. The test is it.skip.

To fix in rStats.js (the next session):
- Comparisons with a missing TE or seTE, or seTE 0: netmeta leaves them out with "Comparison with missing TE / seTE or
  zero seTE not considered in network meta-analysis." (and prints them); rStats.js keeps them (NaN results in discomb,
  other values in netrank etc.).
- level, level.ma, level.predict outside (0, 1) (the percent level): netmeta's "Argument 'level' must be a numeric
  between 0 and 1." (also level.ma, level.predict); rStats.js accepts them (UNRESOLVED-Cmeta-1's kind).
- tau2 < 0 (R's tau.preset = sqrt(tau2) is NaN): rStats.js gives seTE.random 0; should be an error (D0401's kind).
- Inconsistent multi-arm contrasts (the axes on a three-arm study's TE): netmeta's "Problem in multi-arm studies! ..."
  (tol.multiarm 0.001); rStats.js fits them.
- netposet with scores outside [0, 1]: "All elements of ranking matrix must be between 0 and 1."
- netsplit: R names a comparison "B:A" where rStats.js has "A:B" (and the signs follow): find R's rule (order of the
  treatments in the data?).
- netconnection: R's D.matrix order of the treatments is not sorted (rStats.js's is).
- netleague with a separator given: R's intervals in "[...]" (rStats.js "(...)"); R prints "-0.00".
- netmeasures, netrank: small differences (1e-6 to 1e-3) with the na axis: likely the missing comparison (above).
To make KNOWN: R's singular systems with data far from 1 (scaleHuge, scaleTiny: 187 cases), R's internal errors
("object 'allstudies' not found", netposet's "'data' must be of a vector type" with NA).
