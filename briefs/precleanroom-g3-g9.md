# Brief: the clean-room rewrite of groups G3 to G9 (2026-12)

You are an independent implementer for rStats.js (an MIT-licensed TypeScript library of R's statistics). Read this
brief, then `experiments/precleanroom-log.md` (sections 1 to 8: why, how G1 and G2 were done, the mistakes made) and
`HANDOFF.md`'s first section. Work only in your worktree (given in the task) on its branch.

## Why

In 2026-10 a cloud session (`session_01SEuAxZnCvKsqSE7TDvmstX` in the commits' `Claude-Session` trailer) wrote code
directly after reading R's source. Every function that still contains a line of that session is rewritten by people
who have not seen it. G1 (distSummary) and G2 (the distributions outside base R and their generators) are done. You do
the rest: `node scripts/precleanroom-audit.mjs --check` lists the files and lines left.

## Rules (read twice)

1. **Never look at the old bodies.** Read a file of the list only through `node scripts/precleanroom-mask.mjs <file>`
   (the session's functions, constants and classes withheld; comments, TSDoc, types, signatures and other people's code
   shown) and `--list` (the withheld declarations). Never open such a file with Read, cat, sed, grep -A/-B, an editor,
   or `git show`/`git log -p`/`git diff`/`git blame` of it or of an older commit; never read `dist/`, demo bundles,
   other worktrees or clones (in particular not `/Users/umetaninaoyuki/repos/EMUYN/rStats.js`). `grep -l`/`grep -c`
   (names or counts only) is fine. If you see an old body by accident, write it in the log, do not rewrite that file
   yourself, and say so in your report.
2. **Clean room**: never read, recall or copy the source of R or of a GPL package. Behaviour comes from R's
   documentation, the outputs of R and of the old code (black boxes), the tests, `differences/` (the database of known
   differences from R) and the TSDoc. Permissively licensed sources may be read and ported (SciPy and xsf BSD-3,
   Boost BSL-1.0, LAPACK, netlib, Cephes as in xsf, statsmodels; see THIRD_PARTY_NOTICES.md), naming the source at the
   top of the file.
3. Keep every exported name, signature and TSDoc block **character for character** (the Japanese API translation is
   keyed by the TSDoc text). Check each rewritten file: `git show HEAD:<file> | node scripts/precleanroom-tsdoc.mjs`
   against `node scripts/precleanroom-tsdoc.mjs <file>` (this prints TSDoc only; it is allowed). If a TSDoc example's
   value no longer matches the code, leave the TSDoc and report it.
4. Commit in your worktree, one or more commits per group (messages as in `git log --oneline -30`). Do not push, do
   not edit HANDOFF.md or anything outside the repository, do not start other agents.
5. Node 24: `eval "$(fnm env)"; fnm use 24` in every shell command before npx/node (the default node is v18).
6. The user wants to save tokens: keep outputs short (grep/head/tail), do not print large files or fixtures, and do
   not re-derive what this brief or the log already says.

## Procedure per group (as G1 and G2 in the log)

1. Add the group's cases to `test/helpers/precleanroomCases.ts` (`g3()`, ... with designed inputs: scales, signs, 0,
   NaN, ±Inf, empty, length 1, ties, extreme values, weights, the options), record the old results with
   `scripts/precleanroom-bits.mjs` (command in its header) and commit (before changing any code of the group).
2. Rewrite each withheld declaration from the specification: write the file anew from the masked view (keep the shown
   code as it is; write the withheld bodies yourself), then `node scripts/option-keys.mjs --write` (it fills the
   generated option checks), `npx tsc --noEmit -p .`.
3. `npx tsx scripts/precleanroom-diff.ts <G> out.json` lists the differences with the old results. Decide each against a
   high-precision reference (`scripts/mpmath/precleanroom_<g>.py`, `uv run --with mpmath python ...`, from the exact
   doubles; see precleanroom_g1.py / g2.py) or, where the function reproduces R, against R's documented behaviour and
   the existing R fixtures. Take the new value where it is correctly rounded or at least as accurate; fix the new code
   otherwise. Record the counts and the mistakes (time order, failed attempts included) in the log, one section per
   group.
4. Run the tests that mention the group's functions (`grep -rl <name> test`), then the full suite
   (`npx vitest run`, about 10 minutes) before settling. A test that pins an old value may be changed only where
   mpmath (or exact arithmetic) shows the new value is closer, with the old value and the reason in a comment.
   `test/thresholds.test.ts` points at lines with anchor texts: update the lines and anchors of the rewritten files.
   `test/fuzzCoverage.test.ts` reads branch conditions: keep the existing groups by hand (`"groupsEdited": true`) as in
   commit f2685c79 rather than rewriting all factor files.
5. Settle: record the group again with `settled` and commit.

## Groups (in this order)

- G3 descriptive: src/descriptive/basic.ts, moments.ts, table.ts, cov.ts, hist.ts, quantile.ts, rank.ts
- G4 linear algebra: src/linalg/ops.ts, lu.ts (lu, prcomp)
- G5 numerical methods: src/numerics/interp.ts, integrate.ts (the wrappers; src/integrate/quadpack.ts is a port, see
  G8), deriv.ts, ode.ts; src/special/extra.ts
- G6 models: src/models/lm.ts, src/htest/aov.ts (TukeyHSD, zTest, onewayTable)
- G7 tests: the src/htest files of the list (ks, smirnov, kolmogorov, ansari, mantelhaen, rankTests, chisq, shapiro,
  var, poisson, oneway, binom, prop, mcnemar, pairwise, fisher, groups, simulate)
- G8 special functions: choose, loader, incbetTemme, incbetLargeA, log1p, extra, and the withheld declarations of the
  ported files (quadpack, incbet, besselJY, besselIK, psigamma, igam, erf, beta): port those again from the named
  upstream source where they are in it, write the rest from the specification
- G9 random numbers and the rest: src/random/rng.ts, r2dtable.ts, streams.ts, lecuyer.ts, sample.ts and the remaining
  distribution files (multinomial, nbeta, nchisq, beta), src/entries and anything else `--check` still lists

Done means `node scripts/precleanroom-audit.mjs --check` lists no file outside the ported ones, and every withheld
declaration of the ported files was re-ported or rewritten.

## Report (short)

Per group: commits, files and declarations rewritten, the decision counts, tests (counts, failures), the test pins
changed with their evidence, TSDoc examples that no longer match, anything you were unsure of, and a confirmation
that you did not see an old body or any R/GPL source (or what you saw by accident). If a group cannot be finished,
stop after committing what is settled and report where you stopped.
