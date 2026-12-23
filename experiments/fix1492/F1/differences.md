# New or changed departures from R (block F1)

- loess, family "symmetric": the robustness iterations stop once the median absolute residual is 0 (or rounding); R's
  rule there is not known (not probed).
- loess: a local fit with no observation of positive weight is NaN (R: values of its pseudoinverse; D1221 to extend).
- loess direct surface: a basis centred at the data where the one at the point loses a direction.
- predictLoess / pprPredict: a row of another width is an error. loess: negative, NaN (vector input), infinite or all-zero
  weights are an error.
- lowess: a point of weight 0 has no part in a local fit (an infinite y does not reach it).
- mqcc: newdata of another group size is an error (the statistic and limits use the data's group size). What qcc does
  was not probed.
- qccOverdispersionTest: negative counts, counts above size and a size of another length are errors.
- medianChart: rows without a label are left out.
- ocCurves: D1190 now holds also for limits that are integers only up to rounding (qcc takes floor/ceiling of them).
- pmvnorm/pmvt/qmvnorm/qmvt: a matrix that is not positive semidefinite is an error (what mvtnorm does was not probed).
- xtabs: no change; R's default also gives NA for a cell with a missing response (experiments 01, 02).
