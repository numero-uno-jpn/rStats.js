## Added
- The `d`, `p` and `q` functions (`dnorm`, `pgamma`, `qbinom`, `ptukey`, the extension distributions and the rest, 77 functions) accept vectors for their distribution parameters (`pnorm(x, { mean: [0, 10], sd: [1, 2, 3] })`, `qbinom(p, [5, 10], [0.3, 0.5, 0.9])`, `dt(x, [3, 4], { ncp: [0, 1] })`), recycled as in R: the result has the length of the longest argument, shorter ones are repeated, a vector of length 0 gives an empty result; `log`, `lowerTail` and `logP` are not recycled. The result is a `number[]` (a `Float64Array` if `x` is one). Calls with numbers only are unchanged (same type, same bits). New types `RecycledParam`, `Recycled`, `RecycledOut`.

## Changed
- (none)

## Fixed
- (none)

## Differences
- D0612 now lists only the vector `n` of the `r` functions as not supported.

## Warnings (to catalogue in P9)
- (none; R gives no warning for recycling in the d, p and q functions)
