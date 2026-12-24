| id | file:line | what | state | severity | origin |
|---|---|---|---|---|---|
| L1 | loess.ts judge / MAX_LOWER | a vertex of lower degree with row size 1.90 (bound 2): no switch, no warning; one outlier is carried to its neighbours (x = 20: 10.38, exact 4.27, y 5.00, 1.49.1 7.56) | confirmed | low to medium, rare | new in 1.49.2 (mid the same; the last repair does not reach it) |
| N1 | loess.ts verdict by robustness weights | symmetric: the new "few" switch gives a gross outlier its own value back (-0.10 where old and mid 5.92) | confirmed, but with a warning, and equal to surface "direct" | note, not a finding by the brief | new in round 8 |

L1: `node k.mjs`, first block. n = 100, x = 17 in 47 rows, y = x/4 exactly but y(18) + 5.5, span 0.5, degree 2, gaussian.
Expected value: weighted least squares at x = 20, computed by own code (gen.mjs, ownDirect; equal to surface "direct" in 7300 other fits).
s 0.891 (old 0.563). Cause: vertex 17 has neighbours 17 and 18 only, so the slope between them (outlier included) is carried over the cell 17 to 24.
Rate: no case in about 17000 fits without outliers (e.mjs), 1 in about 6000 fits (i.mjs), a few more in f.mjs.
N1: `node k.mjs`, last block.
Scripts: a, e, f, i (random designs), b, d (statistics), c (scale, order, warnings), g, h (saturation, time), j, k (cases).

Decision (main): the part `loess` is closed. L1 and N1 are accepted limits and go into the TSDoc and the differences: under the bound of 2 a single outlier beside a value that fills half the rows can move its neighbours; a switch with family "symmetric" can give a gross outlier its own value (with the warning). D1405 must say that s and the SEs of loess overflow for y near 1e156.
