# 1.34.0 check, group B: comparisons with R and the oracle images (log)

Group B of briefs/check-2026-12.ja.md: every exported function compared with R or a high-precision reference. Entries
in time order, failed attempts included. R runs only in Docker (`rstats-oracle:4.6.2` and its amd64 build), with
scripts checked by `node scripts/r-experiment-check.mjs`.

## 1. The images (2026-12-02)

- `experiments/check134-B-versions.R` prints R, the BLAS/LAPACK and the versions of 91 packages (those named in
  oracle/Dockerfile.r46 and their main dependencies). Run on the images before the rebuild:
  `experiments/check134-B-versions-before.txt`. BiasedUrn 2.0.12 was already in both images (installed by hand for
  1.27.0: no Dockerfile names it), tidyr 1.3.2 and tidyselect 1.2.1 come as dependencies.
- oracle/Dockerfile.r46: a last layer installs BiasedUrn and fails unless BiasedUrn 2.0.12, metafor 5.2.1, tidyr
  1.3.2 and tidyselect 1.2.1. oracle/Dockerfile.experiments: four layers for the packages that
  scripts/r-experiment-check.mjs allows but the image lacked (emmeans, estimability, pbkrtest, lmerTest, multcomp;
  ordinal, ucminf, numDeriv; coxme, bdsmatrix; BiasedUrn; irr, DescTools, pROC, BlandAltmanLeh, Exact, dunn.test,
  nortest, psych, expm), each checking the versions of the fixture image.
- Built under temporary tags (`rstats-oracle:4.6.2-new`, `rstats-oracle-amd64:4.6.2-new`) and
  `rstats-experiments:4.6.2`. Every earlier layer came from the build cache (CACHED); only the new layer ran.
- The versions in the new images (`experiments/check134-B-versions-after.txt`) are identical to those before, both
  architectures. The experiments image: `experiments/check134-B-versions-experiments.txt` (every allowed package
  present, at the fixture versions; the packages it does not allow, such as extraDistr, are absent as intended).
- Reproduction: oracles run on the new images into a temporary directory and compared with test/fixtures, ignoring
  only the `generated` time stamp. First attempt wrote to /tmp, which colima does not share with the VM (the files
  were lost inside the VM); rerun into a directory under the home directory.
  - gamma (arm64, 9 fixtures): all identical.
  - meta127 (amd64, loads BiasedUrn; 23 minutes under emulation): identical apart from the 24 elapsed `time` fields
    that the fixture records (0.03 to 0.4 s).
  - emmeans124 (amd64): identical. random (amd64, 14 fixtures): all identical. lmer (arm64, 39 minutes): identical.
- The new images took the names rstats-oracle:4.6.2 and rstats-oracle-amd64:4.6.2 (`docker tag`, the temporary tags
  removed) and `docker image prune -f` removed the old arm64 image. The old amd64 image (c0612b5768f0) was in use by
  another agent's experiment container at the time and stays until it is pruned after that container ends.

## 2. The multivariate normal and t (pmvnorm, pmvt, qmvnorm, qmvt)

- `experiments/check134-B-mvt1.R` (first run failed: `pmvt(df = 5.5)` is an error in mvtnorm 1.4.2, "'df' is not an
  integer"; the call was wrapped in tryCatch and rerun): mvtnorm's default GenzBretz is exact in two dimensions
  (normal, and t with an integer df: the same bits with three seeds, error 1e-15) and randomised from three on
  (3d: 0.4484 / 0.4482 / 0.4485 by seed). TVPACK(abseps = 1e-14) is deterministic for three dimensions with lower
  limits -Inf (normal and integer-df t). Miwa(steps = 4096) gives 0.353175228050 where GenzBretz(abseps = 1e-9) gives
  0.3531752283 (2.5e-10); Miwa(128) is 3e-9 off. A 5-dimensional t with abseps 1e-8 does not converge in 9 s (error
  2.6e-7). qmvnorm's and qmvt's default tail is "lower.tail" (qmvnorm(0.95, corr = rho 0.5) = 1.9164).
- `oracle/mvt.R` -> test/fixtures/mvt.json: 22 pmvnorm, 15 pmvt, 11 qmvnorm and 8 qmvt cases, each with R's own value
  (default algorithm after set.seed(1)) and a reference (exact2, tvpack, miwa, equicorr: integrals in R with
  integrate(), singular: closed form; the quantiles: uniroot(tol = 1e-13) on the reference probability). A first run
  failed with integrate's "roundoff error" in the nested integral of the t (inner rel.tol 1e-13 where the inner
  probability is tiny): the inner integral got abs.tol 1e-17. A case with abseps 1e-8 took 17 s in rStats.js (and its
  error estimate stayed above 1e-8 at maxpts): replaced by abseps 2e-7 in two dimensions.
- rStats.js against the references: pmvnorm and pmvt within 3.1e-6 everywhere (default abseps 1e-6; the larger errors
  are where the default maxpts stops first: 10d 2.6e-6 with its error estimate 5.1e-6, 6d 3.1e-6 with 7.2e-6); in
  one case (pmvt 2d df 10) the actual error 1.4e-6 is 1.43 times the estimate 9.9e-7. R's randomised values are
  1e-5 to 3.3e-4 off the references (within R's own error estimates); rStats.js is closer in every randomised case.
  The quantiles: within 1e-4 relative to max(1, |c|) (largest 3.1e-4 at c = 6.97); R's qmvnorm/qmvt are up to 2.7e-3
  off (ptol 1e-3 and randomised probabilities).
- Found: (a) qmvnorm and qmvt with `sigma` ignore the standard deviations (they solve for the correlation's c):
  qmvnorm(0.95, {sigma: [[4, 0], [0, 1]], tail: "lower.tail"}) = 1.9545, R 3.2987 (the reference 3.298692). A bug.
  (b) The default tail is "both.tails" in rStats.js, "lower.tail" in R. (c) A non-integer df is an error in R and is
  computed by rStats.js (checked against the integral references: 3.2e-7).

## 3. The exported helpers without a comparison

- `experiments/check134-B-helpers1.R`: what the R counterparts return. First run failed: `.nknots.smspl` takes a
  scalar (R's error message quoted part of the condition of the function; nothing else was shown), rerun with vapply.
  SSlogis(x, 10, 5, 1.2) has no "gradient" attribute: R attaches it only when the parameters are names of objects
  (help page), so the oracle uses named objects. qcc's shewhart.rules lists the runs above the center first, then
  those below.
- `oracle/helpers134.R` -> test/fixtures/helpers134.json, `test/helpers134.test.ts`. A first version passed meta's
  `level.ma` for the H and I2 intervals and disagreed at levels 0.9 and 0.8: the intervals follow `level.hetstat`
  (D0882), fixed in the oracle; then every level agrees to 1e-13.
- Results: genqInterval within metafor's root tolerance (uniroot's default, about 1.2e-4); heterogeneityIntervals
  1e-13, except two studies with Q > k (rStats.js NaN, meta 1.933 / 6.620: Higgins and Thompson's standard error is
  defined there; a bug, also in metagen); shewhartRules: the same points, but the runs in time order where qcc lists
  those above first; easterSunday: 400 years of forecast's easter() shares (with and without Easter Monday) exactly;
  kpssStatistic 1e-12, kpssPValue 1e-14; minRootModulus 1e-12 except a double root (1 - 0.9z)^2: 1.3e-8 relative
  (companion-matrix eigenvalues without polishing); ocsbCritical exact at the table's m, up to 1.2e-3 off between and
  beyond (m = 401, 450, 600, 2000, 10000: R's value is a smooth function of m); nknotsSmspl exact (77 n up to 1e9);
  the self-start models' values 1e-13 and gradients 1e-13 of the row's scale, except where R is wrong: SSweibull's
  pwr derivative at input 0 (R NaN, rStats.js 0) and SSlogis' xmid and scal derivatives at input -1000 (R 0 from an
  overflow, rStats.js -2.7e-290, the true value).

## 4. R's values kept only in experiments/*.json

- The 16 test files of the 39 functions read 37 experiment outputs. `oracle/core129.R`, `smooth130.R`, `optim131.R`,
  `ts132.R` and `rest133.R` run copies of the experiments (`oracle/_<name>.R`, unchanged, passing the clean-room
  check) each in its own Rscript process (as experiments/rx.sh ran them: x86_64, the image's locale) and keep each
  output unchanged in test/fixtures/<group>.json under "experiments". A first draft of the wrapper recycled one key
  for every document (sprintf with a vector); fixed before running.
- Regenerated into a temporary directory and compared with the experiments' files: identical text for 31 of 37. The
  others: timings (ts132-edge's fftBig.time, ts132-fft's seconds), R's Monte Carlo fallback without a seed
  (core129-distributions' psmirnov_log: "computation of exact probability failed, returning Monte Carlo
  approximation", the log's section 10; two runs in the same image give different values), an unseeded rnorm
  (ts132-specar's nonstationary_fit), and R's uninitialised memory (smooth130-runmed's first values with NA and
  na.omit, 1e-312-sized garbage). None of them is compared by the tests.
- The tests read the fixtures through `test/helpers/experimentFixture.ts` (`experimentR(name)`); 15 files, 145 tests
  pass.

## 5. The metafor fixtures

- `git show 82d01390:oracle/meta.R` restored as `oracle/metafor.R` (body unchanged, header rewritten). Run into a
  temporary directory: metaEscalc, metaRma, metaIntervals and metaEgger identical to the fixtures apart from the
  `generated` stamp. The fixtures were left as they were.

## 6. The out-of-memory kill at 05:57 and the colima restart at 05:21 (checked at the coordinator's request)

- The colima VM (4 GB, no swap, shared) killed an R process of about 420 MB at 05:57:07. Two meta127 reproductions were
  running then: the first one (started about 05:44, writing to /tmp, whose output was lost in the VM anyway; stopping
  its shell had not stopped its container) and the second (started 05:49:43, finished 06:13:20 after 23:37). The
  second wrote a complete meta127.json (parsed, the same keys as the fixture, every value equal apart from the elapsed
  times), so the process killed was the orphaned first one. Nothing of it was used.
- Everything else that ran after the restart at 05:21 finished with its complete output: the three image builds
  (05:41 to 05:47, exit status 0, then the version listings run in the new images), the probes (mvt1 05:48,
  helpers1 06:03), the mvt oracle (05:55, its last line printed, the JSON parses), the metafor oracle (05:58, four
  complete files), the five experiment oracles (06:01 to 06:08, each printed its last line; the JSON parses and holds
  every experiment), helpers134 (06:07), gamma, emmeans124 and random (identical fixtures). Nothing ran before 05:21.
- From here on: one R container at a time, each run's exit status checked.
