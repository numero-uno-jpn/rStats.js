Errors (RangeError unless noted):
- powerTransform: "powerTransform: 'family' should be one of \"bcPower\", \"yjPower\""
- powerTransform: "'confLevel' must be a single number in (0, 1)"
- powerTransform (TypeError): "powerTransform: 'x' must be an array of numbers (one sample)"
- powerTransform: "powerTransform: 'x' contains infinite values"
- powerTransform: "powerTransform: the Box-Cox family needs strictly positive values (use { family: \"yjPower\" } for values of 0 or below)"
- powerTransform: "powerTransform: at least 2 different values are needed to estimate lambda"
- powerTransform: "powerTransform: the values differ too little to estimate lambda" (defensive: values whose logarithms coincide)
- powerTransform: "powerTransform: the likelihood has no maximum in the range of lambda searched" (defensive; not reached)
- naKalman: "naKalman: infinite values in the series"
- naKalman: "naKalman: at least 3 observed values are needed (got N)"
- naKalman: structTS's "'frequency' must be positive", "'type' should be one of ...", "frequency must be a positive integer >= 2 for BSM"

Warnings:
- powerTransform: "only 2 different values: a power transformation cannot change the shape of the sample"
- naKalman: "the observed values are all equal: the missing values are filled with that value"
- naKalman: structTS's "possible convergence problem: 'optim' gave code = ..." (and optim's own), passed on
