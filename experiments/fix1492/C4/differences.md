- bizdays (New York): 2018-12-05 and 2025-01-09 are holidays (the exchange was closed); R's forecast counts one more
  trading day in December 2018 and January 2025 (r2.out). Known-difference entry added in
  test/fuzz1351-timeseries-fcutil.test.ts.
- classIntervals "equal" with infinite values: they are left out as in the other styles; classInt stops ("'from' must
  be a finite number", r1.out).
- snaive/rwf with a fractional lag: an error; R warns "'k' is not an integer" and returns values or NA (r3.out).
- stl, decompose, hw with a fractional frequency: an error.
- mjca rowdist/rowinertia: the chi-square distances and the inertias of the rows. R's ca sums the squared differences
  without dividing by the masses and divides by sqrt(n) (0.1283 for 1.0488 = the norm of its own rowpcoord).
- lda tol: kept as before; without `tol` the check is relative to each variable's scale, where MASS uses 1e-4 absolute
  (small scales are an error in R). Record as a departure.
