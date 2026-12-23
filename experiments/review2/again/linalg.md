# linalg (src/linalg/*), second reading

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| L1 | lu.ts prcomp, the `!z.every(finite)` fallback | a supplied `scale` vector is silently ignored (all columns unscaled) when any scaled value is NaN or Inf (0 or NaN in `scale`, overflow) | confirmed | medium |
| L2 | kappa.ts kappa, exact with `invZ` | `z` is divided by 2^e when outside [2^-256, 2^256], `invZ` is not: result off by 2^e | confirmed | medium |
| L3 | chol.ts pstf2, `dstop` | default pivot tolerance is n*2^-52*max(diag); dpstf2 (the stated reference) uses n*2^-53 | suspected | medium |
| L4 | svd.ts decompose, `p === 0` | 3 x 0 input: `u` is all zeros, not an orthogonal basis | confirmed | low |

## L1
Call: `x=[[1,7],[2,7],[3,7]]; prcomp(x,{scale:[1,0]})`
Got: `sdev [1,0]`, `scale [1,0]`, no error. `x5=[[1,2],[2,1],[3,5],[4,3],[5,9]]; prcomp(x5,{scale:[0,1]})` and `{scale:[NaN,1]}` both give sdev [3.425, 0.876], bit for bit the result of `scale:[1,1]`, while reporting scale [0,1].
Expected: an error. x/0 or x/NaN is not finite, so there is no decomposition of the scaled data (`scale:true` on the constant column throws "cannot rescale a constant/zero column").
Cause: `if (!z.every(finite)) z = x.map(v*2^-kz - c*2^-kz)` is meant for centring overflow (D0306) but rebuilds z without `sc.scale`; the zero check is only for `options.scale === true`.

## L2
Call: `kappa([[2e100,0],[0,1e100]],{exact:true,norm:"I",invZ:[[0.5e-100,0],[0,1e-100]]})`
Got: 1.142987391282275e-100. Expected: norm(z)*norm(invZ) = 2e100*1e-100 = 2. With z at 1e-100 and its true inverse: 1.75e+100, expected 2.
Cause: `norm(zs, ...) * norm(options.invZ, ...)`; `zs` is the rescaled copy (should use `z`/`zm0` here).

## L3 (suspected: no R run)
Call: `chol([[4,0],[0,1.2e-15]],{pivot:true})` -> rank 1, r[1][1]=0, warning "rank-deficient or not positive definite". Unpivoted chol factors it.
Expected rank 2 if LAPACK's rule holds: DSTOP = N*DLAMCH('Epsilon')*AJJ, DLAMCH('Epsilon') = 2^-53 (qr.ts says the same of dlamch), so 8.9e-16 < 1.2e-15. Code: `n * Number.EPSILON * ajj` = 1.78e-15. The TSDoc says "n * eps * max(diag(x))", so check in R: `chol(diag(c(4,1.2e-15)),pivot=TRUE)`.

## L4
`svd([[],[]],{nu:2}).u` -> [[0,0],[0,0]]; the doc says vectors beyond min(nrow,ncol) are a basis of the orthogonal complement (identity expected, or an error as R's "a dimension is zero").

Swept pattern (one line): kappa `uplo:"u"` or any non-"U" string is taken as "L" (method "direct", triangular).

## Coverage
Read completely: all 16 files of src/linalg.
Run: crossprod, tcrossprod, backsolve, forwardsolve, norm, lu, prcomp, solve, determinant, det, rcond, qr (both), qrQ, qrR, qrX, qrQty, qrQy, qrCoef, qrResid, qrFitted, qrSolve, chol, chol2inv, eigen, schur, svd, expm (4 methods), kappa, ginv, matMul, add, subtract, multiply, divide, outer, t, diag, cbind, rbind, matrix, kronecker, seq; cmdscale (for symmetricLeading).
Checks with no fault: reconstruction/residual identities on random, integer, sparse, rank-deficient and graded matrices at 1e-306..1e306; eigen on permutation, Jordan and 3000 sparse matrices and under diagonal similarity; expm against own scaled Taylor; qr family against ginv projections; cmdscale on degenerate spectra; rcond/kappa (1-norm) against exact condition numbers.
Not covered: comparison with R itself (LINPACK "I" estimate, warnings' wording), expm with PadeO/TaylorO, large n (> 80), matrices with NaN in LAPACK-style qr.

Confirmed: high 0, medium 2, low 1 (suspected: 1 medium).
