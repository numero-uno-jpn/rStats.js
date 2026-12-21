# 1.35.1 P3: robust covariances (fuzz1351-tests-Bsw): sandwich's vcovHC and vcovCL, lmtest's coeftest and coefci (2026-12-05, session 56)

New experiment of the tests area's group B (p3v-done.ja.md listed these four as not started). All R runs: x86_64 R
(`rstats-oracle-amd64:4.6.2`, `--network none --memory 1200m`) by standard input. Black-box probes only (clean room).

## Design

- Fits: lm y ~ x1 + x2 (the axes on y) or a poisson / binomial glm (the axes on x1), with or without prior weights in
  (0.5, 2) (extra factors model, weights). omega given: a vector in (0.5, 2) for the rows used. cluster given: a label of
  2 to 5 levels, or with the extra factor ways two a second label (two-way). vcov given: vcovHC(fit, type = "HC0").
  parm: R's 1-based indices (the test passes index − 1; R's 0 and 0.5 select none); R's negative index (exclusion) has
  no rStats.js form: the level <0 is taken out of coefci's parm in the factors table (edited) and not varied.
- Seeds 1352901 to 1352903, each level alone (fz_alone), largeN one case per function. 686 cases, R about 53 s.
- `scripts/r-experiment-check.mjs`: the generated arrays write vcovCL's option name "fix" as a string, which the check
  refused everywhere (utils::fix is a forbidden name). Added ARGUMENT_NAME_STRINGS = {"fix"} (as EMMEANS_METHOD_NAMES:
  the string reaches no code without get / match.fun / eval, which stay forbidden). test/rExperimentCheck.test.ts passes.

## Chronology

1. First run: 59 kinds (newBySetAll 32 / 14 / 12).
2. coefci's empty selections (parm 0 or 0.5) were R errors "attempt to set an attribute on NULL": the experiment's own
   `I(rownames(ci))` on a 0-row matrix (probe 1 `ci_0`: R returns an empty table). ci_out now records
   `as.character(rownames(ci))`; rerun.
3. R's "essentially perfect fit: summary may be unreliable" on lm fits: summary.lm's warning, which R's bread (and
   vcov(fit)) goes through. Listing per case: R warns in every lm call with a sandwich whose rStats.js fit carries the
   warning, except with `sandwich = FALSE` (the meat alone, e.g. case 240) and some constant responses (rounding
   residue, D0975). Fixed: `breadWarnings(fit)` in src/models/sandwich.ts, used by vcovHC and vcovCL (with a sandwich)
   and by coeftest / coefci's default covariance (a vcovHC result carries its own warnings).
4. vcovCL's multi0 with one clustering dimension (and the default clusters): rStats.js ignored it (only d > 1), and
   was 2x R in some rows. Probe 1 (`check1351-bsw-probe1`): with one dimension R drops G / (G − 1) and HC1's
   (n − 1) / (n − k) and keeps the clusters (lm one-way multi0: 0.177772 for cadjust TRUE and FALSE = HC1's
   0.217276 × 9 / 11; default clusters with multi0 = HC0). Probe 2 (`check1351-bsw-probe2`, four clusters, HC0 to HC3
   of an unweighted lm): the same for every type. Fixed: the last term of the inclusion and exclusion is taken with
   multi0 for d = 1 too, on its clusters (observations only for d > 1).
5. KNOWN (predicates checked in the test, per function only the ones that show): D0524 (data far from 1: the varied
   variable beyond 1e±100), D0975 (exact lm fits, coeftest), D0517 (R's glm.fit warning), D0104 (rStats.js's extra
   separation warning, vcovCL), D0529 (a glm on x1 of 1e8 plus a few units: condition number about 1e16), D0520 (const
   with a glm or weights), D0525 (clustered HC2/HC3 with a glm or weights). D0521 and D0522 did not show (stale, left
   out). Result: every difference known, newBySet 0 for each seed.
6. Coverage: pairs and triples 0 for the four functions after exempting the triples of two group members with
   @optionsCombined=no (cannot be) for vcovHC and vcovCL.

## CHANGELOG (proposal)

- vcovCL's `multi0` with one clustering dimension drops the adjustments G / (G − 1) and HC1's (n − 1) / (n − k), as
  sandwich (it was ignored, so the values were those without multi0). vcovHC, vcovCL (with a sandwich), coeftest and
  coefci of an essentially perfect lm fit carry summary.lm's warning, as R.
