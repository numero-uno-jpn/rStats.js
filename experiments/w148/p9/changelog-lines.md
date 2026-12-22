# P9 (Claude): changelog lines

## Fixed
- `concordance`: a null score (`x`) was read as 0; it is now a missing value, as a null time already was (the lines that
  scripts/na-normalize.mjs generates, put by hand: its write mode is not run for 1.48.0).
- The recycling wrapper of the d/p/q functions (`recycleDpq`, B10c) takes a fast path without allocations for the
  calls without a vector parameter: the scalar pnorm, qnorm and dnorm had become about 1.5 times slower per call
  (2e6 calls: pnorm 167 ms before B10c, 253 ms after, 190 ms with the fast path; the heavy functions within 4%).
