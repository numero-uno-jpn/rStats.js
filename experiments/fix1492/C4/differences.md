- bizdays (New York): 2018-12-05 and 2025-01-09 are holidays (the exchange was closed); R's forecast counts one more
  trading day in December 2018 and January 2025 (r2.out). Known-difference entry added in
  test/fuzz1351-timeseries-fcutil.test.ts.
- classIntervals "fixed": fixedBreaks are used; classInt replaces them by one class per value when the default n
  reaches the number of values (r1.out).
- classIntervals "equal" with infinite values: they are left out as in the other styles; classInt stops ("'from' must
  be a finite number", r1.out).
- snaive/rwf with a fractional lag: an error; R warns "'k' is not an integer" and returns values or NA (r3.out).
- stl, decompose, hw with a fractional frequency: an error.
- mjca rowdist/rowinertia (open, see log.md): as R, not the chi-square distances.
