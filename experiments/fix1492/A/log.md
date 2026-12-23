# Block A (offset), 1.49.2

## Map (before the changes)

`design()` (models/modelMatrix.ts) is the only evaluator of offset() terms (Design.offset: sum of the distinct terms; rows
with a missing offset dropped). `grep -rl offset src` lists about 100 files; many use "offset" in another sense (io, format
locales, distributions, htest). Places that fit or work on a model:

| place | how it took the offset | state |
|---|---|---|
| lm.ts (formula) | design() + fit of y - offset | right; the sum was not stored on the fit (now `offset`) |
| glm.ts, glmNb.ts | design() + option | right (now through addOffsets) |
| lmer.ts, glmer.ts, mixedStructure/Predict/Simulate/Boot | design()/own structure + option | right, left as is |
| clm.ts, clmm.ts, clmCore.ts | design(); option rejected ("unknown option") | right, left as is |
| coxph.ts, survreg.ts, competingRisks, tobit (rejects) | design() | right, left as is |
| anovaSequential, carAnova, step, aovTables, aovStrata | worked on fit.y without the offset | fixed |
| step refits, coxme anova refits, lmerStep formula text | formulas rebuilt from term labels | fixed |
| polr, gee | hand-written extraction of `offset(name)` | replaced by design() |
| coxme | not read | fixed |
| emmGrid/emmeans/emmOrdinal | mean offset used per observation; rounding residue; polr/scale | fixed |
| mediate | not read in predictions | rejected (D0752) |
| glmnet.ts | no formula; predict without `offset` used 0 | error |
| survfit (formula) | ignored silently | warns "Offset term ignored" |
| lda, ppr, loess, rma/rmaMv mods, rlm, rq, tobit, betareg, multinom, manova, mediate | cannot support | error naming offset (lda, ppr, loess, mods, mediate new; the others already) |

Formula-taking functions: lm, aov, glm, glmNb, lmer, glmer, clm, clmm, polr, geeglm, coxph, survreg, survfit, coxme (in
the table of spellings or with their own tests), and the ones that reject, above.

## Chronological notes

- Experiment 01: R counts offset(o)+offset(o) once (terms' offset attribute dedups); polr with offsets agrees with clm;
  survfit warns "Offset term ignored". design() already dedups.
- Experiment 02: R's aov with Error() ignores offset() silently; not copied (differences.md).
- Experiment 03: model.tables/proj of an offset aov use y - offset (means 0.75, 12, 3.75; grand mean 5.5).
- Experiment 04: mediation::mediate keeps I(M^2) at the observed values (d0 0.7366, correct 3.822); not copied.
- The shared helper is models/offsets.ts (addOffsets, offsetTerms, rejectOffsets). design() stays the evaluator.
- The table of spellings found: model.tables grand mean from y (not y - offset); jointTests of a two-factor fit with
  offset() threw (rounding residue in the confounded contrasts, then a covariate that is only in offset() tested as a
  contrast of offsets).
- A first version of the lm.json/aov.json spec entry had an unknown type id; the `offset` field then had to be on
  LmResult (the result fields of the spec are common to the overloads).

## Items

- causal C1: fixed (terms computed from treatment or mediator are recomputed; poly, log included).
- causal C2: fixed (offset() in a formula is an error, as D0752 says).
- causal C3: fixed (the bootstrap resamples the data's columns).
- models-lm M1: fixed. M2: fixed. M3: fixed. M7: fixed.
- models-glm G1: fixed.
- models-cat F1: fixed. F6: fixed. F10: fixed.
- models-coxme-glmnet F1: fixed. F5: fixed (error).
- models-emm E2: fixed. E5: fixed.
- htest-2 F3 (= again/lm F7): fixed.
- models-mixed-2 F5: fixed.
- format F1: fixed (the offset part; F2, non-estimable rows, is not this block's).
- again/lm F11 (from the coordinator): fixed: modelTables "means" are the cell means of y - offset (R's, experiment 03).
- again/lm F1, F2, F3, F7, F9 (= M2, M3, M1, F3, M7): covered by the above. F4, F5, F6, F8, F10, F12, F13, F14: not
  touched (block C); the step.ts and aovTables.ts changes here do not cover them.

## Not changed, or left out of the systematic test

- lsMeans of an lmer fit with offset() includes the mean offset, as emmeans does (its TSDoc: the means are emmeans').
  Not changed. lmerTest::ls_means was not run for this.
- loglm, xtabs, aggregate, btm, nls: offset() is not supported and the error names the term ("object 'offset(o)' not
  found", "unsupported term", "unsupported nonlinear function: offset"). Not changed.
- htest formula functions (kruskalTest, tTest, ...): offset() is no model term there; kruskalTest("c ~ offset(o)") groups
  by o. naiveBayes: error naming the column offset(o). modelMatrix, replications: the design has no offset column, as R.
- clogit, concordance, whiteTest, cuminc: take arrays, not formulas (concordance of a coxph fit uses its linear
  predictor).
- survfitCoxph: already refused a fit with offset(). emmeans of survreg: not supported at all.
