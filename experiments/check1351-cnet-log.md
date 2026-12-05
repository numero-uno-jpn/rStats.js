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

## Sorted (session 57, 2026-12-05): the test is on, 27 kinds all known (newBySet 0 / 0 / 0)

5. netposet: the experiment read `f$M0`, which is NULL for a matrix of scores (the order is in `M0.random`): every R
   case failed ("'data' must be of a vector type, was 'NULL'"). Fixed, netposet rerun alone in x86_64 R (35 cases,
   the same seeds and inputs, merged by (fn, seed, set)): 17 values, 18 of netmeta's range error.
6. Probe 1 (`check1351-cnet-probe1.{R,json}`, x86_64 R, 6 min):
   - multi-arm check: a three-arm loop error d passes at 0.002 and fails at 0.003, at any variances; times 100 it
     fails from d = 0.05. Probe 2 (`probe2`, arm64 R, black-box): three arms fail from d = 0.00301 (d / 3 > 0.001),
     four arms with one contrast off from d = 0.00201 (d / 2 > 0.001), two disjoint contrasts off from 0.0021: the
     residuals of the unweighted least-squares fit of the study's contrasts on its arms, absolute, tol 0.001.
   - netsplit without a reference group: "B:A", "C:A", "D:A", "B:C", ... whatever the order in the data (the first
     treatment in sorted order is the reference); with reference "C": "A:B", "A:C", "A:D", "B:C", "B:D", "D:C" (the
     pairs stay in treatment order: rStats.js listed the reference's pairs first, which only agreed with reference A).
   - netconnection's D.matrix of a disconnected network: A-B, C-D, E-F -> E F A B C D; A-B-C, D-E -> D E A B C;
     A-B, C-D-E -> A B C D E; x-a, b-c, y-z -> y z a x b c (by subnet size, ties...: not pursued).
   - level, level.ma, level.predict: 0 is refused, 1 and 1e-9 are taken (level.ma 1 gives a finite bound).
   - tau.preset NaN or NA: tau2 NaN, the random effects those of tau 0, the prediction bounds NA; a negative one is
     "Argument 'tau.preset' must be larger equal 0.".
   - netleague's defaults: digits 4, "[" and "; "; the bounds of the direct estimates "-0.092; 0.692" (3 decimals,
     unpadded) where the network ones are " 0.0342;  0.7320".
7. netleague's bounds (from probe 1 and the fuzz cases 226, 233, 249, 270, 283, 286, 289, 292): R rounds them to
   `digits` and formats four vectors as R's format() does (7 significant digits at most, common decimals with the
   trailing zeros dropped, common width, scientific where narrower: "1e+08"): the lower and the upper bounds of the
   network estimates over all ordered pairs (the diagonal 0, so the mirrored pairs bring the negative signs) and of the
   direct estimates over all ordered pairs (NA on the diagonal and without direct evidence, which pads "0" to " 0").
   Three wrong guesses first: one width for the whole table (the old code; matched the 1.20.0 fixture by chance), the
   upper triangle only for the direct ones, then with NA but one triangle. The estimate keeps `digits` decimals.
8. Probe 3 (`probe3`, arm64): four pow2 cases (standard errors near 1e-7) as given and times 2^20 (exact): R's values
   change with the scale (case 126: Q 8.041088 as given here, 8.049915 in the x86_64 run, 8.040577 times 2^20 =
   rStats.js's 8.040577356168003; case 12, a tree after a missing contrast: Q 62.5 / 88.2 as given, 1.9e-23 times
   2^20). R's fit is inaccurate at variances near 1e-14; rStats.js's is scale-free.
9. Probe 4 (`probe4`, arm64): a network of one design (two-treatment networks, one multi-arm design) has
   Q.heterogeneity, Q.inconsistency and their df NA in R; two designs (a tree) have them.
10. Case 130 (a three-arm study inconsistent within tol.multiarm, the axes rounded TE to 3 decimals): R's
    Q.heterogeneity = rStats.js's minus the study's own Q (2.4e-6): its design adds 0. Fitting the designs on the
    study's consistent contrasts (the least-squares fit of point 6) gives R's Q.heterogeneity to all digits. R's
    Q.inconsistency (2.145476) is then not Q - Q.heterogeneity (2.145494), nor that on the consistent contrasts
    (2.145526): unresolved (UNRESOLVED-Cnet-1), the case known.

Fixed in rStats.js (src/meta/netmeta.ts; the values above are the evidence, the old fixture tests pass):
- netmeta: level, levelMa, levelPredict outside (0, 1) are errors with R's message (R takes 1; rStats.js refuses it);
  a negative or NaN tau2 is an error ("Argument 'tau2' must be larger equal 0."); multi-arm studies inconsistent beyond
  0.001 are errors ("Problem in multi-arm studies!", on TE / c beyond 2^+-200 as the fit); Q.heterogeneity and
  decompDesign's design Q on the multi-arm studies' consistent contrasts; a network of one design has the four
  decomposition values NaN.
- netsplit: the reference is the first treatment when the fit has none; the pairs stay in treatment order.
- netleague: the bounds as netmeta formats them (point 7); a negative digits is R's error, a fractional one an error
  (R's round takes it). The defaults stay rStats.js's ("(", " to ", 2 digits; D0967): the test gives R's.
- netposet: scores outside [0, 1] are R's error; a missing score makes the treatment incomparable (as R).
- discomb: comparisons with a missing TE or seTE or seTE 0 left out with netmeta's warning (they made every estimate
  NaN); components that the comparisons do not identify (netmeta's warning) and the treatments made of one of them
  get NaN (R's NA; rStats.js gave the minimum-norm solution).

Known (test/fuzz1351-tests-Cnet.test.ts): NEW-Cnet-5 R's singular systems on data far from 1 (166 cases), NEW-Cnet-6
R's scale-dependent values there, NEW-Cnet-7 R's "object 'allstudies' not found" for a missing contrast of a multi-arm
study, NEW-Cnet-1 a negative tau2, NEW-Cnet-2 a fractional digits, NEW-Cnet-4 the sign of a rounded 0 in netleague,
UNRESOLVED-Cnet-1. The test's netconnection puts R's treatments in sorted order (NEW-Cnet-3).

Proposed entries for the differences database (P6):
- NEW-Cnet-1 (design): netmeta's tau2 < 0 (or NaN) is an error; R's tau.preset is tau (negative refused, NaN = tau 0).
- NEW-Cnet-2 (design): netleague's digits must be a whole number.
- NEW-Cnet-3 (design): netconnection's D lists the treatments sorted; netmeta orders those of a disconnected network
  by subnet (point 6).
- NEW-Cnet-4 (rounding): netleague's "-0.00" against "0.00" for an estimate near 1e-17.
- NEW-Cnet-5 / 6 (R's failure, R's inaccuracy): network meta-analysis on data far from 1.
- NEW-Cnet-7 (R's failure): a missing contrast of a multi-arm study.
- level of exactly 1 (design): refused in netmeta (R takes it).
- D0967 to extend: rStats.js's netleague digits default is 2 (netmeta's 4), besides the bracket and separator; the
  bounds are now netmeta's strings given the same options.
- To ask the owner: switch netleague's defaults to netmeta's ("[", "; ", 4)?

CHANGELOG (results that change): netsplit's comparison labels without a reference group ("B:A" for "A:B", the signs
follow) and their order with one; netleague's bound widths and decimals; discomb with a missing comparison or an
unidentified component; netmeta's Q.heterogeneity / Q.inconsistency with a multi-arm study inconsistent within 0.001 or
a network of one design; netmeta refuses inconsistent multi-arm studies, levels outside (0, 1) and a negative tau2;
netposet refuses scores outside [0, 1] and takes missing ones.
