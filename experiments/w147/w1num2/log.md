# W1 numerics, second batch (1.47.0): the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from 819e2b4f9. Scratch TypeScript runs with
`experiments/w147/w1num2/run.sh <file.mts>` (esbuild bundle into $TMPDIR, Node 24). R probes NN-name.R / .txt here,
checked with scripts/r-experiment-check.mjs first. `cmp.py r.txt ours.txt` compares a probe's blocks with the
scratch run's (1e-6). Differences entries rewritten with `setentry.py <id> <changes.json>` (diff/).

## 1. D1425: the meta functions and escalc with a missing study value (2026-12-18)

- The owner's decision of 2026-12-18: leave out such a study as meta and metafor do.
- R probe 01-meta-missing.R (meta 8.5.0, metafor 5.2.1): every function with one NA in each of its vectors, NA and
  NaN, several, one left, all missing, and the invalid values. R: the study is left out of k (k.all counts it), its
  weights 0, TE/seTE NA where the missing value enters, with exceptions: metacont and metamean give TE NA where a mean
  or a sample size is missing and seTE NA where any value is (MD's seTE with a missing mean would be finite); every
  study missing gives NA throughout with k 0 (metabin's and metainc's MH estimate -Inf). escalc: NA where the value
  enters (MD keeps vi with a missing mean, IRR keeps vi with a missing time, ZCOR keeps vi with a missing r; no
  "ni <= 3" warning for a missing ni).
- Found: meta's Mantel-Haenszel estimate with a missing event count is wrong. metabin with e1[2] NA: -0.375947530426551;
  log(sum_{i != 2} R_i / sum_all S_i) = -0.375947530426551 exactly (python, the terms R_i = a_i n2_i / N_i and
  S_i = c_i n1_i / N_i): the NA term is left out of the numerator only, the study's S_i (4.848, its "weight") stays in
  the denominator. R's own metabin on the four other studies: -0.2388060961116149 (01b-meta-mh-subsets.R), as meta's
  "e1 > n1" case (that study no weight) in 01. Same in metainc (IRR and IRD), in Q.Cochrane's Q (DL), in metainf
  (with e1[3] NA leaving out study 1 gives -0.715; the subsets -0.147) and metacum. A missing n1 makes both terms NA:
  correct. Not imitated (D1496, r-bug suspected).
- meta's metaprop stops on a missing n ("'n' must be a positive integer >= 'x'"), inverse variance and GLMM alike, but
  leaves out a missing event count: rStats.js leaves out both (D1497, r-fails).
- meta's notes call a missing n "non-positive" (metacont, metamean) and a missing mean with ROM/MLN "negative or zero":
  no note here, dataUsage records the study (D1498, design-choice).
- Change: missing values (NaN) pass the input checks (invalid and infinite values stay errors); the study is left out
  of the pooling (pool() and metagen exclude the missing studies explicitly; every study missing gives metaCore's
  empty result, levelMa kept: it was NaN in the empty result, also for metabin's all double-zero case); metainc's MH
  sums over the studies without a missing value (they ran over all); metacont and metamean set TE/seTE as R;
  metapropGlmm with every study missing returns the empty result (was the error "no studies" of the recursion);
  withStudies(result, inputs) records "missing" with the input's name (e1, n1, mean, time, ...) before the TE/seTE
  reasons; escalc MD/SMD checks only the values given, ZCOR without the warning for a missing ni, the counts keep the vi
  the other values give (the recode of non-finite values only for complete studies; an infinite vi of a study with a
  missing value is recoded with metafor's warning).
- Compared (c1-meta.mts / c1-meta.txt against 01 with cmp.py): equal to 1e-6 but for (i) the REML differences known as
  D0829 (metafor stops at an absolute change of 1e-5 in tau2; complete data too), (ii) the MH cases of D1496 (equal to
  R on the subsets, 01b), (iii) the notes of D1498, (iv) metaprop's missing n (D1497), (v) invalid values that R
  accepts and rStats.js refuses as before (metagen TE Inf, metabin e1 > n1). metainf/metacum (c1b-metainf.mts):
  metagen's equal R's, metabin's equal the subsets' refits.
- Found, not changed (not a missing value): escalc("RR") with a negative count gives NaN without an error; metafor
  stops ("One or more counts are negative."). Left for the maintainer.
- Tests: test/metaMissing147.test.ts (new, 13 cases); test/dataUsage146.test.ts (metamean's missing mean now left
  out); test/fuzz1351-na-vec.test.ts: the D1425 KNOWN removed; metaprop compared with metapropGlmm (R's default
  method; every case had thrown before, so the comparison with the inverse variance had never run); KNOWN for D1496
  (checked: our values equal the refit on the complete studies) and D1497; the random effect's tolerance 1e-4 (D0829).
- The whole suite was run once by mistake at this point (a file list that expanded to every file): 1149 files, 2 failed,
  both of this item: metaEdge120 ("NaN TE" expected an error: now an infinite TE) and fuzz1351-tests-Cmeta: baujat of
  a fit with a missing study, where R stops ("invalid 'pos' value"; probe 01c-baujat.R: rStats.js's coordinates equal
  R's baujat of the fit without that study) and four cases that agreed before because both stopped (new D1499,
  r-fails, KNOWN checked against the refit). The metareg KNOWN D1335 ("a missing estimate is an error of metagen") was
  outdated: the metareg cases with a missing TE now compare; the ones that differ (c1e-metareg.mts) are effects near
  1e8 apart by 1e-6 with standard errors 1e-7 (offset axis), rounding noise in both: the KNOWN rewritten (D1334); the
  se.tau2 ones are D1336's. D1335's text updated (the meta functions no longer stop).
- Differences: D1425 rewritten (matched), D1496 (r-bug, suspected), D1497 (r-fails), D1498 (design-choice), D1499
  (r-fails); all reviewed (claude). D1335's text.
