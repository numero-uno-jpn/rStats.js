# Block P5 (review4, robustreg R1 to R9): log, in order of time

- R1, R2, R6, R7 (rq): fixed. Every call of the review confirmed. The check of the subgradient condition works on X T, T a
  rounded inverse of R of designBasis (P4's helper): an exact change of coordinates (X T in double-double), so the loss and
  the elemental solutions are those of X. A pivot is judged against the rounding of the row's own cells (16 eps times the terms
  of the row), not against 1e-12 of its largest entry. "Is the minimum" and "cannot tell" are now different answers: after
  the latter a search on a response without ties is made, then a warning. "fn" runs on the orthogonal columns where the
  design has a column with less than 1e-3 of it outside the others, and its result is checked where the duality gap does
  not certify it. The first version of loss.mjs called 200 fits at 2.46e6 wrong: there x^2 itself is rounded by 1e-3 of a
  unit, so brute force must use the rounded squares. Then a few at 1e-8: the rounding of coefficients of 1e7.
- Beyond the review: "singular design matrix" for full-rank quadratics (years with a spread under 1): qr's 1e-7 rule. Now
  only where nothing but rounding is left of a column.
- loss.mjs, 56 867 sets (two methods each): see the counts below.
- R3, R4, R5 (rank limits): fixed. The perturbed path for ties is replaced by the definition (rankLimit in rqPolish.ts):
  T(b) = -V'(b) / scale, the crossing found as the minimum of the check loss tilted by the critical slope, the pieces beside
  it by chords. It is used where the path of rqRankEndpoint is not determined: several residuals reach 0 together, more
  than p zero residuals at the estimate, two feasible exchanges alike, no feasible one.
  The review's 2.9692992 in R4 is a slip for 2.9691992 (its own rank.mjs gives 2.969199244575422).
- R4, the choice left: on tied data without tied residuals the path passes events where T does not change, and its limit is
  not that of the definition. R (01-rank-limits.R, 24 limits): R gives the path's in 19, the definition's in 2, neither in 3.
  So the path is kept wherever it is determined.
- With a covariate of few values two exchanges can both be feasible, and the path took the first in the order of its rows.
  Tried: the definition at once (02-rank-path.R, 24 limits selected for a difference: R agrees with it in 5, with the old
  path in 13). R's own limits do not change when the rows are reversed (127 of 130 sets), so it has a rule; compared on
  02 and 03 (130 sets, 780 limits): largest pivot, next event, side, dual value, age, order. None gives all; the largest
  pivot explains every pair of unequal pivots in 02. Taken: the largest pivot, and the definition between equal ones: 725 of
  780 as R in any order of the rows (before: 720, and 727 with the rows reversed; the definition alone 711). OPEN: R's
  rule for equal pivots. Three experiments made, so left there.
- R8 (nls port): fixed. Not the bound itself: the curve kept away from the data by the bound has large residuals, and
  Gauss-Newton steps pass to and fro (ratio near -1). First tried: the step as the minimum of the linearised model within the
  bounds; no change in any of the 227 stops. Now, from the 20th iteration on, when a step brings less than half of the fall
  predicted, Newton steps (Hessian by differences of the analytic gradient) within the bounds. p2.mjs of the review:
  227 stops of 1499 before, 0 now; the 11 local minima stay, and one "singular gradient".
- R9 (nlsConfint): fixed. At the limit found the other parameters are fitted again from the estimates and from 2 standard
  errors to either side; a sum of squares below the target sends the search on along that branch. 399 sets (y = a + b
  exp(-k x), level 0.99, limits of a and b against a grid over k): 17 wrong before; 13 right now and 4 NaN with the warning (the
  profile was not seen to reach the target). Time of nlsConfint: 1.7 times.
- Siblings: rqMinimum's other caller is rq only; bootstrap and nid fits go through fitOne and profit.
