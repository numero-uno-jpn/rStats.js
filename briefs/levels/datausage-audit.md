# Audit: observation counts and dropped rows (2026-12-16, main 59c30f05, read only) — summary

- HTest (src/htest/types.ts:38) has no count field; 22 interfaces extend it.
- naAction? NaActionInfo {type, omitted (0-based), nInput} on 24 fitters (absent when nothing dropped; no reason).
- rows (kept, 0-based) ~25 models; inputRowCount/usedRows lm/glm/aov (hidden from format).
- n / nobs / nObs ~35 results with different meanings (rows used, weight>0 rows, sum of weights); glm has none.
- Survival per-stratum counts; crr nMissing; mjca omitted; Match ndrops (1-based, unmatched units).
- Meta: k plus warning text "N studies with NAs omitted"; aovEz lists missing IDs in a warning.
- Dropping points: modelFrame (src/models/modelFrame.ts:136, 177-181) knows per-variable missing and NaN weights but throws the
  reason away; recordNaAction/finishNaAction/withNaAction/recordNaActionMask/naFail; zero weights kept in rows but not counted;
  htest: dropNaN, completePairs (src/internal/summary.ts:1309/1314), labelledGroups (src/htest/groups.ts:54), completeRows (:106),
  ~74 inline NaN filters; descriptive values(x, naRm), cov/cor use; meta finiteIdx (metaextra.ts:37); crr, aovEz, spectrum.
- No counts at all: most tests (tTest, wilcox, kruskal, chisq factor form, post hoc...), glm, rlm, rq, gee, glmnet, loglin, mle,
  btm, svyglm; mixed per-group counts; rmst2, cuminc; meta dropped count; multivariate (most reject NaN); causal.
- Options: naAction (24 fitters omit/exclude/fail; 13 test formulas omit/fail, not recorded), acf/spectrum/runmed own value sets,
  naRm (12 summaries + density, roc, mcreg, line, survSplit), cor use, table useNA, io naStrings; no subset option.
- rStats-CS: na-action-info type (glm results only), test-result has no count, 854 contracts list no result fields, constraint kind
  "missingness" unused.
- Recommendation: optional always-filled `dataUsage?: { nInput, nUsed, dropped: {reason, variable?, count, rows?}[],
  samples?: Record<string, DataUsage> }`; reasons missing | missingWeight | zeroWeight | nonFinite | missingLabel | incompleteBlock |
  emptyGroup | invalidValue; filled from modelFrame per-row reasons, counting variants of the htest helpers, and an ambient sink
  attached by reported() like warnings; keep naAction (R). Risks: format's generic printer, 113 test files with deep equality,
  spec updates, large row arrays (indices opt-in), naRm scalars cannot carry it, results derived from fits inherit, multi-sample
  inputs (per sample), pairwise cor, meta counts studies, survival counts subjects vs rows.
