# 1.35.1 P3: model selection (fuzz1351-tests-Bsel) sorted and fixed (2026-12-05, session 56)

Continues briefs/check-1.35.1/p3v-done.ja.md section 6 (the experiment recorded by P3v, its test skipped with 89 kinds).
All R runs: x86_64 R (`rstats-oracle-amd64:4.6.2`, `--network none --memory 1200m`) by standard input. Black-box
probes only (clean room: no R or GPL source read).

## Chronology

1. Un-skipped the test, `FUZZ_FROM_EXPERIMENTS=1 FUZZ_SUMMARY=...`: 620 cases, 89 kinds (newBySetAll 48 / 24 / 15).
2. The test compared the tables' warnings without the start fit's: R's case records the warnings of the whole call,
   glm() included. The test now prepends the glm fit's warnings (each once). A first try prepended the lm fit's too
   and added kinds: rStats.js's lm carries its summary's "essentially perfect fit" warning, which R's lm() does not
   give, so only a glm fit's are prepended.
3. Probe 1 (`check1351-bsel-probe1.{R,json}`, binomial and poisson; the binomial fit happened to be separated, still
   informative): for glm R's drop1/add1 with scale > 0 compute the AIC column as `<none>`'s AIC + Δdeviance / scale +
   k Δdf (poisson, scale 2: 61.32723 + 18.96914 / 2 − 2 = 68.8118) and the Chisq statistic as Δdeviance / scale, named
   "scaled dev." even for binomial and poisson; `<none>`'s AIC is unchanged. scale < 0: the same formula (a negative
   change; the statistic clamped to 0, p 1). The F test ignores scale. extractAIC of a glm ignores scale (also < 0).
   lm with scale < 0: R gives the AIC (as scale 0), not Cp. steps: 0 → no move, 0.5 → one, 1.5 → two (as rStats.js's
   `moves < steps`; the P3v clue "steps in (0, 1) R makes no move" was a different cause, see 6). The F test of
   binomial/poisson warns "F test assumes 'quasipoisson' family" (drop1) / "F test assumes quasipoisson family"
   (add1, no quotes). step's path AIC of a glm with scale is the fit's own AIC (the same as without scale).
4. Probe 2 (`check1351-bsel-probe2`): gaussian and Gamma glm the same (gaussian scale 2: 47.32183 + 86.71274 / 2 − 2 =
   88.6782; without scale gaussian stays n log(dev / dev0)). lm's Chisq with scale > 0 uses the scale in place of the
   residual variance (x2: 0.20789 / 2 → p 0.74715); lm's F ignores it.
5. Fixed `src/models/step.ts`: scale is no longer zeroed for glm in drop1/add1/step; `scaledDeviance(..., scale)` gives
   Δdeviance / scale when scale > 0; the Chisq statistic of lm uses the scale; the statistic name is "scaled dev." for
   glm with scale > 0; R's F-test warnings for binomial/poisson. Kinds 89 → 73.
6. The step paths that still differed had a constant x1 (aliased with the intercept). rStats.js removed an aliased
   term first in every case. Probe 3 (`check1351-bsel-probe3`, lm with x1 constant): R removes it only when moving
   backward is allowed (not for direction "forward", with or without an upper scope) and when the term is not in the
   lower scope (both with lower ~x1, backward with lower ~x1: no removal); y ~ x1 * x2 backward removes x1:x2 then x1;
   the removal counts as a step (steps 1: one move). Fixed: the aliased removal checks `backward` and the lower scope.
   Kinds → 67.
7. KNOWN with predicates checked in the test: NEW-Bsel-1 (scale < 0, deliberate), D0275 (squares out of the doubles:
   R's AIC Inf), D0975 (an exact lm fit: −Inf against rounding residue; R's step "AIC is -infinity"), D0517 (R's
   glm.fit separation / non-convergence warning), D0104 (rStats.js's "still changing at convergence" as its only extra
   warning), NEW-Bsel-2 ("LRT" for lm, deliberate). Two kinds left:
   - drop1's Chisq for a term of no columns (aliased, df 0): R's statistic 0 and p NA; rStats.js gave NaN for both.
     Fixed: the Chisq statistic is kept (F stays NaN), the p-value NaN.
   - stepAIC of lm with scale > 0: R's recorded path had no AIC. Probe 4 (`check1351-bsel-probe4`): R names the path's
     column "Cp" once a move is made (with no move it stays "AIC", holding Cp). The experiment read `a$AIC` only;
     corrected (`a$Cp` when there is no AIC) and rerun (6 cases changed, all Cp paths now recorded).
8. Result: 620 cases, every difference known (newBySet 0 for each seed). Regression tests
   `test/check1351Fixes-bsel.test.ts` (all four fail on the old code). Coverage: add1's 12 pairs with
   `@optionsCombined=no` exempted (scope is required, so every other option comes with it); the five functions have
   no open pair.

## Differences database (proposals)

- NEW-Bsel-1 (deliberate) (en) "A negative scale is an error in extractAIC, drop1, add1, step and stepAIC; R ignores it
  for lm (the AIC, not Cp) and for extractAIC of a glm, and divides the changes of deviance of a glm's tables by it."
  (ja) 「負の scale は誤り。R は lm では無視 (Cp でなく AIC)、glm の extractAIC でも無視し、glm の表では逸脱度の変化を
  それで割る。」
- NEW-Bsel-2 (deliberate) (en) "drop1 and add1 of an lm fit accept test \"LRT\" as \"Chisq\" (as for glm); R's methods for
  lm accept only \"none\", \"Chisq\" and \"F\"." (ja) 「lm の drop1・add1 は test "LRT" を "Chisq" として受ける (glm と同じ)。
  R の lm 用は "none"・"Chisq"・"F" だけ。」

## CHANGELOG (proposal, a result-changing fix)

- drop1, add1, step and stepAIC of a glm use a given `scale` as R does (the change of deviance over it in the AIC
  column and as the Chisq statistic, "scaled dev."); they ignored it. lm's Chisq test uses the scale in place of the
  residual variance. The F test of a binomial or poisson glm carries R's warning. step removes an aliased term first
  only when moving backward is allowed and the term is not in the lower scope (it removed it in every case). drop1's
  Chisq statistic of an aliased term is R's 0.
