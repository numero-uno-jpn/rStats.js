# 独立レビューの依頼文 (段階 3、1 分野ずつ)

使い方: `{AREA}` と `{FILES}` (レビューする src のファイル、多くて 15 本・合計 6000 行ほど) を埋めて、文脈を持たない
エージェント 1 体に渡す。報告は `experiments/debug144-review-{AREA}.md` に書かせ、私は要約の表だけを読む。

---

You are reviewing part of rStats.js, a TypeScript statistics library whose results are meant to match R. Work in
/Users/umetaninaoyuki/repos/EMUYN/rStats.js on the current branch. Do not start other agents. Do not read R's source, the
source of any R package or any GPL code (the project is clean-room); you may run R only through its documented outputs,
and you do not need to.

Area: {AREA}. Files: {FILES}.

The numbers of this library have been compared with R on many thousands of cases and are mostly right. Look instead for
the bugs those comparisons miss, in this order:
1. Rows and indices: a row dropped (missing value, weight 0, subset) in one array but not in a parallel one; fitted
   values, residuals or predictions put back at the wrong positions; newdata whose columns differ from the fit's.
2. Missing and special values: NaN, null, undefined and ±Infinity in data, weights and options; an empty input or one
   row; a constant column.
3. Options: an option that is accepted but ignored on one input form (matrix vs formula, vector vs data frame), two
   options that interact, an option whose default differs from its documentation.
4. Silent wrong answers: a result returned where an error or a warning is due (lengths that differ, a value out of range).
5. Inputs changed in place; state kept between calls.
6. Anything that makes a call never return or take far too long.

Read only what you need (grep, then the lines around). For every suspicion, write a small script that calls the
library (`fnm exec --using=v24.19.0 -- npx tsx` is not available; build first with
`fnm exec --using=v24.19.0 -- npm run build` and import from `dist/<entry>.js` with
`fnm exec --using=v24.19.0 -- node file.mjs`; put scripts in /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/review/)
and run it. Do not change any file of the repository except your report.

Report in experiments/debug144-review-{AREA}.md, short:
- a table: id, file:line, one-line summary, "confirmed" (you ran it and saw the wrong result) or "suspected", severity
  (high: a wrong number returned silently; medium: a wrong error or a missing warning; low: the rest);
- for each confirmed one, the script's few lines and its output (at most 15 lines each);
- at the end, one line: the number of confirmed findings.
Do not report style, naming, performance below 10x, or differences from R that the code's comments already explain.
