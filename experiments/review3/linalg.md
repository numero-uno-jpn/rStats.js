# linalg: third reading of 1.49.2

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| L1 | qr.ts:227-229 (seen through glm.ts:467, 498) | With a small rank tolerance (glm: 1e-11) an exactly dependent column is kept: the column norm is updated step by step and its error is never bounded. glm then gives coefficients near 1e11, a wrong deviance and wrong residual df | confirmed | high | older (1.49.1 the same) |
| L2 | qr.ts:215 with 409 | qr(x, { tol: 0 }) with a zero column: skipped steps leave a norm in qraux, which is later used as a Householder vector; Q is not orthogonal, qrX and qrFitted are wrong | confirmed | medium | older |
| L3 | solve.ts:486-497 | determinant/det: entries near 1e308 overflow in the elimination (solve was repaired for this, determinant not); multipliers that underflow lose digits | confirmed | low | older |
| L4 | ops.ts:517-528, 447-458 | rbind leaves null and "" in the result where cbind, t, matrix, matMul give NaN | confirmed | low | new inconsistency: in 1.49.1 cbind kept null too |

## L1
    d = { year:[2016,2022,2023,2018,2021,2019,2016,2015], month:[2,7,3,1,12,9,9,5],
          day:[18,17,18,2,7,21,4,1], y:[0,9,8,4,7,5,6,3] }; date = 10000 year + 100 month + day
    glm("y ~ year + month + day + date", d, { family: "gaussian" })
    -> coefficients -1252.99, 7.447e12, 7.447e10, 7.447e8, -7.447e8; rank 5, dfResidual 3, deviance 108; no warning

Right: `date` is an exact integer combination of the other columns, so the rank is 4, dfResidual 4, and the fit is that
without `date`: RSS 10.598956951376 (mpmath, normal equations at 50 digits), coefficients -1758.2636, 0.873489, 0.222423,
-0.106930. lm() on the same data gives exactly these and NaN for `date`; so does glm without `date`.

How often (d2.mjs; random dates 2000-2023; 60 data sets for each n): gaussian 31/60 (n = 20), 36/60 (n = 60), 29/60
(n = 300); poisson 20, 18, 16; binomial 21, 7, 20. Also total = 86400 d + 3600 h + 60 m + s: binomial 15/100;
1e6 a + 1e3 b + c: 5/100. lm (tol 1e-7) was right in every case tried, up to n = 5000.

Why: qraux[j] *= sqrt(tt) with recomputation only if this one step has tt < 1e-6. Reductions of 1e-5, 2e-5, 6e-4 in
succession each pass, while the absolute error (about eps x the original squared norm) stays: the estimated relative norm is
about 1e-8, above 1e-11. The real remaining norm is 4.7e-17 of the column's (|R[4][4]| / norm of the column, printed by
e.mjs), so with a recomputed norm the column is moved. Cure: recompute also where the product of tt since the last
recomputation is small (as geqp3 in the same file does with vn2, tol3z).
R: not run. The comment in qr.ts says that the 1e-6 rule was inferred from R's output, so R may share the fault.
The same qr with a small tolerance is called in lda.ts:277, 281, 283, glmConfint.ts:218, and with the user's tolerance in
cancor.ts:128, manova.ts:277, 319: not tested.

## L2
    X = [[0,0,1,2],[0,0,2,1],[0,0,0,2],[0,0,0,2]]
    qrX(qr(X, { tol: 0 })) -> third row [0,0,0,-2.4721]; it must be X itself, [0,0,0,2]
    crossprod(qrQ(...))[2][2] = 1.5279 (must be 1)
Column 3 has nothing below row 2, so its step is skipped (line 215), but qraux[2] still is its full norm sqrt(5), because
the two skipped steps before it did not update the norms; applyQ takes every nonzero qraux as a transformation. With the
default tolerance the zero columns move to the end and the result is right (checked). Cure: qraux[l] = 0 where the step is skipped.

## L3
    determinant([[1e308,1e308,0],[1e308,-1e308,0],[0,0,1e-310]]) -> modulus Infinity; det -> -Infinity
    right: det = -2e616 x 1e-310 = -2e306
    determinant([[1e308,1e308],[1e308,-1e308]]) -> Infinity; right: log(2e616) = 1419.09
    det([[1e160,1e160],[1e-160,-1e-160]]) -> -1.999988867; right: -2 (the multiplier 1e-320 is subnormal)
lu() has the same overflow (U[1][1] = -Infinity). R probably the same (LAPACK's elimination); not run.

## L4
    rbind([1,null],[2,3]) -> [[1,null],[2,3]];  cbind([1,null],[2,3]) -> [[1,2],[NaN,3]]  (cbind passes through t())
null is 0 in JavaScript arithmetic, so a user's own sums of the result count it as 0.

## Read and tested without a fault
All 16 files and the whole diff were read. Tests (f1, g2, h1, a, b, c, d, e .mjs; references by mpmath at 60-120 digits):
- 2500 random matrices, 1x1 to 6x6, of 10 kinds (integer, 0/1, rank 1, units 1e-12..1e12 by column or row, wild, 1e-300, 1e307):
  svd, qr (both methods), qrX, ginv, lu, schur, symmetric eigen: residuals and orthogonality; inputs never modified
- general eigen: values within 3 units of norm x condition x eps of the balanced matrix (240 matrices, complex and graded
  ones included); the hunk of 1.49.2 in hqr2 brought no error in them. Vectors of matrices with very different units have
  residuals up to 9e-5 of the largest entry (units 1e-12..1e12), and of its order for entries of 1e-100..1e100: the back transformation after balancing; judged no fault by reasoning, LAPACK not run
- expm, 4 methods, 58 matrices: default at rounding level; "Higham08" (no balancing) loses all digits of small entries for
  units 1e8 apart, as the method does
- solve, inverse, qrSolve, qrCoef, qrResid, qrFitted, ginv, chol, pivoted chol (new tolerance), chol2inv, backsolve and
  forwardsolve (upper/lower, transposed, k), norms, determinant, rcond and kappa (all norms, exact, invZ after scaling): at rounding level, the
  estimates within a factor of 3.2 (norm "I" of kappa up to 74, documented as R's)
- NaN, empty, n x 0 and 1x1 input; prcomp (constant column 0.1, scale without centre, 1e308 with a given scale, tol, rank,
  one row); cmdscale through symmetricLeading (equidistant points, all distances 0); seq, matrix, diag, outer, kronecker,
  recycling, cbind, typed arrays

## Not reached
R itself (not allowed); matrices above 6 x 6 except for qr and cmdscale; expm with other orders; svd nu/nv above min(n, p)
only in the random runs; checkedDot against exact arithmetic; the data-frame forms of cbind and rbind; the effect of L1 on
lda, cancor, manova and glmConfint.
