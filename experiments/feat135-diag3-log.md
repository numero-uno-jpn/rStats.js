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
