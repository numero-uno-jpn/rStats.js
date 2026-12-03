# 1.35.1 P1: the covering arrays in JS and the first areas (log, in order, misses included)

2026-12-04. Branch dev/check-1.35.1 on P0 (ece2fc07). Design: briefs/check-1.35.1.ja.md sections 2.1, 3, 4, 5.

## The arrays move to JS

1. `scripts/fuzz-array.mjs`: the greedy construction of P0's `ca_generate` (R) in JS, seeded by "<seed> <fn>" (mulberry32), from
   the spec `briefs/check-1.35.1/arrays/<name>.json` and the factors files (levels, groups, `forbidden`). The arrays go into the
   experiment between the lines `# ---- begin fuzz-array` and `# ---- end fuzz-array ----` (FZ_ARRAYS: per function the factors,
   the R names and values of the options for `fz_opts`, per seed the rows and a seed per row). `--check <name>` checks the
   output: every required tuple of every function and seed in a recorded case. The R lib lost `ca_*` and `fz_checks`; `fz_cover`
   now runs the rows of FZ_ARRAYS (or FZ_SHRINK) and `add_case` takes the row's levels, seed and array seed (`set`) itself.
2. fuzz1351-smoke rebuilt this way (the same factors as P0; tTest's group alternative × confLevel moved into the factors file
   with groupsEdited): 80 + 17 rows, all 622 and 253 tuples covered (`--check`), the R run 4 s (P0's R generator: about 2 min).
   P0's NEW-smoke-1 (wilcox.test paired, conf.int, ties, n = 3: R (-6, Inf), rStats.js (-Inf, Inf)) is D0078 (R's conditional
   interval puts the lower end where P(V > v) <= alpha', never -Inf; already an error of R in the database). The new array does
   not make that case; the known entry was removed with a note.
3. Additions made on the way: `extra` factors (not option keys: the number of looks, the form of an argument), `levels` (a subset),
   `custom` (the maker sets the R value), spec-level `forbidden` (with an extra factor); a single factor needs each level once;
   an option factor drops the levels without a value ("string", "given"), which repeated the default under another name
   (seen in the first power run: alternative = "string" rows were default calls).
4. fuzz-coverage: the factors files' `forbidden` (with a reason) are kept by --write-factors and count as exempt combinations;
   `--from-experiments` leaves out the smoke and shrink outputs.

## fuzz1351-tests-power (ph2single, gsdesign.*, powerEpiInt/ssizeEpiInt, power/ssize.stratify, epi.sssimpleestb/c)

5. First run (3 seeds, 410 cases, 193 s): 24 kinds. epi.sssimpleestc NaN where N "default" was passed to R as N = Inf
   (Inf / Inf): my emulation, not a difference; N "default" now leaves N out of both calls (D1077 then: R's 1e7 against
   rStats.js's infinite population). power.stratify: R's optim off the plateau (D1075) in most cases; compared through
   ssize.stratify at R's power where optim's objective is 0.
6. gsdesign: sample sizes up to 10 % off with a futility boundary and an early first look (ifrac 0.15 to 0.23).
   `check1351-power-gsd1.R`: the power of each design by mvtnorm (Miwa), stopping for futility where Z1 < f1: R's 0.8000,
   rStats.js's 0.749 and 0.758. `check1351-power-gsd2.R`: rule A (stop below f on z) gives R's designs 0.8000 and rStats.js's 0.749;
   rule B (on |z|, rStats.js's) gives rStats.js's 0.8000 and R's 0.859; clinfun's own designs over t1 = 0.2 to 0.7 all reach 0.8000 with
   A. rStats.js's rule changed to A: the big kinds went, but test/gsdesign.test.ts's 1:4/4 case (deltaFb 0.5, early bounds negative)
   moved 1.4e-2 off; a bound at or below 0 not stopping (as the |z| rule had it, and as clinfun shows it: -Inf) brought it back.
   Final rule: two-sided, a futility bound above 0 is on z, at or below 0 it does not stop.
7. Left: 1e-3 to 5e-3 with three or four looks or a level of 0.01. `check1351-power-gsd3.R`: the type I error of R's efficacy
   boundaries 0.009677, 0.010281, 0.009751 where 0.01 was asked (rStats.js 0.0100000): clinfun's root tolerance (D1074, larger
   than D1074 says at these designs). Compared at 1e-2 there, 5e-4 elsewhere.
8. ssize.stratify with timeUnit 0.59: R NaN with "NaNs produced", rStats.js -1144 (a negative size). The formula's event fraction
   V = 1 − (e^{−λ(T−1)} − e^{−λT})/λ is negative for T below about 1/2 to 1: now an error (D0401's rule).
9. Seeds 1351004 and 1351005 added: 1351004 brought the D1077 cause at another size (a rounded size 5580 vs 5577); the known entry
   now takes N "default" whatever the size.

## fuzz1351-tests-toster (log_TOST, wilcox_TOST)

10. First run: the TOST rows as a nested list are not compared by compareCall; flattened (test, lower, upper, rows).
11. wilcox_TOST with mu: my emulation of D1072 (the bounds TOSTER tests without mu) called wilcoxTOST with mu 0, whose own test
    of 0 fails on all-zero data where TOSTER's test of mu does not; the bound tests are now rStats.js's wilcoxTest at the bounds.
12. rStats.js's errors: wilcoxTOST dropped the warnings of its wilcox.test ("requested conf.level not achievable", "cannot compute
    confidence interval when all observations are zero or tied"); logTOST's MET note compared with the test of log ratio 0
    instead of `null`; logTOST paired with a constant x or y lacks R's "the standard deviation is zero"
    (`check1351-toster-sd1.R`: paired only, x or y constant; unpaired no warning). All three fixed. TOSTER's messages and the
    warnings of its call are recorded together, sorted, as rStats.js gives both as warnings.
