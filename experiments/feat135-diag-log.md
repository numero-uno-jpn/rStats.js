# 1.35.0 diagnosis, agreement, survival and power: the record of the experiments

Time order, failed attempts included. R 4.6.2 in `rstats-oracle:4.6.2` (help pages and probes) and
`rstats-oracle-amd64:4.6.2` (the oracles of fits and random numbers), `--network none`. Clean room: help pages, the
output of public functions and papers only (no source of R or of the packages).

## 2026-12-03 survival

1. `feat135-diag-help1.R` (`.txt`): the help pages of `residuals.coxph`, `summary.survfit`, `print.survfit` and
   cmprsk's `crr`. The help says the collapsed rows come "in the order in which the unique values are encountered"
   (found false below).
2. `feat135-diag-surv1.R` (`.txt`): what `summary(fit, scale)` divides (time, table's rmean, se(rmean), median, LCL,
   UCL, rmean.endtime; not the counts, curve, hazards; numeric rmean in the data's units; 0, negative, NA, vector
   scales); `residuals.coxph`'s score/dfbeta/dfbetas: dfbeta = w s naive.var (0 difference; with fit$var 0.47 off),
   weighted = FALSE drops w, dfbetas = dfbeta / sqrt(diag(naive.var)), collapse = rowsum (sorted labels; factor levels),
   "Wrong length for 'collapse'", an aliased column (score kept, dfbeta 0, dfbetas NaN), no events (0), frailty (its
   own variance), tt() ("subscript out of bounds"), iter.max = 0 (at init).
3. `oracle/coxphresid.R` → fixture `coxphResid` (64 cases). First run of the test: the collapsed rows of
   `cluster(inst)` came in string order ("1", "10", "11", ...): the formula frame keeps the cluster labels as strings;
   fixed by keeping the factor's levels (`clusterLevels`). All 64 then within 1e-10 of the column's scale.
4. `feat135-diag-cengroup1.R` (`.txt`): crr's variance with cengroup. Eight candidates (grouped or pooled q, π and
   censoring hazard) against R's meat inf · var · inf: on random data all off by 8e-4 to 1e-2; with groups whose
   times do not interleave the grouped-π-and-hazard ones match to 2e-16. One group: all match.
5. `feat135-diag-cengroup2.R`: designed inputs (a group-2 subject moved through group 1's times): matches except
   when group 2's subject is a failure inside group 1's times (3e-5 to 4e-4).
6. `feat135-diag-cengroup3.R`: q_g counting only group g's failures — variant 1 (only the failure times where g has a
   failure) and variant 2 (d_g(u) instead of d(u)): both exact (2e-16) on the probes and on 4 random data sets with 3
   groups.
7. `feat135-diag-cengroup4.R`: failure times tied across groups: variant 2 exact (2e-16), variant 1 off (3e-5 to
   1e-3). So cmprsk's q_g uses the group's own failures. The linearisation of the score (every failure's risk-set
   mean depends on group g's curve) needs all failures (variant 0): NEW-diag-1, rStats.js computes variant 0.
8. `oracle/crrcengroup.R` → fixture `crrCengroup` (9 cases, amd64): R's fit, R's var with the variant-2
   reconstruction check (`rCheck` below 5e-16 on all), and the reference variance (variant 0).
9. Edge checks (`test/diag135SurvivalEdge.test.ts`) found two things outside this work, checked in R with
   `feat135-diag-surv2.R` (`.txt`): coxph with the weights × 1e200 stops after 3 iterations instead of 4 (R fails:
   "infinite argument in coxph.wtest"; × 1e-200: R gives NA coefficients); crr with a covariate × 1e-150 gives the
   coefficient 0 in R and in rStats.js (the right one is 1.289e150), two covariates × 1e150 a singular system in
   rStats.js.

## 2026-12-03 pROC: Venkatraman's tests

10. Implemented section 6.3 of roc-behaviour.md as written: the existing fixture `rocTestBoot` (cases 2-3, 6-7 paired;
    10-11 unpaired) matched at once for the paired test (statistic, p-value, `next`); the unpaired one matched only
    with pROC's pooled proportion (m₁ + m₂)/(2 N₁) (checked by switching the proportion).
11. `oracle/rocvenkatraman.R` → `rocVenkatraman` (17 cases). First run: every unpaired case warned about different
    directions and the script's own reference, which oriented the predictors by the directions, missed pROC by 0.24.
    `feat135-diag-venk1.R` (`.txt`): curve 2's automatic direction was ">"; forcing "<" on both gave the same
    statistic: pROC ranks the raw predictors. With raw predictors the script's reference reproduces pROC exactly
    (refCheck 0) and rStats.js matches all 17 cases (unequal unpaired sizes against the reference).

## 2026-12-03 pROC: multi-class AUC; epiR: Youden's index

12. `feat135-diag-help2.R` (`.txt`): the help pages of smooth, multiclass.roc, ci.coords and ci.thresholds.
13. `feat135-diag-multiclass1.R` (`.txt`): multiclass.roc's pairs (order, levels, directions), NA, errors and
    warnings, univariate and multivariate. The kept curves carry no AUC.
14. `feat135-diag-multiclass2.R` (`.txt`): candidates from Hand and Till: univariate, the mean of max(A, 1 − A) over
    the pairs matched on the first data but not on a designed one where the median rule picks the direction with AUC
    0.36: pROC averages each pair's AUC with its own (median-rule) direction. Multivariate: the mean over pairs of
    (A(i|j) + A(j|i))/2 matched to 1e-16, also with ties; "<" gives the complement.
15. `oracle/multiclassroc.R` → `multiclassRoc` (23 cases). First run: the multivariate classes come in the columns'
    order, and the warnings are "no decision values" for classes without a column and "not found in 'response'" for
    columns that are not among the levels (not, as guessed, for classes absent from the response); fixed.
16. epiR's youden and nndx rows of the existing fixture `epiTests`: rStats.js's values differ only where its se/sp
    limits differ (Jeffreys' ends, Clopper-Pearson computed directly) and by epiR's (se + sp) − 1 rounding (absolute
    2^-52; rStats.js: se + (sp − 1)).

## 2026-12-03 pROC: smoothing

17. `feat135-diag-smooth1.R` (`.txt`): binormal: lm over the finite points, n + 2 points, AUC = pnorm(a/sqrt(1 + b²))
    exactly (the trapezoids of the points differ at 2e-8). Density: the candidate "cumulative sums over the totals,
    from the bottom" missed by 0.01.
18. `feat135-diag-smooth2.R` (`.txt`): density candidates: Riemann sums (0.006 off), cumulative from the bottom
    (0.006), cumulative excluding the point (2e-16), from the top (1e-16): se_i and sp_i from the sums at or above
    each grid point. The AUC equals the trapezoids.
19. `oracle/smoothroc.R` → `smoothRoc` (22 cases). First run: all but `adjust = 2` matched; the grid is three
    *adjusted* bandwidths beyond the data.

## 2026-12-03 pROC: intervals of coordinates

20. `oracle/cicoords.R` → `ciCoords` (16 cases). First run: thresholds (stratified or not) and "best" with "random"
    on the eight-point data matched at once (limits and `next`); "omit" gave R's misaligned replicates (specificities
    up to 8, "'drop' argument will be ignored"); "random" on 40 + 30 values differed with the same number of draws:
    pROC's rounded criterion misses a tie. Reversing the order of the tied rows (in case R listed them the other
    way) broke the eight-point case: not the cause.
21. Added to the oracle a reference: the same bootstrap in R with integer counts (exact ties), checked against
    pROC where the ties agree (refCheck 0); rStats.js matches it on all four "best" cases with omit or random.

## 2026-12-03 clinfun: ph2single

22. `feat135-diag-ph2single1.R` (`.txt`): help page; R's designs equal the candidate's (all (n, r) by n then r).
    The first run hung at ph2single(0.4, 0.2, ...) (pu above pa; the container was stopped after two minutes), the
    second at ph2single(0.2, 0.4, 0, 0.1) (ep1 = 0; stopped after three minutes); both calls were removed and noted
    in the script.
23. `oracle/ph2single.R` → `ph2single` (9 cases, with the reference type I error from the upper tail).
