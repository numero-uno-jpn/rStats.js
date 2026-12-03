# 1.35.0 diagnosis and power, part 3: the experiments in order

Clean room: only the help pages (printed as text), the public functions' output and papers (and, for boot_t_TOST,
TOSTER's vignettes, allowed by the owner's instruction of 2026-12-03 relayed in the brief: the text of the documents,
not R/ or function bodies); no R or package code. R 4.6.2 in `rstats-oracle:4.6.2` (arm64) and, for random fixtures,
`rstats-oracle-amd64:4.6.2`, with `--network none --memory 1200m`, each run through `scripts/r-experiment-check.mjs`.

## 2026-12-03 survivalROC: the nearest-neighbour estimator (NNE)

The 1.19.0 attempts (experiments/tdroc119-log.md 30-38) fitted candidate estimators to random data and failed nine
times. This time the neighbourhoods were read from designed inputs, then a candidate was checked on random data.

1. `feat135-diag3-help1.R` (`.txt`): help of survivalROC, survivalROC.C and the index of powerSurvEpi. survivalROC has
   `lambda` ("smoothing parameter for NNE"), `span` ("need either lambda or span for NNE") and `window` ("either of
   symmetric or asymmetric"), method's default NNE; `Survival` is "Kaplan-Meier survival estimate".
2. `feat135-diag3-nne1.R` (`.txt`): markers 1..10, times a permutation, no censoring, t = 2.5 and 5.5, spans and
   lambdas, both windows. Decoding: S = (TP − p) / (TP − FP) at a cut (p the proportion above), S(c, t) = FP S,
   S_i = n (S(c_{k−1}) − S(c_k)) (a script in the job's temporary directory). The S_i are plain fractions (2/3,
   3/4, 4/5: unweighted neighbourhoods). lambda 0.001 and 0.01: each subject alone; 0.05: ±1; 0.1: ±2. span 0.2
   symmetric: the top subjects' neighbourhoods narrower than the others'. The lambda results do not depend on window.
3. `feat135-diag3-nne2.R` (`.txt`): the same at every t between the times, so that each S_i(t) steps at its
   neighbours' times: the members read directly. **Symmetric span: ±h around each subject, cut at the bottom (subject
   1: [0, h]) but narrowed on both sides at the top (subject n − 1: ±1, subject n: alone)**; asymmetric: [0, h']
   (upwards), cut at the top. h (n = 10): span 0.1 → 1, 0.15 → 2, 0.2 → 2, 0.25 → 3, 0.3 → 3, 0.4 → 4, 0.5 → 5
   (symmetric); 1, 1, 2, 2, 3, 4, 5 (asymmetric). predict.time before the first time: R stops ("missing value where
   TRUE/FALSE needed"). lambda: ±h with h = 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 5, 6, 8 for lambda 0.03 to 0.3, cut
   at both ends, not narrowed.
4. `feat135-diag3-nne3.R` (`.txt`): n = 20; spans as h = n span (symmetric and asymmetric equal when n span is an
   integer), the top narrowing again; lambda with markers 1..20 the same h as with n = 10 (not ∝ n), and with markers
   exp(k/3) the windows wide at the bottom and empty at the top: **lambda acts on the marker's values**.
5. `feat135-diag3-nne4.R` (`.txt`): the lowest marker's reach b from one call (times = ranks, t = 1.5: S_1 = b / (b +
   1)). Markers on a 0.01 grid: lambda 0.001 → 2, 0.01 → 27, 0.05 → 136, 0.07 → 191, 0.1 → 272: the threshold is
   27.29-27.30 lambda; markers × 10 with lambda × 10 the same. **27.297 = √745.13: exp(−(d/λ)²) underflows to 0 at
   d/λ > 27.297**, i.e. the neighbours are the subjects whose Gaussian weight is not 0, and the weights are then not
   used. span with n = 400 and 37: asymmetric ⌊n span⌋, symmetric n span rounded half up (37 × 0.025 = 0.925 → 1,
   1.85 → 2, 3.7 → 4, 18.5 → 19, 0.455 → 0).
6. `feat135-diag3-nne5.R` (`.txt`): n = 37, every neighbourhood: symmetric [max(1, 2i − hi), hi] with hi = min(i + h,
   n) for equally spaced markers.
7. First candidate (rank-space reflection, ecdf ranks) against `feat135-diag3-nne6.R` (`.txt`: 8 random data sets with
   censoring, tied times and rounded markers, 192 calls): lambda all equal, asymmetric equal on distinct markers,
   symmetric off by up to 0.37. `feat135-diag3-nne7.R` (`.txt`): squares, exponentials and negative exponentials as
   markers: **the symmetric window's lower bound is a reflection on the marker's scale**: the neighbours of x are
   the subjects with 2x − U ≤ y ≤ U, U the marker h ranks above (squares, span 0.1, x = 25: U = 49, bound 1, rank 1 in).
   With that, every distinct-marker case of nne6 matched; with tied markers the asymmetric window matched with the
   lowest rank of x (ecdf's highest rank and the data order did not), the symmetric one not with any of the three.
8. `feat135-diag3-nne8.R` (`.txt`): designed tie groups (one group at a time, at the bottom, middle, top, and out of
   order in the data): the symmetric window with the lowest rank matches every group sum. So the remaining misses in
   nne6 were floating point: on markers rounded to 0.1, 2x − U and x − (U − x) differ in the last bit; **the form x −
   y ≤ U − x matches all 192 random cases to 2e-15** (y ≥ 2x − U misses 20).
9. `feat135-diag3-nne9.R` (`.txt`): floating-point boundaries: asymmetric ⌊n span⌋ as computed (100 × 0.29 =
   28.999999999999996 → 28, 300 × 0.41 → 122); symmetric ⌊n span + 1/2⌋ (50 × 0.29 = 14.499999999999998 → 14,
   27.500000000000004 → 28, 50 × 0.07 = 3.5000000000000004 → 4, 100 × 0.29 → 29). lambda boundary: d = 27.2970 in,
   27.2972 out (lambda 1). The edges: no span/lambda (message, error "0"), both (span used), span 0, 1, 2, −0.1 (a
   curve), lambda 0 (error), −1 (as 1), window "left" (error "object 'wt' not found"), before the first time and all
   censored (error), after the last time (a curve), given cut values (last point (0, 0)), one cut, KM with span
   (ignored), a missing marker (note "1 records with missing values dropped."), constant marker, method "nne" (NA).
10. `oracle/survivalrocnne.R` → `survivalRocNne` (109 cases) and the implementation (`nneSurvivals` in
    src/htest/timeROC.ts): all cases at once to 1e-13 (the cut value −0 of a rounded marker compared as 0).

## 2026-12-03 Sample size and power: powerSurvEpi's interaction, stratified and pilot forms, McNemar, epiR

11. `feat135-diag3-help2.R` (`.txt`): help of epi.sscompb, sscompc, sssimpleestb, sssimpleestc, sscohortc, sscc,
    ssxsectn and of powerSurvEpi's power.stratify, ssize.stratify, powerEpiInt.default0/1, powerEpiInt2,
    ssizeEpiInt.default0/1, ssizeEpiInt2, powerCT, ssizeCT, powerEpi, ssizeEpi, numDEpi (formulas in the helps).
12. `feat135-diag3-power1.R` (`.txt`; the first run, with a McNemar loop of 670 exact powers on amd64, was stopped after
    six minutes and rerun without it on arm64): epiR simpleestb matched Humphry's formula with n / (1 + n / N) at once;
    simpleestc matched Levy and Lemeshow's z² N σ² / (z² σ² + (N − 1) ε²) with N (not the help's n / (1 + n / N): 3.364
    against 3.223 for N = 20), and without N it is 3.4e-6 below z² σ² / ε² (later: N = 1e7 to 1e-14). sscompb: the
    total is (z_α √(πt(1 − πt)) + z_β √(πc(1 − πc)))² / Δ² (one proportion known), r does not enter the total, the
    split is n.treat = total / (1 + r) (reversed against the help), the power mode ignores r, design and N; sscompc's
    N case splits oddly (both groups 22.26 with r = 0.5): both left out (behaviour doc, Choice 1). Interaction: all six
    functions by the help's formulas at once (Int2's power equals default1's). Stratify: the help's formula with a
    one-sided z gives 146 and 439/712; power.stratify's values are points of the plateau or its bounds (0.001, 0.999).
    Pilot Epi: p, cor(X1, X2)², mean(failureFlag) at once; numDEpi has no failureFlag (R: unused argument).
13. Pilot CT on Oph: mat.event and mat.lambda read: lambda = events / at risk, delta = censored / (at risk − events),
    A, B, C the earlier products, D, E, pC, pE (all to 1e-16). On the fixture's small data (a censoring at the
    first control time) R's lambda_1 was 0.2 where events / at risk = 0.1.
14. `feat135-diag3-pilotct1.R` (`.txt`): designed pilots: lambda_1 = (d_1 + c_1) / n_1 in every case with censorings at
    the first time (0.5, 0.6, 1/3), d_i / n_i afterwards (also with censorings at later times), independent of the
    experimental group and of where the first time is. delta as before.
15. `oracle/powersurvepi2.R` (35 cases), `oracle/episimpleest.R` (28), `oracle/sspaired2x2.R` (7 power sequences, 2 min
    20 s on arm64). First comparison: all at once except the formula-inverse check of powerStratify at n = 50 (ceil of
    50.000000001: the test now brackets the power) and n = 5000 (power 1).
16. ssPaired2x2's errbound = 0 case (pb 0.3, pc 0.1) differed from rStats.js by up to 0.087; `feat135-diag3-mcnemar1.R`
    (`.txt`): R's errbound = 0 is wrong when pb > pc (the mirror pb 0.1, pc 0.3 with errbound 0, and errbound 1e-12, agree
    with the default and with rStats.js).
17. ssizePaired2x2's first version also returned the smallest n from which the power stays above the target, scanning
    to nmax (9 s for nmax 2000): dropped; the TSDoc's saw-tooth example was replaced by one read from the powers (pb
    0.3, pc 0.6, n = 7 and 8), as pb 0.1, pc 0.3 is monotone up to n = 120.

## 2026-12-03 TOSTER: boot_t_TOST (continued from experiments/feat135-diag2-log.md 10-11; left out again)

The owner's instruction relayed in the brief allowed the text of TOSTER's vignettes (not R/ or function bodies).

18. Read: the vignette "robustTOST" (TOSTER 0.8.6, its rendered HTML `doc/robustTOST.html` copied out of the image and
    stripped to text in the job's temporary directory; the section "Bootstrap TOST"). It says: "the percentile
    bootstrap solution outlined by Efron and Tibshirani (1993) (see chapter 16, page 220)", p-values from "the
    studentized version of a test of mean differences", the two-sample algorithm: resample x* and y* from the
    null-shifted x̃ and ỹ (each group's mean replaced by the overall mean z̄), t(z*b) = ((x̄* − x̄ − z̄) − (ȳ* − ȳ − z̄)) /
    sqrt(sd_y*/n_y + sd_x*/n_x), p = #(t(z*b) ≥ t_sample) / B; one sample "the same process ... with the one sample
    solution", paired "equivalent to the one sample solution" on the differences. Its sleep example (R = 499) prints
    p = 1e+00 for one bound. No other vignette was read.
19. With the replicates rebuilt as in diag2 (log 10-11), candidate rules on diag2's 21 blocks (experiments/
    feat135-diag2-toster4.txt): the two-sample two-sided p = 2 min(#(t* ≥ t0), #(t* ≤ t0)) / B with the Welch-studentized
    t* = (d* − d̄) / se* matches all two-sample blocks; the bound tests match 14 of 21 with t* against the printed t;
    "sqrt(sd/n)" as written in the vignette, the observed SE, the bootstrap SE, the pooled SE and n-denominator variances
    do not fit all blocks.
20. `feat135-diag3-boot1.R` (`.txt`): R = 19 (R = 1 and 3 stop in R: "'partial' index 0 outside bounds"; a seed whose
    resample is constant stops t.test and was skipped) over 60 seeds for two samples (eqb 1, 0.3, mu 0.5), paired and
    one sample. From every seed's counts, the threshold the replicates' statistic is compared with (an interval common
    to all seeds): two samples with the Welch-studentized t*: lower (0.8152, 0.8213] where the printed t is 0.8127,
    upper (−1.3231, −1.2930] where it is −1.2892 (60 of 60 seeds consistent, so the threshold is fixed, slightly more
    extreme than the printed t); paired: lower (1.6330, 1.6544] for the printed 1.5425, upper (−3.84, −2.4495] for
    −2.3137 (a common scale: the bound statistics with an SE 6-7% below the printed 0.5187); one sample: no fixed
    threshold for t* (the intervals are empty), while the raw d* − m̄ has one (lower (0.84, 0.86], upper (−1.20,
    −1.12], m̄ − low 0.44, high − m̄ 0.56).
21. Stopped: the two-sided p of two samples is identified; the bound tests' thresholds are shifted from the printed t by
    an unidentified factor (0.3-1% for two samples, 6-7% paired), and the one-sample statistic is not studentized the
    same way. boot_t_TOST stays out (the brief's priority 3; behaviour doc 4.6 Choice 6 unchanged). Next step if
    resumed: designed data where the replicates take few distinct (d*, se*) values (n = 3 with two distinct values per
    group), to read the statistic of each replicate from the counts.
