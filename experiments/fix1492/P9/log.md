# Block P9: findings OUT-1 to OUT-7 of experiments/review4/output.md (in order of time)

1. Read the findings; R's results for OUT-1 in experiments/review4/output/trimfill.txt (meta 8.5.0, metafor 5.2.1), no new R run.
2. OUT-2: a table of every function with `alternative` (bundle of src, report() and format() of each). format(): HTest results already print
   "alternative hypothesis: ..."; dunnettTest, kwManyOneDunnTest, manyOneUTest, glhtDunnett, pairwiseTTest, pairwiseWilcoxTest, runsTest,
   dmTest, adfTest, ppTest did not carry the alternative at all. Given it only when a side other than the default was asked.
3. Tests written first (test/fix1492-p9-output.test.ts): 32 of 44 failed before the fixes.
4. OUT-6: new string literals since v1.49.1 listed with prettier's TypeScript parser (typescript 7 has no JS parser API), then tried against
   translateWarning. First attempt for the free1way reasons was a wrapper pattern "...: {message}": the inventory test allows a translated
   inner warning only for the prefixed/counted wrappers, so the two full texts are catalogued instead. The emmeans "Note: ..." text also
   matched the "prefixed" wrapper: "Note:" excluded from it.

- OUT-1 fixed (side = side filled; numbers of the default unchanged)
- OUT-2 fixed
- OUT-3 fixed (CP936, CP949, CP950, also CP874, CP65001 and MS936/949/950, in every reader that takes an encoding name)
- OUT-4 fixed (also rmst2's coefficients, the same fault)
- OUT-5 fixed
- OUT-6 fixed
- OUT-7 fixed (a warning, as the documentation promises)

Open: docs/ja/api has no entries yet for the new `alternative` fields (api-ja-extract needs TypeDoc, not run).
The literal texts of 1.49.2's blocks that are still in work (other worktrees) are not covered: rerun the check after the merge.
