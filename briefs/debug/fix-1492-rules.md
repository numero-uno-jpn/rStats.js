# 1.49.2: rules for the agent of one block

rStats.js is an R-compatible TypeScript statistics library. An independent review of 1.49.0 found faults; the plan is briefs/debug/plan-1.49.2.ja.md and the reports, with reproduction code, are experiments/review2/stage1/*.md and stage2/*.md. You fix the items named in your request, in your worktree and branch only. First check `git log --oneline -1` against the base commit named there.

**Do not:** start other agents; use git stash; push, tag, publish, write to Issues, delete branches; write outside your worktree (temporary files go in the folder named in your request; delete outputs over 20 MB when done: the disk is nearly full); add new functions or options that no item needs; read the source of R, of R packages or of any GPL program (web, CRAN, GitHub, files inside the container, printing a function, body(), deparse(), trace(), getAnywhere()).

**For every item**
1. Read the report's entry and the code. The report is another agent's opinion: check the claim yourself (definition, closed form, brute force). If it is wrong or the behaviour is deliberate (docs/differences-from-r.md, a comment in the code), do not change the code; say so in the log.
2. Write the test first and see it fail, with the expected value from a source independent of the code changed (formula by hand, enumeration, an equivalent call, R's output). Tests go in test/fix1492-<area>.test.ts.
3. Fix the cause, not the example. Search the library for the same fault and fix it, or list it in the log if it lies outside your block.
4. Keep every other result the same, to the bit where the changed path is not involved. Never loosen a tolerance or edit an existing expected value to pass; if an existing test contradicts the fix, stop on that item and report it.
5. Where a call cannot be supported, throw a clear error rather than return a wrong number.

**R:** only when the right answer depends on what R does (the plan's section 4), from the output of public calls, help pages and papers. Check each script first with `fnm exec --using=v24.19.0 -- node scripts/r-experiment-check.mjs <file>`, then run it, one container at a time, with `docker run --rm -i --network none --memory 1200m --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8 rstats-oracle-amd64:4.6.2 --vanilla - < file.R` (4.6.2-w147b and 4.6.2-ssize hold more packages). Do not build or change images. Keep script and output in experiments/fix1492/<block>/. R's errors are not copied: implement the right formula and record the difference. At most 3 experiments per item; then record it as open and go on.

**Code:** node through `fnm exec --using=v24.19.0 -- <cmd>`. Modern TypeScript (`?.`, `??`, destructuring). Comments and TSDoc in plain English that says what the code does now, with the reason where it departs from R. Update the TSDoc and, where a documented behaviour changes, spec/rstats-cs. No Japanese text.

**Tests:** while working, only the files concerned (`npx vitest run <files>`); at the end of the block `npm run typecheck`, `npm run spec:validate` and all test files that import what you changed. Do not run the full suite: it is run once after all blocks. The machine has 8 cores shared with others: at most 3 workers (`--maxWorkers=3`).

**Records**, in experiments/fix1492/<block>/ (do not edit CHANGELOG.md, reliability/bugs.json, differences/ or HANDOFF.md: they are merged later from your files):
- log.md: in order of time, what was tried, failures included; one line per item: fixed / not a fault / open, and why
- changelog.md: one line per fix: function, when it was wrong, what it returned, what it returns now
- bugs.json: [{"item","severity","area","en"}]
- differences.md: new or changed departures from R, with the evidence
- warnings.md: every new or changed warning or error text, function and condition

Commit after each item or small group ("fix(<function>): ..."). If the block cannot be finished within about 2 hours or 150 tool calls, stop at a commit and report what is left. Final report, at most 60 lines: per item the outcome, the numbers before and after, results that changed beyond the items, tests run with counts, and what is open.
