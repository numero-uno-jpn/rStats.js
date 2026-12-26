# The cells of loess's interpolated surface with tied x (2026-12-26, for 1.50.0)

Clean room: only R's output (`fit$kd$xi`, `fit$kd$a`, fitted values) was used, not its source.

- Start: `loess#60030910` of the differential fuzzing (48 whole-number x, 113 four times). The direct surfaces agreed to
  1e-13, the interpolated ones differed at x = 112: rStats.js had a cut at 112, R none. D0906 called this "not found".
- R's cuts for 2,997 random tied designs (n 8 to 60, spans, `cell`). Rules tried, designs right:
  - the rule of 1.30.0 (nearest boundary between different values, right one first): 1,860; variants of the ends: 746 to 2,014
  - the right end of the cell is a boundary too: 2,951 (left end as well: no change)
  - boundaries judged on the whole sample: 2,117; with a cut at x[m] where none is found: 2,937
  - **the right end is a boundary, and when it is reached the cut is at x[m] and the ranks are divided at m: 2,997**
- Fresh designs (n 8 to 150, four shapes of x, degree 0 to 2): 5,996 of 5,996 (`rule.py`).
- In words: from the middle rank m go outwards, d = 0, 1, ...: if m + d is the last rank of the cell, stop with the cut
  at x[m]; if x changes after m + d, cut there; if x changes after m - d, cut there. A cut equal to a bound of the cell is
  refused. So a cell whose top value fills it from the middle on is not cut again, unless it holds the largest x.
- The fits (`fits.R`, `compare.mjs`; 3,951 designs, 3,449 compared, the others with a warning of R or on the direct
  surface): before equal (1e-9 of the range of y) in 2,166, largest difference 0.23; now 3,310, largest 2e-7, all of the
  family "symmetric" (gaussian: all below 1e-13).
- Test `fix1492-q12-loess`, "ties", seed 3: the new values are R's to 2e-14 but further from the exact local fits (4 % of
  the range at one point): R's interpolant itself is that far off. The test now asks for R's values there.
