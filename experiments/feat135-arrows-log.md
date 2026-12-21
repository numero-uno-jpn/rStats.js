# 1.35.0 emmeans: the comparison arrows of plot(emm, comparisons = TRUE) (experiments, in time order)

Continues experiments/feat135-emmeans-log.md (its experiment 3 item 7: the arrows not explained, Choice 31). R 4.6.2
(x86_64, `rstats-oracle-amd64:4.6.2`), emmeans 2.0.4; public calls only (no R or package source, no `:::`). Documents
read: the CRAN vignette "xplanations" (section "Comparison arrows", fetched as HTML), the help pages of plot.emmGrid.

## 0. What the vignette says (2026-12-03)

With the estimates ordered m_1 ≤ … ≤ m_k, d_ij = m_j − m_i and the margin of error e_ij = t SE(d_ij) of the
comparison (i < j), arrows L_i (left) and R_i (right) should satisfy R_i + L_j = e_ij; "if all the e_ij are equal:
just set all L_i = R_j = e_12 / 2"; otherwise "an ad hoc weighted regression method ... We give greater weights to
cases where d_ij is close to e_ij". Then the check: R_i + L_j < d_ij when the difference is significant, ≥ d_ij when
not, a warning otherwise; a negative arrow is an error. L_1 and R_k are arbitrary (not shown), and more arrows are not
needed when other means are tied with m_1 or m_k. Its example (6 means, `emmobj`, correlations 0, 0.3, 0.6, 0.8) gives
the warning `Comparison discrepancy in group "1", a1 b1 - a2 b2:\n    Target overlap = 0.443, overlap on graph =
-0.2131` (ρ = 0.6) and the error `Aborted -- Some comparison arrows have negative length!\n(in group "1")` (ρ = 0.8).

## 1. Re-reading experiment 3 (no R run)

With e_ij from `summary(pairs(e), infer = TRUE)` (upper limit − estimate) and the arrows from `lcmpl`/`rcmpl`:

1. Round values appear in arrows such as 0.13, 0.216, 0.324, 0.222: each is (distance to the lowest or highest mean)
   + 0.02 × (range of the means). The arrows are limited to the range of the means widened by 2% at each end.
2. For k = 3 the documented system has 3 equations and 4 unknowns (R_1, L_2, R_2, L_3), so it has exact solutions,
   yet R's residuals are up to 1e−3. The signs of the residuals rule out a ridge penalty towards 0, a penalty towards
   one common value, and a penalty on L_2 − R_2 alone (each gives a contradiction in the normal equations).

## 2. Experiment 1 (`feat135-arrows1.R` → `.json`, 2026-12-03)

Designed inputs with `emmobj(m, V, df = Inf)` and `adjust = "none"`, so e_ij = qnorm(0.975) SE(d_ij) and d_ij are set
independently (V = s J − S/2, S_ij the wanted Var(d_ij), s = 10 max S; all individual SEs equal). Cases: k = 2; equal
e; e13 from 0.9 to 1.8 at fixed means (0, 0.8, 1.9) with e12 = 1, e23 = 1.1; the middle mean from 0.05 to 1.95 and the
top mean from 0.9 to 20 at fixed e = (1, 1.2, 1.1); ×10, ×0.01 and +100; e12, e13, e23 ± 1e−3, 2e−3; d = e for one pair;
d − e equal for all pairs; 4 means; the vignette's example. The checker passed it at once.

Findings:

1. k = 2: R_1 = L_2 = e/2 exactly, then limited to the widened range (d = 0.3, e = 1: 0.306 = 0.3 + 0.02 × 0.3).
2. Scale and shift: arrows × 10, × 0.01, unchanged by + 100 (to 1e−14).
3. Linear in e: the perturbations change the arrows by ±0.5 per unit of e13 (to 4 digits), ±0.376 for e12 and e23.
4. Nearly independent of the means: the top mean from 1.6 to 20 moves R_1 only between 0.5606 and 0.5626.
5. Along the null direction of the k = 3 system (R_1 = t, L_2 = e12 − t, L_3 = e13 − t, R_2 = e23 − e13 + t) the
   chosen t is close to the minimum-norm one, (e12 + 2 e13 − e23)/4, for e13 ≤ 1.0 and close to (3 e12 + 4 e13 − 3
   e23)/8 for e13 ≥ 1.1 — a change of regime between e13 = e12 and e13 = e23 (not explained yet).
6. The warnings' numbers are not R_i + L_j − d_ij: for ×10 the same "2e-04" as for ×1 (they are divided by e_ij).
7. d − e equal for every pair (c = +0.5): "Aborted -- Some comparison arrows have negative length!".

Candidates tried on these results (all wrong): the minimum-norm exact solution; the symmetric one (L_2 = R_2); their
average; ridge with penalty ‖x‖² + (L_2 − R_2)² (normal equations need a negative weight); a penalty towards a common
target (the four normal equations are inconsistent by 0.05).

## 3. Experiment 2 (`feat135-arrows2.R` → `.json`, 2026-12-03)

Probes: the individual SEs changed with Var(m_i − m_j) fixed (V + a 1' + 1 a'); the order of the levels; e13 from 1.00
to 1.12 by 0.01; the means far from every e (0, 10, 20); nearly equal e (1 + 1e−8, 1e−4, 1e−2); d − e equal for all
pairs (c = ±0.5); the 2% limit with k = 2, 3; the default tukey adjustment, alpha = 0.1, df = 10.

1. The individual SEs and the order of the levels change nothing (to 1e−15): only the d_ij and e_ij matter.
2. Nearly equal e: continuous (no special case for equal e; the equal case is the limit).
3. Far means (residuals ~1e−5, the solution nearly exact): t equals the minimum-norm value at e13 = 1.00, the midpoint
   of the two regimes at 1.05, and (3 e12 + 4 e13 − 3 e23)/8 from 1.10. With targets T_i = min_j e_ij / 2 per mean
   (both arrows of mean i pulled towards T_i), argmin Σ (x − T)² on the exact line gives exactly these three values:
   at e13 = 1.0 the targets are (0.5, 0.5, 0.5), at 1.05 (0.5, 0.5, 0.525), at 1.2 (0.5, 0.5, 0.55).
4. **The objective**: Σ_{i<j} w_ij (R_i + L_j − e_ij)² + Σ_arrows (x − T_i)² (weight 1 per arrow). Solving its 4
   normal equations for the 3 weights in every unlimited k = 3 case of both experiments and of experiment 3 leaves the
   4th equation satisfied to 1e−15 (a throwaway script outside the repository; the same check is now the rule's test,
   test/arrows135.test.ts), so the form is right; the weights depend on x = d/e only
   (the same x gives the same weight in different cases, adjusted or not, df finite or not).
5. **The weights**: 9x² for x ≥ 1.71 (x = 2: 36, 10: 900, 20: 3600); below, w/x² depends on |x − 1| only (x = 0.8
   and 1.2: 148.84; 0.5 and 1.5: 64; 1: 169): √w / x = 13 − 20 (x − 1)². So w(x) = [x · max(3, 13 − 20 (x − 1)²)]²
   (the two branches meet at |x − 1| = 1/√2). Every point fits (e.g. x = 1.6667: 46.948 = (1.6667 × 4.111)²; x =
   0.4545: 10.268).
6. **The limits**: an arrow whose tip passes the lowest or highest mean is set to the end of the range widened by 2%
   (not merely cut there): R_i = max + 0.02 r − m_i when m_i + R_i > max, L_i = m_i − min + 0.02 r when m_i − L_i < min
   (the vignette's example and a 6-mean case of experiment 3 have an arrow set out to that end from inside it).
7. **Missing arrows**: L of every mean tied with the lowest (also 1.0000000000000009 vs 1.0000000000000004 in
   experiment 3) and R of every mean tied with the highest are NA.
8. **The warning**: target overlap (e − d)/e and overlap on graph (R_i + L_j − d)/e, both rounded to 4 decimals; the
   pair labelled earlier level first.

With these rules a forward computation (the 2k × 2k normal equations, the limits; now `comparisonArrows` in
src/plot/emmeans.ts) reproduces
every arrow of experiments 1, 2 and 3 to 1e−13 relative, except the cases with `adjust = "none"`, `"bonferroni"` or
`alpha = 0.1` given to plot, where the pairs recorded beside them used the default (tukey, 95%) — to be checked in
the implementation with the right e.

A ninth point turned up when the warnings were compared in the implementation: the vignette's ρ = 0.6 warning has
target 0.443 = (e − d)/e but overlap −0.2131, which is (R_i + L_j − d)/(R_i + L_j), not /e (−0.0978); the cases of
experiments 1-2 cannot tell the two apart (there R_i + L_j ≈ e). With /(R_i + L_j) every warning of the three
experiments is reproduced (pair and both numbers).

## 4. Implementation checks (2026-12-03)

`emmPlotData(grid, { comparisons: true, comparisonAdjust, alpha })` (src/plot/emmeans.ts), the oracle
`oracle/arrows135.R` (copies of experiments 1-2 → `test/fixtures/arrows135.json`, identical to the experiments'
outputs), tests `test/arrows135.test.ts` and `test/arrows135edge.test.ts`.

1. The rule on R's margins of error (`comparisonArrows` with the e_ij of the pairs R recorded): all 85 cases of
   experiments 1-2 (tukey_a10, whose recorded pairs are at 95%, with its margins rescaled by qtukey(0.90)/qtukey(0.95): 1e−8) and 16 of experiment 3 within 1e−11 relative (in fact about 1e−13), with R's warnings (pairs,
   target and overlap) and the negative-length cases (`dmc`, `dmc2`, `same_p`, `same_p2`).
2. End to end from fitted models (experiment 3's lm fits of 2-6 means, ties, widely spaced means, `adjust = "none"`
   and `"bonferroni"`, `alpha = 0.1`, `int.adjust`, `~ G | H`, `~ G * H`, a poisson glm on both scales): every row
   of R's plot data. With tukey within 4e−9 (the margins carry the accuracy of R's qtukey, about 1e−9 as the
   intervals of test/emmeans123.test.ts); with none and bonferroni within 1e−12. So `alpha` is the level 1 − alpha of
   the comparisons' intervals and plot's `adjust` their adjustment, as assumed.
3. Two older differences of emmPlotData showed up (not of the arrows, left as they are): the limits are named
   `lower.CL`/`upper.CL` also with df Inf (R: `asymp.LCL`/`asymp.UCL`), and with `type = "response"` its `SE` is
   back-transformed while R's plot data keep the linear predictor's.
4. Weights: the first version solved the normal equations by a Schur complement with d/e capped at 1e100: means 1e6
   SEs apart gave NaN (w² overflowed) and the k = 2 case lost two digits to cancellation. d/e is now capped at 1e4
   (w ≤ 9e8; R's arrows were seen up to d/e = 20), which keeps the system well conditioned.
5. Edge cases (test/arrows135edge.test.ts, by R's invariances): the response × 1e±150 and 1e±300 gives the arrows ×
   the scale (1e−12); + 1e8 leaves them (1e−7, the rounding of the means); weights all 1e±200 leave them, a weight 0
   and a missing response drop the observation; all means equal: every arrow NaN, no warning; one mean: no arrows;
   d/e up to 1e200: finite arrows meeting R_1 + L_2 = e_12; a margin 0 (a perfect fit) or a non-estimable mean: no
   arrows for the group; separation in a logistic glm: finite; 60 means (1770 comparisons, bonferroni): about 0.5 s.
