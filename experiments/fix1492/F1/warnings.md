| function | condition | text |
|---|---|---|
| shewhartRules | center of another length | RangeError "center must be one value or one value per statistic" |
| shewhartRules | limits of another length | RangeError "the limits must be one value or one value per statistic" |
| mqcc | newdata variables | RangeError "newdata must have the {p} variables of data" |
| mqcc | newdata group size | RangeError "the groups of newdata must have the group size of data ({n})" |
| mqcc | T2.single row width | RangeError "each row of newdata must have the {p} variables of data" |
| qccOverdispersionTest | negative count | RangeError "the counts must not be negative" |
| qccOverdispersionTest | size length | RangeError "size must be one value or one value per count" |
| qccOverdispersionTest | count above size | RangeError "the counts must not be larger than their sizes" |
| medianChart | no labelled row | RangeError "there is no group" |
| pmvnorm, pmvt, qmvnorm, qmvt | indefinite | RangeError "{fn}: the matrix must be positive semidefinite" |
| r* generators | parameter not a number | TypeError "each distribution parameter must be a number or an array of numbers" |
| loess | weights | RangeError "loess: 'weights' must be non-negative finite numbers, at least one of them positive" |
| predictLoess | row width | RangeError "predictLoess: each point of newdata must have the {p} predictor(s) of the fit" |
| pprPredict | row width | RangeError "pprPredict: each row of newx must have the {p} predictor(s) of the fit" |
| loess, loessSmooth | a local fit without an observation of positive weight | warning "no observation has a positive weight near some points: their fitted values are NaN" (needs the catalogue and its 7 translations) |
