# 1.35.1 P2 (first half): special functions, linear algebra, optimization, multivariate on random inputs

The log of the trials of 1.35.1 P2 in the order they were made (briefs/check-1.35.1.ja.md; the report
briefs/check-1.35.1/p2-done.ja.md). Base commit 0cc1a865 (branch dev/check-1.35.1), not committed. R 4.6.2 x86_64 in
rstats-oracle-amd64:4.6.2 (`--network none --memory 1200m`), containers named p2-*.

## Special functions (`/special`)

1. The factors file: the special functions take single numbers, so the vector axes do not apply: axes [] (axesEdited)
   for the 18 functions. The classes of the arguments are extra factors of the arrays
   (briefs/check-1.35.1/arrays/fuzz1351-special-fns.json): x of gamma and the like (13 classes: (0.5, 20), (0, 0.5),
   integers, half integers, negative non-integers, negative half integers, negative integers, ±0, 100 to 200, 1e10 to
   1e300, ±1e-300 to 1e-100, -1e3 to -1e15 with a fraction, NaN/±Inf), psigamma's deriv (6), choose's n (14, with n
   within 1e-8 of an integer) and k (7), the Bessel x (8) and nu (8), gammainc's x (7) and a (8), erfinv's and
   erfcinv's argument (8); a factor rep (2 to 4 levels) repeats the classes of the one-argument functions. rCompatible
   is varied between default and true only and not passed to R (R's values are those of true).
2. pracma is not a reference package of scripts/r-experiment-check.mjs: gammainc, erfinv and erfcinv are computed by
   their definitions in base R, as oracle/specialextra.R does (pgamma(x, a) * gamma(a) and the logs; qnorm).
3. First run (3666 cases, R 38 s): besselI/K/J with an infinite order stop with "cannot allocate vector of size 7.5 Gb"
   (48 cases). The order's class nonFinite split into nan and inf; inf forbidden for besselI/K/J in the spec (with the
   reason; besselY takes it). Second run 3690 cases, no R error.
4. The comparison is relative at every size (the area's tests are relative, 1e-14; psigamma 2e-14): test/helpers/fuzz.ts
   got FuzzCall.relTol (compareCall with its own tolerance off, then |js - R| <= tol max(|R|, 2^-1022); an infinity
   against a finite R value is a difference) and the kinds of such calls are sized relatively. 345 cases differed in
   about 100 kinds.
5. Triage against mpmath (a venv in the job's tmp; not R's source): a first pass read the inputs as decimal strings at
   60 digits, which is wrong where the function is ill-conditioned (gamma near -29, besselJ at 1e11: the decimal
   differs from the double R had in the 17th digit) and made rStats.js look off. With the exact doubles: in almost
   every kind R is off and rStats.js within 1e-14.
6. rStats.js off (fixed): gamma above x = 33 had up to 2.3e-14 relative (factorial(105.72), gamma(163.2)): stirf added
   -n and stirlerr(n) in double before the double-double sum (half an ulp of n in an exponent of hundreds). Now both in
   double-double: 3e-16 at most on 400 random x in (33, 171.6) against mpmath.
7. gammainc at a = Infinity gave lower 0 for every x (the limit is Infinity for x > 1). First changed to NaN for every
   field (as R's 0 * Inf), but R's upper is Inf there (1 * Inf), so the fields are now the limits: lower 0 for x <= 1,
   Infinity above; upper Infinity (0 at x = Infinity). R's NaN of the lower one is the known 0 * Inf of D0151.
8. gammainc's logLower where the value overflows (a = 1e243, x = 32.4): lgamma(a) + log P cancels 5.86e245 against
   -5.82e245, 1.5e-14 relative lost (R: 1.1e-14). Now the smaller tail's log by smallTail (x^a e^-x / a times the
   series, in double-double) also where the value is out of range and x < a / 2 (lower) or x > 2 a (upper); only its
   log is used there (smallTail's exp(e0) (1 + e1) holds for logs of moderate size: e1 is 1e227 at a log of 3.6e243,
   which gave -Infinity on the first try). 100 random huge cases: 2.7e-16 at most.
9. The known differences are decided per case by the mathematical value: experiments/fuzz1351-special-fns-mpmath.py
   writes experiments/fuzz1351-special-fns-mpmath.jsonl (mpmath at 60, 150, 400, 1000 digits until two agree to
   1e-20; 30 s a case). Its first version gave wrong values that agreed between precisions: lfactorial(1e-287) and
   erfcinv(5e-317) need 1 + x and 1 - y exactly (mp.fadd/fsub exact); psi at -1e14 took minutes (reflection with the
   derivatives of cot instead); erfcinv's findroot on erfc(t) - y stopped anywhere (absolute tolerance above 5e-317:
   on the log scale). The rule "R off" (rOff in the test): every field where they differ has a value, rStats.js within
   the tolerance of it, R farther than rStats.js and not within half the tolerance (two numbers more than the
   tolerance apart cannot both be within half of it: beta(41, 159.4), R 0.99e-14 off). Per function with its entries.
10. Left by rules of their own: gammainc's NaN of R as 0 * Inf (D0151) where gamma(a) overflows or x or a is infinite;
    besselJ(27.09, 322.92) R 0 where the value is 3.9e-307 (D0229; rStats.js is 4.7e-14 off there, near the underflow
    threshold); besselJ(107811.7, 82062.0): R and rStats.js 1.5e-14 apart and mpmath gives no value (its series does not
    converge in 1e6 terms, 2 tries): UNRESOLVED-special-1.
11. Result: 3690 cases (3 seeds), every difference known; kinds not matched by a known difference 0/0/0 by seed.

## Linear algebra (`/linalg`)

12. The factors file (briefs/check-1.35.1/factors/linalg.json, written by a script, indent 1): axes edited (matrices:
    na, ties, constant, single = 1 x 1, smallN = 2 or 3 rows, scaleHuge, scaleTiny, pow2, outlier, singular; the
    element-wise and building functions: na, single, smallN and the scales; seq: none), largeN left out (one case per
    function outside the arrays, not made yet), the impossible axis pairs forbidden with reasons (single x smallN, ...),
    the counts (k, size, ncol, nu, nv, order, nrow, rank, length.out) as integer classes <0, 0, 1, >=2.
13. The experiment experiments/fuzz1351-linalg-fns.R (42 functions; extra factors shape, y, rhs, lapack, matrix, x/y
    operand forms, parts, data, from/to; arrays/fuzz1351-linalg-fns.json). r-experiment-check refused the strings
    "args" (a forbidden name: the factor renamed parts) and "ginv" on a line with do.call (split).
14. First runs: qr(x) of an NA matrix outside run() stopped the script (moved inside); then the run hung in expm for
    15 min at 100% CPU. A run per row (container p2-expmdbg) found method PadeO with scaleHuge; 2 x 2 matrices times
    1e300 with each method (p2-expmhang, p2-expmTaylor, p2-expmTaylorO, 60 s each): Higham08 and Higham08.b return
    NaN, Pade, PadeO, Taylor and TaylorO do not return (compiled code: setTimeLimit does not stop it). Forbidden in the
    factors file (method x @scaleHuge, with the reason). A 30 s limit and the function's name on stderr per function
    were added to the experiment (cover()). The run then takes about 4 minutes, 2554 cases.
15. The comparison: FuzzCall.normTol (each field within a tolerance times its largest absolute value; 1e-13, times
    the 1-norm condition number of the input for the results of a solve; singular and eigenvectors 100 eps / gap as
    test/svd.test.ts; kappa times its own value). Decompositions recorded as top-level fields <name> and <name>Dim
    (compareCall does not compare nested objects). The columns of svd, eigen and prcomp aligned on both sides by the
    rule of test/helpers/linalg.ts, the experiment recording the mask (close or tiny values) with the input; a first
    version assigned the mask with <<- inside run() (it went to the global environment, the case recorded none).
    Eigenvalues as one field c(Re, Im) (one scale; Schur's sorted, its T and Q not compared: not unique).
16. Harness errors found and fixed: rStats.js's pivots are 0-based (R's 1-based), Matrix's P is logical, v's columns
    beyond u's (nu < nv) were aligned on neither side, NaN columns crashed the alignment, rStats.js's warnings were not
    captured (a handler per call now), diag() without x is diag(1, ...) in rStats.js.
17. rStats.js's errors fixed: add/subtract/multiply/divide gave no warning where the longer length is not a multiple of
    the shorter ("longer object length is not a multiple of shorter object length"; vectors, and a matrix with a
    vector); cbind/rbind gave none for a vector whose length does not divide the result's ("number of rows of result
    is not a multiple of vector length (arg k)"); diag of a matrix ignored nrow/ncol (R: "'nrow' or 'ncol' cannot be
    specified when 'x' is a matrix"). The import of reportWarnings first went inside option-keys' generated block
    (test/unknownOptions.test.ts failed): moved above it.
18. Known (test/fuzz1351-linalg-fns.test.ts): R's other warnings that rStats.js does not give (matrix's three, kappa's
    norm substitution, chol's rank deficiency with pivoting, Matrix's lu of an exactly singular matrix: NEW-linalg-5,
    for the owner to decide), zero-row matrices (NEW-linalg-2), NaN in the input (D0571, D0572, D0573), D0290, D0306,
    D0401, D0442, R's failures (NEW-linalg-4, -7, -9), the order of summation at overflow (NEW-linalg-8), expm's Taylor
    of order 1 (NEW-linalg-14: exp(0.3923) = 1.480431, R 1.476904), the 1 x 1 matrix with a longer vector
    (NEW-linalg-10), qr.qy/qr.qty of a LAPACK decomposition (a one-column matrix in R: compared as that column,
    NEW-linalg-13), condition numbers of singular matrices (NEW-linalg-6), and three unexamined groups
    (UNRESOLVED-linalg-1 to 3).
19. Result: 2554 cases, every difference known, KNOWN-unmatched kinds 0/0/0 by seed. Coverage (fuzz-coverage.mjs
    --from-experiments; coverage.json put back after each count): linalg functions 41 -> 0 uncovered, keys 47 -> 0,
    values 44 -> 0, pairs 15222 -> 0 (after fn-map entries for qr's LAPACK, qr.Q's Dvec and outer's FUN, norm's type
    "string" marked an error level and seq's non-integer length.out given its own values).

## P2 (second half): the McNemar regression, linalg's warnings and the rest, optimization, multivariate

Same branch at fb8dea4f, not committed, containers named p2b-*.

20. test/sampleSize.test.ts "McNemar fixtures ... within errbound" failed (1.6e-4 > 1e-6) on the case labelled
    {strict: TRUE, tsmethod: "blaker"}. oracle/samplesize.R's call for that case omitted strict = TRUE: the fixture
    holds the non-strict power (0.2266975281) under a strict label, and rStats.js's strict rule (9de14577, from
    check1351-pilot-paired2.R) gives the strict one. `check1351-pilot-paired3.R` (one run): R with strict = TRUE gives
    0.2268620693 for all three tsmethods (rStats.js 0.2268620927, within errbound), without it 0.2266975281. The rule
    of 9de14577 stands; the oracle's call now passes strict = TRUE. oracle/samplesize.R run into a temporary folder:
    only that case changes (power 0.22686206930293679, method "... including power to reject in the wrong
    direction ..."); the fixture is to be regenerated by `npm run oracle -- samplesize` (not run here: fixtures belong
    to the integration). fuzz1351-tests-pilot and check1351Fixes pass.
21. NEW-linalg-5 (the owner's direction: rStats.js gives R's warnings). `check1351-linalg-warn1.R` (one run, 1907 calls,
    8 s): matrix over data length 0..7 x nrow {-, 0, 1, 2, 2.7, 3, 4} x ncol {-, 0..4} x byrow; kappa over 5 shapes
    (square, 1 x 1 zero, singular, tall, wide) x exact x 13 norms x method x triangular; chol(pivot) on 9 matrices x 6
    tol; Matrix::lu on 11 square and rectangular matrices with exact zero pivots. Rules found (each checked by a
    script against every line of the output: matrix 672/672, kappa 543/543 for exact = FALSE):
    - matrix: no warning for 0 or 1 value; "non-empty data for zero-extent matrix" for 2+ values and a 0 dimension;
      else where len > nrow*ncol or nrow*ncol %% len != 0, the first of rows (neither multiple nor divisor of len),
      columns (the same), "data length differs from size of matrix: [len != r x c]" (first guess: only len > size;
      len 6 into 3 x 3 showed the size-not-a-multiple branch). A given 0 with the other dimension left out stops with
      "data is too long" for non-empty data, byrow or not (rStats.js gave [] and "Invalid array length"); NEW-linalg-4
      (described as byrow only) is gone from the known list: rStats.js now stops as R.
    - kappa (estimates): "using 1-norm approximation for approximate 2-norm" for "2", 'norm="x" not available here;
      using norm="1"' for norms other than 1/O/I in either case, on every route through a triangular factor. Found on
      the way: R takes the QR route for a matrix that is not square whatever the method and triangular (tall: 21.9134
      for all; rStats.js gave 24.21 by rcond's estimate, 9 by the triangle, or threw). Fixed. exact = TRUE gives no
      warning.
    - chol(pivot = TRUE): "the matrix is either rank-deficient or not positive definite" iff rank < n (54/54).
    - lu: "LAPACK routine 'dgetrf': matrix is exactly singular, U[i,i]=0, i=k" at the first exact 0 of U's diagonal,
      rectangular too (11/11).
    fuzz1351-linalg-fns without the NO_WARNING entries: one new difference, lu#1415 (a singular 3 x 3 of entries
    about 4e300: R's U[3,3] is 0, rStats.js's 1.5e284, a rounding error of the elimination; the same matrix divided by
    1e300 gives 0 on both sides). Known as NEW-linalg-15 with a narrow condition (R's zero where rStats.js's value is at
    most 64 eps max |x|). Regression tests in test/check1351Fixes-p2.test.ts.
22. linalg's arrays made again from the corrected factors file (`node scripts/fuzz-array.mjs fuzz1351-linalg-fns`):
    only seq's lengthOut value of the level noninteger changed in FZ_ARRAYS (2.5 -> 3.5; the maker already passed
    3.5), the rows of every function are the same. largeN: one case per function after the arrays (each maker kept in
    MAKERS by cover(), called on a row with every factor at its default and LARGE = 40: matrices of order 40, vectors
    of 40; seq with length.out 10000; seeds 1351100 + the function's number), axes "largeN". Run: 2 min 25 s, 2596
    cases (the 2554 of the arrays unchanged, 42 largeN, 1.9 MB). No largeN case differs from R.
23. Running fuzz-coverage after 21: "the groups of kappa are not the machine's now": the new branch (method "direct"
    on a square matrix without triangular) makes {method, triangular} a group. linalg.json's kappa groups set to it
    (the file rewritten in fuzz-coverage's format by a script that keeps its $comment), the arrays made again (kappa
    only: 117 rows per seed for the triples) and the experiment run again.

## Numerics (`/numerics`), first part: interpolation and polyroot (`fuzz1351-numerics-interp`)

24. Factors (numerics.json, by a script, in fuzz-coverage's format): approx, spline, splinefun, splinefunH, barylag
    and polyroot take the axes na, ties, constant, single, smallN, the scales, offset, outlier (largeN one case each
    outside the arrays), with seven forbidden pairs (single with smallN/ties/constant/outlier, constant with
    ties/outlier, both scales). approx's n (<0 an error, 0, 1, >=2), rule (1, 2, a pair, an invalid 0), f (0, (0,1),
    1, outside), yleft/yright (<0, 0, >0, NaN); spline's n, xmin/xmax (inside, outside the data). The axes act on x
    (ties, constant, the size, offset), on y (outlier), on both (the scales; NA in one of them). splinefun and
    splinefunH: an extra factor deriv (0..3) for the values asked for. pracma (barylag) and deSolve (ode) are not
    reference packages of scripts/r-experiment-check.mjs: not run.
25. First run (433 cases, 14 s; 3 seeds): 18 kinds. rStats.js lacked R's warnings: "collapsing to unique 'x'
    values" (approx, spline, splinefun: ties not given and two pairs without NA share an x; the data never separated
    "before or after the NA pairs are dropped", the rule takes the pairs without NA) and the periodic spline's "spline:
    first and last y values differ - using y[1] for both" (y[1L] from splinefun). Added (reported when the result is
    made; mle's confint by spline calls spline and approx through unreported, as the convention). The rest: D0998
    (ties "ordered" with x out of order or tied), D0401 (approx's rule 0; polyroot with NA: R gives no roots),
    D0918 (polyroot's order: the same roots, checked as a permutation within 1e-10), NEW-num-1 (hyman on one
    regularized point: R NA or 1.4e-312), NEW-num-2 (the periodic spline with spacings above 1.3e154: R Inf/NaN), and
    a tolerance (a second derivative 0 in R where rStats.js's is -2.8e-317 at the derivative's scale 1.6e-302: the
    normwise tolerance of an all-zero field is 0). After the fixes: new kinds 0/0/0.
26. fuzz-coverage: ties given as the string "sum" was "a value not in the key's type": recorded as {fun: "sum"}
    (an object, which the count leaves to the level "given"); the experiment run again.
27. Coverage after 26: approx, spline, splinefun, integrate, optimize and uniroot had uncovered pairs with
    optionsCombined (an axis the arrays do not vary): removed from their axes, as linalg. spline's xmin/xmax levels
    "inside"/"outside" (both of type any) could not be told apart by their values: the levels are now default/given
    and inside/outside is the arrays' extra factor ends; arrays made again, the experiment run again (435 cases).
28. That run: spline#143 (hyman, knots about 1e300 apart) differs beyond the last knot. `check1351-numerics-hyman1.R`
    (one run): R at 1e300 gives 2.947e300 at the knot whose y is 9.67e299; on the data times 2^-996 R gives the right
    values, and so does rStats.js, which at 1e300 is as wrong as R (the cubes of the spacings overflow). A fix was
    tried: knotScale also for knot ranges outside [2^-100, 2^100] (exact rescaling; rStats.js then agrees with itself
    at every scale 2^-1000..2^1000, where natural at 2^-700 had been NaN and hyman at 2^-340 off) but 20 cases at
    1e+-300 moved away from R, each needing R on scaled data: reverted for now; UNRESOLVED-num-2 (narrow KNOWN).

## Numerics, second part: integrate, optimize, uniroot (`fuzz1351-numerics-roots`)

29. Factors: axes na (the function NaN above a point), the scales (of the values), offset (the range moved by 1e8);
    integrate's subdivisions (<1 an error, 1, small, >=100), uniroot's maxiter (<0, 0, small, >=1000). Extra factors
    fn (integrate: poly, gauss, osc, sing, peak; optimize: quad, cos, abs, flat, edge; uniroot: lin, cubic, exp,
    noroot, zero) and range (integrate: finite, an infinite end, both, reversed, equal). Each case records the
    function's name and numbers; the test builds the same function with the same operations. No largeN (no vectors).
30. First run (403 cases, a few seconds): 5 kinds. optimize and uniroot lacked R's warnings where f is not finite:
    `check1351-numerics-nanwarn1.R` (one run): "NA/NaN replaced by maximum positive value", "Inf replaced by maximum
    positive value", "-Inf replaced by maximally negative value", of the value searched (-f with maximum), uniroot's
    at the ends too, before "_NOT_ converged". Added (optimize through the handler, uniroot in its warnings).
    The rest: optimize on values of 1e-300 stops at points within tol of R's (NEW-num-3: the parabolic step's
    products are subnormal), an optimum near 0 compared relatively (tolerance), integrate's error estimate in the
    subnormal range (tolerance), and three cases with the same value and error estimate but another QUADPACK message
    on ranges moved by 1e8 (UNRESOLVED-num-1, not examined). After: new kinds 0/0/0. Coverage: the 8 functions done
    have no uncovered key, value, pair or triple.
