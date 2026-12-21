# 1.44.7: Obuchowski's variance back to the paper's equation 4 (log, 2026-12-15, session 82)

## Why

While reviewing the open reports with the user, R005 (the user's e-mail to pROC's maintainer, 2026-11-30: "var omits
the A-B covariance term") turned out to be answered already: pROC's issue #168 (another user, 2026-11-27) was closed
the same day by documenting in var.Rd and cov.Rd that Obuchowski and McClish's equation 4 leaves the term out on
purpose, for conservative sample sizes (commit 2347dfe7; only the help pages read). The user asked ChatGPT to check
the paper: confirmed (experiments/r005-obuchowski-paper.md). 1.28.0's Choice 16 (add the term, "do not imitate R's
errors") rested on the premise of an oversight, so the user decided to follow equation 4 again, as 1.44.7.

## What changed

- src/htest/rocVar.ts: obuchowskiV without `+ f g A B`. Its callers: varRoc (full, partial, corrected partial: the
  correction's scale still applied, unlike pROC: D0890 keeps that point) and powerRocTest's two-curve variances (from
  roc objects through varRoc, from parameter lists directly). obuchowskiC (covRoc) unchanged.
- Tests compare with R directly:
  - tests128 (varO, varO2, varO_sp, varO_sp2, p2rocO, p2power, p2one, p2partial, p2partial2, powO_sp, powO_sp2);
  - fuzz1351-tests-Croc: the two D0890 "without the term" entries were reported stale (the cases now equal R); the
    var.roc entry became "a corrected partial AUC is scaled by the correction" (case #257 differs only in that); the
    helpers powerNoTerm, abTerm, listWithoutTerm, curvesWithoutTerm removed;
  - guide06: oracle/guide06.R used cov(r1, r1) for rStats.js's value; now var(r1, method = "obuchowski"), re-run
    (only var[1] changed: 0.0021020506 -> 0.0027347780);
  - the demo example roc-partial-var-power: R's pROC::cov(a, a) -> pROC::var(a), re-run with DEMO_ONLY (one value
    changed: 0.0088656 -> 0.0134488).
- D0890 rewritten (the term part; design-choice; its other points stay), R005 wont-fix, Choice 16 marked withdrawn in
  oracle/tests128-behaviour.md, the Japanese API entry of varRoc retranslated.

## The independent review (an agent reading the src diff only)

The formula and every caller right. Three points on the comments, all fixed (no change of values):
1. varRoc's TSDoc said the variance is larger than covRoc(r, r): true for a full AUC only. For a partial AUC g can be
   positive and it is then smaller. Checked here on a curve of 15 controls and 12 cases: full 6.62e-3 against
   4.01e-3; partial [1, 0.8] 1.45e-7 against 2.08e-7, [1, 0.9] 2.41e-9 against 3.57e-9, [0.9, 0.6] 1.02e-5 against
   1.29e-5. The paper's answer (8) said the same: not always conservative for partial areas.
2. The header said "Cov(A, B) is positive, so the variance is larger": the reason is that 2 f g Cov(A, B) is negative
   for the full area (g < 0 < f).
3. obuchowskiV's doc lacked the partial-area caveat.

## Tests

- The four related files after the change: pass.
- Full suite, Node 24 (macOS): 13029 passed, 34 skipped.
- Node 22: not installed locally (fnm has v24 only); run through scripts/linux-test.sh 22 on the related files.
- Linux x86_64 (Node 24) on tests128, fuzz1351-tests-Croc, guide06: see below.
- Linux x86_64, Node 24 (scripts/linux-test.sh 24): tests128, fuzz1351-tests-Croc, guide06: 27 passed.
- Linux x86_64, Node 22 (scripts/linux-test.sh 22): the same three and differences: 35 passed.
- After the version bump: the tests that read the version, CHANGELOG, reliability/bugs.json and the API reference, and
  the demo's vitest: pass; npm run test:browser: run 16/16, 16/16, demo 1796/1796.
