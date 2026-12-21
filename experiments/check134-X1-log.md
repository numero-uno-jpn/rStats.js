# 1.34.0 X1: the ledger of comparisons with R (log)

Time order, failed attempts included. The report is briefs/check-2026-12/X1-done.ja.md.

1. The survey of 2-tests (appendix A, briefs/check-2026-12/scripts/map2.mjs) re-run on HEAD (with group B's tests) in a
   scratch directory, extended to record, per statement, the fixture names it reads. Without B's work 27 exports had
   no comparison; after it: 38 without a usable (test, fixture) pair.
2. First fixture check (the fixture's name in quotes or after a slash) failed for fixtureSuite({ name }) with the name
   in a variable (log1p.test.ts, extradist.test.ts builds `d${name}`): relaxed to the name as a word plus a form that
   reads a fixture. MARK first lacked loadHTestFixture (106 without a pair), fixed with `Fixture\(`.
3. Choosing among candidates: proximity first picked wrong fixtures named like R arguments ("beta", "rank", "Df");
   "strong" (an it block with both) first picked rnorm -> ts132edge and dummyCoef -> cov.json. Final order: score
   (call form, name equal, fixture names the function, file names match), then strong, then distance.
4. Hand check of about 100 pairs that were not "strong": table-driven tests (fine); specTaper (closed form only),
   kenwardRoger (scale check only), setWarningHandler (only called) were not comparisons.
5. test/compare134.test.ts against the fixtures of the functions' own tests. First run: 14 failures, all in the test
   (qqnorm's NA, lm's aliased coefficients, qcc's null limits, ewma's new statistics not in the fixture, blandAltman's
   error cases, the missing compare134.json). kenwardRoger at 1e-8: ri passes, cr 9.4e-8, rs 1.5e-5 (the fits' theta;
   emmeans123 compares at lme4's theta to 1e-9): tolerances 1e-8, 1e-6, 1e-4.
6. oracle/compare134.R (spec.taper, 35 cases and the error for p = 0.6), `npm run oracle -- compare134` on arm64
   (a few seconds), after waiting for the other agents' rstats-oracle containers (one amd64 container started again
   in the same seconds). test/compare134.test.ts and test/comparisons.test.ts pass (298 tests).
