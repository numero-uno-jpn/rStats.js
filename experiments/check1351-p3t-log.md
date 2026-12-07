# 1.35.1 P3t: the tests area's free1way (the rest), omega and group B (effect sizes and power)

Base 70dab909 (checked). R by standard input, x86_64 R (`rstats-oracle-amd64:4.6.2`, `--network none --memory
1200m`, containers `p3t-*`). Comparisons with `FUZZ_FROM_EXPERIMENTS=1`. No R, psych, GPArotation or pwr source read:
the help pages (psych's cor.smooth and fa, printed from the Rd database) and R's output only. In time order, the
misses kept.

## 1. free1way, its summary and confint, rfree1way (fuzz1351-tests-htestA2fw)

1. Un-skipped the test and ran it with FUZZ_SUMMARY: 33 kinds before any KNOWN but D0942, 164 s (largeN: free1way
   35 s, summary 25 s, confint 132 s alone, timed by an esbuild scratch run of every case).
2. rfree1way. Truncated sizes: from R's group counts of the 22 cases with fractional sizes, the size is
   trunc(n * strataRatio * allocRatio) (2.5 gives 2, 0.5 none; round-half-up gave 3 and 1 and was refuted); a
   negative size is R's error ("invalid 'times' argument"). Order: with prob, the same uniforms as without, the rows
   then sorted block by block (stable): all 18 cases agreed after the reordering alone.
3. The steps' Hessian is tridiagonal (bins j - 1 and j only): stored as diagonal and off-diagonal, solved by an
   elimination with partial pivoting restricted to the band (the same operations as the dense solveSym on the
   nonzero entries; non-finite input falls back to the dense one). Bit-identical on the 354 cases that are not
   largeN (old and new modules side by side, JSON of every result); free1way of 10000 values 35 s -> 0.16 s, the
   largeN confint 132 s -> 0.7 s; the whole test 164 s -> 3.6 s.
4. nbins: 0 is no coarsening and 0.5 is nbins 1 (fits equal R's); probe experiments/check1351-p3t-nbins1.R: 0.2,
   0.5, 1 the same; 1.2, 1.5, 1.7, 2 the same; 2.5, 3 the same -> ceiling; a Surv response is not coarsened, all
   events or censored. Two cases with weights 0 and nbins: the breaks are the quantiles of every response that is
   not missing, also those of weight 0 (both cases then equal R's to 1e-15).
5. B = -1: R "invalid argument 'n'": an error now.
6. MPL_Jeffreys. optim's BFGS threw (non-finite finite-difference gradient where the penalty is not defined) in 13
   cases; with c = 1 or 2 and many distinct values a BFGS with a guarded line search found penalised
   log-likelihoods far above R's (437: -9.05 against R's -10.53; 438: 93.5 against 9.3) at steps that meet: R's
   estimate is where its optimiser stops (D0948). Kept optim's result; the guarded BFGS (and, for a separated
   unpenalised start, both optimisers from the null fit) replace it only when higher by 1e-6 relative at steps that do
   not meet: case j46 (optim stopped at 25.65 with a separation warning, R and now rStats.js 2.1419) and a separated
   start with c = 0.5 (rStats.js stalled at 49.6, -22.66; now R's 6.2278, -11.92). Where optim fails and the others
   end at meeting steps, the error as before (test/rest133free1way2's d3, where R fails too). Tried a threshold of
   1e-10 for case 220 of the five-seed run (R's penalised log-likelihood 1.6e-6 above ours): no change, reverted.
7. A weight of 1e8 with mu -1 and cloglog: the start's log-likelihood was -Infinity (G rounds to 1 at both ends of a
   bin); the upper tails' difference is used where the plain difference is not positive (the other fits unchanged).
   The fit is now that of mu 0 shifted; R stops at its start (coefficients 0, log-likelihood -460.5, "step size ...
   reduced below minstepsize", experiments/check1351-p3t-fixes1.txt).
8. summary: LRT one-sided is R's error; Rao one-sided is the signed root (R's statistics 3.32 and 3.66 are the roots
   of rStats.js's 11.03 and 13.42; sign of the score). The experiment's own "alternative without test" error is
   mirrored in the test's call. confint: no sign change -> NaN limits and R's warning (was uniroot's error); PI of a
   shift beyond 300 overflowed to NaN.
9. Harness: the R record of pExact is summary(f, test = "Permutation")$p.value (an error with MPL_Jeffreys): the
   test calls free1waySummary likewise; confint's warnings collected from the handler.
10. KNOWN with checks in the test: D0942 (permutation statistic at mu != 0, also summary's p with exact), D0948
    (steps meet, unbounded, higher or equal-to-1e-8 penalised log-likelihood, R's "error computing the Hessian
    determinant"), D0993 (rStats.js's separation warning), D0941 (fractional weights with B > 0: R's r2dtable
    error), NEW-fw-1 (R's optimiser warnings at an agreeing estimate), NEW-fw-2 (LRT/Rao interval limits, rStats.js
    nearer the root), NEW-fw-3 (exact with censoring: R "invalid 'times' argument", probe
    experiments/check1351-p3t-fwtimes1.R: every censored exact fit fails in R), NEW-fw-4 (R's Newton stops at its
    start with a weight of 1e8), NEW-fw-5 (a block without steps: R "argument must be coercible to non-negative
    integer").
11. Lengths: R refuses alloc_ratio of a length other than 1 or K - 1 and strata_ratio other than 1 or blocks - 1
    (experiments/check1351-p3t-rflen1.R, also power.free1way.test); rStats.js recycled: now an error. The experiment's
    "given" levels were single numbers (counted as >=1): now vectors of two (R's error where they do not fit; blocks 3
    with strata_ratio given). Each input axis alone (optionsCombined no) and mu given alone or with loglog added as
    cases of their own.
12. Seeds: 1351211-13 (p3s), 1351214 (new kinds NEW-fw-3, -4, D0941's r2dtable), 1351215 (NEW-fw-5, R's determinant
    error, flat c = 1), 1351216: no kind outside the KNOWN. The mu-given-alone row then made with three groups (two
    shifts: with two groups its single value counted as a number), closing free1way's last pair.

## 2. omega (fuzz1351-tests-omega, new)

1. First run: 7 of 51 cases without an error: one observation and a constant item (NA correlations, psych's "I am
   sorry: missing values (NAs) in the correlation matrix") and nfactors < 1 on half the rows. nfactors <0, 0, (0,1)
   marked error levels; single and constant taken out of the arrays as cases of their own (with and without covmat),
   their pairs exempt; largeN out of the axes (one case).
2. psych prints notes to the output ("Likely variables with missing values are ..."): captured; "Loading required
   namespace: GPArotation" dropped from the messages; rStats.js's smc notes now end in R's newline.
3. Differences only with fewer observations than items (R: "Matrix was not positive definite, smoothing was done").
   Probe experiments/check1351-p3t-omegasmooth1.R (help page of cor.smooth: eigenvalues below 1e-12 to 1e-10,
   rescaled): R's omega_h of the raw matrix 0.2413721, of cor.smooth's 0.2413632; rStats.js's of either 0.2413574 and
   0.2413564: neither explains it; ill-determined minres there (KNOWN NEW-omega-1, with an eigenvalue check). Seed
   1351614: two cases with a uniqueness at 0.005 (D0135: psych's L-BFGS-B stops above the minimum). Seed 1351615: 0 new.

## 3. Group B: pwr's power functions, cohen.ES, ES.h/w1/w2 (fuzz1351-tests-Bpwr, new)

1. effectsize (cohensD, hedgesG, epsilonSquared, etaSquared, omegaSquared) and equivalence (tost) are not in the
   checker's allowed packages: not done (scripts/r-experiment-check.mjs is not this task's file).
2. pwr: an extra factor `solve` (the quantity left NULL; the others at their default level get typical values).
   First run 4935 cases, mostly errors (sizes below 1, power outside [0, 1], effect sizes <= 0 of chisq, anova and
   f2): marked error levels; axes: optionsCombined only (the es functions: na; cohenES none).
3. Kinds: R's pnt precision warnings (D0435), n < 2, |r| > 1, df <= 0, NA probabilities (D0403, D0401), esW2 with an
   empty row (NEW-Bpwr-1: rStats.js leaves 0/0 cells out, R NaN), the effect size for a power equal to the level
   (two-sided) or 0: R returns its interval's end, 1e-10 or -5 (NEW-Bpwr-2), and, seed 1351634, the sample size with
   an effect size of 0 and power = level: rStats.js returned the lower end of its search (R the same or "f() values
   at end points not of opposite sign" as the rounding goes) -> now the error of #311 ("does not depend on it").
4. Coverage: pairs impossible by construction exempt (two quantities left out; optionsCombined no; chisq's df
   default); seeds 1351636-37 added to close the remaining triples of the power x sigLevel group.

## 4. Group B: power.t.test, power.prop.test, power.anova.test (fuzz1351-tests-Bpower, new)

1. The same maker as Bpwr (sd and sig.level passed as NULL when solved for: they have defaults in R). Error levels
   marked before the first run (sizes below 1, power outside [0, 1], probabilities outside, sd and within.var <= 0).
2. Kinds: errors where R gives a value or NaN (n < 2, sd <= 0, probabilities outside [0, 1], negative variances:
   D0403's rule), R's precision and "NaNs produced" warnings in its search for sig.level (D0435), the power reached
   only in a limit (delta for power 0, sd for the level: both stop at ends of their searches), n solved below 2,
   R's negative sd for a negative delta (one-sided), and groups solved with between.var 0: rStats.js returned the
   lower end of its search where the power was exactly the level -> now the error of #311, as for n.
3. Seeds 1351651-57: the last three brought no kind outside the KNOWN (seed 56 one kind of a known cause, the limit
   for sd, after which the KNOWN was generalised).
