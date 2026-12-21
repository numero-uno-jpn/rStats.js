# check135-reports: the drafts of five reports to R and package authors (2026-12-03, session 54)

The log of the R runs behind the drafts of R036 (with D0989 added), R063 (D0990), R064 (D0962), R065 (D0968) and R066
(D0972), in time order. The candidates come from the 1.34.0 check (HANDOFF, session 53); the owner asked for the drafts
on 2026-12-03 (the owner sends them). All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2) with `--network none`,
and for the reports on R itself also on `rstats-rdevel-amd64` (rebuilt from `oracle/Dockerfile.rdevel` for this).
Only the output of exported functions and the help pages were looked at; no source of R or of the packages.

## 1. tsoutliers (D0972): one designed probe (experiments/check135-tsoutliers-probe5.R)

D0972 was `undecided` after probes 3 and 4 of the 1.34.0 check (experiments/check134-X2-log.md, 4): R's first pass did
not flag month 41 of USAccDeaths with 10, 40, 41 scaled by 1.6, 0.5, 0.55, although the documented rule (robust mstl,
seasadj, supsmu, 3 IQR fences) does. The plan allowed one more probe, a sweep across the boundary: the factor of month
41 from 0.5 to 1 by 0.025, month 40 fixed at 0.5, with and without month 10 planted (1.6); R's `tsoutliers(iterate = 1)`
next to the rule's flags, the remainders of 40 and 41 and the fences. The script passed scripts/r-experiment-check.mjs;
exit 0, forecast 9.0.2.

- **Without month 10**: R's flags equal the rule's at all 21 factors (40 and 41 down to 0.9; 40 alone at 0.925 and 1;
  38 and 40 at 0.95 and 0.975).
- **With month 10**: equal only at 0.5 (10, 40, 41) and from 0.9 (10, 40). For 0.525-0.575 R gives 10, 40; for
  **0.6-0.675 R gives 10 only**: month 40, unchanged (remainder about -3800 against the fence about -1180), is not
  flagged; from 0.7 to 0.875 R gives 10, 40 again.
- So R's first pass is not monotone in the factor of month 41 and drops an unchanged point far beyond the fence when
  month 10 is also an outlier. This settles the verdict as `suspected` (a bug from R's output only), without knowing the
  rule R actually applies. D0972 updated (bug.verdict, basis, evidence).

## 2. The drafts and their reproductions (`node scripts/differences.mjs report repro`)

- `report new` for R063-R066 and `link` of the five entries (D0989 to the existing draft R036). `report draft` refused
  to save a draft without reproduction code (the check), so the texts were written into differences/reports.json
  directly, as differences/README.md describes.
- scripts/differences/reports.mjs: PMCMRplus and meta added to the packages whose versions the reproduction records.
- R063, R064, R066 on R 4.6.2 (PMCMRplus 1.9.12, meta 8.5.0, forecast 9.0.2):
  - R063: dunnettTest and williamsTest with two groups: "Error: subscript out of bounds"; three groups work. **My
    first draft gave the expected t as 2.5126: wrong (written before the run)**; the pooled t is 3.954, p 0.0075
    (t.test in the same reproduction). Corrected.
  - R064: as in the 1.34.0 log: TE1 -Inf, weight 0, k 5, df.Q 3, df.random 4, df.predict 4 (without the study: k 4,
    df.Q 3, df.random 3, df.predict 3), seTE.random 0.03787 vs 0.04373, lower.predict -0.0956 vs -0.1293, trimfill
    "NA/NaN/Inf in foreign function call (arg 1)". **My first draft said df.predict 2 for the call without the study:
    wrong**; corrected to 3.
  - R066: the sweep of section 1 in five factors reproduces (10 40 41, 10 40, 10, 10, 10 40; without month 10 always
    40 41), and the remainders -3804.6 (40), -3532.3 (41) against the fence -1181.9 at 0.6.
- stats4's help page (profile-methods) says of `which` only "Optionally select subset of parameters to profile";
  `confint(fit, parm = "xhalf")` accepts the name (checked before writing R065).
- R-devel: the first `docker build --pull` of `oracle/Dockerfile.rdevel` failed: gcc segfaulted compiling jsonlite
  under x86_64 emulation (the flake the Dockerfile's comment describes; my command hid the exit status, so `report
  repro R036 R065` first failed on the missing image and saved nothing). The second build (same Dockerfile, without
  `--pull`) succeeded. rocker/r-devel's latest is still R-devel r91005 (2026-11-28), the revision of issue #579's runs.
- R036 and R065 on R 4.6.2 and R-devel r91005: the same transcripts. R036: pbeta as before; `qbeta(0.25, 0, 0,
  lower.tail = FALSE)` 0, `qbeta(0.75, 0, 0)` 1, `qbeta(0.25, 0, 0)` 0, `qbeta(0.25, 1e-8, 1e-8, lower.tail = FALSE)` 1.
  R065: `profile(fit, which = 2)` profiles xhalf; `which = "xhalf"`: "Error: subscript out of bounds";
  `confint(fit, parm = "xhalf")` 1.661551, 6.479181.
- `node scripts/differences.mjs render` and `check` (1001 entries, 66 reports); the five generated reproduction scripts
  pass scripts/r-experiment-check.mjs.
