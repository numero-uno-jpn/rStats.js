# B9 (rStats Studio's feedback on 1.47.0) の CHANGELOG の行 (英語)

## Added

- `cor`, `cov` and `covWt` take a data frame (an object of columns), as R's `cor(d)`, `cov(d)` and `cov.wt(d)`: the
  result is a named matrix (`rowNames`, `colNames`, `values`) named by the columns, and `cor(d1, d2)` / `cov(d1, d2)`
  have the columns of `d1` as rows and those of `d2` as columns (requested by rStats Studio). `method`, `use` and
  `covWt`'s weights, `cor`, `center` and `method` work as for matrices; `null` is a missing value, booleans count as 1
  and 0, and a column with a string is R's error. `cov2cor` keeps the names of a named matrix. The array forms and their
  results are unchanged.
- `netmeta` takes `sm`, the summary measure of TE (netmeta's `sm`; it labels the fit and does not change it), kept in
  its result and in `netsplit`'s. `format()`'s `exponentiate` now applies to `netmeta` and `netsplit`: the network
  estimates and their limits (and netsplit's direct, indirect and ratio of ratios) are exponentiated as netmeta's
  printouts with `backtransf` (the standard errors, z, p and the input contrasts stay), with the measure shown first
  (requested by rStats Studio). `netleague` takes `exponentiate` ("auto", the default, as netmeta's `backtransf =
  TRUE`; "always"; "never"), since its result is a table of text: its cells agree with netmeta's to the character.

## Changed

- `format()` shows a named matrix (`{ rowNames, colNames, values }`, such as `alias`'s `complete` and `partial`) as a
  table with its names; before, it was shown under the heading "values", and not at all inside another result.
- `format()`, `print()` and `toBlocks()`: `exponentiate: "always"` or `"never"` (or `backtransf: false`) for a result
  that does not use it (anything but meta's results, `metacum`, `metainf`, subgroups, `trimfill`, `netmeta` and
  `netsplit`: `metareg`, `metabias`, a test, a model, `netleague`'s table) is a RangeError; before, it was ignored, and
  the text looked the same either way (rStats Studio). Leaving it out, `"auto"` and `backtransf: true` are as before.

## Fixed

- `grubbsTest` with `twoSided: true`: the two-sided p-value is min(1, 2p) of the one-sided p. Before, it was
  2 min(p, 1 − p), as outliers' `grubbs.test`, so a sample without outliers (one-sided p 1) got p 0 (reported by rStats
  Studio). Where the one-sided p is at most 0.5 nothing changes.

## Differences

- D1566: the back transformation of network meta-analyses through `format()`'s and `netleague`'s `exponentiate`, in
  place of netmeta's `backtransf`; `"always"` exponentiates whatever the measure (design choice).

- D1565: a data frame together with a vector or a matrix in `cor` and `cov` is not supported (R takes it and names only
  the data frame's side); give the vector as a data frame of one column (unsupported).

- D1564: outliers' `grubbs.test(two.sided = TRUE)` reflects a doubled p-value above 1 to 2 minus it (types 10, 11 and
  20); rStats.js does not (r-bug, confirmed; report R084 drafted, not sent).

## Warnings (to catalogue in P9)

(none yet)
