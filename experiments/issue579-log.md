# Issue #579: the outside review of the suspected errors of R (2026-11-30)

The new r-bug entries of the review of 2026-11-30 (differences/review/2026-11-30-claude.txt) became report candidates
R016-R039 (with R010 and R015). An outside LLM investigated them on issue #579
(https://github.com/numero-uno-jpn/rStats.js/issues/579), on the request experiments/r-bug-candidates-prompt.md.

## Round 1 (documentation only)

Six comments. The reader did not read the source or run R; its verdicts were opinions from the definitions and the
documentation. Recorded as such (bases of the entries), four candidates withdrawn (R019, R030, R034, R035).

## Round 2 (source read)

The request was rewritten to require the source (the GitHub mirrors of R and of CRAN, the files to start from, the
files and lines read for each item). Eight comments: R 4.6.2 Patched and R-devel r91005, the current CRAN versions.
Bugs confirmed from the source: R010, R015-R018, R020-R025, R028, R031-R033, R036-R039, R026's D0136. Not bugs: R019
(for integer counts; our case had fractional counts), R030, R034, R035. R022 is PR#16008, fixed in R-devel (its NEWS,
checked here). Left undecided by the reader: R027 (D0192), R029 (D0231), D0135, D0662.

## Our runs of the undecided items (experiments/issue579-check.R, x86_64 R 4.6.2, epiR 3.0.0)

- **D0192 (qbinom):** reproduced. qbinom(lp, 1e5, 0.01, log.p = TRUE) is 37 for lp = -1e6, -1e8 and -1e10 (0 for
  -1e4, -1e5; 1 for -1e3, right); log F(0) = -1005.03, so the answer is 0. pbeta warns that bpser's log underflowed
  to -Inf on the way. R-devel's NEWS has a qbinom inversion fix (PR#18711): to be checked on R-devel before sending.
- **D0231 (besselY):** not reproduced. besselY(1e6, -2.75) is -2.80307539972648e-5, 1.7e-11 relative from mpmath's
  -2.8030753997749413e-5 (test/fixtures/besselY.mpmath.json). The -4.1e-4 written on 2026-10-24 is not R's value now;
  the entry's text is corrected, the class r-inaccurate, R029 withdrawn.
- **D0662 (epiR):** 'object rval not found' comes only when both `n` and `power` are given (the oracle's calls did
  that); with n = NA, power 0 stops with "Target power is not reachable" and power 1 gives Inf. Not a bug (a call
  outside the function's use); the entry's text is corrected and it leaves R038.
- D0135 (psych's minres gradient) stays undecided.

## The candidates of R itself on R-devel (experiments/rdevel579.R, 2026-11-30)

R-devel image: oracle/Dockerfile.rdevel (rocker/r-devel, R-devel r91005 of 2026-11-28, x86_64). The same calls on
R 4.6.2 (rdevel579-r462.json) and R-devel (rdevel579-rdevel.json):

- Fixed in R-devel: R022 (the gaussian AIC with a row of weight 0: 12.434 as without the row, Inf on 4.6.2) and the
  one-sample conditional interval of wilcox.test, D0078 ([1.165, 2.37] instead of [1.19, 2.37]; -Inf instead of 1 for
  c(1, 2, 2, 3)). D0078 leaves R018.
- Still there in R-devel: R010 (ansari.test's 'cint' and 'absigma' errors), R018 for D0079 ([-4, Inf] at level 1),
  R021 (glm.fit: coefficients of 1e15, deviance 144175, "converged"), R023 (deviance residuals 0 for a fit that has
  not converged, deviance 0.117), R024 (CG: 46 function and 19 gradient evaluations, 5.6e-14), R027 (qbinom: 37 at log
  p -1e6 to -1e10, so PR#18711 did not touch it), R028 (qhyper: 5000), R031 (merge: both mismatched pairs match),
  R032 (quade.test: F 10 on df (2, 8) against 25 on (2, 6) without the block), R036 (pbeta(-1, 0, 2) = 1,
  pbeta(-1, 0, 0) = 0.5), R037 (integrate over reversed infinite ranges: +0.5, +0.841, +1, +1).
- qhyper: rStats.js's 617 takes the discrete searches' slack (8 eps relative, R's own convention, D0575): the upper
  tail at 617 is 2.16e-15 <= (1 - p) + 8 eps p, at 616 3.11e-15. R's 5000 is wrong under any convention.
