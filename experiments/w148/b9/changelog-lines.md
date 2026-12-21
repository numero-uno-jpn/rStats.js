# B9 (rStats Studio's feedback on 1.47.0) の CHANGELOG の行 (英語)

## Added

## Changed

## Fixed

- `grubbsTest` with `twoSided: true`: the two-sided p-value is min(1, 2p) of the one-sided p. Before, it was
  2 min(p, 1 − p), as outliers' `grubbs.test`, so a sample without outliers (one-sided p 1) got p 0 (reported by rStats
  Studio). Where the one-sided p is at most 0.5 nothing changes.

## Differences

- D1564: outliers' `grubbs.test(two.sided = TRUE)` reflects a doubled p-value above 1 to 2 minus it (types 10, 11 and
  20); rStats.js does not (r-bug, confirmed; report R084 drafted, not sent).

## Warnings (to catalogue in P9)

(none yet)
