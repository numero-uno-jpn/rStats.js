# Linear algebra review (lib/src/linalg/)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| L1 | linalg/eigen.ts:635 (shift), throw at 628 | eigen() (non-symmetric) and schur() throw "did not converge" for a strongly graded finite matrix; the same matrix times 1e70 converges | confirmed | medium |
| L2 | linalg/eigen.ts:553 | a 2x2 block with entries below about 1e-162 of the largest entry gets wrong eigenvalues/vectors; complex pairs come back real | confirmed | medium |

## L1
```js
const G = (n,b) => Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>Math.cos(3*i+7*j*j+1)*10**(-b*(i+j))));
eigen(G(18,5))                                // Error: the eigendecomposition did not converge
eigen(G(18,5).map(r=>r.map(v=>v*1e70)))       // values/1e70 = [0.5403023058857418, -1.7159644348891056e-11, ...]
```
Also G(30,4), G(22,4); schur() throws on all three. Entries reach about 1e-170 to 1e-232.
Expected: eigen(A) = eigen(c A)/c, and the library itself finds the answer for c = 1e70.
Cause (from the code; the dependence on c shows underflow): the Francis shift and bulge quantities in hqr2 are products of
two or three entries formed without scaling; they underflow to 0 (s = |p|+|q|+|r| = 0 or a useless reflector), so no
subdiagonal element ever deflates. eigen scales only when the LARGEST entry is outside the range, so small blocks stay.

## L2
```js
eigen([[1,0,0],[0,2e-170,1e-170],[0,1e-170,3e-170]], {symmetric:false}).values  // [1, 2.5e-170, 2e-170]
eigen([[2e-170,1e-170],[1e-170,3e-170]], {symmetric:false}).values              // [3.618033988749895e-170, 1.3819660112501051e-170] (right)
schur([[1,0,0],[0,1e-170,-1e-170],[0,1e-170,1e-170]]).valuesIm                  // [0,0,0]; expected [0, 1e-170, -1e-170]
```
Expected: the block is decoupled, so its eigenvalues are those of the block alone, (5 ± sqrt 5)/2 e-170 and 1e-170 (1 ± i).
The eigenvectors are wrong too ([0.894, 0.447] for "2.5e-170"). At 1e-160 only about 6 digits are right in eigen().
Cause: q = p*p + w (w = product of the off-diagonals) underflows to 0, so the pair is taken as real and repeated-like
(lanv2, which schur applies later, is only reached when hqr2 has already flagged the pair as complex). Scaling p and w fixes it.
Note: the absolute error is below eps*||A||, so this matters only for the small block itself.

## The three library-wide patterns (one line each)
- Unknown option string: kappa method "Direct" is taken as "qr"; kappa uplo "u" is taken as "L" (method "direct", triangular).
- Lengths that differ: kronecker([[1,2],[3]], [[1]]) returns a ragged matrix (no row-length check).
- null read as 0: kronecker([[1,null]], [[2]]) gives [[2, null]] (NaN, not 0); none seen in linalg.

## Checked and not reported
- chol of NaN returns NaN: documented (D0571).
- eigen on [[-4.46e13, 1.9e-16],[3.5e10, 0.0053]] returns (1,0) as the first eigenvector (residual 8e-4 of ||A||): balancing
  drops the coupling; dgebal-based codes behave this way as far as I know. Only seen with entries spanning 1e±15.
- Symmetric eigen returns the diagonal of a block 1e-16 below the largest entry (3, 2 instead of 3.618, 1.382 times t):
  within the normwise accuracy a symmetric solver guarantees.
- A matrix with tiny non-symmetric entries beside a large one is taken as symmetric: the documented R test.
- kappa ignores triangular/uplo with method "qr": documented.

## Coverage
Read: all 16 files of lib/src/linalg/ (code; of the long doc comments only parts).
Run: qr (both), qrQ/R/X/Qty/Qy/Coef/Resid/Fitted/Solve, svd (nu/nv variants), eigen, schur, lu, chol (pivot), chol2inv, solve,
determinant, det, rcond, kappa, ginv, norm, expm (all methods), prcomp, crossprod, tcrossprod, matMul, matrix helpers,
seq, outer, diag, cbind, kronecker; symmetricLeading through cmdscale. Random/structured matrices with scales 1, 1e±150, 1e±300;
150,000 random non-symmetric matrices for eigen/schur; 4,000 for expm against a series.
Not covered: agreement with R itself; balance.ts and lanv2 only through eigen/expm/schur; data-frame cbind/rbind; rbind and
add/subtract/multiply/divide read but barely run; speed.

Confirmed: high 0, medium 2, low 0.
